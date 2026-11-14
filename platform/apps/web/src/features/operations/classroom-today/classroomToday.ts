/**
 * T2 P7 Classroom Today, rules only (GPT). No screen here.
 * Server: migration 20261114020000_classroom_today.sql.
 * - classroom_today(p_session): today's list (class members + make-up visitors, each once), the mark, the stars, the lock.
 * - mark_attendance(p_session, p_student, p_status): one tap = one mark on the caller's report (a draft is made if none).
 * - lock_attendance(p_session): closes the list once every pupil has a mark; then only an admin changes a mark.
 * - admin_set_attendance(p_log, p_student, p_status, p_reason): the admin change, one audit row each.
 * - add_visitor / remove_visitor / find_visitors: a pupil of another class on the same course joins today, counted once.
 * - set_homework_stars(p_session, p_student, p_task, p_stars): 1-3 stars, null clears (= not graded).
 * Every refusal carries a stable reason in the error hint (CLASSROOM_REFUSALS), so the words never depend on the message.
 * The pupil's current lesson step comes from Claude's progress tables through a read function Claude owns (REQUEST 14 Nov).
 */
import { isDefiniteBatchFailure } from '../irregularBookingModel';

export const ATTENDANCE_MARKS = ['present', 'late', 'absent', 'excused'] as const;
export type AttendanceMark = typeof ATTENDANCE_MARKS[number];
export const STAR_LEVELS = [1, 2, 3] as const;
export type Stars = typeof STAR_LEVELS[number];
export type LogStatus = 'draft' | 'submitted' | 'approved' | 'rejected' | 'imported';
const LOG_STATUSES: readonly LogStatus[] = ['draft', 'submitted', 'approved', 'rejected', 'imported'];

export interface TodayPupil { studentId: string; name: string; username: string | null; visitor: boolean; mark: AttendanceMark | null; stars: Record<string, Stars> }
export interface ClassroomToday { sessionId: string; logId: string | null; own: boolean; logStatus: LogStatus | null; locked: boolean; guests: number; pupils: TodayPupil[] }

const isText = (v: unknown): v is string => typeof v === 'string' && v !== '';
const isMark = (v: unknown): v is AttendanceMark => (ATTENDANCE_MARKS as readonly unknown[]).includes(v);
const isStars = (v: unknown): v is Stars => (STAR_LEVELS as readonly unknown[]).includes(v);

function readPupil(value: unknown): TodayPupil | null {
  const p = value as Record<string, unknown> | null;
  if (!p || typeof p !== 'object' || !isText(p.student_id) || !isText(p.display_name) || typeof p.visitor !== 'boolean') return null;
  if (p.username !== null && !isText(p.username)) return null;
  if (p.status !== null && !isMark(p.status)) return null;
  const stars = p.stars as Record<string, unknown> | null;
  if (!stars || typeof stars !== 'object' || Array.isArray(stars) || !Object.values(stars).every(isStars)) return null;
  return { studentId: p.student_id, name: p.display_name, username: p.username, visitor: p.visitor, mark: p.status, stars: { ...stars } as Record<string, Stars> };
}

/** The classroom_today answer, or null when any part cannot be read (never shown half-read). */
export function readClassroomToday(value: unknown): ClassroomToday | null {
  const d = value as Record<string, unknown> | null;
  if (!d || typeof d !== 'object' || !isText(d.session_id) || !Array.isArray(d.pupils) || typeof d.own !== 'boolean' || typeof d.locked !== 'boolean') return null;
  if (d.log_id !== null && !isText(d.log_id)) return null;
  if (d.log_status !== null && !LOG_STATUSES.includes(d.log_status as LogStatus)) return null;
  if (!Number.isInteger(d.guests) || (d.guests as number) < 0) return null;
  const pupils: TodayPupil[] = [];
  for (const raw of d.pupils) {
    const pupil = readPupil(raw);
    if (!pupil) return null;
    const seen = pupils.findIndex(p => p.studentId === pupil.studentId);
    // One pupil, one row: a member listed again (or also as a visitor) stays a member.
    if (seen >= 0) { if (!pupil.visitor) pupils[seen] = { ...pupils[seen], visitor: false }; continue; }
    pupils.push(pupil);
  }
  return { sessionId: d.session_id, logId: d.log_id, own: d.own, logStatus: d.log_status as LogStatus | null, locked: d.locked, guests: d.guests as number, pupils };
}

/**
 * The live step. pupil_lesson_steps(p_session) (GPT) returns rows from Claude's lesson_steps_for:
 * one row per pupil who has started a lesson, (student_id, lesson_id, step, steps, updated_at).
 * steps = 0 means the lesson has no steps (shown as "lesson open").
 */
interface StepRow { lessonId: string; step: number; steps: number; at: number }
export type LessonSteps = ReadonlyMap<string, StepRow>;
export type PupilStep =
  | { kind: 'notStarted' }
  | { kind: 'noSteps'; lessonId: string }
  | { kind: 'step'; lessonId: string; step: number; steps: number };

const isCount = (v: unknown): v is number => Number.isInteger(v) && (v as number) >= 0;

/** The rows by pupil (latest lesson wins), or null when any row cannot be read. */
export function readLessonSteps(value: unknown): LessonSteps | null {
  if (!Array.isArray(value)) return null;
  const steps = new Map<string, StepRow>();
  for (const raw of value) {
    const r = raw as Record<string, unknown> | null;
    if (!r || typeof r !== 'object' || !isText(r.student_id) || !isText(r.lesson_id) || !isCount(r.step) || !isCount(r.steps)) return null;
    if (r.steps > 0 && r.step > r.steps) return null;
    const at = typeof r.updated_at === 'string' ? Date.parse(r.updated_at) : NaN;
    if (Number.isNaN(at)) return null;
    const before = steps.get(r.student_id);
    if (!before || at > before.at) steps.set(r.student_id, { lessonId: r.lesson_id, step: r.step, steps: r.steps, at });
  }
  return steps;
}

export function stepFor(steps: LessonSteps, studentId: string): PupilStep {
  const row = steps.get(studentId);
  if (!row) return { kind: 'notStarted' };
  if (row.steps === 0) return { kind: 'noSteps', lessonId: row.lessonId };
  return { kind: 'step', lessonId: row.lessonId, step: row.step, steps: row.steps };
}

/** Late counts as here (and for pay); absent and excused do not. */
export const countsAsPresent = (mark: AttendanceMark | null): boolean => mark === 'present' || mark === 'late';

export function tally(today: ClassroomToday) {
  const marked = today.pupils.filter(p => p.mark !== null).length;
  const here = today.pupils.filter(p => countsAsPresent(p.mark)).length;
  return { onList: today.pupils.length, marked, unmarked: today.pupils.length - marked, present: here + today.guests, total: today.pupils.length + today.guests };
}

const open = (status: LogStatus | null) => status === null || status === 'draft' || status === 'rejected';

/** A teacher taps marks only on their own open report (or before the first tap), and never after the lock. */
export const canMark = (today: ClassroomToday): boolean => today.own && !today.locked && open(today.logStatus);

/** Why the list cannot be locked yet, or null when it can. */
export function lockBlocker(today: ClassroomToday): 'locked' | 'noReport' | 'unmarked' | null {
  if (!today.own || !today.logId) return 'noReport';
  if (today.locked || !open(today.logStatus)) return 'locked';
  return tally(today).unmarked > 0 ? 'unmarked' : null;
}

/**
 * The admin change after the lock. An approved or imported report already paid the teacher from its here-count,
 * so on those only present<->late and absent<->excused are allowed; anything that moves the count asks the owner.
 */
export function adminChange(status: LogStatus, from: AttendanceMark | null, to: AttendanceMark): 'ok' | 'same' | 'paidCount' {
  if (from === to) return 'same';
  if ((status === 'approved' || status === 'imported') && countsAsPresent(from) !== countsAsPresent(to)) return 'paidCount';
  return 'ok';
}

/** One tap on a star sets that many; the same star again clears it (not graded). */
export const tapStars = (current: Stars | null | undefined, tapped: Stars): Stars | null => current === tapped ? null : tapped;
export const starsWordsKey = (stars: Stars | null | undefined): 'notGraded' | 'keepGoing' | 'good' | 'mastery' =>
  stars === 3 ? 'mastery' : stars === 2 ? 'good' : stars === 1 ? 'keepGoing' : 'notGraded';

/** Every reason the server names in the error hint. 'other' covers anything new. */
export const CLASSROOM_REFUSALS = ['no-access', 'cancelled', 'not-started', 'pay-locked', 'report-sent', 'attendance-locked', 'session-locked', 'not-on-list',
  'unmarked', 'no-report', 'already-member', 'other-course', 'no-course', 'not-a-pupil', 'paid-count', 'reason-missing', 'bad-mark',
  'bad-task', 'too-many-tasks', 'cutover', 'bad-stars', 'own-report', 'other'] as const;
export type ClassroomRefusal = typeof CLASSROOM_REFUSALS[number];

export type ClassroomCall = 'classroom_today' | 'mark_attendance' | 'lock_attendance' | 'admin_set_attendance' | 'add_visitor'
  | 'remove_visitor' | 'find_visitors' | 'set_homework_stars' | 'pupil_lesson_steps';
export type ClassroomRpc = (name: ClassroomCall, args: Record<string, unknown>) => Promise<{ data: unknown; error: unknown }>;
export type ClassroomReply = { state: 'done'; data: unknown } | { state: 'refused'; reason: ClassroomRefusal } | { state: 'failed'; uncertain: true };

const refusal = (hint: unknown): ClassroomRefusal =>
  typeof hint === 'string' && hint !== 'other' && (CLASSROOM_REFUSALS as readonly string[]).includes(hint) ? hint as ClassroomRefusal : 'other';

/**
 * One classroom call. Every write is a "set", never an "add" (a mark, a visitor, the stars), so after a lost reply
 * the same tap is safe to send again.
 */
export async function callClassroom(rpc: ClassroomRpc, name: ClassroomCall, args: Record<string, unknown>): Promise<ClassroomReply> {
  let reply: { data: unknown; error: unknown };
  try { reply = await rpc(name, args); } catch { return { state: 'failed', uncertain: true }; }
  if (reply.error) {
    if (!isDefiniteBatchFailure(reply.error)) return { state: 'failed', uncertain: true };
    return { state: 'refused', reason: refusal((reply.error as { hint?: unknown }).hint) };
  }
  return { state: 'done', data: reply.data };
}
