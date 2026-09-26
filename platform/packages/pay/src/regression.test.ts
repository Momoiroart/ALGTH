import { test } from 'vitest';
import assert from 'node:assert/strict';
import { computeSessionPay, payPeriodFor, periodTotal, type PayInput } from './index.ts';
const base: PayInput = { kind: 'regular', courses: ['python-start'], minutes: 90, present: 1, english: false, ta: false, status: 'taught', date: '2026-09-20', today: '2026-09-26' };

test('invalid attendance cannot become payable', () => {
  for (const present of [NaN, Infinity, -1, 1.5]) {
    const result = computeSessionPay({ ...base, present });
    assert.equal(result.eligible, false, String(present));
    assert.ok(Number.isFinite(result.amount));
  }
});
test('unknown course and kind cannot become payable or produce NaN', () => {
  for (const input of [{ ...base, courses: ['unknown'] }, { ...base, kind: 'unknown' }]) {
    const result = computeSessionPay(input as unknown as PayInput);
    assert.equal(result.eligible, false);
    assert.ok(Number.isFinite(result.amount));
  }
});
test('invalid date strings cannot bypass future-session review', () => {
  for (const date of ['', '2026-02-31', '2026-9-2', 'not-a-date']) {
    assert.equal(computeSessionPay({ ...base, date }).eligible, false, date);
    assert.equal(computeSessionPay({ ...base, today: date }).eligible, false, date);
    assert.throws(() => payPeriodFor(date), /YYYY-MM-DD/);
  }
});
test('invalid duration yields finite nonpayable results', () => {
  for (const minutes of [NaN, Infinity, -1, 0, 1.5, Number.MAX_SAFE_INTEGER + 1]) {
    const result = computeSessionPay({ ...base, minutes });
    assert.equal(result.eligible, false);
    assert.ok(Number.isFinite(result.amount));
  }
});
test('zero-attendance and imported history never inflate period totals', () => {
  const rows = [computeSessionPay(base), computeSessionPay({ ...base, present: 0 }), computeSessionPay({ ...base, status: 'imported' }), computeSessionPay({ ...base, status: 'review' })];
  assert.equal(periodTotal(rows), 600);
});
test('pay periods validate real dates across leap years and year boundaries', () => {
  assert.throws(() => payPeriodFor('2025-02-29'), /YYYY-MM-DD/);
  assert.throws(() => payPeriodFor('2026-13-01'), /YYYY-MM-DD/);
  assert.equal(payPeriodFor('2024-02-29').end, '2024-02-29');
  assert.equal(payPeriodFor('2026-12-31').payday, '2027-01-01');
});
