import { bangkokInputToIso } from './domain';
import { validRateDay } from './coursePayDefaults';
export interface MeetingDraft { day: string; time: string; minutes: number; teacher: string; room: string }
export interface BatchDraft { classId: string; round: string; kind: string; payKind: string | null; levels: string[]; meetings: MeetingDraft[] }
export interface BatchIssue { row: number; other_row?: number; reason: string }
export interface BatchPreview { rows: Record<string, unknown>[]; issues: BatchIssue[]; round: number | null; settings: Record<string, unknown> }
export function validMeeting(row: MeetingDraft) {
  return validRateDay(row.day) && /^([01]\d|2[0-3]):[0-5]\d$/.test(row.time) && Number.isInteger(row.minutes) && row.minutes >= 15 && row.minutes <= 480 && !!row.teacher;
}
export function validBatch(draft: BatchDraft) {
  return !!draft.classId && (!draft.round || /^[1-9]\d{0,3}$/.test(draft.round)) && draft.meetings.length >= 1 && draft.meetings.length <= 60 && draft.meetings.every(validMeeting);
}
export function batchArgs(draft: BatchDraft) {
  return { p_class: draft.classId, p_round: draft.round ? Number(draft.round) : null, p_kind: draft.kind,
    p_pay_kind: draft.payKind, p_course_levels: draft.levels,
    p_meetings: [...draft.meetings].sort((a, b) => a.day.localeCompare(b.day) || a.time.localeCompare(b.time)).map(row => ({
      starts_at: bangkokInputToIso(`${row.day}T${row.time}`), minutes: row.minutes, teacher_id: row.teacher, room_id: row.room || null,
    })) };
}
export function parseBatchPreview(value: unknown, count: number): BatchPreview {
  const p = value as BatchPreview;
  if (!p || !Array.isArray(p.rows) || p.rows.length !== count || !Array.isArray(p.issues) || !p.settings || typeof p.settings !== 'object'
    || p.issues.some(i => !Number.isInteger(i.row) || i.row < 1 || i.row > count || typeof i.reason !== 'string')) throw new Error('Invalid preview');
  return p;
}
export function isDefiniteBatchFailure(error: unknown) {
  const code = (error as { code?: string })?.code ?? '';
  return /^(?:[0-9A-Z]{5}|PGRST\d{3})$/.test(code) && !code.startsWith('08');
}
