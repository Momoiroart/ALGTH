/**
 * P4·B "Create" (GPT): what the class wizard's Create button sends and how it reads the answer.
 * The server function create_class_with_meetings (migration 20261114010000) makes the class and every
 * meeting in one transaction, re-checks teacher and room clashes, and writes one audit row.
 * Retry rule: make { request, classId } once per attempt (crypto.randomUUID) and keep them until the reply
 * is 'created' or a definite 'failed'. If the reply was lost, send the same ids again: the server answers
 * with the class it already made instead of making a second one. While the result is uncertain, the
 * screen must not let the plan change (a changed plan with a used request id is refused with 40001).
 */
import { bangkokInputToIso } from '../domain';
import { bookingPayArgs, bookingPayChoice } from '../coursePayDefaults';
import { isDefiniteBatchFailure } from '../irregularBookingModel';
import type { OperationalCourse } from '../operationalCourses';
import { MAX_CODE, MAX_NAME, wizardMeetings, type WizardDraft, type WizardMode } from './classWizardModel';

export interface CreateMeetingRow { starts_at: string; minutes: number; teacher_id: string; room_id: string | null }
export interface CreateClassArgs {
  p_request: string; p_class: string; p_name: string; p_code: string | null; p_branch: string; p_platform: WizardDraft['platform'];
  p_teacher: string; p_course: string; p_room: string | null; p_mode: WizardMode; p_pay_kind: string | null; p_course_levels: string[];
  p_meetings: CreateMeetingRow[];
}
export interface CreateIssue { row: number | null; reason: string }
export type CreateResult =
  | { state: 'created'; classId: string; sessionIds: string[]; count: number; warnings: CreateIssue[] }
  | { state: 'issues'; issues: CreateIssue[]; warnings: CreateIssue[] }
  | { state: 'failed'; code: string; uncertain: boolean };
export type CreateRpc = (name: 'create_class_with_meetings', args: CreateClassArgs) => Promise<{ data: unknown; error: unknown }>;

/** The Create call for a finished plan, or null when the plan cannot be sent yet. */
export function wizardCreateArgs(draft: WizardDraft, course: OperationalCourse | undefined, ids: { request: string; classId: string }): CreateClassArgs | null {
  const name = draft.name.trim(), code = draft.code.trim().toLowerCase();
  const meetings = wizardMeetings(draft.schedule);
  if (!course || course.id !== draft.courseId || !draft.teacherId || !name || name.length > MAX_NAME || code.length > MAX_CODE || !meetings.length) return null;
  const room = draft.roomId || null;
  const rows = [...meetings].sort((a, b) => a.day.localeCompare(b.day) || a.time.localeCompare(b.time))
    .map(m => ({ starts_at: bangkokInputToIso(`${m.day}T${m.time}`), minutes: m.minutes, teacher_id: draft.teacherId, room_id: room }));
  return {
    p_request: ids.request, p_class: ids.classId, p_name: name, p_code: code || null, p_branch: draft.campus.trim(), p_platform: draft.platform,
    p_teacher: draft.teacherId, p_course: course.id, p_room: room, p_mode: draft.schedule.mode, ...bookingPayArgs(bookingPayChoice(course)), p_meetings: rows,
  };
}

/**
 * Every created:false reason create_class_with_meetings can answer for a wizard plan: its own class checks
 * (migration 20261114010000) plus prepare_session_batch's per-meeting checks (20261010150000) for rows with
 * no mixed pay and no room sharing, which the wizard never sends. 'other' covers anything new.
 */
export const WIZARD_CREATE_REASONS = ['teacher-unavailable', 'teacher-ineligible', 'course-unavailable', 'room-unavailable', 'code-taken',
  'cutover', 'pay-locked', 'teacher-conflict', 'room-conflict', 'batch-teacher', 'batch-room', 'other'] as const;
/** Warnings after a class was made: session_travel_warnings (20261007010000) gives travel and branch-unknown. */
export const WIZARD_CREATE_NOTES = ['travel', 'branch-unknown', 'other'] as const;
export type WizardCreateReason = typeof WIZARD_CREATE_REASONS[number];
export type WizardCreateNote = typeof WIZARD_CREATE_NOTES[number];

const own = (words: object, key: string) => key !== '' && Object.prototype.hasOwnProperty.call(words, key);
/** The words for one refusal reason; '' or any reason we have no words for falls back to `other`. */
export const issueWords = (words: Record<WizardCreateReason, string>, reason: string): string =>
  own(words, reason) ? words[reason as WizardCreateReason] : words.other;
/** The words for one note after Create; unknown notes fall back to `other`. */
export const noteWords = (words: Record<WizardCreateNote, string>, reason: string): string =>
  own(words, reason) ? words[reason as WizardCreateNote] : words.other;
/** Which line a failed Create shows: a plan the server calls invalid (22023) needs Schedule, not a retry. */
export const failureWordsKey = (result: Extract<CreateResult, { state: 'failed' }>): 'createPlanInvalid' | 'createUncertain' | 'createFailed' =>
  result.uncertain ? 'createUncertain' : result.code === '22023' ? 'createPlanInvalid' : 'createFailed';

const list = (value: unknown): CreateIssue[] => Array.isArray(value) ? value.map(v => ({ row: Number.isInteger(v?.row) ? v.row : null, reason: String(v?.reason ?? '') })) : [];

export async function createWizardClass(rpc: CreateRpc, args: CreateClassArgs): Promise<CreateResult> {
  let reply: { data: unknown; error: unknown };
  try { reply = await rpc('create_class_with_meetings', args); } catch { return { state: 'failed', code: '', uncertain: true }; }
  if (reply.error) {
    const code = String((reply.error as { code?: unknown }).code ?? '');
    return { state: 'failed', code, uncertain: !isDefiniteBatchFailure(reply.error) };
  }
  const data = reply.data as Record<string, unknown> | null;
  if (data?.created === false) return { state: 'issues', issues: list(data.issues), warnings: list(data.warnings) };
  const sessionIds = data?.session_ids;
  if (data?.created === true && data.class_id === args.p_class && Array.isArray(sessionIds) && sessionIds.length === args.p_meetings.length
    && sessionIds.every(id => typeof id === 'string') && data.count === sessionIds.length) {
    return { state: 'created', classId: args.p_class, sessionIds: sessionIds as string[], count: sessionIds.length, warnings: list(data.warnings) };
  }
  return { state: 'failed', code: '', uncertain: true };
}
