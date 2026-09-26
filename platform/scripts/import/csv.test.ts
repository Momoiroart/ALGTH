import test from 'node:test';
import assert from 'node:assert/strict';
import { parseCsv, stageHistoryCsv } from './csv.ts';

const mapping = { timestamp: 'Timestamp', sessionTime: 'Time', duration: 'Duration', attendance: 'Attendance', lessons: 'Lessons' };
const header = 'Timestamp,Time,Duration,Attendance,Lessons';
const row = '"25/9/2026, 18:38:28","11/9, 13:30",1:30,2//2,M3L4';

test('CSV preserves commas, escaped quotes, Thai and multiline comments', () => {
  assert.deepEqual(parseCsv('\uFEFFname,note\r\n"ตัวอย่าง","one, two\n""three"""\r\n'), [['name', 'note'], ['ตัวอย่าง', 'one, two\n"three"']]);
});
test('empty cells, final commas and blank records retain their structure', () => {
  assert.deepEqual(parseCsv('a,b,\n,,\n\n'), [['a', 'b', ''], ['', '', ''], ['']]);
  assert.deepEqual(parseCsv('""'), [['']]);
  assert.deepEqual(parseCsv(''), []);
});
test('malformed quoting fails with positions and no private value', () => {
  for (const text of ['a\n"private', 'a\n"private"tail', 'a\npri"vate']) {
    assert.throws(() => parseCsv(text), error => error instanceof Error && /record 2/.test(error.message) && !error.message.includes('private'));
  }
});
test('explicit column mapping stages documented history as nonpayable', () => {
  const staged = stageHistoryCsv(`${header}\n${row}`, mapping);
  assert.equal(staged.length, 1);
  assert.equal(staged[0].record, 2);
  assert.equal(staged[0].value?.needsReview, false);
  assert.equal(staged[0].value?.payable, false);
});
test('row width mismatches are quarantined without shifted field interpretation', () => {
  const staged = stageHistoryCsv(`${header}\n${row},extra\n${row}`, mapping);
  assert.equal(staged[0].value, null);
  assert.deepEqual(staged[0].problems, ['csv_column_count']);
  assert.equal(staged[1].value?.needsReview, false);
});
test('header ambiguity fails before processing records', () => {
  assert.throws(() => stageHistoryCsv('Timestamp,Timestamp', mapping), /duplicate_header/);
  assert.throws(() => stageHistoryCsv('Other', mapping), /missing_mapped_header/);
  assert.throws(() => stageHistoryCsv(header, { ...mapping, duration: 'Time' }), /reused_mapping/);
});
