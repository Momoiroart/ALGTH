import { MAX_IMPORT_COLUMNS } from './clientModel';
import { importEn, type ImportCopy } from './copy.en';
import type { ImportApi, ImportBatch, ImportColumnMapping } from './types';

export function code(error: unknown): string { return error instanceof Error ? error.message : 'request_failed'; }
export function errorText(error: string, c: ImportCopy): string { return (c.errors[error as keyof typeof c.errors] ?? c.errors.request_failed).replace('{columns}', String(MAX_IMPORT_COLUMNS)); }
const PUPIL_PROBLEM = /^student_([1-8])_(orphan_details|comment_too_long)$/;
function problemSentence(problem: string, c: ImportCopy): string {
  const pupil = PUPIL_PROBLEM.exec(problem);
  if (pupil) return c.issueText[`student_${pupil[2]}` as 'student_orphan_details' | 'student_comment_too_long'];
  return c.issueText[problem as keyof typeof c.issueText] ?? c.issueFallback;
}
export function issueText(problem: string, c: ImportCopy): string {
  const pupil = PUPIL_PROBLEM.exec(problem);
  return pupil ? `${c.student} ${pupil[1]}: ${problemSentence(problem, c)}` : problemSentence(problem, c);
}
/** The second half of "12 rows: …": no full stop and a lower-case start (Thai has no case). */
export function groupText(problem: string, c: ImportCopy): string {
  const text = problemSentence(problem, c).replace(/\.$/, '');
  const pupil = PUPIL_PROBLEM.exec(problem);
  return `${text.charAt(0).toLocaleLowerCase('en')}${text.slice(1)}${pupil ? ` (${c.student} ${pupil[1]})` : ''}`;
}
export function rowsText(count: number, c: ImportCopy): string {
  return (count === 1 ? c.rowCountOne : c.rowCount).replace('{n}', count.toLocaleString('en-US'));
}

// The source column that shows each problem; problems about a missing or mis-shaped row have none.
const PROBLEM_FIELDS: Record<string, string> = {
  timestamp_format: 'timestamp', timestamp_invalid: 'timestamp', submission_required_for_year: 'timestamp', submitted_at_outside_history: 'timestamp',
  session_time_format: 'sessionTime', session_time_invalid: 'sessionTime', session_year_ambiguous: 'sessionTime', starts_at_outside_history: 'sessionTime',
  duration_unrecognized: 'duration', duration_invalid: 'duration', duration_exceeds_session_limit: 'duration',
  attendance_format: 'attendance', attendance_invalid: 'attendance', attendance_exceeds_log_limit: 'attendance',
  lessons_need_mapping: 'lessons', lessons_invalid: 'lessons', lessons_exceed_log_limit: 'lessons', lesson_reference_too_long: 'lessons', note_too_long: 'note',
};
export function problemField(problem: string): string | undefined {
  const pupil = PUPIL_PROBLEM.exec(problem);
  if (pupil) return `student${pupil[1]}${pupil[2] === 'orphan_details' ? 'Status' : 'Comment'}`;
  return PROBLEM_FIELDS[problem];
}
/** One short source value for the example line. It is private like the row detail: keep it in component state only. */
export function exampleValue(field: string, columnMap: ImportColumnMapping, rawCells: string[]): string | null {
  const index = columnMap[field];
  const value = index == null ? '' : (rawCells[Number(index)] ?? '').replace(/\s+/g, ' ').trim();
  if (!value) return null;
  const chars = Array.from(value);
  return chars.length > 60 ? `${chars.slice(0, 59).join('')}…` : value;
}

export type ProblemGroup = { code: string; count: number; first: number; example: string | null };
export type ProblemSummary = { ready: number; problems: number; groups: ProblemGroup[] };
const KNOWN_PROBLEMS = [
  ...Object.keys(importEn.issueText).filter(problem => !problem.startsWith('student_')),
  ...Array.from({ length: 8 }, (_, i) => [`student_${i + 1}_orphan_details`, `student_${i + 1}_comment_too_long`]).flat(),
];
const SCAN_PAGES = 10;
const SCAN_LIMIT = 100;

/** Ready rows and the rows that need review, grouped by problem. Up to 1,000 such rows are read page by page;
 * past that the server counts each problem, so the totals stay exact without reading every row. */
export async function loadProblemGroups(api: ImportApi, batch: ImportBatch, signal?: AbortSignal): Promise<ProblemSummary> {
  const ready = (await api.listRows(batch.id, { filter: 'parsed', limit: 1, signal })).totalCount;
  const found = new Map<string, { count: number; first: number }>();
  let cursor: string | undefined, problems = 0, complete = false;
  for (let page = 0; page < SCAN_PAGES && !complete; page++) {
    const result = await api.listRows(batch.id, { filter: 'needs_review', cursor, limit: SCAN_LIMIT, signal });
    problems = result.totalCount;
    for (const row of result.items) for (const problem of new Set(row.problems)) {
      const group = found.get(problem);
      if (group) group.count++; else found.set(problem, { count: 1, first: row.record });
    }
    complete = !result.nextCursor; cursor = result.nextCursor ?? undefined;
  }
  let counted = [...found].map(([problem, group]) => ({ code: problem, ...group }));
  if (!complete) {
    const codes = [...new Set([...KNOWN_PROBLEMS, ...found.keys()])].filter(problem => /^[a-z0-9_]{1,80}$/.test(problem));
    counted = (await Promise.all(codes.map(async problem => {
      const result = await api.listRows(batch.id, { filter: 'needs_review', problemCode: problem, limit: 1, signal });
      return result.items[0] ? { code: problem, count: result.totalCount, first: result.items[0].record } : null;
    }))).filter(group => group !== null);
  }
  counted.sort((a, b) => b.count - a.count || a.first - b.first);
  const groups = await Promise.all(counted.map(async group => {
    const field = problemField(group.code);
    let example: string | null = null;
    if (field) {
      try { example = exampleValue(field, batch.columnMap, (await api.readRow(batch.id, group.first, { signal })).rawCells); }
      catch { /* The row number alone still points at the example. */ }
    }
    return { ...group, example };
  }));
  signal?.throwIfAborted();
  return { ready, problems, groups };
}
