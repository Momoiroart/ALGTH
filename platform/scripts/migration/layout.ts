import { MigrationError } from './errors.ts';

/**
 * The four exports R4 reads (MIGRATION_PLAN 7.9; DATA_RULES rules 11-14), with the widths a counts-only profile
 * found on 29 Sep 2026. Columns are named by 0-based index. A header is checked only where it holds no personal
 * data, so a changed export stops the run with the column's position instead of reading the wrong field.
 */
export type Role = 'classdb' | 'registrations' | 'applications' | 'feedback';
export const ROLES: readonly Role[] = ['classdb', 'registrations', 'applications', 'feedback'];

type Layout = { width: number; headers: Readonly<Record<number, string>>; aliases?: Readonly<Record<number, readonly string[]>> };
export const LAYOUT: Readonly<Record<Role, Layout>> = {
  // Class database: start date 7, code 8, weekdays 11, room 17, time range 18, branch 19, roster 21, teacher phone 42.
  // The kept export of 5 Oct numbers this title like its neighbours ("20.Full-BranchName"); same column, same meaning.
  classdb: { width: 54, headers: { 7: 'Start Date', 8: '9cid', 11: '12.Date', 17: '18.Branch/Room', 18: '19.เวลาเรียน', 19: 'Full-BranchName', 21: '22.PID', 42: '43.TID' }, aliases: { 19: ['20.Full-BranchName'] } },
  // Registrations: the student ID 1 (the child-name fields 7 and 13 are not checked by header).
  registrations: { width: 50, headers: { 1: 'PID' } },
  // Teacher applications: email 2, application key 6 (phones 3, 25, 49 and the second email 42 are not checked).
  applications: { width: 65, headers: { 2: 'Gmail', 6: 'AppDB-Key' } },
  // Teaching Feedback: submission time 4, class label 6, class date and time 8 (prefix match: Google Forms headers).
  feedback: { width: 51, headers: { 4: 'ประทับเวลา', 6: '2. Class name', 8: '6. Time & Date' } },
};

const clean = (value: string | undefined) => (value ?? '').normalize('NFC').replace(/\s+/g, ' ').trim().toLowerCase();

/** Checks the header row and every record's width; a mismatch names the row and column, never the text. */
export function checkLayout(role: Role, records: readonly (readonly string[])[]) {
  const { width, headers, aliases } = LAYOUT[role];
  const header = records[0];
  if (!header || header.length !== width) throw new MigrationError('layout_mismatch', { row: 1, column: Math.min(header?.length ?? 0, width) + 1 });
  for (const [index, expected] of Object.entries(headers)) {
    const column = Number(index);
    const actual = clean(header[column]);
    const accepted = [expected, ...(aliases?.[column] ?? [])].map(clean);
    if (!accepted.some(wanted => role === 'feedback' ? actual.startsWith(wanted) : actual === wanted)) throw new MigrationError('layout_mismatch', { row: 1, column: column + 1 });
  }
  records.forEach((record, index) => {
    if (record.length !== width) throw new MigrationError('layout_mismatch', { row: index + 1, column: Math.min(record.length, width) + 1 });
  });
}
