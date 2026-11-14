/**
 * T2 P11 rules (GPT). No screen and no drag UI here.
 * Server: migration 20261114110000_ops_rules.sql.
 * - check_session_move(p_session, p_starts_at, p_room?): what stops a move, the room and teacher clashes, free rooms, travel warnings.
 * - move_session(p_request, p_session, p_starts_at, p_room, p_acknowledge, p_reason): the move; clashes are refused in the database.
 * - lock_sessions(p_sessions) / unlock_session(p_session, p_reason): an admin freezes finished, approved meetings.
 * - attendance_to_confirm() / confirm_attendance_batch(p_sessions): a teacher closes several of their own lists at once.
 * - session_history(p_session) / ops_audit_feed(p_limit, p_before): who changed what, from the audit log.
 * Every refusal carries a stable reason in the error hint (OPS_REFUSALS), so the words never depend on the message.
 */
import { isDefiniteBatchFailure } from '../irregularBookingModel';

/** Every reason the server names in an error hint or a batch item. 'other' covers anything new. */
export const OPS_REFUSALS = ['no-access', 'bad-list', 'not-found', 'cancelled', 'not-ended', 'no-report', 'report-open', 'report-sent',
  'unmarked', 'attendance-locked', 'session-locked', 'mixed-group', 'room-unavailable', 'no-change', 'pay-locked', 'cutover',
  'room-clash', 'teacher-clash', 'travel-ack', 'request-used', 'request-missing', 'bad-time', 'bad-limit', 'reason-missing',
  'reason-too-long', 'other'] as const;
export type OpsRefusal = typeof OPS_REFUSALS[number];

/** What check_session_move can list under "blocked", in the order move_session refuses them. */
export const MOVE_BLOCKS = ['cancelled', 'session-locked', 'mixed-group', 'report-sent', 'pay-locked', 'cutover', 'room-unavailable',
  'no-change'] as const satisfies readonly OpsRefusal[];

export const refusalOf = (hint: unknown): OpsRefusal =>
  typeof hint === 'string' && hint !== 'other' && (OPS_REFUSALS as readonly string[]).includes(hint) ? hint as OpsRefusal : 'other';

const isText = (v: unknown): v is string => typeof v === 'string' && v !== '';
const isTextOrNull = (v: unknown): v is string | null => v === null || isText(v);
const isCount = (v: unknown): v is number => Number.isInteger(v) && (v as number) >= 0;
const isTime = (v: unknown): v is string => isText(v) && !Number.isNaN(Date.parse(v));
const isObject = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);

function readAll<T>(value: unknown, readOne: (raw: unknown) => T | null): T[] | null {
  if (!Array.isArray(value)) return null;
  const out: T[] = [];
  for (const raw of value) {
    const one = readOne(raw);
    if (one === null) return null;
    out.push(one);
  }
  return out;
}

/* ---------- Batch lock and batch attendance confirm ---------- */

export type BatchOutcome = 'locked' | 'already-locked' | 'refused';
export interface BatchItem { sessionId: string; outcome: BatchOutcome; reason: OpsRefusal | null; pupils: number | null }
export interface BatchResult { locked: number; already: number; refused: number; pupils: number | null; items: BatchItem[] }

const OUTCOMES: readonly BatchOutcome[] = ['locked', 'already-locked', 'refused'];

/**
 * The lock_sessions ('sessions') or confirm_attendance_batch ('attendance') answer, or null when any part cannot be read.
 * A refused item always has a reason; the totals must match the items (never shown half-read).
 */
export function readBatchResult(value: unknown, kind: 'sessions' | 'attendance'): BatchResult | null {
  if (!isObject(value) || !isCount(value.locked) || !isCount(value.already) || !isCount(value.refused)) return null;
  const withPupils = kind === 'attendance';
  if (withPupils ? !isCount(value.pupils) : value.pupils !== undefined) return null;
  const items = readAll(value.items, raw => {
    if (!isObject(raw) || !isText(raw.session_id) || !OUTCOMES.includes(raw.outcome as BatchOutcome)) return null;
    const outcome = raw.outcome as BatchOutcome;
    if (outcome === 'refused' ? !isText(raw.reason) : raw.reason !== null) return null;
    if (withPupils ? !isCount(raw.pupils) : raw.pupils !== undefined) return null;
    return { sessionId: raw.session_id, outcome, reason: outcome === 'refused' ? refusalOf(raw.reason) : null, pupils: withPupils ? raw.pupils as number : null };
  });
  if (!items || new Set(items.map(i => i.sessionId)).size !== items.length) return null;
  const count = (o: BatchOutcome) => items.filter(i => i.outcome === o).length;
  if (count('locked') !== value.locked || count('already-locked') !== value.already || count('refused') !== value.refused) return null;
  if (withPupils && items.filter(i => i.outcome === 'locked').reduce((n, i) => n + (i.pupils ?? 0), 0) !== value.pupils) return null;
  return { locked: value.locked, already: value.already, refused: value.refused, pupils: withPupils ? value.pupils as number : null, items };
}

/** Refused items grouped by reason, largest group first, so one line can say "3 not finished yet". */
export function refusedByReason(result: BatchResult): { reason: OpsRefusal; sessionIds: string[] }[] {
  const groups = new Map<OpsRefusal, string[]>();
  for (const item of result.items) {
    if (item.outcome !== 'refused' || !item.reason) continue;
    groups.set(item.reason, [...(groups.get(item.reason) ?? []), item.sessionId]);
  }
  return [...groups].map(([reason, sessionIds]) => ({ reason, sessionIds }))
    .sort((a, b) => b.sessionIds.length - a.sessionIds.length || OPS_REFUSALS.indexOf(a.reason) - OPS_REFUSALS.indexOf(b.reason));
}

export interface ListToConfirm { sessionId: string; logId: string; className: string; startsAt: string; onList: number; marked: number; unmarked: number; ready: boolean }

/** The attendance_to_confirm answer (newest first), or null when any row cannot be read. */
export function readListsToConfirm(value: unknown): ListToConfirm[] | null {
  return readAll(value, raw => {
    if (!isObject(raw) || !isText(raw.session_id) || !isText(raw.log_id) || !isText(raw.class_name) || !isTime(raw.starts_at)) return null;
    if (!isCount(raw.on_list) || !isCount(raw.marked) || !isCount(raw.unmarked) || typeof raw.ready !== 'boolean') return null;
    if (raw.marked + raw.unmarked !== raw.on_list || raw.ready !== (raw.unmarked === 0)) return null;
    return { sessionId: raw.session_id, logId: raw.log_id, className: raw.class_name, startsAt: raw.starts_at, onList: raw.on_list,
      marked: raw.marked, unmarked: raw.unmarked, ready: raw.ready };
  });
}

/** Only lists with every pupil marked go into one batch; the server takes 1 to 20. */
export const BATCH_CONFIRM_MAX = 20;
export const BATCH_LOCK_MAX = 60;
export const readyToConfirm = (lists: readonly ListToConfirm[]): string[] =>
  lists.filter(l => l.ready).map(l => l.sessionId).slice(0, BATCH_CONFIRM_MAX);

/* ---------- Moving a meeting ---------- */

export interface MoveClash { kind: 'room' | 'teacher'; sessionId: string; className: string | null; startsAt: string; endsAt: string; roomName: string | null; teacherName: string | null }
export interface FreeRoom { id: string; name: string; branch: string | null; capacity: number | null }
export type TravelWarning =
  | { kind: 'branchUnknown'; sessionId: string | null }
  | { kind: 'travel'; sessionId: string; branch: string; otherBranch: string; startsAt: string; endsAt: string; gapMinutes: number };
export interface MoveCheck {
  ok: boolean; needsAck: boolean;
  blocked: OpsRefusal[]; clashes: MoveClash[]; freeRooms: FreeRoom[]; warnings: TravelWarning[];
  to: { startsAt: string; endsAt: string; roomId: string | null };
  session: { id: string; classId: string; className: string | null; startsAt: string; endsAt: string; roomId: string | null; teacherId: string };
}

function readClash(raw: unknown): MoveClash | null {
  if (!isObject(raw) || (raw.kind !== 'room' && raw.kind !== 'teacher') || !isText(raw.session_id)) return null;
  if (!isTime(raw.starts_at) || !isTime(raw.ends_at) || !isTextOrNull(raw.class_name) || !isTextOrNull(raw.room_name) || !isTextOrNull(raw.teacher_name)) return null;
  return { kind: raw.kind, sessionId: raw.session_id, className: raw.class_name, startsAt: raw.starts_at, endsAt: raw.ends_at, roomName: raw.room_name, teacherName: raw.teacher_name };
}

function readFreeRoom(raw: unknown): FreeRoom | null {
  if (!isObject(raw) || !isText(raw.id) || !isText(raw.name) || !isTextOrNull(raw.branch)) return null;
  if (raw.capacity !== null && !isCount(raw.capacity)) return null;
  return { id: raw.id, name: raw.name, branch: raw.branch, capacity: raw.capacity as number | null };
}

function readWarning(raw: unknown): TravelWarning | null {
  if (!isObject(raw)) return null;
  if (raw.reason === 'branch-unknown') {
    const id = raw.session_id ?? null;
    return isTextOrNull(id) ? { kind: 'branchUnknown', sessionId: id } : null;
  }
  if (raw.reason !== 'travel' || !isText(raw.session_id) || !isText(raw.branch) || !isText(raw.other_branch)) return null;
  if (!isTime(raw.starts_at) || !isTime(raw.ends_at) || typeof raw.gap_minutes !== 'number' || !(raw.gap_minutes >= 0)) return null;
  return { kind: 'travel', sessionId: raw.session_id, branch: raw.branch, otherBranch: raw.other_branch, startsAt: raw.starts_at,
    endsAt: raw.ends_at, gapMinutes: Math.round(raw.gap_minutes) };
}

/** The check_session_move answer, or null when any part cannot be read. ok must agree with blocked + clashes. */
export function readMoveCheck(value: unknown): MoveCheck | null {
  if (!isObject(value) || typeof value.ok !== 'boolean' || typeof value.needs_ack !== 'boolean') return null;
  if (!Array.isArray(value.blocked) || !value.blocked.every(isText)) return null;
  const clashes = readAll(value.clashes, readClash);
  const freeRooms = readAll(value.free_rooms, readFreeRoom);
  const warnings = readAll(value.warnings, readWarning);
  const to = value.to, s = value.session;
  if (!clashes || !freeRooms || !warnings || !isObject(to) || !isObject(s)) return null;
  if (!isTime(to.starts_at) || !isTime(to.ends_at) || !isTextOrNull(to.room_id)) return null;
  if (!isText(s.id) || !isText(s.class_id) || !isTextOrNull(s.class_name) || !isTime(s.starts_at) || !isTime(s.ends_at)
    || !isTextOrNull(s.room_id) || !isText(s.teacher_id)) return null;
  const blocked = (value.blocked as string[]).map(refusalOf);
  if (value.ok !== (blocked.length === 0 && clashes.length === 0) || value.needs_ack !== (warnings.length > 0)) return null;
  return {
    ok: value.ok, needsAck: value.needs_ack, blocked, clashes, freeRooms, warnings,
    to: { startsAt: to.starts_at, endsAt: to.ends_at, roomId: to.room_id },
    session: { id: s.id, classId: s.class_id, className: s.class_name, startsAt: s.starts_at, endsAt: s.ends_at, roomId: s.room_id, teacherId: s.teacher_id },
  };
}

/**
 * The one next step for a checked move, in the same order move_session refuses:
 * a block first, then a room clash (pick a free room), then a teacher clash (pick another time),
 * then travel warnings (tick to confirm), else the move can go.
 */
export type MoveNext =
  | { step: 'blocked'; reason: OpsRefusal }
  | { step: 'pickRoom'; freeRooms: FreeRoom[] }
  | { step: 'pickTime' }
  | { step: 'confirmTravel'; warnings: TravelWarning[] }
  | { step: 'ready' };

export function moveNext(check: MoveCheck): MoveNext {
  if (check.blocked.length > 0) return { step: 'blocked', reason: check.blocked[0] };
  if (check.clashes.some(c => c.kind === 'room')) return { step: 'pickRoom', freeRooms: check.freeRooms };
  if (check.clashes.length > 0) return { step: 'pickTime' };
  if (check.needsAck) return { step: 'confirmTravel', warnings: check.warnings };
  return { step: 'ready' };
}

export interface MoveResult { sessionId: string; startsAt: string; endsAt: string; roomId: string | null; replay: boolean }

export function readMoveResult(value: unknown): MoveResult | null {
  if (!isObject(value) || !isText(value.session_id) || !isTime(value.starts_at) || !isTime(value.ends_at) || !isTextOrNull(value.room_id)
    || typeof value.replay !== 'boolean') return null;
  return { sessionId: value.session_id, startsAt: value.starts_at, endsAt: value.ends_at, roomId: value.room_id, replay: value.replay };
}

/** The arguments for move_session. Keep the same request id when sending the same move again after a lost reply. */
export function moveArgs(input: { requestId: string; sessionId: string; startsAt: string; roomId?: string | null; acknowledged: boolean; reason?: string }) {
  return { p_request: input.requestId, p_session: input.sessionId, p_starts_at: input.startsAt, p_room: input.roomId ?? null,
    p_acknowledge: input.acknowledged, p_reason: input.reason?.trim() || null };
}

export const UNLOCK_REASON = { min: 3, max: 500 } as const;
/** The server's own reason rule for an unlock (3 to 500 letters after trimming); a move reason may be empty, at most 500. */
export function unlockReasonProblem(reason: string): 'reason-missing' | null {
  const n = reason.trim().length;
  return n < UNLOCK_REASON.min || n > UNLOCK_REASON.max ? 'reason-missing' : null;
}

/* ---------- Who changed what ---------- */

export const HISTORY_WORDS = ['rescheduled', 'roomChanged', 'moved', 'edited', 'cancelled', 'typeChanged', 'locked', 'unlocked',
  'payCoursesChanged', 'listClosed', 'markChangedByAdmin', 'payRecalculated', 'mixedPayShared', 'booked', 'deleted', 'meetingChanged',
  'reportWritten', 'reportChanged', 'reportDeleted', 'markAdded', 'markChanged', 'markRemoved', 'highestPay', 'groupsConverted',
  'noticeSent', 'makeupOwed', 'makeupLinked', 'makeupUnlinked', 'makeupClosed', 'makeupReopened', 'feeChoiceWithdrawn',
  'pupilLeaveRecorded', 'pupilLeaveWithdrawn', 'pupilMakeupBooked', 'pupilMakeupUnbooked', 'pupilLeaveClosed', 'pupilLeaveReopened',
  'other'] as const;
export type HistoryWord = typeof HISTORY_WORDS[number];

const NAMED: Record<string, HistoryWord> = {
  'session.rescheduled': 'rescheduled', 'session.room_changed': 'roomChanged', 'session.moved': 'moved', 'session.edited': 'edited',
  'session.cancelled': 'cancelled', 'session.type_changed': 'typeChanged', 'session.locked': 'locked', 'session.unlocked': 'unlocked',
  'session.pay_courses_changed': 'payCoursesChanged', 'attendance.locked': 'listClosed', 'attendance.changed': 'markChangedByAdmin',
  'teaching_log.pay_recalculated': 'payRecalculated', 'teaching_log.mixed_pay_allocated': 'mixedPayShared',
  // Mixed groups (entity sessions, entity_id = the group or the school): an overlap set to highest pay case by case,
  // and the one-time change of the old "separate" groups.
  'sessions.highest_overlap_case': 'highestPay', 'sessions.separate_groups_converted': 'groupsConverted',
  // Timetable notices, make-up meetings, a pupil's leave and the meeting fee choice (written on a meeting).
  'schedule.notice_released': 'noticeSent',
  'session.replacement_owed': 'makeupOwed', 'session.replacement_linked': 'makeupLinked', 'session.replacement_unlinked': 'makeupUnlinked',
  'session.replacement_closed': 'makeupClosed', 'session.replacement_reopened': 'makeupReopened',
  'fee.meeting_decision_withdrawn': 'feeChoiceWithdrawn',
  'session.pupil_leave_recorded': 'pupilLeaveRecorded', 'session.pupil_leave_withdrawn': 'pupilLeaveWithdrawn',
  'session.pupil_makeup_booked': 'pupilMakeupBooked', 'session.pupil_makeup_unbooked': 'pupilMakeupUnbooked',
  'session.pupil_leave_closed': 'pupilLeaveClosed', 'session.pupil_leave_reopened': 'pupilLeaveReopened',
};
const PLAIN: Record<string, Partial<Record<string, HistoryWord>>> = {
  sessions: { insert: 'booked', delete: 'deleted', update: 'meetingChanged' },
  teaching_logs: { insert: 'reportWritten', update: 'reportChanged', delete: 'reportDeleted' },
  attendance: { insert: 'markAdded', update: 'markChanged', delete: 'markRemoved' },
};

/** The word key for an audit line: a named action wins; a plain row change is named by its table. */
export function historyWord(action: string, entity: string): HistoryWord {
  if (Object.hasOwn(NAMED, action)) return NAMED[action];
  const plain = Object.hasOwn(PLAIN, entity) ? PLAIN[entity] : undefined;
  return plain && Object.hasOwn(plain, action) ? plain[action] ?? 'other' : 'other';
}

export const MEETING_FIELDS = ['status', 'starts_at', 'ends_at', 'room_id', 'teacher_id', 'kind'] as const;
export type MeetingField = typeof MEETING_FIELDS[number];

/** Which meeting fields changed between two row snapshots (empty when either side is not a snapshot). */
export function changedFields(from: unknown, to: unknown): MeetingField[] {
  if (!isObject(from) || !isObject(to)) return [];
  return MEETING_FIELDS.filter(f => (f in from || f in to) && JSON.stringify(from[f] ?? null) !== JSON.stringify(to[f] ?? null));
}

export interface HistoryLine {
  id: number; at: string; actorName: string | null; action: string; entity: string; word: HistoryWord;
  from: unknown; to: unknown; reason: string | null;
}
export interface SessionHistoryLine extends HistoryLine { studentId: string | null; studentName: string | null }
export interface FeedLine extends HistoryLine { entityId: string; sessionId: string | null; className: string | null }
export interface AuditFeed { items: FeedLine[]; nextBefore: number | null }

function readLine(raw: unknown): (HistoryLine & { raw: Record<string, unknown> }) | null {
  if (!isObject(raw) || !Number.isSafeInteger(raw.id) || (raw.id as number) <= 0 || !isTime(raw.at) || !isTextOrNull(raw.actor_name)
    || !isText(raw.action) || !isText(raw.entity)) return null;
  const reason = raw.reason ?? null;
  if (reason !== null && typeof reason !== 'string') return null;
  return { id: raw.id as number, at: raw.at, actorName: raw.actor_name, action: raw.action, entity: raw.entity,
    word: historyWord(raw.action, raw.entity), from: raw.from ?? null, to: raw.to ?? null, reason, raw };
}

/**
 * The session_history answer, or null when any line cannot be read. The server sends it newest first (by time to the
 * microsecond, then id); the order is kept as sent, because a browser date drops the microseconds.
 */
export function readSessionHistory(value: unknown): SessionHistoryLine[] | null {
  const lines = readAll(value, raw => {
    const line = readLine(raw);
    if (!line || !isTextOrNull(line.raw.student_id ?? null) || !isTextOrNull(line.raw.student_name ?? null)) return null;
    const { raw: r, ...rest } = line;
    return { ...rest, studentId: (r.student_id ?? null) as string | null, studentName: (r.student_name ?? null) as string | null };
  });
  if (!lines || new Set(lines.map(l => l.id)).size !== lines.length) return null;
  return lines;
}

/** The ops_audit_feed answer, or null when any part cannot be read. Ids go down; nextBefore is the last id or null. */
export function readAuditFeed(value: unknown): AuditFeed | null {
  if (!isObject(value)) return null;
  const items = readAll(value.items, raw => {
    const line = readLine(raw);
    if (!line || !isText(line.raw.entity_id) || !isTextOrNull(line.raw.session_id ?? null) || !isTextOrNull(line.raw.class_name ?? null)) return null;
    const { raw: r, ...rest } = line;
    return { ...rest, entityId: r.entity_id as string, sessionId: (r.session_id ?? null) as string | null, className: (r.class_name ?? null) as string | null };
  });
  const next = value.next_before ?? null;
  if (!items || !items.every((l, i) => i === 0 || items[i - 1].id > l.id)) return null;
  if (next !== null && (!Number.isSafeInteger(next) || items.length === 0 || next !== items[items.length - 1].id)) return null;
  return { items, nextBefore: next as number | null };
}

export const FEED_PAGE = 50;
export const feedArgs = (before: number | null = null, limit: number = FEED_PAGE) => ({ p_limit: limit, p_before: before });

/* ---------- Calls ---------- */

export type OpsCall = 'lock_sessions' | 'unlock_session' | 'confirm_attendance_batch' | 'attendance_to_confirm' | 'check_session_move'
  | 'move_session' | 'session_history' | 'ops_audit_feed';
export type OpsRpc = (name: OpsCall, args: Record<string, unknown>) => Promise<{ data: unknown; error: unknown }>;
export type OpsReply = { state: 'done'; data: unknown } | { state: 'refused'; reason: OpsRefusal } | { state: 'failed'; uncertain: true };

/**
 * One P11 call. Safe to send again after a lost reply: locking, closing a list and unlocking answer the same way twice,
 * and a move sent again with the same request id replays its first answer.
 */
export async function callOps(rpc: OpsRpc, name: OpsCall, args: Record<string, unknown>): Promise<OpsReply> {
  let reply: { data: unknown; error: unknown };
  try { reply = await rpc(name, args); } catch { return { state: 'failed', uncertain: true }; }
  if (reply.error) {
    if (!isDefiniteBatchFailure(reply.error)) return { state: 'failed', uncertain: true };
    return { state: 'refused', reason: refusalOf((reply.error as { hint?: unknown }).hint) };
  }
  return { state: 'done', data: reply.data };
}
