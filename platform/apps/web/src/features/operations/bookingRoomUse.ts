import { useQuery } from '@tanstack/react-query';
import { getSupabaseClient } from '../../lib/backend-client';
import { useAuth } from '../auth/AuthProvider';
import { bangkokInputToIso } from './domain';
import type { MeetingDraft } from './irregularBookingModel';
import { readAllRows, uuidKeys } from './pagedRead';
import type { Row } from './useOps';

// P2 of the class-setup plan (the Owner 14 Oct: "room for optional incase they will select room later or they can see
// the calendar itself to check what room has been used on that days"): while booking, each room is marked free or busy
// for the meeting's own time, and the meeting's day shows which rooms are in use. Read only; the server's own check
// (preview_session_batch) still decides.

export interface RoomUse { id: string; room_id: string | null; starts_at: string; ends_at: string; status?: string | null; room_shared?: boolean | null }

const DAY = /^\d{4}-\d{2}-\d{2}$/;
const nextDay = (day: string) => new Date(Date.parse(`${day}T00:00:00Z`) + 86_400_000).toISOString().slice(0, 10);

/** The Bangkok-day window [from, to) that covers every chosen date, or null when there is none. */
export function roomUseRange(days: readonly string[]): { from: string; to: string } | null {
  const valid = days.filter(day => DAY.test(day)).sort();
  if (!valid.length) return null;
  return { from: bangkokInputToIso(`${valid[0]}T00:00`), to: bangkokInputToIso(`${nextDay(valid.at(-1)!)}T00:00`) };
}

/** A meeting's own start and end, or null while its time or length is not valid yet. */
export function meetingSpan(meeting: Pick<MeetingDraft, 'day' | 'time' | 'minutes'>): { start: number; end: number } | null {
  if (!DAY.test(meeting.day) || !/^([01]\d|2[0-3]):[0-5]\d$/.test(meeting.time) || !(meeting.minutes > 0 && meeting.minutes <= 480)) return null;
  const start = Date.parse(bangkokInputToIso(`${meeting.day}T${meeting.time}`));
  return { start, end: start + meeting.minutes * 60_000 };
}

const live = (use: RoomUse) => use.status !== 'cancelled' && !!use.room_id;

/** The rooms already in use at any moment of this span (cancelled meetings free their room). */
export function busyRooms(uses: readonly RoomUse[], span: { start: number; end: number } | null): Set<string> {
  const busy = new Set<string>();
  if (!span) return busy;
  for (const use of uses) if (live(use) && Date.parse(use.starts_at) < span.end && Date.parse(use.ends_at) > span.start) busy.add(use.room_id!);
  return busy;
}

const clock = (iso: string) => new Date(Date.parse(iso) + 7 * 3_600_000).toISOString().slice(11, 16);

/** One Bangkok day's room use, room by room in the given order: each room's busy times, earliest first. */
export function roomDay(uses: readonly RoomUse[], rooms: readonly { id: string }[], day: string): { roomId: string; times: string[] }[] {
  const range = roomUseRange([day]);
  if (!range) return [];
  const from = Date.parse(range.from), to = Date.parse(range.to);
  const onDay = uses.filter(use => live(use) && Date.parse(use.starts_at) < to && Date.parse(use.ends_at) > from)
    .sort((a, b) => a.starts_at.localeCompare(b.starts_at));
  return rooms.map(room => ({ roomId: room.id, times: onDay.filter(use => use.room_id === room.id).map(use => `${clock(use.starts_at)}–${clock(use.ends_at)}`) }));
}

/** Every meeting on the chosen dates (one read for the whole span), for the free/busy marks and the day's rooms. */
export function useBookingRoomUse(days: readonly string[]) {
  const auth = useAuth();
  const range = roomUseRange(days);
  return useQuery({
    queryKey: ['booking-room-use', auth.session?.user.id, auth.profile?.org_id, range?.from, range?.to],
    enabled: !!auth.profile && !!range,
    queryFn: async () => {
      const client = await getSupabaseClient();
      return (await readAllRows<Row>(() => client.rpc('get_calendar_sessions', { p_from: range!.from, p_to: range!.to }), uuidKeys('id'))) as unknown as RoomUse[];
    },
  });
}
