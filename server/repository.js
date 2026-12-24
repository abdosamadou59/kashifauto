import { randomUUID } from 'node:crypto';
import { applyApprovedPlan, buildDiagnosisResult, ConflictError, PaymentRequiredError, plans } from './domain.js';
import { pool } from './db.js';

async function inTransaction(database, work) {
  const connection = await database.getConnection();
  try {
    await connection.beginTransaction();
    const value = await work(connection);
    await connection.commit();
    return value;
  } catch (error) {
    await connection.rollback().catch(() => {});
    throw error;
  } finally {
    connection.release();
  }
}

function previewForFreeUser(result) {
  return {
    matches: (result?.matches || []).map(({ id, category, categoryLabel, sound_name_ar, tech, danger_level }) => ({ id, category, categoryLabel, sound_name_ar, tech, danger_level })),
    warning: result?.warning || null,
    safetyNotice: result?.safetyNotice || null,
    mediaSummary: result?.mediaSummary || '',
    disclaimer: result?.disclaimer || 'هذا تطابق أولي ولا يغني عن فحص مختص.',
    createdAt: result?.createdAt || null
  };
}

export async function createDiagnosisForUser({ userId, description, category, warningId, mediaAnalysis = null }, database = pool) {
  const safeDescription = String(description || '').trim().slice(0, 1200);
  const safeCategory = String(category || 'all');
  const safeWarning = String(warningId || '').slice(0, 32);
  return inTransaction(database, async (connection) => {
    await connection.execute('INSERT IGNORE INTO kashif_entitlements (user_id) VALUES (?)', [userId]);
    const [rows] = await connection.execute(
      'SELECT free_used, report_credits, subscription_until FROM kashif_entitlements WHERE user_id = ? FOR UPDATE',
      [userId]
    );
    const entitlement = rows[0];
    let accessSource = null;
    const now = Date.now();
    if (Number(entitlement.free_used) === 0) {
      accessSource = 'free';
      await connection.execute('UPDATE kashif_entitlements SET free_used = 1 WHERE user_id = ?', [userId]);
    } else if (entitlement.subscription_until && new Date(entitlement.subscription_until).getTime() > now) {
      accessSource = 'subscription';
    } else if (Number(entitlement.report_credits) > 0) {
      accessSource = 'single-report';
      await connection.execute('UPDATE kashif_entitlements SET report_credits = report_credits - 1 WHERE user_id = ?', [userId]);
    }
    if (!accessSource) throw new PaymentRequiredError();

    const diagnosisId = randomUUID();
    const result = buildDiagnosisResult({ description: safeDescription, category: safeCategory, warningId: safeWarning, mediaAnalysis });
    await connection.execute(
      `INSERT INTO kashif_diagnoses
        (diagnosis_id, user_id, category, warning_id, description, access_source, result_json)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [diagnosisId, userId, safeCategory, safeWarning || null, safeDescription, accessSource, JSON.stringify(result)]
    );
    return { diagnosisId, userId, category: safeCategory, warningId: safeWarning || null, description: safeDescription, accessSource, result: accessSource === 'free' ? previewForFreeUser(result) : result, createdAt: result.createdAt };
  });
}

export async function getDiagnosisForUser(diagnosisId, userId, database = pool) {
  const [rows] = await database.execute(
    `SELECT diagnosis_id, user_id, category, warning_id, description, access_source, result_json, created_at
     FROM kashif_diagnoses WHERE diagnosis_id = ? AND user_id = ? LIMIT 1`,
    [diagnosisId, userId]
  );
  if (!rows[0]) return null;
  const row = rows[0];
  return {
    diagnosisId: row.diagnosis_id,
    userId: row.user_id,
    category: row.category,
    warningId: row.warning_id,
    description: row.description,
    accessSource: row.access_source,
    result: row.access_source === 'free'
      ? previewForFreeUser(typeof row.result_json === 'string' ? JSON.parse(row.result_json) : row.result_json)
      : (typeof row.result_json === 'string' ? JSON.parse(row.result_json) : row.result_json),
    createdAt: row.created_at
  };
}

export async function reviewPayment({ paymentId, reviewerId, decision, note = '' }, database = pool) {
  if (!['approve', 'reject'].includes(decision)) throw new Error('Invalid review decision.');
  return inTransaction(database, async (connection) => {
    const [paymentRows] = await connection.execute(
      `SELECT payment_id, user_id, plan_id, amount_dzd, status
       FROM kashif_payments WHERE payment_id = ? FOR UPDATE`,
      [paymentId]
    );
    const payment = paymentRows[0];
    if (!payment) return null;
    if (payment.status !== 'pending') throw new ConflictError('تمت مراجعة هذا الطلب مسبقًا.', 'payment_already_reviewed');

    if (decision === 'approve') {
      await connection.execute('INSERT IGNORE INTO kashif_entitlements (user_id) VALUES (?)', [payment.user_id]);
      const [entitlementRows] = await connection.execute(
        'SELECT free_used, report_credits, subscription_until FROM kashif_entitlements WHERE user_id = ? FOR UPDATE',
        [payment.user_id]
      );
      const updated = applyApprovedPlan(entitlementRows[0], payment.plan_id);
      await connection.execute(
        `UPDATE kashif_entitlements
         SET report_credits = ?, subscription_until = ?
         WHERE user_id = ?`,
        [updated.report_credits, updated.subscription_until, payment.user_id]
      );
    }
    const status = decision === 'approve' ? 'approved' : 'rejected';
    await connection.execute(
      `UPDATE kashif_payments SET status = ?, reviewed_by_user_id = ?, reviewed_at = CURRENT_TIMESTAMP(3), review_note = ?
       WHERE payment_id = ?`,
      [status, reviewerId, String(note).trim().slice(0, 500) || null, paymentId]
    );
    return { paymentId, userId: payment.user_id, planId: payment.plan_id, amountDzd: Number(payment.amount_dzd), status };
  });
}

export async function getEntitlementForUser(userId, database = pool) {
  const [rows] = await database.execute(
    'SELECT free_used, report_credits, subscription_until FROM kashif_entitlements WHERE user_id = ? LIMIT 1',
    [userId]
  );
  const entitlement = rows[0] || { free_used: 0, report_credits: 0, subscription_until: null };
  const subscriptionUntil = entitlement.subscription_until ? new Date(entitlement.subscription_until) : null;
  const activeSubscription = Boolean(subscriptionUntil && subscriptionUntil.getTime() > Date.now());
  return {
    freeAvailable: Number(entitlement.free_used) === 0,
    reportCredits: Number(entitlement.report_credits || 0),
    activeSubscription,
    subscriptionUntil: activeSubscription ? subscriptionUntil.toISOString() : null,
    canDiagnose: Number(entitlement.free_used) === 0 || activeSubscription || Number(entitlement.report_credits || 0) > 0
  };
}

export async function createPaymentRow({ paymentId, userId, planId, transferReference, receiptKey, notificationStatus }, database = pool) {
  const plan = plans[planId];
  if (!plan) throw new Error('Unknown payment plan.');
  const [recent] = await database.execute(
    `SELECT COUNT(*) AS total FROM kashif_payments
     WHERE user_id = ? AND created_at > (CURRENT_TIMESTAMP(3) - INTERVAL 1 HOUR)`,
    [userId]
  );
  if (Number(recent[0]?.total || 0) >= 5) throw new ConflictError('وصلت إلى الحد المؤقت لطلبات الدفع. حاول لاحقًا.', 'payment_request_limit');
  await database.execute(
    `INSERT INTO kashif_payments
      (payment_id, user_id, plan_id, amount_dzd, transfer_reference, receipt_key, status, notification_status)
     VALUES (?, ?, ?, ?, ?, ?, 'pending', ?)`,
    [paymentId, userId, planId, plan.amountDzd, String(transferReference).trim().slice(0, 120), receiptKey, notificationStatus]
  );
  return { paymentId, planId, amountDzd: plan.amountDzd, status: 'pending' };
}
