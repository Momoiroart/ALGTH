import type { Row } from './useOps';
import { bangkokInputToIso } from './domain';

/** Stable Gregorian keys regardless of the viewer's computer timezone. */
export function bangkokDay(value: string | number | Date): string {
  const date = new Date(value);
  if (!Number.isFinite(date.getTime())) return '';
  const parts = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Bangkok', year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(date);
  const part = (type: string) => parts.find((p) => p.type === type)?.value;
  return `${part('year')}-${part('month')}-${part('day')}`;
}
export const bangkokMonth = (value: string | number | Date) => bangkokDay(value).slice(0, 7);
/** A datetime-local value in Bangkok wall time: 'YYYY-MM-DDTHH:MM'. */
export const bangkokInput = (value: string) => `${bangkokDay(value)}T${new Date(Date.parse(value) + 7 * 3_600_000).toISOString().slice(11, 16)}`;

/**
 * A lesson's open date as the per-lesson form saves it (A10 finding 1: the box used to start empty, so Save without
 * retyping wiped the date). The box shows the saved date; an untouched box sends the saved value back exactly (its
 * seconds kept), a changed box sends the new Bangkok time, and only a box the admin emptied clears the date.
 */
export function lessonOpenAt(input: string, saved: string | null | undefined): string | null {
  if (!input) return null;
  if (saved && bangkokInput(saved) === input) return saved;
  return bangkokInputToIso(input);
}
/**
 * The cutover line T as the Starts and Ends inputs' minimum, only once the admin has changed Starts (Claude 30 Sep
 * 05:07 P3): update_session refuses only a new start before T (migration 20260930070000), so a meeting before T can
 * still get another room or teacher. No readable T, or an unchanged start: no minimum.
 */
export function cutoverInputMin(cutoverAt: unknown, originalStart: string, typedStart: string | null): string | undefined {
  if (typeof cutoverAt !== 'string' || !Number.isFinite(Date.parse(cutoverAt)) || typedStart === null || typedStart === originalStart) return undefined;
  return bangkokInput(cutoverAt);
}
export const MIN_CALENDAR_MONTH = '1970-01';
export const MAX_CALENDAR_MONTH = '2100-12';
/** Native and text-fallback controls share the same complete Gregorian range. */
export const isValidCalendarMonth = (value: string): boolean => /^\d{4}-(0[1-9]|1[0-2])$/.test(value)
  && value >= MIN_CALENDAR_MONTH && value <= MAX_CALENDAR_MONTH;
/** Half-open month window for PostgREST interval-overlap reads. */
export function bangkokMonthBounds(month: string): { start: string; end: string } {
  if (!isValidCalendarMonth(month)) throw new RangeError('Invalid calendar month');
  const [year, number] = month.split('-').map(Number);
  const bangkokOffset = 7 * 60 * 60 * 1000;
  // The exclusive end of December 2100 is January 2101, even though that next
  // month is not itself navigable. Do not use the bounded navigation helper.
  return {
    start: new Date(Date.UTC(year, number - 1, 1) - bangkokOffset).toISOString(),
    end: new Date(Date.UTC(year, number, 1) - bangkokOffset).toISOString(),
  };
}
/** Empty means no supported destination; arithmetic avoids Date overflow and
 * Date.UTC's special 1900 mapping for years 0 through 99. */
export function shiftMonth(month: string, amount: number): string {
  if (!isValidCalendarMonth(month) || !Number.isSafeInteger(amount)) return '';
  const [year, number] = month.split('-').map(Number);
  const target = year * 12 + number - 1 + amount;
  if (!Number.isSafeInteger(target) || target < 1970 * 12 || target > 2100 * 12 + 11) return '';
  return `${Math.floor(target / 12)}-${String(target % 12 + 1).padStart(2, '0')}`;
}
export function monthDays(month: string): (string | null)[] {
  if (!isValidCalendarMonth(month)) return [];
  const [year, number] = month.split('-').map(Number);
  const first = new Date(Date.UTC(year, number - 1, 1));
  const count = new Date(Date.UTC(year, number, 0)).getUTCDate();
  const days: (string | null)[] = Array(first.getUTCDay()).fill(null);
  for (let day = 1; day <= count; day++) days.push(`${month}-${String(day).padStart(2, '0')}`);
  while (days.length % 7) days.push(null);
  return days;
}
export function groupSessionsByDay(sessions: Row[], month: string): Map<string, Row[]> {
  const grouped = new Map<string, Row[]>();
  if (!isValidCalendarMonth(month)) return grouped;
  const bounds = bangkokMonthBounds(month);
  const first = new Date(bounds.start).getTime();
  const last = new Date(bounds.end).getTime();
  const dayLength = 24 * 60 * 60 * 1000;
  const seen = new Set<string>();
  for (const session of [...sessions].sort((a, b) => new Date(a.starts_at).getTime() - new Date(b.starts_at).getTime() || String(a.id).localeCompare(String(b.id)))) {
    const start = new Date(session.starts_at).getTime();
    const end = new Date(session.ends_at).getTime();
    const id = String(session.id);
    if (!Number.isFinite(start) || !Number.isFinite(end) || end <= start || start >= last || end <= first || seen.has(id)) continue;
    seen.add(id);
    const firstDay = Math.floor((Math.max(start, first) - first) / dayLength);
    const finalDay = Math.ceil((Math.min(end, last) - first) / dayLength) - 1;
    for (let index = firstDay; index <= finalDay; index++) {
      const day = `${month}-${String(index + 1).padStart(2, '0')}`;
      const rows = grouped.get(day) ?? [];
      rows.push(session);
      grouped.set(day, rows);
    }
  }
  return grouped;
}
export interface CalendarFilters { classId: string; courseId: string; teacherId: string; sessionStatus: string; classStatus: string }
export function filterCalendarSessions(sessions: Row[], classes: Row[], classCourses: Row[], filters: CalendarFilters): Row[] {
  return sessions.filter((s) => (!filters.classId || s.class_id === filters.classId)
    && (!filters.teacherId || s.teacher_id === filters.teacherId)
    && (!filters.sessionStatus || s.status === filters.sessionStatus)
    && (!filters.classStatus || classes.some((c) => c.id === s.class_id && c.status === filters.classStatus))
    && (!filters.courseId || classCourses.some((c) => c.class_id === s.class_id && c.course_id === filters.courseId)));
}
/** Move-then-report (MIGRATION_PLAN 7.3): an admin moves a class that met at another time to the real
 *  time, so a past session stays changeable until a report is submitted. `report` is the checked
 *  status, null when none, undefined while unknown; update_session re-checks both on the server. A
 *  known report closes the panel even for a future session (a device clock behind the server). */
export function canChangeSession(session: Row, now: number, report: 'submitted' | 'approved' | null | undefined): boolean {
  if (session.status !== 'scheduled' || report === 'submitted' || report === 'approved') return false;
  return new Date(session.starts_at).getTime() > now || report === null;
}

/** Why an admin sees no edit tools on a meeting, or null when the tools show. A cancelled meeting (with or without a
 *  replacement, open or closed) says so at once: its report is never read. For a scheduled one the reason waits for a
 *  fresh report answer (undefined while unknown), so a stale or loading read never shows the wrong reason. */
export function editLockedReason(session: Row, now: number, report: 'submitted' | 'approved' | null | undefined): 'cancelled' | 'report' | 'past' | null | undefined {
  if (session.status !== 'scheduled') return 'cancelled';
  if (report === undefined) return undefined;
  if (canChangeSession(session, now, report)) return null;
  return report ? 'report' : 'past';
}

/** R-T (MIGRATION_PLAN 7.3): a meeting's type can change until its report is approved (approval sets the pay); a
 *  submitted report can still change. `report` as for canChangeSession: unknown (undefined) keeps the panel closed. */
export function canChangeSessionType(session: Row, report: 'submitted' | 'approved' | null | undefined): boolean {
  return session.status === 'scheduled' && (report === null || report === 'submitted');
}

/**
 * R-M (MIGRATION_PLAN 7.4): a teacher may move their own scheduled meeting while no report of it is submitted or
 * approved. Extras use withdrawal/recreation, never the regular seven-day move path.
 * `report` as for canChangeSession: unknown keeps it closed.
 */
export function canMoveMySession(session: Row, userId: string | undefined, report: 'submitted' | 'approved' | null | undefined): boolean {
  return session.status === 'scheduled' && !session.unscheduled && typeof userId === 'string' && session.teacher_id === userId && report === null;
}

/**
 * The Starts range for a teacher's move: 7 days either side of the meeting's start, and not before the cutover line
 * when it is known. A teacher cannot read that line (ops_settings is admin-only), and the server counts the 7 days
 * from the planned start before any move, so the server's refusal ('Move too far', 'Meeting before cutover') words
 * the rest (Claude 30 Sep 07:10 web P3).
 */
export function moveMineRange(startsAt: string, cutoverAt: unknown): { min: string; max: string } {
  const start = Date.parse(startsAt), week = 7 * 86_400_000;
  const line = typeof cutoverAt === 'string' && Number.isFinite(Date.parse(cutoverAt)) ? Date.parse(cutoverAt) : Number.NEGATIVE_INFINITY;
  return { min: bangkokInput(new Date(Math.max(start - week, line)).toISOString()), max: bangkokInput(new Date(start + week).toISOString()) };
}

/** The move_my_session arguments from the teacher's form: the meeting and the new start. The length is never sent: it
 *  sets the pay, so it stays the admin's (Claude 30 Sep 07:10 P2 #1). */
export const moveMineArgs = (sessionId: string, form: { get(name: string): unknown }) =>
  ({ p_session: sessionId, p_starts_at: bangkokInputToIso(String(form.get('start') ?? '')) });

/** The set_session_type arguments from the type form (R-T): the meeting, its kind and its pay kind (Claude 06:21 web #6). */
export const sessionTypeArgs = (sessionId: string, form: { get(name: string): unknown }) =>
  ({ p_session: sessionId, p_kind: String(form.get('kind') ?? ''), p_pay_kind: String(form.get('payKind') ?? '') });

/** set_session_type's refusals, as the type panel words them; anything else falls back to the caller's wording. */
export function typeErrorText(error: { code?: string; message?: string },
  copy: Record<'typeApproved' | 'typeLocked' | 'sessionChanged' | 'typeIlMinutes' | 'typeCharged' | 'typeRoundCharged', string> & { typeFeeLocked?: string },
  fallback: (error: { code?: string; message?: string }) => string): string {
  const known: Record<string, string> = {
    'Session has an approved log': copy.typeApproved, 'Pay period is locked': copy.typeLocked, 'Session unavailable': copy.sessionChanged,
    'IL needs 60 minutes': copy.typeIlMinutes, 'Charged meeting cannot change to or from a make-up': copy.typeCharged,
    'Charged round: meeting cannot change to or from a make-up or catch-up': copy.typeRoundCharged,
    // o47_decision_guard (cards 3a/4c): neutral on purpose, so an admin outside finance never learns the decision itself.
    ...(copy.typeFeeLocked ? { 'Locked by a fee record. Ask a finance admin.': copy.typeFeeLocked } : {}),
  };
  return Object.hasOwn(known, error.message ?? '') ? known[error.message!] : fallback(error);
}

type ReportCheck = { isSuccess: boolean; isFetching: boolean; data?: 'submitted' | 'approved' | null };
/** Only a fresh answer counts: while the check loads, refetches or failed, the report is unknown (Claude 30 Sep 03:13). */
export const freshReport = (check: ReportCheck) => (check.isSuccess && !check.isFetching ? check.data ?? null : undefined);

/**
 * What the meeting's own teacher sees for 'Move this session' (R-M): the panel, the report check while it runs, or the
 * check's Retry, so the panel never just disappears (Claude 30 Sep 07:10 web P3). Nothing for an admin (who has
 * 'Change this session'), while the meeting cannot be read, for anyone else, for a meeting that is not scheduled, for a
 * class that is neither active nor paused (move_my_session refuses it; 08:22 P3), or once a report is sent.
 */
export function moveMinePanel(session: Row, who: { userId: string | undefined; admin: boolean; unavailable: boolean; classStatus: unknown },
  check: ReportCheck & { isError: boolean }): 'move' | 'checking' | 'retry' | null {
  if (session.unscheduled || who.admin || who.unavailable || !['active', 'paused'].includes(String(who.classStatus))) return null;
  const userId = who.userId;
  if (session.status !== 'scheduled' || typeof userId !== 'string' || session.teacher_id !== userId) return null;
  if (check.isError && !check.isFetching) return 'retry';
  const report = freshReport(check);
  if (report === undefined) return 'checking';
  return canMoveMySession(session, userId, report) ? 'move' : null;
}

/**
 * move_my_session's refusals in the teacher's words (Claude 30 Sep 08:22 P3): a sent report is the admin's to return
 * first; everything else as the admin's move wording (moveErrorText).
 */
export function moveMineErrorText(error: { code?: string; message?: string }, copy: Parameters<typeof moveErrorText>[1] & { moveMineReportSent: string },
  fallback: (error: { code?: string; message?: string }) => string): string {
  return error.message === 'Session has a submitted log' ? copy.moveMineReportSent : moveErrorText(error, copy, fallback);
}

/** update_session's refusals as the change panel words them; anything else falls back to the caller's wording. */
export function moveErrorText(error: { code?: string; message?: string }, copy: Record<'moveReportChanged' | 'moveTeacherUnavailable'
  | 'moveRoomUnavailable' | 'moveLocked' | 'moveBeforeCutover' | 'sessionChanged' | 'moveTooFar' | 'moveInvalid', string>,
  fallback: (error: { code?: string; message?: string }) => string): string {
  const known: Record<string, string> = {
    'Session has a submitted log': copy.moveReportChanged, 'Teacher unavailable': copy.moveTeacherUnavailable,
    'Room unavailable': copy.moveRoomUnavailable, 'Pay period is locked': copy.moveLocked,
    'Meeting before cutover': copy.moveBeforeCutover, 'Session unavailable': copy.sessionChanged,
    // move_my_session's own refusals (R-M).
    'Move too far': copy.moveTooFar, 'Invalid move': copy.moveInvalid,
  };
  return Object.hasOwn(known, error.message ?? '') ? known[error.message!] : fallback(error);
}

/**
 * Y2: Escape anywhere closes the open Filters panel, unless a dialog or another control took it first.
 * Focus goes back to the Filters button only when it was nowhere, so a press elsewhere keeps the user's place.
 */
export function filtersEscape(event: Pick<KeyboardEvent, 'key' | 'defaultPrevented'>, doc: Pick<Document, 'activeElement' | 'body' | 'querySelector'>): 'keep' | 'close' | 'close-focus' {
  if (event.key !== 'Escape' || event.defaultPrevented || doc.querySelector('dialog[open], [aria-modal="true"]')) return 'keep';
  return !doc.activeElement || doc.activeElement === doc.body ? 'close-focus' : 'close';
}
