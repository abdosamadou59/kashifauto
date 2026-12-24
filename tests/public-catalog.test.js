import test from 'node:test';
import assert from 'node:assert/strict';
import { dashboardWarnings, faults } from '../src/data/faults.js';

const privateFields = [
  'acoustic_description',
  'likely_fault',
  'estimated_part_cost_min',
  'estimated_part_cost_max',
  'labor_cost_estimate',
  'priceNote',
  'prices',
  'mechanic_script',
  'keywords'
];

test('الكتالوج العام لا يحتوي حقول التقرير المدفوع', () => {
  assert.equal(faults.length, 14);
  for (const fault of faults) {
    for (const field of privateFields) assert.equal(Object.hasOwn(fault, field), false, `${fault.id} exposes ${field}`);
  }
});

test('كل التحذيرات الحمراء توصي بالتوقف الآمن وطلب المساعدة', () => {
  const criticalWarnings = dashboardWarnings.filter((item) => item.danger_level === 'stop');
  assert.ok(criticalWarnings.length >= 3);
  for (const warning of criticalWarnings) {
    assert.match(warning.text, /توقف|أوقف/);
    assert.match(warning.text, /اطلب المساعدة/);
  }
});
