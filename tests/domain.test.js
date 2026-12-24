import test from 'node:test';
import assert from 'node:assert/strict';
import { applyApprovedPlan, buildDiagnosisResult, plans, resolveReportAccess, validImageSignature } from '../server/domain.js';

test('المرة الأولى مجانية فقط، ثم يتطلب التقرير رصيدًا أو اشتراكًا', () => {
  const first = { free_used: 0, report_credits: 0, subscription_until: null };
  assert.equal(resolveReportAccess(first), 'free');
  const afterTrial = { ...first, free_used: 1 };
  assert.equal(resolveReportAccess(afterTrial), null);
  assert.equal(resolveReportAccess({ ...afterTrial, report_credits: 1 }), 'single-report');
  assert.equal(resolveReportAccess({ ...afterTrial, subscription_until: new Date(Date.now() + 60_000) }), 'subscription');
});

test('الأسعار والاشتراكات تطابق ما حدده المالك', () => {
  assert.deepEqual(Object.fromEntries(Object.entries(plans).map(([id, plan]) => [id, plan.amountDzd])), {
    single: 500, monthly: 2500, annual: 5000
  });
  const now = Date.UTC(2026, 0, 1);
  const upgraded = applyApprovedPlan({ free_used: 1, report_credits: 0 }, 'monthly', now);
  assert.equal(upgraded.subscription_until.getTime(), now + 30 * 24 * 60 * 60 * 1000);
});

test('اعتماد شراء التقرير يمنح اعتمادًا واحدًا ولا يستهلك المجاني ثانية', () => {
  const value = applyApprovedPlan({ free_used: 1, report_credits: 2, subscription_until: null }, 'single', Date.now());
  assert.equal(value.free_used, 1);
  assert.equal(value.report_credits, 3);
});

test('فحص توقيع الصور يرفض امتدادًا مزورًا ويقبل توقيعات JPEG وPNG وWebP', () => {
  const jpeg = Buffer.from([0xff, 0xd8, 0xff, 0x00, 0x01, 0x02, 0x03, 0x04, 0, 0, 0, 0]);
  const png = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10, 1, 2, 3, 4]);
  const webp = Buffer.from('RIFF0000WEBPtest');
  assert.equal(validImageSignature(jpeg, 'image/jpeg'), true);
  assert.equal(validImageSignature(png, 'image/png'), true);
  assert.equal(validImageSignature(webp, 'image/webp'), true);
  assert.equal(validImageSignature(Buffer.from('<svg></svg>'), 'image/png'), false);
  assert.equal(validImageSignature(png, 'application/octet-stream'), false);
});

test('بناء التقرير يوضح أن نتيجة تحليل الوسائط احتمالية', () => {
  const result = buildDiagnosisResult({ description: 'صفير عند الكبح', category: 'brakes', mediaAnalysis: { summary: 'ملاحظة اختبار', transcript: '' } });
  assert.match(result.disclaimer, /احتماليان/);
  assert.equal(result.mediaSummary, 'ملاحظة اختبار');
  assert.equal(result.matches[0]?.id, 'brake-squeal');
});

test('التطابق الخطر يوصي بالتوقف الآمن وطلب المساعدة حتى دون اختيار لمبة', () => {
  const result = buildDiagnosisResult({ description: 'خبط قوي من المحرك', category: 'engine' });
  assert.equal(result.matches[0]?.danger_level, 'stop');
  assert.match(result.safetyNotice, /توقف في مكان آمن/);
  assert.match(result.safetyNotice, /اطلب المساعدة/);
});
