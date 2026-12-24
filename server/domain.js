import { dashboardWarnings, matchFaults } from './faults.js';

export const plans = Object.freeze({
  single: { id: 'single', label: 'تقرير واحد', amountDzd: 500, durationDays: null },
  monthly: { id: 'monthly', label: 'اشتراك شهري', amountDzd: 2500, durationDays: 30 },
  annual: { id: 'annual', label: 'اشتراك سنوي', amountDzd: 5000, durationDays: 365 }
});

export const allowedCategories = new Set(['all', 'engine', 'brakes', 'suspension', 'transmission', 'starting', 'cooling']);

export class PaymentRequiredError extends Error {
  constructor() {
    super('لا توجد صلاحية مدفوعة لتقرير جديد.');
    this.statusCode = 402;
    this.code = 'payment_required';
  }
}

export class ConflictError extends Error {
  constructor(message, code = 'conflict') {
    super(message);
    this.statusCode = 409;
    this.code = code;
  }
}

export function resolveReportAccess(entitlement, now = Date.now()) {
  if (!entitlement || Number(entitlement.free_used || 0) === 0) return 'free';
  if (entitlement.subscription_until && new Date(entitlement.subscription_until).getTime() > now) {
    return 'subscription';
  }
  if (Number(entitlement.report_credits || 0) > 0) return 'single-report';
  return null;
}

export function applyApprovedPlan(entitlement, planId, now = Date.now()) {
  const plan = plans[planId];
  if (!plan) throw new Error('Unknown payment plan.');
  const next = {
    free_used: Number(entitlement?.free_used || 0),
    report_credits: Number(entitlement?.report_credits || 0),
    subscription_until: entitlement?.subscription_until ? new Date(entitlement.subscription_until) : null
  };
  if (planId === 'single') {
    next.report_credits += 1;
  } else {
    const current = next.subscription_until?.getTime() > now ? next.subscription_until.getTime() : now;
    next.subscription_until = new Date(current + plan.durationDays * 24 * 60 * 60 * 1000);
  }
  return next;
}

export function validImageSignature(buffer, mimeType) {
  if (!Buffer.isBuffer(buffer) || buffer.length < 12) return false;
  if (mimeType === 'image/jpeg') return buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
  if (mimeType === 'image/png') return buffer.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]));
  if (mimeType === 'image/webp') return buffer.toString('ascii', 0, 4) === 'RIFF' && buffer.toString('ascii', 8, 12) === 'WEBP';
  return false;
}

export function buildDiagnosisResult({ description = '', category = 'all', warningId = '', mediaAnalysis = null }) {
  const safeCategory = allowedCategories.has(category) ? category : 'all';
  const warning = dashboardWarnings.find((item) => item.id === warningId) || null;
  const matches = matchFaults({ description, category: safeCategory });
  const criticalMatch = matches.some((fault) => fault.danger_level === 'stop');
  const safetyNotice = warning?.danger_level === 'stop'
    ? warning.text
    : criticalMatch
      ? 'قد يشير العرض إلى خطر مباشر. توقف في مكان آمن ولا تواصل القيادة؛ أطفئ المحرك عند الحاجة واطلب المساعدة أو نقل السيارة.'
      : null;
  return {
    matches,
    warning,
    safetyNotice,
    mediaSummary: typeof mediaAnalysis?.summary === 'string' ? mediaAnalysis.summary.slice(0, 1600) : '',
    transcript: typeof mediaAnalysis?.transcript === 'string' ? mediaAnalysis.transcript.slice(0, 2400) : '',
    disclaimer: 'تحليل الوسائط والمطابقة احتماليان وإرشاديان ولا يغنيان عن فحص مختص. قد تخطئ النماذج أو لا تلتقط كل تفاصيل الصوت والصورة.',
    createdAt: new Date().toISOString()
  };
}
