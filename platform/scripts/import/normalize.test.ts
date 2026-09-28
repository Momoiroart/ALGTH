import { test } from 'vitest';
import assert from 'node:assert/strict';
import { CsvError } from './csv.ts';
import {
  createTeachingFeedbackNormalizer, normalizeTeachingFeedbackCsv, normalizeTeachingFeedbackRecord, TEACHING_FEEDBACK_51_MAPPING,
} from './normalize.ts';
import type { TeachingFeedbackMapping } from './normalize.ts';

const mapping = TEACHING_FEEDBACK_51_MAPPING;
const options = { historyRange: { from: '2021-10-14', to: '2026-09-25' } };
const headers = Array.from({ length: 51 }, (_, index) => `Column ${index}`);
for (let slot = 1; slot <= 8; slot++) {
  headers[13 + (slot - 1) * 3] = `Student ${slot}`;
  headers[14 + (slot - 1) * 3] = 'Status';
  headers[15 + (slot - 1) * 3] = 'Comment';
}
headers[39] = ''; headers[40] = '';
function record(changes: Record<number, string> = {}): string[] {
  const row = Array<string>(51).fill('');
  Object.assign(row, {
    4: '25/9/2026, 18:38:28', 5: ' Synthetic Teacher ', 6: 'SYNTHETIC-CLASS',
    7: 'Group', 8: '25/9, 13:30', 9: 'Synthetic Course', 10: '1/1', 11: 'M1L1',
    12: ' Original note\r\nwith line two ', 13: 'Synthetic pupil', 14: 'Present',
    15: ' Original private comment ', 37: 'Thai', 38: '1:30',
    41: 'https://example.invalid/synthetic-attachment', 43: '#REF!', 48: '=UNTRUSTED()',
  }, changes);
  return row;
}
const csvCell = (value: string) => `"${value.replaceAll('"', '""')}"`;
const csv = (rows: string[][], head = headers) => [head, ...rows].map(row => row.map(csvCell).join(',')).join('\r\n');
const one = (row = record()) => normalizeTeachingFeedbackCsv(csv([row]), mapping, options).rows[0];

test('51-column normalization preserves the original text, ordered cells and private free text', () => {
  const source = '\uFEFF' + csv([record({ 15: '  Synthetic, "quoted"\r\ncomment  ' })]) + '\r\n';
  const result = normalizeTeachingFeedbackCsv(source, mapping, options);
  assert.equal(result.sourceText, source);
  assert.deepEqual(result.headers, headers);
  assert.deepEqual(result.rows[0].rawCells, record({ 15: '  Synthetic, "quoted"\r\ncomment  ' }));
  assert.equal(result.rows[0].value?.source.teacher, ' Synthetic Teacher ');
  assert.equal(result.rows[0].value?.source.note, ' Original note\r\nwith line two ');
  assert.equal(result.rows[0].value?.source.attachment, 'https://example.invalid/synthetic-attachment');
  assert.equal(result.rows[0].value?.students[0].comment, '  Synthetic, "quoted"\r\ncomment  ');
  assert.equal(result.rows[0].rawCells[48], '=UNTRUSTED()');
  assert.deepEqual(result.rows[0].problems, []);
});

test('all eight student slots remain ordered, separate and unchanged even with repeated nicknames', () => {
  const row = record({ 10: '8/8' });
  for (let slot = 1; slot <= 8; slot++) {
    row[13 + (slot - 1) * 3] = ' Same synthetic nickname ';
    row[14 + (slot - 1) * 3] = slot % 2 ? 'Present' : 'Unknown legacy status';
    row[15 + (slot - 1) * 3] = ` Synthetic comment ${slot} `;
  }
  const value = one(row).value!;
  assert.equal(value.students.length, 8);
  assert.deepEqual(value.students.map(student => student.slot), [1, 2, 3, 4, 5, 6, 7, 8]);
  assert.equal(value.students[7].comment, ' Synthetic comment 8 ');
  assert.equal(value.students[1].status, 'Unknown legacy status');
  assert.ok(value.students.every(student => student.name === ' Same synthetic nickname ' && !('id' in student)));
  assert.equal(value.payable, false);
  assert.equal(value.status, 'imported');
  assert.ok(!('teacherId' in value) && !('classId' in value) && !('courseId' in value));
});

test('empty slots are omitted without removing whitespace from raw cells', () => {
  const result = one(record({ 16: ' ', 17: '\t', 18: '\n' }));
  assert.equal(result.value?.students.length, 1);
  assert.deepEqual(result.rawCells.slice(16, 19), [' ', '\t', '\n']);
});

test('orphan status and comment slots are retained and flagged independently', () => {
  const result = one(record({ 16: ' ', 17: 'Present', 34: '', 36: 'Synthetic orphan comment' }));
  assert.deepEqual(result.value?.students.map(student => student.slot), [1, 2, 8]);
  assert.ok(result.problems.includes('student_2_orphan_details'));
  assert.ok(result.problems.includes('student_8_orphan_details'));
  assert.equal(result.value?.students[2].comment, 'Synthetic orphan comment');
});

test('oversized comments are preserved and measured with PostgreSQL character semantics', () => {
  const result = one(record({ 15: 'a'.repeat(1918), 16: 'Synthetic two', 18: '😀'.repeat(1000) }));
  assert.equal(result.value?.students[0].comment.length, 1918);
  assert.ok(result.problems.includes('student_1_comment_too_long'));
  assert.ok(!result.problems.includes('student_2_comment_too_long'));
  assert.ok(one(record({ 15: '😀'.repeat(1001) })).problems.includes('student_1_comment_too_long'));
});

test('eight hours passes while longer recognized durations remain reviewable and nonpayable', () => {
  assert.ok(!one(record({ 38: '8:00' })).problems.includes('duration_exceeds_session_limit'));
  for (const text of ['8:01', '24:00']) {
    const result = one(record({ 38: text }));
    assert.ok(result.problems.includes('duration_exceeds_session_limit'));
    assert.equal(result.value?.source.duration, text);
    assert.equal(result.value?.payable, false);
  }
  assert.ok(one(record({ 38: '1.5' })).problems.includes('duration_unrecognized'));
});

test('log notes respect the 4000-character boundary without truncating original Unicode text', () => {
  assert.ok(!one(record({ 12: '😀'.repeat(4000) })).problems.includes('note_too_long'));
  const original = 'ก'.repeat(4001);
  const result = one(record({ 12: original }));
  assert.ok(result.problems.includes('note_too_long'));
  assert.equal(result.value?.source.note, original);
  assert.equal(result.rawCells[12], original);
  assert.equal(result.value?.needsReview, true);
});

test('attendance above the log count limit remains exact and needs review', () => {
  assert.ok(!one(record({ 10: '200/200' })).problems.includes('attendance_exceeds_log_limit'));
  for (const input of ['200/201', '201/201']) {
    const result = one(record({ 10: input }));
    assert.ok(result.problems.includes('attendance_exceeds_log_limit'));
    assert.equal(result.value?.source.attendance, input);
    assert.equal(result.value?.attendance?.total, 201);
    assert.equal(result.value?.payable, false);
  }
});

test('lesson cardinality applies after legacy-token deduplication while preserving the source', () => {
  const twenty = Array.from({ length: 20 }, (_, index) => `M1L${index + 1}`).join('+');
  assert.ok(!one(record({ 11: twenty })).problems.includes('lessons_exceed_log_limit'));
  assert.ok(!one(record({ 11: `${twenty}+M1L1` })).problems.includes('lessons_exceed_log_limit'));
  const source = `${twenty}+M1L21`, result = one(record({ 11: source }));
  assert.ok(result.problems.includes('lessons_exceed_log_limit'));
  assert.equal(result.value?.lessons?.length, 21);
  assert.equal(result.value?.source.lessons, source);
});

test('syntactically recognized lesson references still respect the existing 80-character log limit', () => {
  const boundary = `M${'1'.repeat(77)}L1`, tooLong = `M${'1'.repeat(78)}L1`;
  assert.equal(boundary.length, 80);
  assert.ok(!one(record({ 11: boundary })).problems.includes('lesson_reference_too_long'));
  const result = one(record({ 11: tooLong }));
  assert.ok(result.problems.includes('lesson_reference_too_long'));
  assert.deepEqual(result.value?.lessons, [tooLong]);
  assert.equal(result.value?.source.lessons, tooLong);
});

test('explicit history bounds apply to both submission and session without discarding parsed dates', () => {
  const result = one(record({ 4: '1/1/2000, 00:00', 8: '1/1/2000, 00:00' }));
  assert.ok(result.problems.includes('submitted_at_outside_history'));
  assert.ok(result.problems.includes('starts_at_outside_history'));
  assert.equal(result.value?.submittedAt, '1999-12-31T17:00:00.000Z');
  const expanded = normalizeTeachingFeedbackCsv(csv([record({ 4: '1/1/2000, 00:00', 8: '1/1/2000, 00:00' })]), mapping,
    { historyRange: { from: '2000-01-01', to: '2026-09-25' } });
  assert.deepEqual(expanded.rows[0].problems, []);
});

test('history bounds include whole Bangkok boundary days rather than UTC dates', () => {
  for (const value of ['14/10/2021, 00:00:00', '25/9/2026, 23:59:59'])
    assert.deepEqual(one(record({ 4: value, 8: value })).problems, []);
  assert.ok(one(record({ 4: '26/9/2026, 00:00', 8: '26/9/2026, 00:00' })).problems.includes('starts_at_outside_history'));
});

test('missing required source labels are separate review codes, never inferred from class names', () => {
  const result = one(record({ 5: ' ', 6: '\t', 7: '', 9: '\n' }));
  for (const code of ['teacher_missing', 'class_name_missing', 'class_type_missing', 'course_missing'])
    assert.ok(result.problems.includes(code));
  assert.equal(result.value?.source.teacher, ' ');
});

test('column names map uniquely and numeric indexes disambiguate the repeated student headers', () => {
  const byName = { ...mapping, teacher: 'Column 5', student1Name: 'Student 1' };
  const result = normalizeTeachingFeedbackCsv(csv([record()]), byName, options);
  assert.equal(result.resolvedMapping.teacher, 5);
  assert.equal(result.resolvedMapping.student1Name, 13);
  assert.equal(result.rows[0].value?.source.teacher, ' Synthetic Teacher ');
  assert.throws(() => normalizeTeachingFeedbackCsv(csv([record()]), { ...mapping, student1Status: 'Status' }, options), /csv_ambiguous_mapped_header/);
});

test('missing, reused and invalid mappings abort without echoing source values', () => {
  const input = csv([record()]);
  for (const value of [-1, 51, 1.5, NaN, Infinity])
    assert.throws(() => normalizeTeachingFeedbackCsv(input, { ...mapping, teacher: value }, options), /csv_invalid_column_index/);
  assert.throws(() => normalizeTeachingFeedbackCsv(input, { ...mapping, teacher: 6 }, options), /csv_reused_mapping/);
  assert.throws(() => normalizeTeachingFeedbackCsv(input, { ...mapping, teacher: 'PRIVATE SYNTHETIC LABEL' }, options), error =>
    error instanceof CsvError && error.message.includes('csv_missing_mapped_header') && !error.message.includes('PRIVATE'));
  const incomplete = { ...mapping }; delete (incomplete as Partial<TeachingFeedbackMapping>).teacher;
  assert.throws(() => normalizeTeachingFeedbackCsv(input, incomplete, options), /csv_missing_mapped_header/);
});

test('short and wide records are quarantined exactly rather than shifted or dropped', () => {
  const short = record().slice(0, 50), wide = [...record(), 'Synthetic extra cell'];
  const result = normalizeTeachingFeedbackCsv(csv([short, wide, record()]), mapping, options);
  assert.deepEqual(result.rows.map(row => row.record), [2, 3, 4]);
  assert.deepEqual(result.rows[0], { record: 2, rawCells: short, value: null, problems: ['csv_column_count'] });
  assert.deepEqual(result.rows[1], { record: 3, rawCells: wide, value: null, problems: ['csv_column_count'] });
  assert.equal(result.rows[2].value?.needsReview, false);
});

test('quoted multiline cells do not shift CSV record numbering', () => {
  const result = normalizeTeachingFeedbackCsv(csv([record({ 15: 'one\ntwo\nthree' }), record()]), mapping, options);
  assert.deepEqual(result.rows.map(row => row.record), [2, 3]);
  assert.equal(result.rows[0].value?.students[0].comment, 'one\ntwo\nthree');
});

test('problem codes are unique and contain no private source labels or comments', () => {
  const result = one(record({ 4: 'PRIVATE DATE', 8: 'PRIVATE TIME', 38: 'PRIVATE DURATION', 10: 'PRIVATE COUNT',
    11: 'PRIVATE LESSON', 13: '', 15: 'PRIVATE COMMENT'.repeat(100) }));
  assert.equal(new Set(result.problems).size, result.problems.length);
  assert.ok(!JSON.stringify(result.problems).includes('PRIVATE'));
  assert.deepEqual(result.value?.problems, result.problems);
  assert.equal(result.value?.needsReview, true);
  assert.equal(result.value?.payable, false);
});

test('record helper re-evaluates a correction without mutating the original source snapshot', () => {
  const original = record({ 38: '1.5' });
  const before = normalizeTeachingFeedbackRecord({ headers, rawCells: original, record: 42 }, mapping, options);
  const corrected = [...original]; corrected[38] = '1:30';
  const after = normalizeTeachingFeedbackRecord({ headers, rawCells: corrected, record: 42 }, mapping, options);
  assert.ok(before.problems.includes('duration_unrecognized'));
  assert.deepEqual(after.problems, []);
  assert.equal(original[38], '1.5');
  assert.equal(before.rawCells[38], '1.5');
  corrected[38] = 'changed after normalization';
  assert.equal(after.rawCells[38], '1:30');
  assert.equal(after.record, 42);
});

test('record helper validates mapping, shape and original record number', () => {
  assert.equal(normalizeTeachingFeedbackRecord({ headers, rawCells: [], record: 2 }, mapping, options).value, null);
  for (const value of [0, 1, -2, 2.5, NaN, Infinity])
    assert.throws(() => normalizeTeachingFeedbackRecord({ headers, rawCells: record(), record: value }, mapping, options), /csv_invalid_record_number/);
  assert.throws(() => normalizeTeachingFeedbackRecord({ headers: [], rawCells: [], record: 2 }, mapping, options), /csv_missing_header/);
});

test('date-range configuration must be explicit, valid and ordered', () => {
  for (const range of [
    { from: '2026-02-30', to: '2026-09-25' }, { from: '2026-09-26', to: '2026-09-25' },
    { from: '21-10-14', to: '2026-09-25' }, { from: '2021-10-14', to: 'PRIVATE DATE' },
  ]) assert.throws(() => normalizeTeachingFeedbackCsv(csv([record()]), mapping, { historyRange: range }), /^RangeError: history_range_invalid$/);
  assert.throws(() => normalizeTeachingFeedbackCsv(csv([record()]), mapping, undefined as never), /history_range_invalid/);
});

test('empty file is refused and a header-only file preserves its source with zero records', () => {
  assert.throws(() => normalizeTeachingFeedbackCsv('', mapping, options), /csv_missing_header/);
  const source = csv([]);
  const result = normalizeTeachingFeedbackCsv(source, mapping, options);
  assert.equal(result.sourceText, source);
  assert.deepEqual(result.rows, []);
});

test('normalization forwards parser bounds before constructing its full proposal graph', () => {
  const source = csv([record(), record()]);
  assert.throws(() => normalizeTeachingFeedbackCsv(source, mapping,
    { ...options, csvLimits: { maxRecords: 2, maxColumns: 51 } }), /csv_record_limit/);
  assert.throws(() => normalizeTeachingFeedbackCsv(source, mapping,
    { ...options, csvLimits: { maxRecords: 3, maxColumns: 50 } }), /csv_column_limit/);
  assert.equal(normalizeTeachingFeedbackCsv(source, mapping,
    { ...options, csvLimits: { maxRecords: 3, maxColumns: 51 } }).rows.length, 2);
});

test('factory produces the same proposals page-by-page without retaining or sharing record arrays', () => {
  const raw = [record(), record({ 13: '', 15: 'Synthetic orphan' }), record({ 10: '201/201' })];
  const factory = createTeachingFeedbackNormalizer(headers, mapping, options);
  const rows = raw.map((cells, index) => factory.normalize(cells, index + 2));
  assert.deepEqual(rows, normalizeTeachingFeedbackCsv(csv(raw), mapping, options).rows);
  assert.equal(factory.resolvedMapping.student8Comment, 36);
  rows[0].rawCells[13] = 'Edited synthetic preview';
  assert.equal(raw[0][13], 'Synthetic pupil');
  assert.equal(factory.normalize(raw[0], 2).value?.students[0].name, 'Synthetic pupil');
});

test('factory captures its header, mapping and range so later caller changes cannot mix a batch', () => {
  const changedHeaders = [...headers], changedMapping = { ...mapping }, changedRange = { ...options.historyRange };
  const factory = createTeachingFeedbackNormalizer(changedHeaders, changedMapping, { historyRange: changedRange });
  changedHeaders.length = 0; changedMapping.teacher = 6; changedRange.to = '2021-10-14';
  const result = factory.normalize(record(), 2);
  assert.equal(result.value?.source.teacher, ' Synthetic Teacher ');
  assert.deepEqual(result.problems, []);
  assert.ok(Object.isFrozen(factory.resolvedMapping));
  assert.throws(() => factory.normalize(record(), 1), /csv_invalid_record_number/);
});
