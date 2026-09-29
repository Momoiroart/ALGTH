import { CsvError, parseCsv } from './csv.ts';
import type { CsvLimits } from './csv.ts';
import { parseHistoryFields } from './history.ts';
import type { HistoryFields } from './history.ts';

const sourceFields = ['timestamp', 'sessionTime', 'duration', 'attendance', 'lessons',
  'teacher', 'className', 'classType', 'course', 'language', 'note', 'attachment'] as const;
const studentSlots = [1, 2, 3, 4, 5, 6, 7, 8] as const;
const studentParts = ['Name', 'Status', 'Comment'] as const;
type SourceField = typeof sourceFields[number];
type StudentSlot = typeof studentSlots[number];
type StudentField = `student${StudentSlot}${typeof studentParts[number]}`;
export type TeachingFeedbackField = SourceField | StudentField;
export type TeachingFeedbackMapping = Record<TeachingFeedbackField, string | number>;
export type HistoryRange = { from: string; to: string };
export type SourceStudent = { slot: StudentSlot; name: string; status: string; comment: string };
export type NormalizedTeachingFeedback = ReturnType<typeof parseHistoryFields> & {
  /** Exact source text, not matched platform IDs or canonical identity labels. */
  source: Record<SourceField, string>;
  students: SourceStudent[];
};
export type TeachingFeedbackRow = {
  /** One-based CSV record number, including the header (not a physical line number). */
  record: number;
  rawCells: string[];
  value: NormalizedTeachingFeedback | null;
  problems: string[];
};

const fields: TeachingFeedbackField[] = [
  ...sourceFields,
  ...studentSlots.flatMap(slot => studentParts.map(part => `student${slot}${part}` as StudentField)),
];

/** Explicit layout for the documented 51-column export; no header/name inference. */
export const TEACHING_FEEDBACK_51_MAPPING: Readonly<TeachingFeedbackMapping> = Object.freeze({
  timestamp: 4, teacher: 5, className: 6, classType: 7, sessionTime: 8, course: 9,
  attendance: 10, lessons: 11, note: 12, language: 37, duration: 38, attachment: 41,
  student1Name: 13, student1Status: 14, student1Comment: 15,
  student2Name: 16, student2Status: 17, student2Comment: 18,
  student3Name: 19, student3Status: 20, student3Comment: 21,
  student4Name: 22, student4Status: 23, student4Comment: 24,
  student5Name: 25, student5Status: 26, student5Comment: 27,
  student6Name: 28, student6Status: 29, student6Comment: 30,
  student7Name: 31, student7Status: 32, student7Comment: 33,
  student8Name: 34, student8Status: 35, student8Comment: 36,
});

function resolveMapping(headers: string[], mapping: TeachingFeedbackMapping): Record<TeachingFeedbackField, number> {
  const entries = fields.map(field => {
    const source = mapping?.[field];
    if (typeof source === 'number') {
      if (!Number.isSafeInteger(source) || source < 0 || source >= headers.length)
        throw new CsvError(1, 1, 'csv_invalid_column_index');
      return [field, source] as const;
    }
    if (typeof source !== 'string') throw new CsvError(1, 1, 'csv_missing_mapped_header');
    const matches = headers.flatMap((header, index) => header === source ? [index] : []);
    if (matches.length > 1) throw new CsvError(1, 1, 'csv_ambiguous_mapped_header');
    if (matches.length === 0) throw new CsvError(1, 1, 'csv_missing_mapped_header');
    return [field, matches[0]] as const;
  });
  if (new Set(entries.map(([, index]) => index)).size !== fields.length)
    throw new CsvError(1, 1, 'csv_reused_mapping');
  return Object.fromEntries(entries) as Record<TeachingFeedbackField, number>;
}

function validateRange(range: HistoryRange): void {
  const valid = (value: unknown): value is string => {
    if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
    const date = new Date(`${value}T00:00:00.000Z`);
    return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value;
  };
  if (!range || !valid(range.from) || !valid(range.to) || range.from > range.to)
    throw new RangeError('history_range_invalid');
}

function outsideHistory(timestamp: string | null, range: HistoryRange): boolean {
  if (timestamp === null) return false;
  const bangkokDay = new Date(Date.parse(timestamp) + 7 * 60 * 60 * 1000).toISOString().slice(0, 10);
  return bangkokDay < range.from || bangkokDay > range.to;
}

function normalizeRecord(
  headers: string[], cells: string[], record: number,
  resolvedMapping: Record<TeachingFeedbackField, number>, range: HistoryRange,
): TeachingFeedbackRow {
  const rawCells = [...cells];
  if (rawCells.length !== headers.length)
    return { record, rawCells, value: null, problems: ['csv_column_count'] };
  const get = (field: TeachingFeedbackField) => rawCells[resolvedMapping[field]];
  const source = Object.fromEntries(sourceFields.map(field => [field, get(field)])) as Record<SourceField, string>;
  const parsed = parseHistoryFields(source satisfies HistoryFields);
  const problems = [...parsed.problems];
  // Whitespace is tested for presence only; exact labels remain intact for review.
  for (const [field, code] of [['teacher', 'teacher_missing'], ['className', 'class_name_missing'],
    ['classType', 'class_type_missing'], ['course', 'course_missing']] as const)
    if (!source[field].trim()) problems.push(code);
  if (parsed.durationMinutes !== null && parsed.durationMinutes > 480)
    problems.push('duration_exceeds_session_limit');
  if (Array.from(source.note).length > 4000) problems.push('note_too_long');
  if (parsed.attendance && (parsed.attendance.present > 200 || parsed.attendance.total > 200))
    problems.push('attendance_exceeds_log_limit');
  if (parsed.lessons && parsed.lessons.length > 20) problems.push('lessons_exceed_log_limit');
  if (parsed.lessons?.some(lesson => Array.from(lesson).length > 80)) problems.push('lesson_reference_too_long');
  if (outsideHistory(parsed.submittedAt, range)) problems.push('submitted_at_outside_history');
  if (outsideHistory(parsed.startsAt, range)) problems.push('starts_at_outside_history');
  const students: SourceStudent[] = [];
  for (const slot of studentSlots) {
    const name = get(`student${slot}Name`), status = get(`student${slot}Status`), comment = get(`student${slot}Comment`);
    if (![name, status, comment].some(value => value.trim())) continue;
    if (!name.trim()) problems.push(`student_${slot}_orphan_details`);
    // PostgreSQL char_length counts Unicode code points rather than UTF-16 units.
    if (Array.from(comment).length > 1000) problems.push(`student_${slot}_comment_too_long`);
    students.push({ slot, name, status, comment });
  }
  const uniqueProblems = [...new Set(problems)];
  return {
    record, rawCells, problems: uniqueProblems,
    value: { ...parsed, source, students, needsReview: uniqueProblems.length > 0, problems: [...uniqueProblems] },
  };
}

/** Resolve columns once, then normalize bounded pages without retaining previous proposals. */
export function createTeachingFeedbackNormalizer(
  headers: string[],
  mapping: TeachingFeedbackMapping, options: { historyRange: HistoryRange },
) {
  validateRange(options?.historyRange);
  if (!headers.length) throw new CsvError(1, 1, 'csv_missing_header');
  const sourceHeaders = [...headers];
  const resolvedMapping = Object.freeze(resolveMapping(sourceHeaders, mapping));
  const range = { ...options.historyRange };
  return {
    resolvedMapping,
    normalize(rawCells: string[], record: number): TeachingFeedbackRow {
      if (!Number.isSafeInteger(record) || record < 2) throw new RangeError('csv_invalid_record_number');
      return normalizeRecord(sourceHeaders, rawCells, record, resolvedMapping, range);
    },
  };
}

/** Re-evaluate a review proposal without parsing another CSV or mutating its original cells. */
export function normalizeTeachingFeedbackRecord(
  input: { headers: string[]; rawCells: string[]; record: number },
  mapping: TeachingFeedbackMapping, options: { historyRange: HistoryRange },
): TeachingFeedbackRow {
  return createTeachingFeedbackNormalizer(input.headers, mapping, options).normalize(input.rawCells, input.record);
}

/**
 * Pure staging proposal. All input cells remain ordered and unchanged, including
 * unmapped/helper columns. No I/O, logging, identity matching or pay calculation.
 * Bounds are inclusive Bangkok calendar dates supplied by the caller explicitly.
 */
export function normalizeTeachingFeedbackCsv(
  input: string, mapping: TeachingFeedbackMapping, options: { historyRange: HistoryRange; csvLimits?: CsvLimits },
): { sourceText: string; headers: string[]; resolvedMapping: Record<TeachingFeedbackField, number>; rows: TeachingFeedbackRow[] } {
  validateRange(options?.historyRange);
  const records = parseCsv(input, options.csvLimits);
  const headers = records.shift();
  if (!headers) throw new CsvError(1, 1, 'csv_missing_header');
  const normalizer = createTeachingFeedbackNormalizer(headers, mapping, options);
  const { resolvedMapping } = normalizer;
  const rows = records.map((rawCells, index) => normalizer.normalize(rawCells, index + 2));
  return { sourceText: input, headers, resolvedMapping, rows };
}
