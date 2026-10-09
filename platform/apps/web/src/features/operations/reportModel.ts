import type { Row } from './useOps';
import type { ReportsCopy } from '../../i18n/reports.en';

/**
 * R10 (MIGRATION_PLAN 7.6): the attendance rows a report sends, with each pupil's comment as typed, at most the
 * table's 1000 characters. Comments are staff-only (attendance is read by admins and the report's author only).
 */
export function attendanceRows(roster: readonly Row[], form: { getAll(name: string): unknown[]; get(name: string): unknown }) {
  const present = form.getAll('present');
  return roster.map((member) => ({
    student_id: member.student_id as string, present: present.includes(member.student_id),
    comment: String(form.get(`comment-${member.student_id}`) ?? '').trim().slice(0, 1000),
  }));
}

/** The comments of a report, by pupil, for the admin's review: only the pupils with one. */
export function reportComments(log: Row, attendance: readonly Row[], profiles: readonly Row[]): { name: string; comment: string }[] {
  return attendance.filter((row) => row.log_id === log.id && typeof row.comment === 'string' && row.comment.trim() !== '')
    .map((row) => ({ name: String(profiles.find((p) => p.id === row.student_id)?.display_name ?? ''), comment: row.comment as string }));
}

/** Unapproved reports of cancelled meetings are retained history, not actionable work. */
export function reportDisplayStatus(log: Row, session: Row | undefined): string {
  return (log.status === 'draft' || log.status === 'rejected') && session?.status === 'cancelled' ? 'cancelled-history' : log.status;
}

/** Only known server errors get specific advice; never expose raw database text. */
export function urgentClassError(error: { code?: string; message?: string } | undefined, copy: ReportsCopy) {
  if (error?.message === 'Extra session must start today at or after now') return copy.extraTimeError;
  if (error?.code === '23P01') return copy.customConflict;
  if (error?.message === 'Too many unscheduled sessions today') return copy.customLimit;
  if (error?.message === 'Pay period is locked') return copy.customLocked;
  if (error?.message === 'Invalid class name') return copy.customNameError;
  if (error?.message === 'Class access denied') return copy.customClassError;
  if (error?.message === 'Room unavailable') return copy.customRoomError;
  return copy.customError;
}

export function hasNoPayTemplate(session: Row | undefined) {
  return !session || (session.pay_kind === 'regular' && !session.course_levels?.length);
}

/**
 * Mirror current RPC eligibility; older sessions have no arbitrary lookback cutoff.
 * The meetings a teacher may still report (the Logs tab's "Select days" picker): their own scheduled meetings that have
 * started and have no submitted report. A cancelled meeting is never listed, on purpose: there is nothing to report,
 * and its black "cancelled" chip is shown on the calendars and in the class register instead (Relief 9 Oct 00:11 P3).
 */
export function reportableSessions(sessions: Row[], logs: Row[], teacherId: string | undefined, now = Date.now()) {
  return sessions.filter(s => s.teacher_id === teacherId && s.status === 'scheduled' && new Date(s.starts_at).getTime() <= now)
    .filter(s => !logs.some(l => l.session_id === s.id && l.author_id === teacherId && l.status !== 'draft' && l.status !== 'rejected'))
    .sort((a, b) => b.starts_at.localeCompare(a.starts_at));
}

/** Keep every report status visible, including imported history; no client pay recalculation. */
export function groupReports(logs: Row[], sessions: Row[], classes: Row[]) {
  const groups = new Map<string, { id: string; name: string; reports: { log: Row; session: Row | undefined }[] }>();
  for (const log of logs) {
    const session = sessions.find(s => s.id === log.session_id);
    const id = session?.class_id ?? '';
    if (!groups.has(id)) groups.set(id, { id, name: classes.find(c => c.id === id)?.name ?? '', reports: [] });
    groups.get(id)!.reports.push({ log, session });
  }
  return [...groups.values()].map(g => ({ ...g, reports: g.reports.sort((a, b) => (b.session?.starts_at ?? b.log.created_at ?? '').localeCompare(a.session?.starts_at ?? a.log.created_at ?? '')) }))
    .sort((a, b) => a.name.localeCompare(b.name));
}
