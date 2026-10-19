import { buildDenseDay, denseBranchIdentity, type DenseDayInput, type DenseDayEntry } from '../denseDayModel';

export interface BoardMeeting { entry: DenseDayEntry; start: number; end: number; lane: number }
export function buildRoomBoard(input: DenseDayInput) {
  const midnight = new Date(`${input.selectedDate}T00:00:00+07:00`).getTime();
  const entries = buildDenseDay(input);
  const minutes = (value: string) => (new Date(value).getTime() - midnight) / 60000;
  const start = Math.min(540, ...entries.map(e => Math.max(0, Math.floor(minutes(e.session.starts_at) / 60) * 60)));
  const end = Math.max(1020, ...entries.map(e => Math.min(1440, Math.ceil(minutes(e.session.ends_at) / 60) * 60)));
  const rooms = input.rooms.filter(room => room.active !== false || entries.some(e => e.session.room_id === room.id));
  const known = new Set(rooms.map(room => room.id));
  const rows = [...rooms.map(room => ({ id: String(room.id), name: String(room.name ?? ''), branch: denseBranchIdentity(room.branch) })),
    ...(entries.some(e => !known.has(e.session.room_id)) ? [{ id: '__unassigned', name: '', branch: denseBranchIdentity('') }] : [])];
  rows.sort((a, b) => a.branch.name.localeCompare(b.branch.name) || a.name.localeCompare(b.name, undefined, { numeric: true }));
  return { start, end, rows: rows.map(room => {
    const ends: number[] = [];
    const meetings: BoardMeeting[] = entries.filter(e => room.id === '__unassigned' ? !known.has(e.session.room_id) : e.session.room_id === room.id)
      .sort((a, b) => minutes(a.session.starts_at) - minutes(b.session.starts_at) || String(a.session.id).localeCompare(String(b.session.id)))
      .map(entry => {
        const from = Math.max(0, minutes(entry.session.starts_at)), to = Math.min(1440, minutes(entry.session.ends_at));
        let lane = ends.findIndex(value => value <= from);
        if (lane < 0) lane = ends.length;
        // The narrowest desktop track is 1020px. Reserve the 44px hit target
        // as well as the real duration, so very short meetings do not overlap.
        ends[lane] = Math.max(to, from + (end - start) * 44 / 1020);
        return { entry, start: from, end: to, lane };
      });
    return { ...room, meetings, lanes: Math.max(1, ends.length) };
  }) };
}
