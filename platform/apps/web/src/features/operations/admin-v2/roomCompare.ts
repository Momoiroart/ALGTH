import { dayConflicts } from '../dayLanesModel';
import { buildDenseDay, denseBranchIdentity, type DenseDayInput } from '../denseDayModel';

type Row = Record<string, any>;
export interface RoomCandidate { room: Row; shared: boolean; remainingIssues: number }
/** A read-only shortlist over loaded authorized sessions, never a booking guarantee. */
export function compareRooms(input: DenseDayInput, session: Row): RoomCandidate[] {
  if (session.status !== 'scheduled' || !Number.isFinite(Date.parse(session.starts_at))
    || !Number.isFinite(Date.parse(session.ends_at)) || Date.parse(session.ends_at) <= Date.parse(session.starts_at)) return [];
  const originalRoom = input.rooms.find(room => room.id === session.room_id);
  const branch = denseBranchIdentity(originalRoom?.branch);
  if (!branch.name) return [];
  const roomById = new Map(input.rooms.map(room => [room.id, room]));
  const entryFor = (row: Row) => {
    if (!Number.isFinite(Date.parse(row.starts_at))) return [];
    return buildDenseDay({ ...input, selectedDate: new Date(Date.parse(row.starts_at) + 7 * 3600000).toISOString().slice(0, 10),
      sessions: [{ ...row, room_shared: typeof row.room_shared === 'boolean' ? row.room_shared : roomById.get(row.room_id)?.allow_shared }] });
  };
  const original = entryFor(session)[0];
  if (!original) return [];
  const peers = [...new Map(input.sessions.filter(row => row.id !== session.id).flatMap(entryFor).map(entry => [entry.session.id, entry])).values()];
  return input.rooms.filter(room => room.active === true && room.id !== session.room_id
    && denseBranchIdentity(room.branch).key === branch.key)
    .flatMap(room => {
      const candidate = { ...session, room_id: room.id, room_shared: room.allow_shared === true };
      // dayConflicts compares full timestamps, including the following day.
      const conflicts = peers.map(peer => dayConflicts([{ ...original, session:candidate }, peer]).get(session.id)!);
      if (conflicts.some(conflict => conflict.room)) return [];
      return [{ room, shared: candidate.room_shared, remainingIssues: conflicts.filter(conflict => conflict.teacher).length + (original.teacherId ? 0 : 1) }];
    }).sort((a, b) => String(a.room.name).localeCompare(String(b.room.name), undefined, { numeric: true }));
}
