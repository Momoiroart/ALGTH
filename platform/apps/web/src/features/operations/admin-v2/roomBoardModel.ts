import { denseBranchIdentity, type DenseDayInput, type DenseDayEntry } from '../denseDayModel';

import { buildSafeDay } from '../dayLanesModel';
import { inBranchScope, toBranchKeys, type BranchCompare, type BranchKeys } from './branchCompareModel';

export interface BoardMeeting { entry: DenseDayEntry; start: number; end: number; lane: number }
export interface BoardIssue { id: string; kind: 'room' | 'teacher' | 'cover' | 'shared' | 'permitted' | 'mixed'; entries: DenseDayEntry[]; start: number; end: number }
export const isActionableIssue = (issue: BoardIssue) => issue.kind === 'teacher' || issue.kind === 'cover';

/** A line joining two classes, with the reason it is drawn (card a9-calendar). */
export interface OverlapLink {
  id: string; reason: 'room' | 'teacher' | 'travel'; entries: [DenseDayEntry, DenseDayEntry];
  /** Minutes after midnight where the line sits. */
  at: number;
  /** Overlap length, or the gap for travel and back-to-back. */
  minutes: number;
  /** Allowed by the school, or not a problem (a shared room, a permitted overlap, back-to-back with Online). */
  approved: boolean; backToBack: boolean;
}
/** Same room and same teacher come from the board issues; travel and back-to-back from the branch compare. */
export function overlapLinks(issues: BoardIssue[], compare: BranchCompare | null): OverlapLink[] {
  const pair = (entries: DenseDayEntry[]) => entries.map(entry => String(entry.session.id)).sort().join(':');
  const links: OverlapLink[] = issues.filter(issue => issue.kind !== 'cover' && issue.entries.length === 2).map(issue => ({
    id: issue.id, reason: issue.kind === 'teacher' || issue.kind === 'permitted' ? 'teacher' : 'room',
    entries: issue.entries as [DenseDayEntry, DenseDayEntry], at: (issue.start + issue.end) / 2, minutes: issue.end - issue.start,
    approved: !isActionableIssue(issue), backToBack: false,
  }));
  const drawn = new Set(links.map(link => pair(link.entries)));
  for (const link of compare?.links ?? []) {
    // A cross-branch overlap is already a teacher issue; keep it only if the issue could not be built (a class without a room).
    if (drawn.has(pair(link.entries))) continue;
    links.push({ id: link.id, reason: link.kind === 'travel' ? 'travel' : 'teacher', entries: link.entries, at: link.at, minutes: link.minutes,
      approved: link.kind === 'backToBack' || link.approved, backToBack: link.kind === 'backToBack' });
  }
  return links;
}
export function buildRoomBoard(input: DenseDayInput, lens: 'rooms' | 'teachers' = 'rooms', branchKey: string | BranchKeys = '') {
  const scope = toBranchKeys(branchKey);
  const midnight = new Date(`${input.selectedDate}T00:00:00+07:00`).getTime();
  const roomsById = new Map(input.rooms.map(room => [room.id, room]));
  const allEntries = buildSafeDay({ ...input, sessions: input.sessions.map(session => ({ ...session, room_shared: typeof session.room_shared === 'boolean' ? session.room_shared : roomsById.get(session.room_id)?.allow_shared })) });
  const entries = allEntries.filter(e => inBranchScope(scope, e.branchKey));
  const minutes = (value: string) => (new Date(value).getTime() - midnight) / 60000;
  const start = Math.min(480, ...entries.map(e => Math.max(0, Math.floor(minutes(e.session.starts_at) / 60) * 60)));
  const end = Math.max(1080, ...entries.map(e => Math.min(1440, Math.ceil(minutes(e.session.ends_at) / 60) * 60)));
  const issues: BoardIssue[] = [];
  const live = allEntries.filter(e => e.session.status === 'scheduled');
  for (let i = 0; i < live.length; i++) {
    const a = live[i];
    if (!a.teacherId) issues.push({ id: `cover:${a.session.id}`, kind: 'cover', entries: [a], start: Math.max(0, minutes(a.session.starts_at)), end: Math.min(1440, minutes(a.session.ends_at)) });
    for (let j = i + 1; j < live.length; j++) {
      const b = live[j];
      const from = Math.max(0, minutes(a.session.starts_at), minutes(b.session.starts_at));
      const to = Math.min(1440, minutes(a.session.ends_at), minutes(b.session.ends_at));
      if (from >= to) continue;
      const pair = [a, b].sort((x, y) => String(x.session.id).localeCompare(String(y.session.id)));
      const knownRooms = !!a.session.room_id && !!b.session.room_id
        && roomsById.has(a.session.room_id) && roomsById.has(b.session.room_id);
      if (!a.teacherId || !b.teacherId || !a.session.room_id || !b.session.room_id) continue;
      const sameRoom = a.session.room_id === b.session.room_id;
      const sameTeacher = a.teacherId === b.teacherId;
      // D2 is a board classification, not a stored mixed group or a payroll decision.
      const kind = sameRoom ? knownRooms ? sameTeacher ? 'mixed' : 'shared' : null
        : sameTeacher ? a.session.teacher_overlap_ok || b.session.teacher_overlap_ok ? 'permitted' : 'teacher'
          : null;
      if (kind) issues.push({ id: `${kind}:${pair.map(e => e.session.id).join(':')}`, kind, entries: pair, start: from, end: to });
    }
  }
  const rooms = input.rooms.filter(room => (room.active !== false || entries.some(e => e.session.room_id === room.id)) && inBranchScope(scope, denseBranchIdentity(room.branch).key));
  const known = new Set(input.rooms.map(room => room.id));
  const roomRows = [...rooms.map(room => ({ id: String(room.id), name: String(room.name ?? ''), branch: denseBranchIdentity(room.branch) })),
    ...(entries.some(e => !known.has(e.session.room_id)) ? [{ id: '__unassigned', name: '', branch: denseBranchIdentity('') }] : [])];
  const teacherRows = [...new Map(entries.map(e => [e.teacherId || '__unassigned', { id: e.teacherId || '__unassigned', name: e.teacherName, branch: denseBranchIdentity('') }])).values()];
  const rows = lens === 'rooms' ? roomRows : teacherRows;
  rows.sort((a, b) => a.branch.name.localeCompare(b.branch.name) || a.name.localeCompare(b.name, undefined, { numeric: true }));
  return { start, end, issues: issues.filter(issue => issue.entries.some(e => inBranchScope(scope, e.branchKey))).sort((a, b) => Number(isActionableIssue(b)) - Number(isActionableIssue(a)) || a.start - b.start || a.id.localeCompare(b.id)), rows: rows.map(row => {
    const ends: number[] = [];
    const meetings: BoardMeeting[] = entries.filter(e => lens === 'teachers' ? (e.teacherId || '__unassigned') === row.id : row.id === '__unassigned' ? !known.has(e.session.room_id) : e.session.room_id === row.id)
      .sort((a, b) => minutes(a.session.starts_at) - minutes(b.session.starts_at) || String(a.session.id).localeCompare(String(b.session.id)))
      .map(entry => {
        const from = Math.max(0, minutes(entry.session.starts_at)), to = Math.min(1440, minutes(entry.session.ends_at));
        let lane = ends.findIndex(value => value <= from);
        if (lane < 0) lane = ends.length;
        ends[lane] = Math.max(to, from + (end - start) * 44 / 1020);
        return { entry, start: from, end: to, lane };
      });
    return { ...row, meetings, lanes: Math.max(1, ends.length) };
  }) };
}
