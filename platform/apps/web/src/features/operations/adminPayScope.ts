import { payPeriodFor } from '../../../../../packages/pay/src/index';
import { buildPayrollExport, type PayrollExportResult } from './payrollExportModel';
import type { OpsData, Row } from './useOps';

export const UNASSIGNED_BRANCH = '__unassigned__';
export type AdminPayFilters = { start: string; end: string; branch: string; teacherId: string; classId?: string };
export type AdminPayScope = {
  data: OpsData; result: PayrollExportResult; awaitingCount: number; excludedCount: number;
  undatedCount: number; invalidFilter: boolean;
};

const branchKey = (value: unknown) => typeof value === 'string' && value.trim() ? value : UNASSIGNED_BRANCH;
const instant = (value: unknown) => typeof value === 'string' && /(?:Z|[+-]\d{2}:\d{2})$/.test(value) ? Date.parse(value) : NaN;
const teachingDay = (value: unknown): string | null => {
  const time = instant(value);
  const shifted = new Date(time + 7 * 3600_000);
  return Number.isFinite(time) && Number.isFinite(shifted.getTime()) ? shifted.toISOString().slice(0, 10) : null;
};

/** Includes historical report authors even after a teaching role is removed. */
export function payScopeOptions(data: OpsData) {
  const profiles = new Map(data.profiles.map(row => [row.id, row]));
  const ids = new Set<string>();
  for (const row of data.user_roles) if (row.role === 'teacher' && typeof row.user_id === 'string' && row.user_id) ids.add(row.user_id);
  for (const row of data.teaching_logs) if (typeof row.author_id === 'string' && row.author_id) ids.add(row.author_id);
  const teachers = [...ids].map(id => ({ id, name: String(profiles.get(id)?.display_name || id) }))
    .sort((a, b) => a.name.localeCompare(b.name) || a.id.localeCompare(b.id));
  const branches = [...new Set(data.classes.map(row => branchKey(row.branch)))].sort((a, b) => a.localeCompare(b));
  return { branches, teachers };
}

/** A class deep link opens its newest report's period, never a future unreported booking. */
export function initialPayDates(data: OpsData, classId: string | undefined, today: string) {
  const reportSessions = new Set(data.teaching_logs.map(row => row.session_id));
  const latest = classId ? data.sessions.filter(row => row.class_id === classId && reportSessions.has(row.id) && teachingDay(row.starts_at))
    .reduce<Row | undefined>((found, row) => !found || instant(row.starts_at) > instant(found.starts_at) ? row : found, undefined) : undefined;
  const period = payPeriodFor(latest ? teachingDay(latest.starts_at)! : today);
  return { start: period.start, end: period.end };
}

const shiftDay = (day: string, by: number) => new Date(Date.parse(`${day}T00:00:00Z`) + by * 86400_000).toISOString().slice(0, 10);
/** The period buttons around the period holding `day` (today when `day` is not a date): the month's two halves and the periods either side. */
export function payPeriodChoices(day: string, today: string) {
  let shown: ReturnType<typeof payPeriodFor>;
  try { shown = payPeriodFor(day); } catch { shown = payPeriodFor(today); }
  const month = shown.start.slice(0, 7);
  return { earlier: payPeriodFor(shiftDay(shown.start, -1)), halves: [payPeriodFor(`${month}-01`), payPeriodFor(`${month}-16`)], later: payPeriodFor(shown.payday) };
}

export type MeetingState = 'confirmed' | 'waiting' | 'unwritten' | 'coming';
export type PeriodMeeting = { session: Row; log?: Row; teacherId: string; state: MeetingState; amount: number | null };
export type MeetingCounts = Record<MeetingState, number> & { total: number; confirmedAmount: number };

/**
 * The meetings of a pay period in meetings, not reports: approved, waiting, not yet written (started, no sent report)
 * and not yet due. Amounts are only the approved ones; a waiting report's pay is never recomputed here.
 */
export function periodMeetings(data: Pick<OpsData, 'sessions' | 'teaching_logs' | 'classes'>, start: string, end: string, now = Date.now(),
  filters: { branch?: string; teacherId?: string; classId?: string } = {}): PeriodMeeting[] {
  const classes = new Map(data.classes.map(row => [row.id, row]));
  const meetings: PeriodMeeting[] = [];
  for (const session of data.sessions) {
    const day = teachingDay(session.starts_at);
    if (!day || day < start || day > end) continue;
    const logs = data.teaching_logs.filter(l => l.session_id === session.id);
    // Imported history is not payroll; a cancelled meeting only counts when a report was sent for it.
    if (logs.some(l => l.status === 'imported')) continue;
    const log = logs.find(l => l.status === 'approved') ?? logs.find(l => l.status === 'submitted');
    if (session.status !== 'scheduled' && !log) continue;
    const teacherId = String(log?.author_id ?? session.teacher_id ?? '');
    if (filters.teacherId && teacherId !== filters.teacherId) continue;
    if (filters.classId && session.class_id !== filters.classId) continue;
    if (filters.branch && branchKey(classes.get(session.class_id)?.branch) !== filters.branch) continue;
    const state: MeetingState = log?.status === 'approved' ? 'confirmed' : log ? 'waiting' : instant(session.starts_at) <= now ? 'unwritten' : 'coming';
    meetings.push({ session, log, teacherId, state, amount: state === 'confirmed' ? (log!.payable ? Number(log!.pay_amount || 0) : 0) : null });
  }
  return meetings.sort((a, b) => instant(a.session.starts_at) - instant(b.session.starts_at));
}

export function countMeetings(meetings: readonly PeriodMeeting[]): MeetingCounts {
  const counts: MeetingCounts = { confirmed: 0, waiting: 0, unwritten: 0, coming: 0, total: meetings.length, confirmedAmount: 0 };
  for (const m of meetings) { counts[m.state] += 1; counts.confirmedAmount += m.amount ?? 0; }
  return counts;
}

/** One row per teacher with meetings in the period, by name. */
export function teacherPeriodRows(meetings: readonly PeriodMeeting[], profiles: readonly Row[]) {
  const ids = [...new Set(meetings.map(m => m.teacherId))];
  return ids.map(id => {
    const profile = profiles.find(p => p.id === id);
    return { id, name: String(profile?.display_name || id), frozen: profile?.status === 'frozen', counts: countMeetings(meetings.filter(m => m.teacherId === id)) };
  }).sort((a, b) => a.name.localeCompare(b.name) || a.id.localeCompare(b.id));
}

/** One read-only scope for reports, their counts, approved totals and CSV. No pay is recomputed. */
export function scopeAdminPay(data: OpsData, filters: AdminPayFilters): AdminPayScope {
  const options = payScopeOptions(data);
  const invalidFilter = Boolean(
    (filters.branch && !options.branches.includes(filters.branch))
    || (filters.teacherId && !options.teachers.some(row => row.id === filters.teacherId))
    || (filters.classId && !data.classes.some(row => row.id === filters.classId)),
  );
  const emptyData = { ...data, teaching_logs: [] };
  const emptyResult = buildPayrollExport(emptyData, filters.start, filters.end);
  if (invalidFilter || emptyResult.invalidRange) return {
    data: emptyData, result: { ...emptyResult, invalidRange: true }, invalidFilter,
    awaitingCount: 0, excludedCount: 0, undatedCount: 0,
  };

  const sessions = new Map(data.sessions.map(row => [row.id, row]));
  const classes = new Map(data.classes.map(row => [row.id, row]));
  const groups = new Map<unknown, Row[]>();
  for (const log of data.teaching_logs) groups.set(log.id, [...(groups.get(log.id) ?? []), log]);
  const undated = new Set<unknown>();
  const ambiguousClasses = new Set<unknown>();
  const matches = (log: Row) => {
    if (filters.teacherId && log.author_id !== filters.teacherId) return false;
    const session = sessions.get(log.session_id);
    if (filters.classId && session && session.class_id !== filters.classId) return false;
    const cls = session ? classes.get(session.class_id) : undefined;
    if (filters.branch && cls && branchKey(cls.branch) !== filters.branch) return false;
    const day = teachingDay(session?.starts_at);
    if (day && (day < filters.start || day > filters.end)) return false;
    if (!day && log.status !== 'approved') { undated.add(log.id); return false; }
    // Missing session/date on an approved row stays visible to the exporter,
    // which blocks it. Missing class metadata cannot prove a branch exclusion.
    if (filters.branch && !cls && day) ambiguousClasses.add(log.id);
    return true;
  };
  const logs: Row[] = [];
  const retainedDuplicates = new Set<unknown>();
  for (const [id, versions] of groups) {
    const selected = versions.map(matches);
    if (!selected.some(Boolean)) continue;
    logs.push(...versions); // Never choose a supposedly newer duplicate snapshot.
    if (versions.length > 1) retainedDuplicates.add(id);
  }
  const scoped = { ...data, teaching_logs: logs };
  const result = buildPayrollExport(scoped, filters.start, filters.end);
  const additionalIssues = new Set<unknown>();
  const exportedIds = new Set(result.rows.map(row => row[7]));
  const alreadyBlocked = (id: unknown) => groups.get(id)!.some(log => {
    // Match the exporter's actual report-status boundary, including old imports.
    if (log.status !== 'approved') return false;
    const session = sessions.get(log.session_id);
    const day = teachingDay(session?.starts_at);
    return (!day || (day >= filters.start && day <= filters.end)) && !exportedIds.has(String(log.id));
  });
  for (const id of retainedDuplicates) {
    // The export engine already counts duplicate approved candidates in range.
    // Every other retained duplicate also makes report counts ambiguous, even
    // two identical drafts or submitted reports wholly inside the same scope.
    if (!alreadyBlocked(id)) additionalIssues.add(id);
  }
  // Unknown class metadata cannot place any displayed report confidently in a
  // selected branch, even if it is still submitted or imported. Count each
  // ambiguous report once; malformed approved rows already have an engine issue.
  for (const id of ambiguousClasses) if (!alreadyBlocked(id)) additionalIssues.add(id);
  result.issueCount += additionalIssues.size;
  return {
    data: scoped, result, invalidFilter: false, undatedCount: undated.size,
    awaitingCount: logs.filter(log => log.status === 'submitted').length,
    excludedCount: logs.filter(log => log.status !== 'submitted' && !(log.status === 'approved' && log.payable === true)).length,
  };
}
