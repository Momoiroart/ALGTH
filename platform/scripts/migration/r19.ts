// R19 (runbook docs/runbooks/r19-acceptance-preparation.md section 2): per-teacher comparison of historical reference
// totals with Teaching Feedback sessions priced by packages/pay. In memory only: no database, no payable record, and
// readyForOfficialPay is always false. The command prints counts only; amounts go to the private run folder.
import { writeFile } from 'node:fs/promises';
import { basename, join } from 'node:path';
import { bangkokToday, computeSessionPay, COURSE_RATES, payPeriodFor, type CourseLevel, type SessionKind } from '../../packages/pay/src/index.ts';
import { createTeachingFeedbackNormalizer, TEACHING_FEEDBACK_51_MAPPING } from '../import/normalize.ts';
import { date, readExport } from './commands.ts';
import { MigrationError } from './errors.ts';
import { checkOutputRoot, openRunFolder, PLACES, type Places } from './files.ts';
import type { Io } from './handler.ts';
import { checkLayout } from './layout.ts';
import { options } from './options.ts';
import { Counts } from './output.ts';
import { addDays } from './parse.ts';

export type R19Code = 'matched' | 'teacher-amount-mismatch' | 'net-zero-not-a-pass' | 'teacher-map-missing' | 'duplicate-record'
  | 'reference-missing' | 'amount-unavailable' | 'rule-unconfirmed' | 'period-mismatch' | 'teaching-date-unreadable' | 'r18-positive-nonpayable-excluded';
export type R19Record = {
  rowKey: string;
  /** A 'reference' row has only a reference amount and a 'candidate' row only a calculated one; the fixture's rows have both. */
  side?: 'reference' | 'candidate';
  /** Where the row came from, for the private problems file (positions only). */
  at?: { file: 'reference' | 'feedback'; row: number };
  referenceTeacherKey: string | null;
  platformTeacherKey: string | null;
  referenceCents: number | null;
  calculatedCents: number | null;
  storedCents: number | null;
  payable: boolean;
  confirmedRules: boolean;
  teachingAt: string | null;
  comparisonPeriodStart: string;
  comparisonPeriodEnd: string;
};
export type R19Input = {
  periodBasis: 'month' | 'half-month' | 'snapshot-export';
  periodStart: string;
  periodEnd: string;
  toleranceCents: number;
  records: readonly R19Record[];
};
export type R19Teacher = { teacher: string; referenceCents: number; calculatedCents: number; differenceCents: number; matched: boolean };

// Blockers, in the order their codes print. Any one makes every total null and every teacher count 0 (section 2).
const BLOCKERS = [
  ['unmappedRecords', 'teacher-map-missing'], ['duplicateRecords', 'duplicate-record'], ['missingReferenceRecords', 'reference-missing'], ['unpricedRecords', 'amount-unavailable'],
  ['unconfirmedRuleRecords', 'rule-unconfirmed'], ['periodMismatchRecords', 'period-mismatch'], ['unreadableDateRecords', 'teaching-date-unreadable'],
] as const;
type Blocker = typeof BLOCKERS[number][0];

/** An instant as its Asia/Bangkok (UTC+7) calendar date; null when it cannot be read. */
const bangkokDate = (at: string | null) => {
  const ms = at === null ? NaN : Date.parse(at);
  return Number.isFinite(ms) ? new Date(ms + 7 * 3600_000).toISOString().slice(0, 10) : null;
};

/**
 * The comparison contract of runbook section 2, as the eight fictional cases in tests/review/fixtures/r19-preparation.json
 * pin it: exact teacher keys, one explicit period, Bangkok teaching dates, integer cents, unpriced and unconfirmed as
 * separate blockers, per-teacher results (a net zero is not a pass), and R18 snapshots kept apart.
 */
export function compareR19(input: R19Input) {
  const { records, periodStart: start, periodEnd: end } = input;
  const counts: Record<Blocker, number> = { unmappedRecords: 0, duplicateRecords: 0, missingReferenceRecords: 0, unpricedRecords: 0, unconfirmedRuleRecords: 0, periodMismatchRecords: 0, unreadableDateRecords: 0 };
  const problems: { at: NonNullable<R19Record['at']>; code: R19Code }[] = [];
  const flag = (record: R19Record, key: Blocker) => {
    counts[key]++;
    if (record.at) problems.push({ at: record.at, code: BLOCKERS.find(([name]) => name === key)![1] });
  };
  const payableRecords = records.filter(record => record.payable).length;
  const bangkokTeachingDates = [...new Set(records.flatMap(record => bangkokDate(record.teachingAt) ?? []))].sort();
  const result = {
    codes: [] as R19Code[], comparedTeachers: 0, matchedTeachers: 0, mismatchedTeachers: 0, ...counts,
    payableRecords, nonpayableRecords: records.length - payableRecords,
    referenceCents: null as number | null, calculatedCents: null as number | null, differenceCents: null as number | null,
    snapshotPayableCents: null as number | null, casePass: false, readyForOfficialPay: false as const,
    bangkokTeachingDates, canonicalPayPeriod: bangkokTeachingDates.length === 1 ? payPeriodFor(bangkokTeachingDates[0]) : null,
    teachers: [] as R19Teacher[], problems,
  };
  if (input.periodBasis === 'snapshot-export') {
    // R18 uses stored approved amounts and eligibility only; a positive nonpayable snapshot adds nothing.
    for (const record of records) if (record.payable && record.storedCents === null) flag(record, 'unpricedRecords');
    if (counts.unpricedRecords) return { ...result, ...counts, codes: ['amount-unavailable'] as R19Code[] };
    const snapshotPayableCents = records.reduce((sum, record) => record.payable ? sum + record.storedCents! : sum, 0);
    const excluded = records.some(record => !record.payable && (record.storedCents ?? 0) > 0);
    return { ...result, codes: excluded ? ['r18-positive-nonpayable-excluded'] as R19Code[] : [], snapshotPayableCents };
  }
  const seen = new Set<string>(), totals = new Map<string, { reference: number; calculated: number }>();
  const referenced = new Set<string>(), candidateOnly: R19Record[] = [];
  for (const record of records) {
    // The second and later occurrences of a row key are duplicates; they are counted, never paid or dropped quietly.
    if (seen.has(record.rowKey)) { flag(record, 'duplicateRecords'); continue; }
    seen.add(record.rowKey);
    const reference = record.side !== 'candidate', candidate = record.side !== 'reference';
    const teacher = record.platformTeacherKey;
    if (teacher === null || (reference && record.referenceTeacherKey === null)) flag(record, 'unmappedRecords');
    if ((reference && record.referenceCents === null) || (candidate && record.calculatedCents === null)) flag(record, 'unpricedRecords');
    if (candidate && !record.confirmedRules) flag(record, 'unconfirmedRuleRecords');
    const day = candidate ? bangkokDate(record.teachingAt) : null;
    if (candidate && day === null) flag(record, 'unreadableDateRecords');
    if (record.comparisonPeriodStart !== start || record.comparisonPeriodEnd !== end || (day !== null && (day < start || day > end))) flag(record, 'periodMismatchRecords');
    if (teacher === null) continue;
    if (reference) referenced.add(teacher); else candidateOnly.push(record);
    const sum = totals.get(teacher) ?? { reference: 0, calculated: 0 };
    if (reference) sum.reference += record.referenceCents ?? 0;
    if (candidate && record.payable) sum.calculated += record.calculatedCents ?? 0;
    totals.set(teacher, sum);
  }
  // A mapped teacher with sessions but no reference row has no reference total: that blocks, it is never 0 (section 2).
  for (const record of candidateOnly) if (!referenced.has(record.platformTeacherKey!)) flag(record, 'missingReferenceRecords');
  const blocked = BLOCKERS.filter(([key]) => counts[key] > 0).map(([, code]) => code);
  if (blocked.length) return { ...result, ...counts, codes: blocked };
  const teachers = [...totals].sort(([a], [b]) => a < b ? -1 : a > b ? 1 : 0).map(([teacher, sum]) => {
    const differenceCents = sum.calculated - sum.reference;
    return { teacher, referenceCents: sum.reference, calculatedCents: sum.calculated, differenceCents, matched: Math.abs(differenceCents) <= input.toleranceCents };
  });
  const referenceCents = teachers.reduce((sum, row) => sum + row.referenceCents, 0);
  const calculatedCents = teachers.reduce((sum, row) => sum + row.calculatedCents, 0);
  const differenceCents = calculatedCents - referenceCents;
  const mismatchedTeachers = teachers.filter(row => !row.matched).length;
  const codes: R19Code[] = mismatchedTeachers
    ? ['teacher-amount-mismatch', ...(Math.abs(differenceCents) <= input.toleranceCents ? ['net-zero-not-a-pass' as const] : [])]
    : teachers.length ? ['matched'] : [];
  return {
    ...result, codes, comparedTeachers: teachers.length, matchedTeachers: teachers.length - mismatchedTeachers, mismatchedTeachers,
    referenceCents, calculatedCents, differenceCents, casePass: teachers.length > 0 && mismatchedTeachers === 0, teachers,
  };
}

// Owner-made private files (blank templates in templates/). Labels match exactly after Unicode NFC and trimming:
// never fuzzy names, similar emails or row order (section 2). Teacher codes are the Owner's own short codes.
export const R19_HEADERS = {
  reference: ['teacher', 'period_start', 'period_end', 'amount_thb'],
  teacherMap: ['source', 'label', 'teacher'],
  rules: ['field', 'label', 'value', 'confirmed'],
} as const;
const TEACHER = /^[A-Za-z0-9][A-Za-z0-9_-]{0,31}$/;
const THB = /^(?:\d{1,7}|\d{1,3}(?:,\d{3}){1,2})(?:\.(\d{1,2}))?$/;
const KINDS: readonly SessionKind[] = ['regular', 'IL', 'CUD'];
const label = (value: string) => value.normalize('NFC').trim();

type Rule<T> = { value: T; confirmed: boolean };
export type R19Rules = {
  course: Map<string, Rule<CourseLevel[]>>;
  class_type: Map<string, Rule<{ kind: SessionKind; ta: boolean }>>;
  language: Map<string, Rule<{ english: boolean }>>;
};
export type R19Map = { reference: Map<string, string>; feedback: Map<string, string> };

function checkHeader(records: readonly string[][], expected: readonly string[]) {
  const header = records[0] ?? [];
  for (let column = 0; column < Math.max(header.length, expected.length); column++)
    if (label(header[column] ?? '') !== expected[column]) throw new MigrationError('layout_mismatch', { row: 1, column: column + 1 });
  records.forEach((record, index) => {
    if (record.length !== expected.length) throw new MigrationError('layout_mismatch', { row: index + 1, column: Math.min(record.length, expected.length) + 1 });
  });
}
const invalid = (row: number, column: number) => new MigrationError('r19_input_invalid', { row, column });

/** Baht text ("1,250.5", "800") as integer cents, without floating point. */
export function thbCents(text: string): number | null {
  const value = text.trim(), match = THB.exec(value);
  if (!match) return null;
  const [whole, fraction = ''] = value.replaceAll(',', '').split('.');
  return Number(whole) * 100 + Number(fraction.padEnd(2, '0'));
}

export function readTeacherMap(records: string[][]): R19Map {
  checkHeader(records, R19_HEADERS.teacherMap);
  const map: R19Map = { reference: new Map(), feedback: new Map() };
  records.slice(1).forEach(([source, text, teacher], index) => {
    const row = index + 2, key = label(text);
    if (source !== 'reference' && source !== 'feedback') throw invalid(row, 1);
    if (!key) throw invalid(row, 2);
    if (!TEACHER.test(teacher)) throw invalid(row, 3);
    if (map[source].has(key)) throw new MigrationError('r19_map_duplicate', { row });
    map[source].set(key, teacher);
  });
  return map;
}

export function readRules(records: string[][]): R19Rules {
  checkHeader(records, R19_HEADERS.rules);
  const rules: R19Rules = { course: new Map(), class_type: new Map(), language: new Map() };
  records.slice(1).forEach(([field, text, value, confirmed], index) => {
    const row = index + 2, key = label(text);
    if (field !== 'course' && field !== 'class_type' && field !== 'language') throw invalid(row, 1);
    if (!key) throw invalid(row, 2);
    if (confirmed !== 'yes' && confirmed !== 'no') throw invalid(row, 4);
    if (rules[field].has(key)) throw new MigrationError('r19_rule_duplicate', { row });
    const yes = confirmed === 'yes';
    if (field === 'course') {
      // One course, or a mixed session's courses joined by "+" (the highest rate applies).
      const courses = value.split('+');
      if (!courses.every(course => Object.hasOwn(COURSE_RATES, course))) throw invalid(row, 3);
      rules.course.set(key, { value: courses as CourseLevel[], confirmed: yes });
    } else if (field === 'class_type') {
      const [kind, extra, ...rest] = value.split('+');
      if (!KINDS.includes(kind as SessionKind) || (extra !== undefined && extra !== 'ta') || rest.length) throw invalid(row, 3);
      rules.class_type.set(key, { value: { kind: kind as SessionKind, ta: extra === 'ta' }, confirmed: yes });
    } else {
      if (value !== 'english' && value !== 'thai') throw invalid(row, 3);
      rules.language.set(key, { value: { english: value === 'english' }, confirmed: yes });
    }
  });
  return rules;
}

export type R19Period = { basis: 'month' | 'half-month'; start: string; end: string };

/**
 * Reference rows: one per teacher code and period. Another row for the same code and period is a duplicate, even under
 * another label, so two rows can never add up quietly. An unmapped label is keyed by the label itself.
 */
export function referenceRecords(records: string[][], map: R19Map): R19Record[] {
  checkHeader(records, R19_HEADERS.reference);
  return records.slice(1).map(([teacher, start, end, amount], index) => {
    const row = index + 2, key = label(teacher), code = map.reference.get(key) ?? null;
    for (const [column, value] of [[2, start], [3, end]] as const) {
      try { date(value); } catch { throw invalid(row, column); }
    }
    return {
      rowKey: JSON.stringify(['reference', code === null ? 'label' : 'teacher', code ?? key, start, end]), side: 'reference', at: { file: 'reference', row },
      referenceTeacherKey: code, platformTeacherKey: code, referenceCents: thbCents(amount), calculatedCents: null, storedCents: null,
      payable: true, confirmedRules: true, teachingAt: null, comparisonPeriodStart: start, comparisonPeriodEnd: end,
    };
  });
}

// A session whose time cannot be read still blocks this period when its form was sent from the period's start to 31
// days after its end (the late-form margin), or when the send time cannot be read either.
const LATE_FORM_DAYS = 31;

/**
 * Teaching Feedback rows taught in the period (Bangkok date of the session time), priced with computeSessionPay as
 * taught sessions. A row with an unmapped course, class type or language, or an unreadable duration or attendance,
 * is unpriced (null), never zero. Resent forms (same teacher, session time and class) are duplicates.
 */
export function candidateRecords(records: string[][], map: R19Map, rules: R19Rules, period: R19Period, today: string) {
  checkLayout('feedback', records);
  const normalizer = createTeachingFeedbackNormalizer(records[0], TEACHING_FEEDBACK_51_MAPPING, { historyRange: { from: '2000-01-01', to: '2099-12-31' } });
  const candidates: R19Record[] = [];
  let outOfWindow = 0;
  records.slice(1).forEach((cells, index) => {
    const row = index + 2, value = normalizer.normalize(cells, row).value!;
    const day = bangkokDate(value.startsAt), sent = bangkokDate(value.submittedAt);
    if (day === null ? sent !== null && (sent < period.start || sent > addDays(period.end, LATE_FORM_DAYS)) : day < period.start || day > period.end) {
      outOfWindow++;
      return;
    }
    const teacher = map.feedback.get(label(value.source.teacher)) ?? null;
    const course = rules.course.get(label(value.source.course));
    const type = rules.class_type.get(label(value.source.classType));
    const language = rules.language.get(label(value.source.language));
    // IL and CUD have flat rates, so only a regular session needs its course mapped. No teaching date: no price.
    const used = type?.value.kind === 'regular' ? [course, type, language] : [type, language];
    let calculatedCents: number | null = null, payable = false;
    if (day !== null && used.every(rule => rule) && value.durationMinutes !== null && value.attendance !== null) {
      const pay = computeSessionPay({
        kind: type!.value.kind, courses: course?.value ?? [], minutes: value.durationMinutes, present: value.attendance.present,
        english: language!.value.english, ta: type!.value.ta, status: 'taught', date: day, today,
      });
      calculatedCents = Math.round(pay.amount * 100);
      payable = pay.eligible;
    }
    candidates.push({
      side: 'candidate', at: { file: 'feedback', row }, referenceCents: null, storedCents: null, comparisonPeriodStart: period.start, comparisonPeriodEnd: period.end,
      // Without a session time, only the row itself identifies the session.
      rowKey: JSON.stringify(['feedback', label(value.source.teacher), value.startsAt ?? `row ${row}`, label(value.source.className)]),
      referenceTeacherKey: teacher, platformTeacherKey: teacher, calculatedCents, payable,
      confirmedRules: used.every(rule => !rule || rule.confirmed), teachingAt: value.startsAt,
    });
  });
  return { candidates, outOfWindow };
}

/** --basis month is one calendar month; half-month is the pay periods of packages/pay (1-15, 16-end). */
function checkPeriod(basis: string | undefined, start: string, end: string): R19Period {
  const half = payPeriodFor(start), month = start.slice(0, 7);
  if (basis === 'half-month' && half.start === start && half.end === end) return { basis, start, end };
  if (basis === 'month' && start === `${month}-01` && end === payPeriodFor(`${month}-16`).end) return { basis, start, end };
  throw new MigrationError('usage');
}

/**
 * `r19 --feedback F --reference F --teacher-map F --rules F --root D --basis month|half-month --from D --to D
 * [--tolerance-cents N]`: compares in memory and writes teachers.csv, problems.csv and manifest.json to a new run folder
 * under ROOT/migration (real inputs: under D:/algth-realdata only). Prints counts only; teacher counts of 1-4 print as "<5".
 */
export async function r19Command(io: Io, args: readonly string[], places: Places = PLACES, now = new Date()) {
  const values = options(args, ['feedback', 'reference', 'teacher-map', 'rules', 'root', 'basis', 'from', 'to', 'tolerance-cents']);
  const { feedback, reference, rules: rulesPath, root } = values, mapPath = values['teacher-map'];
  if (!feedback || !reference || !mapPath || !rulesPath || !root) throw new MigrationError('usage');
  const today = bangkokToday(now);
  const start = date(values.from), end = date(values.to);
  if (end >= today) throw new MigrationError('usage');
  const period = checkPeriod(values.basis, start, end);
  const tolerance = values['tolerance-cents'] ?? '0';
  if (!/^(?:0|[1-9]\d{0,5})$/.test(tolerance)) throw new MigrationError('usage');
  const sources = [feedback, reference, mapPath, rulesPath];
  await checkOutputRoot(root, sources, places);
  const files: { role: string; sha256: string; bytes: number; records: number }[] = [];
  const read = async (role: string, path: string) => {
    const file = await readExport(path);
    files.push({ role, sha256: file.sha256, bytes: file.bytes, records: file.records.length });
    return file.records;
  };
  const map = readTeacherMap(await read('teacher_map', mapPath));
  const rules = readRules(await read('rules', rulesPath));
  const referenceRows = referenceRecords(await read('reference', reference), map);
  const feedbackRecords = await read('feedback', feedback);
  const { candidates, outOfWindow } = candidateRecords(feedbackRecords, map, rules, period, today);
  const result = compareR19({ periodBasis: period.basis, periodStart: start, periodEnd: end, toleranceCents: Number(tolerance), records: [...referenceRows, ...candidates] });

  const counts = new Counts();
  counts.add('files', files.length);
  counts.add('r19.reference.rows', referenceRows.length);
  counts.add('r19.feedback.rows', feedbackRecords.length - 1);
  counts.add('r19.feedback.out_of_window', outOfWindow);
  counts.add('r19.candidates', candidates.length);
  counts.add('r19.payable', candidates.filter(row => row.payable).length);
  counts.add('r19.nonpayable', candidates.filter(row => !row.payable).length);
  for (const [key, code] of BLOCKERS) counts.add(`r19.${code.replaceAll('-', '_')}`, result[key]);
  counts.add('r19.blocked', result.problems.length ? 1 : 0);
  counts.add('r19.teachers.compared', result.comparedTeachers);
  counts.add('r19.teachers.matched', result.matchedTeachers);
  counts.add('r19.teachers.mismatched', result.mismatchedTeachers);
  counts.add('r19.net_zero_not_a_pass', result.codes.includes('net-zero-not-a-pass') ? 1 : 0);
  counts.add('r19.case_pass', result.casePass ? 1 : 0);
  counts.add('r19.ready_for_official_pay', 0);
  // Teacher counts are about people, so 1-4 print as "<5" (DATA_RULES rule 23).
  const lines = counts.lines().map(line => /^r19\.teachers\.[a-z]+ [1-4]$/.test(line) ? line.replace(/ \d$/, ' <5') : line);

  const { folder } = await openRunFolder(root, sources, now, places);
  const csv = (rows: (string | number)[][]) => rows.map(row => row.join(',')).join('\r\n') + '\r\n';
  await writeFile(join(folder, 'teachers.csv'), csv([['teacher', 'reference_cents', 'calculated_cents', 'difference_cents', 'result'],
    ...result.teachers.map(row => [row.teacher, row.referenceCents, row.calculatedCents, row.differenceCents, row.matched ? 'matched' : 'mismatch'])]), { flag: 'wx' });
  await writeFile(join(folder, 'problems.csv'), csv([['file', 'row', 'code'], ...result.problems.map(({ at, code }) => [at.file, at.row, code])]), { flag: 'wx' });
  const manifest = {
    version: 1, command: 'r19', run: basename(folder), created_at: now.toISOString(), files, basis: period.basis,
    period_start: start, period_end: end, tolerance_cents: Number(tolerance), today, codes: result.codes,
    reference_cents: result.referenceCents, calculated_cents: result.calculatedCents, difference_cents: result.differenceCents,
    case_pass: result.casePass, ready_for_official_pay: false, counts: lines,
  };
  await writeFile(join(folder, 'manifest.json'), JSON.stringify(manifest, null, 1), { flag: 'wx' });
  for (const line of lines) io.out(line);
}
