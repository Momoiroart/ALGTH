import { bangkokInputToIso } from './domain';
import { validRateDay } from './coursePayDefaults';
export type MixedPayChoice = '' | 'highest' | 'separate';
export interface MeetingDraft { day: string; time: string; minutes: number; teacher: string; room: string; shareRoom?: boolean; mixedPay?: MixedPayChoice }
export type MeetingDefaults = Omit<MeetingDraft, 'day'>;
export const bulkMeetingFields = ['time', 'minutes', 'teacher', 'room', 'shareRoom', 'mixedPay'] as const;
export type BulkMeetingField = typeof bulkMeetingFields[number];
export type BulkMeetingSelection = Record<BulkMeetingField, boolean>;
export const emptyBulkSelection: BulkMeetingSelection = { time: false, minutes: false, teacher: false, room: false, shareRoom: false, mixedPay: false };

/** Validate only opted-in fields, then copy atomically without touching dates or other overrides. */
export function applyMeetingDefaults(meetings: MeetingDraft[], defaults: MeetingDefaults, fields: BulkMeetingSelection,
  activeTeachers: string[], activeRooms: string[]): { meetings: MeetingDraft[]; invalid?: BulkMeetingField } {
  if (fields.time && !/^([01]\d|2[0-3]):[0-5]\d$/.test(defaults.time)) return { meetings, invalid: 'time' };
  if (fields.minutes && (!Number.isInteger(defaults.minutes) || defaults.minutes < 15 || defaults.minutes > 480)) return { meetings, invalid: 'minutes' };
  if (fields.teacher && !activeTeachers.includes(defaults.teacher)) return { meetings, invalid: 'teacher' };
  if (fields.room && defaults.room !== '' && !activeRooms.includes(defaults.room)) return { meetings, invalid: 'room' };
  const patch = Object.fromEntries(bulkMeetingFields.filter(field => fields[field]).map(field => [field, defaults[field]]));
  const updated = meetings.map(meeting => ({ ...meeting, ...patch }));
  if ((fields.room || fields.shareRoom) && updated.some(meeting => meeting.shareRoom && !meeting.room)) return { meetings, invalid: 'shareRoom' };
  if ((fields.room || fields.mixedPay) && updated.some(meeting => meeting.mixedPay && (!meeting.room || !['highest', 'separate'].includes(meeting.mixedPay)))) return { meetings, invalid: 'mixedPay' };
  return { meetings: updated };
}
export interface BatchDraft { classId: string; round: string; kind: string; payKind: string | null; levels: string[]; meetings: MeetingDraft[] }
export interface BatchIssue { row: number; other_row?: number; reason: string }
export type BatchWarning = { row: number; reason: 'branch-unknown'; session_id?: string }
  | { row: number; reason: 'teacher-overlap'; session_id: string; class_id: string; teacher_id: string; starts_at: string; ends_at: string }
  | { row: number; reason: 'travel'; other_row?: number; session_id?: string; branch: string; other_branch: string; starts_at: string; ends_at: string; gap_minutes: number };
export interface MixedPreview { group_id?: string | null; issue?: string; pay_mode?: MixedPayChoice; members?: Record<string, string>[];
  teacher_overlap_ok?: boolean;
  /** A moved grouped meeting: every meeting it touches and its group afterwards (null: left an ordinary meeting). */
  regroup?: { id: string; class_id?: string; group_id: string | null; pay_mode: MixedPayChoice | null }[] }
export interface BatchPreview { rows: { mixed?: MixedPreview | null; shared?: boolean }[]; issues: BatchIssue[]; warnings?: BatchWarning[]; scheduling_version?: number; round: number | null; settings: Record<string, unknown> }
export function validMeeting(row: MeetingDraft) {
  return validRateDay(row.day) && /^([01]\d|2[0-3]):[0-5]\d$/.test(row.time) && Number.isInteger(row.minutes) && row.minutes >= 15 && row.minutes <= 480 && !!row.teacher && (!row.shareRoom || !!row.room) && (!row.mixedPay || (!!row.room && ['highest', 'separate'].includes(row.mixedPay)));
}
export function validBatch(draft: BatchDraft) {
  return !!draft.classId && (!draft.round || /^[1-9]\d{0,3}$/.test(draft.round)) && draft.meetings.length >= 1 && draft.meetings.length <= 60 && draft.meetings.every(validMeeting);
}
export function batchArgs(draft: BatchDraft) {
  return { p_class: draft.classId, p_round: draft.round ? Number(draft.round) : null, p_kind: draft.kind,
    p_pay_kind: draft.payKind, p_course_levels: draft.levels,
    p_meetings: [...draft.meetings].sort((a, b) => a.day.localeCompare(b.day) || a.time.localeCompare(b.time)).map(row => ({
      starts_at: bangkokInputToIso(`${row.day}T${row.time}`), minutes: row.minutes, teacher_id: row.teacher, room_id: row.room || null,
      ...(row.shareRoom ? { share_room: true } : {}),
      ...(row.mixedPay ? { mixed_pay: row.mixedPay } : {}),
    })) };
}
export function parseBatchPreview(value: unknown, count: number): BatchPreview {
  const p = value as BatchPreview;
  if (!p || !Array.isArray(p.rows) || p.rows.length !== count || !Array.isArray(p.issues) || !p.settings || typeof p.settings !== 'object'
    || p.issues.some(i => !Number.isInteger(i.row) || i.row < 1 || i.row > count || typeof i.reason !== 'string')) throw new Error('Invalid preview');
  if (p.warnings !== undefined && (!Array.isArray(p.warnings) || p.warnings.some(w => !w || !Number.isInteger(w.row) || w.row < 1 || w.row > count
    || !['travel', 'branch-unknown', 'teacher-overlap'].includes(w.reason)
    || (w.reason === 'teacher-overlap' && (typeof w.session_id !== 'string' || !w.session_id || typeof w.class_id !== 'string' || !w.class_id
      || typeof w.teacher_id !== 'string' || !w.teacher_id || !Number.isFinite(Date.parse(w.starts_at)) || !Number.isFinite(Date.parse(w.ends_at))
      || Date.parse(w.ends_at) <= Date.parse(w.starts_at))) || (w.reason === 'travel' && (
      typeof w.branch !== 'string' || typeof w.other_branch !== 'string' || !Number.isFinite(Date.parse(w.starts_at)) || !Number.isFinite(Date.parse(w.ends_at))
      || !Number.isFinite(w.gap_minutes) || w.gap_minutes < 0 || w.gap_minutes > 120
      || (w.other_row !== undefined && (!Number.isInteger(w.other_row) || w.other_row < 1 || w.other_row > count))))))) throw new Error('Invalid travel preview');
  if (p.rows.some(row => !row || (row.mixed?.group_id && (typeof row.mixed.group_id !== 'string' || !['highest', 'separate'].includes(row.mixed.pay_mode ?? '')
    || !Array.isArray(row.mixed.members) || !row.mixed.members.length || row.mixed.members.some(m => typeof m?.id !== 'string' || typeof m.class_id !== 'string'
      || !Number.isFinite(Date.parse(m.starts_at)) || !Number.isFinite(Date.parse(m.ends_at))))))) throw new Error('Invalid mixed preview');
  for (const {mixed} of p.rows) {
    if(mixed?.teacher_overlap_ok === undefined) continue;
    if(typeof mixed.teacher_overlap_ok !== 'boolean') throw new Error('Invalid approved overlap preview');
    if(mixed.teacher_overlap_ok && (p.scheduling_version !== 3 || mixed.group_id != null || mixed.pay_mode !== 'separate'
      || !Array.isArray(mixed.members) || !mixed.members.length || mixed.members.some(m => typeof m?.id !== 'string' || !m.id
        || typeof m.class_id !== 'string' || !m.class_id || typeof m.teacher_id !== 'string' || !m.teacher_id
        || !Number.isFinite(Date.parse(m.starts_at)) || !Number.isFinite(Date.parse(m.ends_at)) || Date.parse(m.ends_at)<=Date.parse(m.starts_at)))) {
      throw new Error('Invalid approved overlap preview');
    }
  }
  return p;
}
export function isDefiniteBatchFailure(error: unknown) {
  const code = (error as { code?: string })?.code ?? '';
  return /^(?:[0-9A-Z]{5}|PGRST\d{3})$/.test(code) && !code.startsWith('08');
}
