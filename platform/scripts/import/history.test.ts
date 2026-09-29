import { test } from 'vitest';
import assert from 'node:assert/strict';
import { parseTimestamp, parseSessionTime, parseDuration, parseAttendance, parseLessons, parseHistoryFields } from './history.ts';

test('documented timestamps normalize from Bangkok to UTC', () => {
  assert.equal(parseTimestamp('14/10/21:1514').value, '2021-10-14T08:14:00.000Z');
  assert.equal(parseTimestamp('25/9/2026, 18:38:28').value, '2026-09-25T11:38:28.000Z');
  assert.equal(parseTimestamp('1/1/2026, 00:01:00').value, '2025-12-31T17:01:00.000Z');
});
test('invalid calendar dates and times cannot silently roll over', () => {
  for (const value of ['31/2/2026, 12:00', '29/2/2025, 12:00', '1/13/2026, 12:00', '1/1/2026, 24:00', '1/1/2026, 12:60', 'garbage', '1/1/2569, 12:00']) assert.equal(parseTimestamp(value).value, null);
  assert.equal(parseTimestamp('29/2/2024, 12:00').value, '2024-02-29T05:00:00.000Z');
});
test('yearless class times use Bangkok submission year, including UTC year boundary', () => {
  assert.equal(parseSessionTime('11/9, 13:30', '2026-09-25T11:38:28.000Z').value, '2026-09-11T06:30:00.000Z');
  assert.equal(parseSessionTime('1/1, 01:00', '2025-12-31T17:01:00.000Z').value, '2025-12-31T18:00:00.000Z');
  assert.equal(parseSessionTime('11/9, 13:30', '').value, null);
});
test('all documented ninety-minute formats agree', () => {
  for (const value of ['1:30', '1.3', '1 ชม 30 นาที', '1 hr 30 min', '90 minutes']) assert.equal(parseDuration(value).value, 90, value);
});
test('ambiguous durations are quarantined instead of becoming pay inputs', () => {
  for (const value of ['1.5', '90', '1:90', '0 min', '-30 min', '1 hr 90 min', '99999 min', '']) assert.equal(parseDuration(value).value, null, value);
});
test('attendance strips names and tolerates documented double slash', () => {
  assert.deepEqual(parseAttendance('1/1 (Synthetic child)').value, { present: 1, total: 1 });
  assert.deepEqual(parseAttendance('2//2').value, { present: 2, total: 2 });
  assert.deepEqual(parseAttendance('0/2').value, { present: 0, total: 2 });
  for (const value of ['3/2', '1/2 garbage', '-1/2', '1///2']) assert.equal(parseAttendance(value).value, null);
});
test('lesson references are normalized but not invented', () => {
  assert.deepEqual(parseLessons('M6L9 +m6l10').value, ['M6L9', 'M6L10']);
  assert.deepEqual(parseLessons('m3l4,M3L4').value, ['M3L4']);
  for (const value of ['Project Test', 'M1L1 and something', 'M0L1', 'M1L0', '']) assert.equal(parseLessons(value).value, null);
});
test('history remains nonpayable even when all fields parse', () => {
  const parsed = parseHistoryFields({ timestamp: '25/9/2026, 18:38:28', sessionTime: '11/9, 13:30', duration: '1:30', attendance: '2//2', lessons: 'M3L4' });
  assert.equal(parsed.needsReview, false);
  assert.equal(parsed.status, 'imported');
  assert.equal(parsed.payable, false);
});
test('problem codes do not echo private names or free-text comments', () => {
  const parsed = parseHistoryFields({ timestamp: 'invalid', sessionTime: 'invalid', duration: 'invalid', attendance: 'Synthetic private note', lessons: 'Private project comment' });
  assert.equal(parsed.needsReview, true);
  assert.equal(parsed.payable, false);
  assert.ok(parsed.problems.length >= 5);
  assert.ok(!JSON.stringify(parsed).includes('private'));
});


test('yearless future dates are quarantined instead of silently choosing the wrong year', () => {
  const submitted = parseTimestamp('2/1/2026, 12:00').value!;
  assert.deepEqual(parseSessionTime('30/12, 13:30', submitted), { value: null, problems: ['session_year_ambiguous'] });
  assert.equal(parseSessionTime('30/12/2025, 13:30', submitted).value, '2025-12-30T06:30:00.000Z');
  assert.equal(parseSessionTime('3/1, 12:00', submitted).value, '2026-01-03T05:00:00.000Z');
  assert.equal(parseSessionTime('3/1, 12:01', submitted).value, null);
  const staged = parseHistoryFields({ timestamp: '2/1/2026, 12:00', sessionTime: '30/12, 13:30', duration: '1:30', attendance: '1/1', lessons: 'M1L1' });
  assert.equal(staged.needsReview, true);
  assert.equal(staged.payable, false);
});

test('yearless New Year dates cannot silently land almost a year before submission', () => {
  const submitted = parseTimestamp('31/12/2025, 23:00').value!;
  assert.deepEqual(parseSessionTime('1/1, 01:00', submitted), { value: null, problems: ['session_year_ambiguous'] });
  // Explicit years settle the ambiguity; ordinary recent dates retain their year.
  assert.equal(parseSessionTime('1/1/2025, 01:00', submitted).value, '2024-12-31T18:00:00.000Z');
  assert.equal(parseSessionTime('1/1/2026, 01:00', submitted).value, '2025-12-31T18:00:00.000Z');
  assert.equal(parseSessionTime('30/12, 01:00', submitted).value, '2025-12-29T18:00:00.000Z');
  const staged = parseHistoryFields({ timestamp: '31/12/2025, 23:00', sessionTime: '1/1, 01:00', duration: '1:30', attendance: '1/1', lessons: 'M1L1' });
  assert.equal(staged.startsAt, null);
  assert.equal(staged.needsReview, true);
  assert.equal(staged.payable, false);
  assert.ok(staged.problems.includes('session_year_ambiguous'));
});

test('recognized full session dates distinguish invalid values from unsupported formats', () => {
  for (const input of ['31/2/2026, 12:00', '29/2/2025, 12:00', '1/1/2569, 12:00', '1/1/2026, 24:00', '31/2/26:1200'])
    assert.deepEqual(parseSessionTime(input, ''), { value: null, problems: ['session_time_invalid'] }, input);
  assert.deepEqual(parseSessionTime('2026-02-31 12:00', ''), { value: null, problems: ['session_time_format'] });
  assert.equal(parseSessionTime('29/2/2024, 12:00', '').value, '2024-02-29T05:00:00.000Z');
});
