import type { getSupabaseClient } from '../../lib/backend-client';
import { readAllRows, uuidKeys } from './pagedRead';
import type { Row } from './useOps';
import { validRateDay } from './coursePayDefaults';

export interface ClassDetails extends Record<string, unknown> {
  org_id: string; class_id: string; default_room_id: string | null; current_round: number | null; colour: string | null; revision: number;
}
export interface ClassDetailsDraft { room: string; round: string; colour: string; revision: number }
export const classDetailsDraft = (row?: ClassDetails | null): ClassDetailsDraft => ({
  room: row?.default_room_id ?? '', round: row?.current_round == null ? '' : String(row.current_round), colour: row?.colour ?? '', revision: row?.revision ?? 0,
});
export const validClassDetails = (draft: ClassDetailsDraft) => (!draft.round || (/^[1-9]\d{0,3}$/.test(draft.round)))
  && (!draft.colour || /^#[0-9a-fA-F]{6}$/.test(draft.colour));
export const classDetailsArgs = (id: string, draft: ClassDetailsDraft) => ({ p_class: id, p_revision: draft.revision,
  p_room: draft.room || null, p_round: draft.round ? Number(draft.round) : null, p_colour: draft.colour.toLowerCase() || null });

export async function loadClassDetails(client: Awaited<ReturnType<typeof getSupabaseClient>>, classId: string) {
  const result = await client.from('class_operations_details').select('*').eq('class_id', classId).maybeSingle();
  if (result.error) {
    if (['42P01', 'PGRST205'].includes(result.error.code)) return { available: false, details: null };
    throw new Error('Class details unavailable');
  }
  return { available: true, details: result.data as ClassDetails | null };
}
export async function loadClassMeetings(client: Awaited<ReturnType<typeof getSupabaseClient>>, classId: string, round: number | null, teacherId?: string) {
  // No unbounded, all-history fallback for legacy classes without a round.
  if (round === null) return [];
  // The server ranks the whole round before applying the teacher's own-row scope.
  const rows = await readAllRows<Row>(() => {
    const query = client.rpc('class_round_meetings', { p_class: classId, p_round: round });
    // Preserve the teacher view for a user who also holds the admin role.
    return teacherId ? query.eq('teacher_id', teacherId) : query;
  }, uuidKeys('id'));
  return rows.sort((a, b) => String(a.starts_at).localeCompare(String(b.starts_at)) || String(a.id).localeCompare(String(b.id)));
}

/** Fetch just the selected meeting's live label while the full list stays closed. */
export async function loadRoundMeeting(client: Awaited<ReturnType<typeof getSupabaseClient>>, classId: string, round: number, meetingId: string) {
  const result = await client.rpc('class_round_meetings', { p_class: classId, p_round: round }).eq('id', meetingId).maybeSingle();
  if (result.error || !result.data) throw new Error('Meeting number unavailable');
  return result.data as Row;
}

/** Only non-contact class facts. Never reconstruct a personal contact line. */
export function classInfoLine(row: Row, course: string, teacher: string, room: string) {
  return [row.code, row.name, course, row.branch, teacher, room].filter(value => typeof value === 'string' && value.trim()).join(' · ');
}

export function validClassDates(start: string, end: string) {
  return (!start || validRateDay(start)) && (!end || validRateDay(end)) && (!start || !end || end >= start);
}
export type QuickClassPayload = { id: string; org_id: string; name: string; teacher_id: string | null; [key: string]: unknown };
/** A UUID held for the lifetime of an uncertain attempt prevents a lost reply creating two classes. */
export async function createClassOnce(client: Awaited<ReturnType<typeof getSupabaseClient>>, payload: QuickClassPayload) {
  const receipt = async () => {
    const r = await client.from('classes').select('id').eq('org_id', payload.org_id).eq('id', payload.id).maybeSingle();
    if (r.error) throw r.error;
    return !!r.data;
  };
  try {
    if (await receipt()) return { error: null, uncertain: false };
    const result = await client.from('classes').insert(payload);
    if (!result.error) return { error: null, uncertain: false };
    if (await receipt()) return { error: null, uncertain: false };
    // Postgres errors mean the insert rolled back. Transport errors cannot prove that.
    const definite = /^(?:[0-9A-Z]{5}|PGRST\d{3})$/.test(result.error.code ?? '') && !result.error.code.startsWith('08');
    return { error: result.error, uncertain: !definite };
  } catch {
    return { error: { message: 'Unconfirmed class creation' }, uncertain: true };
  }
}
