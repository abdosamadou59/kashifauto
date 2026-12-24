import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { pool } from '../server/db.js';
import { PaymentRequiredError } from '../server/domain.js';
import { createDiagnosisForUser, getDiagnosisForUser, reviewPayment } from '../server/repository.js';

const testUser = `isolated-test-${randomUUID()}`;
const paymentId = randomUUID();

after(async () => {
  await pool.execute('DELETE FROM kashif_diagnoses WHERE user_id = ?', [testUser]);
  await pool.execute('DELETE FROM kashif_payments WHERE payment_id = ?', [paymentId]);
  await pool.execute('DELETE FROM kashif_entitlements WHERE user_id = ?', [testUser]);
  await pool.end();
});

test('التقرير المجاني يفتح مرة واحدة ثم يظل المقيد مغلقًا حتى موافقة المالك', async () => {
  const free = await createDiagnosisForUser({ userId: testUser, description: 'احتكاك حديد بحديد عند الكبح', category: 'brakes' });
  assert.equal(free.accessSource, 'free');
  assert.ok(free.result.matches[0]?.sound_name_ar);
  assert.ok(free.result.matches[0]?.danger_level);
  assert.match(free.result.safetyNotice, /اطلب المساعدة/);
  assert.equal(Object.hasOwn(free.result.matches[0] || {}, 'likely_fault'), false);
  assert.equal(Object.hasOwn(free.result.matches[0] || {}, 'prices'), false);
  assert.equal(Object.hasOwn(free.result.matches[0] || {}, 'mechanic_script'), false);
  const storedFree = await getDiagnosisForUser(free.diagnosisId, testUser);
  assert.equal(Object.hasOwn(storedFree.result.matches[0] || {}, 'likely_fault'), false);
  assert.match(storedFree.result.safetyNotice, /اطلب المساعدة/);
  await assert.rejects(
    createDiagnosisForUser({ userId: testUser, description: 'طقطقة عند الكبح', category: 'brakes' }),
    (error) => error instanceof PaymentRequiredError && error.statusCode === 402
  );

  await pool.execute(
    `INSERT INTO kashif_payments
      (payment_id, user_id, plan_id, amount_dzd, transfer_reference, receipt_key, status, notification_status)
     VALUES (?, ?, 'single', 500, 'TEST-REF', ?, 'pending', 'not_configured')`,
    [paymentId, testUser, `private/test/${paymentId}.png`]
  );
  await assert.rejects(
    createDiagnosisForUser({ userId: testUser, description: 'خبط محرك', category: 'engine' }),
    (error) => error instanceof PaymentRequiredError
  );

  await reviewPayment({ paymentId, reviewerId: 'test-owner', decision: 'approve' });
  const paid = await createDiagnosisForUser({ userId: testUser, description: 'صفير عند الكبح', category: 'brakes' });
  assert.equal(paid.accessSource, 'single-report');
  assert.ok(paid.result.matches[0]?.likely_fault);
  assert.ok(Array.isArray(paid.result.matches[0]?.prices));
  assert.ok(paid.result.matches[0]?.mechanic_script);
  const storedPaid = await getDiagnosisForUser(paid.diagnosisId, testUser);
  assert.ok(storedPaid.result.matches[0]?.mechanic_script);
  await assert.rejects(
    createDiagnosisForUser({ userId: testUser, description: 'خبط محرك', category: 'engine' }),
    (error) => error instanceof PaymentRequiredError
  );
});

test('رفض الدفع لا يضيف تقريرًا مدفوعًا ولا يفتح صلاحية', async () => {
  const rejectUser = `isolated-test-${randomUUID()}`;
  const rejectPayment = randomUUID();
  await pool.execute('INSERT INTO kashif_entitlements (user_id, free_used) VALUES (?, 1)', [rejectUser]);
  await pool.execute(
    `INSERT INTO kashif_payments
      (payment_id, user_id, plan_id, amount_dzd, transfer_reference, receipt_key, status, notification_status)
     VALUES (?, ?, 'single', 500, 'TEST-REF-REJECT', ?, 'pending', 'not_configured')`,
    [rejectPayment, rejectUser, `private/test/${rejectPayment}.png`]
  );
  await reviewPayment({ paymentId: rejectPayment, reviewerId: 'test-owner', decision: 'reject', note: 'اختبار رفض' });
  await assert.rejects(
    createDiagnosisForUser({ userId: rejectUser, description: 'صفير عند الكبح', category: 'brakes' }),
    (error) => error instanceof PaymentRequiredError
  );
  await pool.execute('DELETE FROM kashif_payments WHERE payment_id = ?', [rejectPayment]);
  await pool.execute('DELETE FROM kashif_entitlements WHERE user_id = ?', [rejectUser]);
});
