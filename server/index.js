import { randomUUID } from 'node:crypto';
import express from 'express';
import multer from 'multer';
import { fromNodeHeaders, toNodeHandler } from 'better-auth/node';
import { auth, authConfigured, emailOtpConfigured } from './auth.js';
import { pool } from './db.js';
import { allowedCategories, plans, resolveReportAccess, validImageSignature } from './domain.js';
import { analyzeMedia, AUDIO_TYPES, IMAGE_TYPES, MAX_AUDIO_BYTES, MAX_IMAGE_BYTES, normalizeAudioType, validAudioSignature } from './media-analysis.js';
import { createDiagnosisForUser, createPaymentRow, getDiagnosisForUser, getEntitlementForUser, reviewPayment } from './repository.js';
import { getPrivateObjectUrl, putPrivateObject } from './storage.js';
import { isWhatsAppConfigured, sendReceiptToOwner } from './whatsapp.js';
import { authBaseOrigin } from './runtime-config.js';

const app = express();
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024, files: 1 },
  fileFilter(_req, file, callback) {
    callback(null, ['image/jpeg', 'image/png', 'image/webp'].includes(file.mimetype));
  }
});
const mediaUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_AUDIO_BYTES, files: 2 },
  fileFilter(_req, file, callback) {
    const allowed = file.fieldname === 'image' ? IMAGE_TYPES.has(file.mimetype) : AUDIO_TYPES.has(file.mimetype);
    callback(allowed ? null : new multer.MulterError('LIMIT_UNEXPECTED_FILE', file.fieldname), allowed);
  }
});

function publicOriginFromRequest(req) {
  const first = (value) => String(value || '').split(',')[0].trim();
  const originalHostValue = String(req.get('x-original-host') || '').trim();
  if (originalHostValue.includes(',')) return null;
  const originalHost = originalHostValue.toLowerCase().replace(/:443$/, '');
  const forwardedHost = first(req.get('x-forwarded-host')).toLowerCase().replace(/:443$/, '');
  const host = originalHost || forwardedHost || first(req.get('host')).toLowerCase();
  if (!host || !/^[A-Za-z0-9.:[\]-]+$/.test(host)) return null;
  const forwardedProto = first(req.get('x-forwarded-proto')).toLowerCase();
  const protocol = originalHost ? 'https' : (forwardedProto === 'https' ? 'https' : (host.startsWith('localhost') || host.startsWith('127.0.0.1') ? 'http' : 'https'));
  return `${protocol}://${host}`;
}

function sameOriginMutation(req, res, next) {
  if (!['POST', 'PUT', 'PATCH', 'DELETE'].includes(req.method)) return next();
  let origin = null;
  try { origin = new URL(req.get('origin') || '').origin; } catch {}
  const expected = publicOriginFromRequest(req);
  if (!origin || !expected || (origin !== expected && origin !== authBaseOrigin)) {
    return res.status(403).json({ error: 'تعذر التحقق من مصدر الطلب. أعد تحميل الصفحة وحاول مجددًا.', code: 'origin_check_failed' });
  }
  next();
}

async function getSession(req) {
  if (!authConfigured) return null;
  const session = await auth.api.getSession({ headers: fromNodeHeaders(req.headers) });
  return session?.user ? session : null;
}

async function requireUser(req, res, next) {
  try {
    const session = await getSession(req);
    if (!session) return res.status(authConfigured ? 401 : 503).json({ error: authConfigured ? 'سجّل الدخول أولًا.' : 'تسجيل الدخول لم يُفعّل بعد.' });
    req.user = session.user;
    next();
  } catch {
    res.status(401).json({ error: 'انتهت الجلسة أو تعذر التحقق منها. سجّل الدخول مجددًا.' });
  }
}

async function requireOwner(req, res, next) {
  const ownerEmail = String(process.env.OWNER_ADMIN_EMAIL || '').trim().toLowerCase();
  if (!ownerEmail) return res.status(503).json({ error: 'لم يُحدّد المالك المعتمد للوحة المراجعة.' });
  if (String(req.user?.email || '').trim().toLowerCase() !== ownerEmail || req.user?.emailVerified !== true) {
    return res.status(403).json({ error: 'هذه الصفحة مخصصة لمالك المنصة.' });
  }
  next();
}

function optionalImageExtension(mimeType) {
  return ({ 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' })[mimeType] || 'bin';
}

app.get('/api/health', (_req, res) => res.status(200).json({ status: 'ok' }));
app.get('/api/setup-status', (_req, res) => {
  res.json({ emailOtpConfigured, authConfigured, ownerReviewConfigured: Boolean(process.env.OWNER_ADMIN_EMAIL), receiptStorageConfigured: Boolean(process.env.MANUS_API_URL && process.env.MANUS_API_KEY), whatsappConfigured: isWhatsAppConfigured() });
});

if (authConfigured) {
  app.all('/api/auth/*splat', toNodeHandler(auth));
} else {
  app.all('/api/auth/*splat', (_req, res) => res.status(503).json({ message: 'تسجيل الدخول يحتاج إلى إعداد سري محمي قبل الاستخدام.' }));
}

app.use(express.json({ limit: '1mb' }));
app.use('/api', sameOriginMutation);

app.get('/api/account', requireUser, async (req, res, next) => {
  try {
    const entitlement = await getEntitlementForUser(req.user.id);
    res.json({
      user: { name: req.user.name, email: req.user.email },
      entitlement
    });
  } catch (error) { next(error); }
});

app.get('/api/payment-instructions', requireUser, (_req, res) => {
  res.json({
    rip: process.env.BARIDIMOB_RIP || null,
    plans: Object.values(plans).map(({ id, label, amountDzd, durationDays }) => ({ id, label, amountDzd, durationDays }))
  });
});

app.post('/api/diagnoses', requireUser, mediaUpload.fields([{ name: 'image', maxCount: 1 }, { name: 'audio', maxCount: 1 }]), async (req, res, next) => {
  try {
    const description = typeof req.body?.description === 'string' ? req.body.description.trim() : '';
    const category = allowedCategories.has(req.body?.category) ? req.body.category : 'all';
    const warningId = typeof req.body?.warningId === 'string' ? req.body.warningId : '';
    const imageFile = req.files?.image?.[0] || null;
    const audioFile = req.files?.audio?.[0] || null;
    if (description.length < 3 && !warningId && !imageFile && !audioFile) return res.status(400).json({ error: 'اكتب وصفًا قصيرًا، أو اختر لمبة، أو أرفق صورة/تسجيلًا.' });
    if (imageFile && (imageFile.size > MAX_IMAGE_BYTES || !validImageSignature(imageFile.buffer, imageFile.mimetype))) return res.status(400).json({ error: 'الصورة غير صالحة أو تتجاوز 8 ميغابايت. ارفع JPG أو PNG أو WebP.' });
    if (audioFile && (!AUDIO_TYPES.has(audioFile.mimetype) || !validAudioSignature(audioFile.buffer, normalizeAudioType(audioFile.mimetype)))) return res.status(400).json({ error: 'التسجيل ليس بصيغة صوت مدعومة أو إن توقيعه غير صالح.' });
    const entitlement = await getEntitlementForUser(req.user.id);
    if (!resolveReportAccess({ free_used: entitlement.freeAvailable ? 0 : 1, report_credits: entitlement.reportCredits, subscription_until: entitlement.subscriptionUntil })) return res.status(402).json({ error: 'لا توجد صلاحية لتقرير جديد. اختر باقة وانتظر اعتماد الدفع.', code: 'payment_required' });
    const mediaAnalysis = await analyzeMedia({ description, imageFile, audioFile });
    const combinedDescription = [description, mediaAnalysis.transcript && `تفريغ التسجيل: ${mediaAnalysis.transcript}`].filter(Boolean).join('\n');
    const diagnosis = await createDiagnosisForUser({ userId: req.user.id, description: combinedDescription, category, warningId, mediaAnalysis });
    res.status(201).json({ diagnosis });
  } catch (error) { next(error); }
});

app.get('/api/diagnoses/:id', requireUser, async (req, res, next) => {
  try {
    const diagnosis = await getDiagnosisForUser(req.params.id, req.user.id);
    if (!diagnosis) return res.status(404).json({ error: 'التقرير غير موجود أو لا تملك صلاحية عرضه.' });
    res.json({ diagnosis });
  } catch (error) { next(error); }
});

app.post('/api/payments', requireUser, upload.single('receipt'), async (req, res, next) => {
  try {
    const planId = String(req.body?.planId || '');
    const plan = plans[planId];
    const transferReference = String(req.body?.transferReference || '').trim();
    const file = req.file;
    if (!plan) return res.status(400).json({ error: 'اختر باقة صحيحة.' });
    if (transferReference.length < 3 || transferReference.length > 120) return res.status(400).json({ error: 'أدخل مرجع التحويل أو جزءًا مميزًا منه.' });
    if (!file || !validImageSignature(file.buffer, file.mimetype)) return res.status(400).json({ error: 'ارفع صورة إيصال بصيغة JPG أو PNG أو WebP.' });
    if (!process.env.BARIDIMOB_RIP) return res.status(503).json({ error: 'تعليمات التحويل غير متاحة حاليًا.' });

    const paymentId = randomUUID();
    const receiptKey = `private/payment-receipts/${paymentId}.${optionalImageExtension(file.mimetype)}`;
    await putPrivateObject({ path: receiptKey, buffer: file.buffer, contentType: file.mimetype });
    const notificationStatus = isWhatsAppConfigured() ? 'queued' : 'not_configured';
    const payment = await createPaymentRow({ paymentId, userId: req.user.id, planId, transferReference, receiptKey, notificationStatus });

    if (isWhatsAppConfigured()) {
      const result = await sendReceiptToOwner({ buffer: file.buffer, contentType: file.mimetype, paymentId, planLabel: plan.label, amountDzd: plan.amountDzd });
      const status = result.sent ? 'sent' : result.reason || 'failed';
      await pool.execute('UPDATE kashif_payments SET notification_status = ? WHERE payment_id = ?', [status, paymentId]);
      payment.notificationStatus = status;
    }
    res.status(201).json({ payment, message: 'وصل طلبك، وبقي معلقًا حتى يتحقق المالك من التحويل.' });
  } catch (error) { next(error); }
});

app.get('/api/payments', requireUser, async (req, res, next) => {
  try {
    const [rows] = await pool.execute(
      `SELECT payment_id, plan_id, amount_dzd, transfer_reference, status, notification_status, created_at, reviewed_at
       FROM kashif_payments WHERE user_id = ? ORDER BY created_at DESC LIMIT 50`,
      [req.user.id]
    );
    res.json({ payments: rows });
  } catch (error) { next(error); }
});

app.get('/api/admin/payments', requireUser, requireOwner, async (_req, res, next) => {
  try {
    const [rows] = await pool.execute(
      `SELECT p.payment_id, p.plan_id, p.amount_dzd, p.transfer_reference, p.status, p.notification_status,
              p.created_at, p.reviewed_at, p.review_note, u.email AS user_email, u.name AS user_name
       FROM kashif_payments p LEFT JOIN \`user\` u ON u.id = p.user_id
       ORDER BY CASE WHEN p.status = 'pending' THEN 0 ELSE 1 END, p.created_at DESC LIMIT 200`
    );
    res.json({ payments: rows });
  } catch (error) { next(error); }
});

app.get('/api/admin/payments/:id/receipt', requireUser, requireOwner, async (req, res, next) => {
  try {
    const [rows] = await pool.execute('SELECT receipt_key FROM kashif_payments WHERE payment_id = ? LIMIT 1', [req.params.id]);
    if (!rows[0]) return res.status(404).json({ error: 'الإيصال غير موجود.' });
    const signedUrl = await getPrivateObjectUrl(rows[0].receipt_key);
    res.set('Cache-Control', 'private, no-store, max-age=0');
    res.redirect(302, signedUrl);
  } catch (error) { next(error); }
});

app.post('/api/admin/payments/:id/review', requireUser, requireOwner, async (req, res, next) => {
  try {
    const decision = req.body?.decision;
    const result = await reviewPayment({
      paymentId: req.params.id,
      reviewerId: req.user.id,
      decision,
      note: typeof req.body?.note === 'string' ? req.body.note : ''
    });
    if (!result) return res.status(404).json({ error: 'طلب الدفع غير موجود.' });
    res.json({ payment: result });
  } catch (error) { next(error); }
});

app.use((error, req, res, _next) => {
  const status = Number(error?.statusCode || error?.status || 500);
  const code = error?.code || (status === 500 ? 'internal_error' : 'request_error');
  console.error(`[request] ${req.method} ${req.path} status=${status} code=${code}`);
  if (error instanceof multer.MulterError) {
    const message = error.code === 'LIMIT_FILE_SIZE' ? 'حجم ملف الوسائط يتجاوز الحد المسموح.' : 'تعذر استقبال الملف. تحقق من نوعه وعدد الملفات.';
    return res.status(400).json({ error: message, code: error.code });
  }
  const safeMessage = status >= 500 ? 'حدث خطأ في الخادم. أعد المحاولة لاحقًا.' : error.message;
  res.status(status).json({ error: safeMessage, code });
});

if (process.env.NODE_ENV === 'production') {
  const { fileURLToPath } = await import('node:url');
  const { dirname, resolve } = await import('node:path');
  const here = dirname(fileURLToPath(import.meta.url));
  const distPath = resolve(here, '../dist');
  app.use('/assets', express.static(resolve(distPath, 'assets'), { maxAge: '1y', immutable: true }));
  app.use(express.static(distPath, { index: false, maxAge: '1h' }));
  app.use((req, res, next) => {
    if (req.method !== 'GET' || req.path.startsWith('/api/')) return next();
    res.sendFile(resolve(distPath, 'index.html'));
  });
} else {
  const { createServer } = await import('vite');
  const vite = await createServer({ server: { middlewareMode: true, allowedHosts: ['localhost', '127.0.0.1', '0.0.0.0', '8328-iwztnvmj0kyxpi1bovi06-d10df235.us5.manus.computer'] }, appType: 'spa' });
  app.use(vite.middlewares);
}

const port = Number(process.env.PORT || 3000);
app.listen(port, '0.0.0.0', () => {
  console.log(`Kashif web server listening on port ${port}.`);
  if (!authConfigured) console.warn('[auth] BETTER_AUTH_SECRET is not configured; login remains disabled.');
  if (!emailOtpConfigured) console.warn('[auth] Email OTP delivery is not configured.');
});
