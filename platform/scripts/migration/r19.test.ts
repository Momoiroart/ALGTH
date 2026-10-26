import { mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, describe, expect, it } from 'vitest';
import fixture from '../../tests/review/fixtures/r19-preparation.json' with { type: 'json' };
import { LAYOUT } from './layout.ts';
import { isSafeLine } from './output.ts';
import { candidateRecords, compareR19, R19_HEADERS, r19Command, readRules, readTeacherMap, referenceRecords, thbCents, type R19Input } from './r19.ts';

const temp = mkdtempSync(join(tmpdir(), 'migration-test-'));
afterAll(() => rmSync(temp, { recursive: true, force: true }));

describe('R19 comparison contract (tests/review/fixtures/r19-preparation.json)', () => {
  for (const { id, input, expected } of fixture.cases) it(id, () => {
    const { exampleToleranceCents, ...rest } = input as typeof input & { exampleToleranceCents: number };
    const result = compareR19({ ...rest, toleranceCents: exampleToleranceCents } as unknown as R19Input);
    expect(Object.fromEntries(Object.keys(expected).map(key => [key, result[key as keyof typeof result]]))).toEqual(expected);
  });
});

// Synthetic Teaching Feedback rows: 4 sent, 5 teacher, 6 class, 7 class type, 8 session time, 9 course, 10 attendance,
// 37 language, 38 duration. Every other cell is filler.
const ROW = { 4: '26/9/2026 20:00:00', 5: 'Synthetic Teacher A', 6: 'SY01 Synthetic class', 7: 'Regular', 8: '26/9/2026 10:00:00', 9: 'Synthetic Python', 10: '3/3', 37: 'English', 38: '1:30' };
const feedback = (rows: Record<number, string>[]) => {
  const { width, headers } = LAYOUT.feedback;
  return [Array.from({ length: width }, (_, index) => headers[index] ?? `Synthetic column ${index}`),
    ...rows.map(values => Array.from({ length: width }, (_, index) => values[index] ?? ''))];
};
const MAP = [[...R19_HEADERS.teacherMap], ['reference', 'Synthetic Old A', 'T01'], ['feedback', 'Synthetic Teacher A', 'T01']];
const RULES = [[...R19_HEADERS.rules], ['course', 'Synthetic Python', 'python-start', 'yes'], ['class_type', 'Regular', 'regular', 'yes'],
  ['class_type', 'IL', 'IL', 'yes'], ['language', 'English', 'english', 'yes'], ['language', 'Thai', 'thai', 'no']];
const SEPT = { basis: 'month', start: '2026-09-01', end: '2026-09-30' } as const;
const candidates = (rows: Record<number, string>[], rules = RULES) =>
  candidateRecords(feedback(rows), readTeacherMap(MAP), readRules(rules), SEPT, '2026-10-24');
// T01's reference row, so the adapter tests below see only the blockers they are about.
const T01_REFERENCE = referenceRecords([[...R19_HEADERS.reference], ['Synthetic Old A', '2026-09-01', '2026-09-30', '1']], readTeacherMap(MAP));
const compareSept = (records: R19Input['records']) => compareR19({ periodBasis: 'month', periodStart: SEPT.start, periodEnd: SEPT.end, toleranceCents: 0, records });

describe('R19 Owner files', () => {
  it('reads baht as integer cents without floating point', () => {
    expect([thbCents('1,250.5'), thbCents('800'), thbCents(' 0.05 '), thbCents('1,000,000.10')]).toEqual([125050, 80000, 5, 100000010]);
    for (const bad of ['1.234', '12,34', '-5', '', '1e3', '.5']) expect(thbCents(bad)).toBeNull();
  });
  it('refuses a changed header, a bad cell and a repeated label with positions only', () => {
    expect(() => readTeacherMap([['source', 'label', 'code']])).toThrow(expect.objectContaining({ code: 'layout_mismatch', row: 1, column: 3 }));
    expect(() => readTeacherMap([...MAP, ['sheet', 'x', 'T02']])).toThrow(expect.objectContaining({ code: 'r19_input_invalid', row: 4, column: 1 }));
    expect(() => readTeacherMap([...MAP, ['feedback', 'x', 'bad code']])).toThrow(expect.objectContaining({ code: 'r19_input_invalid', row: 4, column: 3 }));
    expect(() => readTeacherMap([...MAP, ['feedback', ' Synthetic Teacher A ', 'T02']])).toThrow(expect.objectContaining({ code: 'r19_map_duplicate', row: 4 }));
    expect(() => readRules([...RULES, ['course', 'Other', 'python-start+not-a-course', 'yes']])).toThrow(expect.objectContaining({ code: 'r19_input_invalid', row: 7, column: 3 }));
    expect(() => readRules([...RULES, ['class_type', 'Other', 'regular+ta+ta', 'yes']])).toThrow(expect.objectContaining({ code: 'r19_input_invalid', row: 7, column: 3 }));
    expect(() => readRules([...RULES, ['language', 'Other', 'english', 'maybe']])).toThrow(expect.objectContaining({ code: 'r19_input_invalid', row: 7, column: 4 }));
    expect(() => readRules([...RULES, ['language', 'English', 'thai', 'yes']])).toThrow(expect.objectContaining({ code: 'r19_rule_duplicate', row: 7 }));
    expect(() => referenceRecords([[...R19_HEADERS.reference], ['Synthetic Old A', '2026-09-31', '2026-09-30', '1']], readTeacherMap(MAP)))
      .toThrow(expect.objectContaining({ code: 'r19_input_invalid', row: 2, column: 2 }));
  });
  it('makes an unpriced reference amount null, never zero', () => {
    const [row] = referenceRecords([[...R19_HEADERS.reference], ['Synthetic Old A', '2026-09-01', '2026-09-30', 'n/a']], readTeacherMap(MAP));
    expect(row).toMatchObject({ referenceCents: null, platformTeacherKey: 'T01', side: 'reference', at: { file: 'reference', row: 2 } });
  });
});

describe('R19 Teaching Feedback adapter', () => {
  it('prices a taught session with packages/pay: 600 + 3-present bonus 100 + English 100 for 90 minutes', () => {
    const { candidates: [row], outOfWindow } = candidates([ROW]);
    expect(outOfWindow).toBe(0);
    expect(row).toMatchObject({ platformTeacherKey: 'T01', calculatedCents: 80000, payable: true, confirmedRules: true, teachingAt: '2026-09-26T03:00:00.000Z' });
  });
  it('needs no course rule for a flat-rate IL session', () => {
    expect(candidates([{ ...ROW, 7: 'IL', 9: 'Unmapped course', 38: '1:00' }]).candidates[0]).toMatchObject({ calculatedCents: 30000 + 20000, payable: true });
  });
  it('keeps unmapped and unconfirmed rules as separate blockers', () => {
    const rows = candidates([{ ...ROW, 9: 'Unmapped course' }, { ...ROW, 8: '27/9/2026 10:00:00', 37: 'Thai' }]).candidates;
    expect(rows.map(row => [row.calculatedCents, row.confirmedRules])).toEqual([[null, true], [70000, false]]);
    const result = compareSept([...T01_REFERENCE, ...rows]);
    expect(result).toMatchObject({ codes: ['amount-unavailable', 'rule-unconfirmed'], calculatedCents: null, comparedTeachers: 0 });
    expect(result.problems).toEqual([{ at: { file: 'feedback', row: 2 }, code: 'amount-unavailable' }, { at: { file: 'feedback', row: 3 }, code: 'rule-unconfirmed' }]);
  });
  it('counts a resent form as a duplicate and sessions outside the period as out of window', () => {
    const { candidates: rows, outOfWindow } = candidates([ROW, { ...ROW, 4: '27/9/2026 08:00:00' }, { ...ROW, 8: '1/10/2026 10:00:00' }, { ...ROW, 8: '31/8/2026 10:00:00' }]);
    expect([rows.length, outOfWindow]).toEqual([2, 2]);
    expect(compareSept([...T01_REFERENCE, ...rows]).codes).toEqual(['duplicate-record']);
  });
  it('blocks an unreadable session time sent in the period or its late-form margin, and skips one sent long after', () => {
    const { candidates: rows, outOfWindow } = candidates([{ ...ROW, 8: 'not a time' }, { ...ROW, 4: '30/10/2026 08:00:00', 8: 'not a time' }, { ...ROW, 4: '1/12/2026 08:00:00', 8: 'not a time' }]);
    expect([rows.length, outOfWindow]).toEqual([2, 1]);
    const result = compareSept([...T01_REFERENCE, ...rows]);
    expect(rows.map(row => [row.platformTeacherKey, row.calculatedCents, row.teachingAt])).toEqual([['T01', null, null], ['T01', null, null]]);
    expect(result).toMatchObject({ codes: ['amount-unavailable', 'teaching-date-unreadable'], unreadableDateRecords: 2, unpricedRecords: 2 });
  });
  it('blocks a mapped teacher with sessions but no reference row, instead of a reference of 0', () => {
    const result = compareSept(candidates([ROW]).candidates);
    expect(result).toMatchObject({ codes: ['reference-missing'], missingReferenceRecords: 1, referenceCents: null, comparedTeachers: 0, teachers: [] });
    expect(result.problems).toEqual([{ at: { file: 'feedback', row: 2 }, code: 'reference-missing' }]);
  });
  it('makes a second reference row for the same teacher code and period a duplicate, even under another label', () => {
    const map = readTeacherMap([...MAP, ['reference', 'Synthetic Old A2', 'T01']]);
    const rows = referenceRecords([[...R19_HEADERS.reference], ['Synthetic Old A', '2026-09-01', '2026-09-30', '600'], ['Synthetic Old A2', '2026-09-01', '2026-09-30', '600']], map);
    const result = compareSept([...rows, ...candidates([ROW, { ...ROW, 8: '27/9/2026 10:00:00' }]).candidates]);
    expect(result).toMatchObject({ codes: ['duplicate-record'], duplicateRecords: 1, referenceCents: null, casePass: false });
    expect(result.problems).toEqual([{ at: { file: 'reference', row: 3 }, code: 'duplicate-record' }]);
  });
});

describe('r19 command (synthetic files in a temp folder)', () => {
  const csv = (name: string, rows: string[][]) => {
    const path = join(temp, name);
    writeFileSync(path, rows.map(row => row.map(value => `"${value.replaceAll('"', '""')}"`).join(',')).join('\r\n') + '\r\n');
    return path;
  };
  const now = new Date('2026-10-24T05:00:00.000Z');
  const run = async (reference: string[][], extra: string[] = []) => {
    const root = mkdtempSync(join(temp, 'out-'));
    const lines: string[] = [];
    await r19Command({ out: line => lines.push(line) }, ['--feedback', csv('feedback.csv', feedback([ROW, { ...ROW, 8: '27/9/2026 10:00:00', 38: '0:45' }])),
      '--reference', csv('reference.csv', [[...R19_HEADERS.reference], ...reference]), '--teacher-map', csv('map.csv', MAP), '--rules', csv('rules.csv', RULES),
      '--root', root, '--basis', 'month', '--from', '2026-09-01', '--to', '2026-09-30', ...extra], undefined, now);
    const [run] = readdirSync(join(root, 'migration'));
    const read = (name: string) => readFileSync(join(root, 'migration', run, name), 'utf8');
    return { lines, read };
  };

  it('matches per teacher, prints counts only and writes cents to the run folder', async () => {
    const { lines, read } = await run([['Synthetic Old A', '2026-09-01', '2026-09-30', '1,200']]);
    expect(lines.every(isSafeLine)).toBe(true);
    expect(lines).toEqual(expect.arrayContaining(['files 4', 'r19.candidates 2', 'r19.payable 2', 'r19.blocked 0', 'r19.teachers.compared <5',
      'r19.teachers.matched <5', 'r19.teachers.mismatched 0', 'r19.case_pass 1', 'r19.ready_for_official_pay 0']));
    expect(lines.join('\n')).not.toMatch(/1200|120000/);
    expect(read('teachers.csv')).toBe('teacher,reference_cents,calculated_cents,difference_cents,result\r\nT01,120000,120000,0,matched\r\n');
    expect(JSON.parse(read('manifest.json'))).toMatchObject({ command: 'r19', basis: 'month', codes: ['matched'], case_pass: true, ready_for_official_pay: false });
  });
  it('reports a mismatch, a reference for another period and an unmapped reference label as blockers or codes', async () => {
    expect((await run([['Synthetic Old A', '2026-09-01', '2026-09-30', '1,199.99']])).lines).toEqual(expect.arrayContaining(['r19.teachers.mismatched <5', 'r19.case_pass 0']));
    const mixed = await run([['Synthetic Old A', '2026-09-01', '2026-09-15', '1,200'], ['Synthetic Old B', '2026-09-01', '2026-09-30', '0']]);
    expect(mixed.lines).toEqual(expect.arrayContaining(['r19.period_mismatch 1', 'r19.teacher_map_missing 1', 'r19.blocked 1', 'r19.teachers.compared 0']));
    expect(mixed.read('teachers.csv')).toBe('teacher,reference_cents,calculated_cents,difference_cents,result\r\n');
    expect(mixed.read('problems.csv')).toBe('file,row,code\r\nreference,2,period-mismatch\r\nreference,3,teacher-map-missing\r\n');
  });
  it('refuses a period that is not a whole month or pay period, or has not ended', async () => {
    for (const extra of [['--from', '2026-09-02'], ['--to', '2026-09-29'], ['--basis', 'half-month'], ['--to', '2026-10-31', '--from', '2026-10-01'], ['--tolerance-cents', '-1']]) {
      const args = ['--feedback', 'f', '--reference', 'r', '--teacher-map', 'm', '--rules', 'x', '--root', temp, '--basis', 'month', '--from', '2026-09-01', '--to', '2026-09-30'];
      for (let index = 0; index < extra.length; index += 2) args.splice(args.indexOf(extra[index]) + 1, 1, extra[index + 1]);
      if (!args.includes(extra[0])) args.push(...extra);
      await expect(r19Command({ out() {} }, args, undefined, now)).rejects.toMatchObject({ code: 'usage' });
    }
  });
});
