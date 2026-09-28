import { test } from 'vitest';
import assert from 'node:assert/strict';
import { CsvError, parseCsv, stageHistoryCsv } from './csv.ts';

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
  assert.throws(() => stageHistoryCsv('Timestamp,Timestamp', mapping), /ambiguous_mapped_header/);
  assert.throws(() => stageHistoryCsv('Other', mapping), /missing_mapped_header/);
  assert.throws(() => stageHistoryCsv(header, { ...mapping, duration: 'Time' }), /reused_mapping/);
});


test('unused duplicate and blank headers do not block valid mapped fields', () => {
  const staged = stageHistoryCsv(`${header},Note,Note,,\n${row},a,b,,`, mapping);
  assert.equal(staged[0].value?.needsReview, false);
  assert.equal(staged[0].value?.payable, false);
});
test('zero-based mappings explicitly select repeated source columns', () => {
  const repeated = 'Timestamp,Time,Duration,Attendance,Lessons,Duration';
  const staged = stageHistoryCsv(`${repeated}\n${row},1:00`, { ...mapping, duration: 5 });
  assert.equal(staged[0].value?.durationMinutes, 60);
  assert.throws(() => stageHistoryCsv(repeated, mapping), /ambiguous_mapped_header/);
  for (const duration of [-1, 6, 1.5, NaN]) assert.throws(() => stageHistoryCsv(repeated, { ...mapping, duration }), /invalid_column_index/);
  assert.throws(() => stageHistoryCsv(header, { ...mapping, duration: 1 }), /reused_mapping/);
});

test('bounded parsing counts CSV records and columns, not quoted delimiters', () => {
  const source = '\uFEFFname,note\r\n"Synthetic, name","one\r\ntwo\n""three"""\r\n';
  assert.deepEqual(parseCsv(source, { maxRecords: 2, maxColumns: 2 }),
    [['name', 'note'], ['Synthetic, name', 'one\r\ntwo\n"three"']]);
  assert.deepEqual(parseCsv('a,b,', { maxRecords: 1, maxColumns: 3 }), [['a', 'b', '']]);
});

test('record bound stops before allocating or interpreting an additional malformed record', () => {
  assert.throws(() => parseCsv('header\nallowed\n"PRIVATE unclosed tail', { maxRecords: 2 }), error =>
    error instanceof CsvError && error.code === 'csv_record_limit' && error.record === 3 && error.column === 1
    && !error.message.includes('PRIVATE'));
  assert.throws(() => parseCsv('header\n\n', { maxRecords: 1 }), /csv_record_limit/);
});

test('column bound stops on the first extra cell, including a trailing empty cell', () => {
  for (const source of ['a,b,', 'a,b,PRIVATE,"unclosed tail', `a,b,${','.repeat(100_000)}`])
    assert.throws(() => parseCsv(source, { maxColumns: 2 }), error =>
      error instanceof CsvError && error.code === 'csv_column_limit' && error.column === 3 && !error.message.includes('PRIVATE'));
  assert.throws(() => parseCsv('a,b\n1,2,3', { maxColumns: 2 }), error =>
    error instanceof CsvError && error.record === 2 && error.column === 3);
});

test('limit configuration is validated while omitted limits preserve the existing API', () => {
  for (const limit of [0, -1, 1.5, NaN, Infinity]) {
    assert.throws(() => parseCsv('', { maxRecords: limit }), /csv_invalid_limit/);
    assert.throws(() => parseCsv('', { maxColumns: limit }), /csv_invalid_limit/);
  }
  const source = Array.from({ length: 205 }, () => 'a,b,c').join('\n');
  assert.equal(parseCsv(source).length, 205);
  assert.deepEqual(parseCsv(source), parseCsv(source, {}));
});
