import { buildSafeDay, dayRelations } from '../dayLanesModel';
import { denseCanonicalBranches, denseBranchIdentity, denseUnassignedBranch, type DenseDayEntry } from '../denseDayModel';
import { coverWorkload, indexCoverWorkload } from './coverWorkload';
type Row = Record<string, any>;

export type TodayInput = { sessions: Row[]; classes: Row[]; rooms: Row[]; profiles: Row[]; user_roles: Row[]; date: string; now: number; locale: 'en' | 'th' };
/** clash: one teacher in two meetings at once; room: two meetings in one unshared room; cover: no teacher booked. */
export type TodayIssue = { kind: 'clash' | 'room' | 'cover'; key: string; at: number; entries: DenseDayEntry[]; free?: number };
export type TodayBranch = { key: string; name: string; count: number; rooms: number; issues: number };
export type TodayHour = { hour: number; count: number; issue: boolean };

const HOUR = 3600000;
const start = (e: DenseDayEntry) => Date.parse(e.session.starts_at);
const end = (e: DenseDayEntry) => Date.parse(e.session.ends_at);

/** The school's day from the already-loaded, role-scoped rows. Counts only; no availability is promised. */
export function buildToday(input: TodayInput) {
  const day = buildSafeDay({ ...input, selectedDate: input.date }).filter(e => e.session.status === 'scheduled');
  const relations = dayRelations(day);
  const byId = new Map(day.map(e => [String(e.session.id), e]));
  const issues: TodayIssue[] = [];
  const pairs = new Set<string>();
  for (const e of day) {
    const id = String(e.session.id), r = relations.get(id)!;
    for (const [kind, partners] of [['clash', r.teacher], ['room', r.room]] as const) for (const other of partners) {
      const key = `${kind}:${[id, other].sort().join(':')}`;
      if (pairs.has(key)) continue;
      pairs.add(key);
      const entries = [e, byId.get(other)!].sort((a, b) => start(a) - start(b));
      issues.push({ kind, key, at: Math.max(start(entries[0]), start(entries[1])), entries });
    }
  }
  const teachers = input.profiles.filter(p => p.status === 'active' && input.user_roles.some(r => r.user_id === p.id && r.role === 'teacher'));
  const uncovered = day.filter(e => !e.teacherId);
  if (uncovered.length) {
    const workload = { ...input, selectedDate: input.date, sessions: day.map(e => e.session) };
    const index = indexCoverWorkload(workload);
    for (const e of uncovered) issues.push({ kind: 'cover', key: `cover:${e.session.id}`, at: start(e), entries: [e],
      free: coverWorkload(workload, e.session, teachers, index).filter(c => !c.busy.length && !c.travel.length).length });
  }
  issues.sort((a, b) => a.at - b.at || a.key.localeCompare(b.key));

  const flagged = new Set(issues.flatMap(i => i.entries.map(e => String(e.session.id))));
  const running = day.filter(e => start(e) <= input.now && input.now < end(e));
  const midnight = Date.parse(`${input.date}T00:00:00+07:00`);
  const hourOf = (ms: number) => Math.floor((ms - midnight) / HOUR);
  const first = Math.min(8, ...day.map(e => Math.max(0, hourOf(start(e)))));
  const last = Math.max(17, ...day.map(e => Math.min(23, hourOf(end(e) - 1))));
  const hours: TodayHour[] = [];
  for (let hour = first; hour <= last; hour++) {
    const inHour = day.filter(e => start(e) < midnight + (hour + 1) * HOUR && end(e) > midnight + hour * HOUR);
    hours.push({ hour, count: inHour.length, issue: inHour.some(e => flagged.has(String(e.session.id))) });
  }

  const branches = new Map<string, TodayBranch & { roomIds: Set<string> }>();
  for (const name of denseCanonicalBranches) {
    const { key } = denseBranchIdentity(name);
    branches.set(key, { key, name, count: 0, rooms: 0, issues: 0, roomIds: new Set() });
  }
  for (const e of day) {
    const row = branches.get(e.branchKey) ?? { key: e.branchKey, name: e.branchName, count: 0, rooms: 0, issues: 0, roomIds: new Set<string>() };
    row.count++;
    if (e.session.room_id) row.roomIds.add(e.session.room_id);
    branches.set(e.branchKey, row);
  }
  for (const issue of issues) for (const key of new Set(issue.entries.map(e => e.branchKey))) branches.get(key)!.issues++;
  const branchRows = [...branches.values()].map(({ roomIds, ...row }) => ({ ...row, rooms: roomIds.size }))
    .sort((a, b) => Number(a.key === denseUnassignedBranch) - Number(b.key === denseUnassignedBranch));

  const perTeacher = new Map<string, DenseDayEntry[]>();
  for (const e of day) if (e.teacherId) perTeacher.set(e.teacherId, [...perTeacher.get(e.teacherId) ?? [], e]);
  const clashes = issues.filter(i => i.kind === 'clash');
  const busy = [...perTeacher.values()].filter(rows => rows.length >= 5).sort((a, b) => b.length - a.length);
  const free = [...perTeacher.values()].filter(rows => !rows.some(e => start(e) <= input.now && input.now < end(e)))
    .map(rows => ({ entry: rows[0], until: rows.map(start).filter(ms => ms > input.now).sort((a, b) => a - b)[0] ?? null }))
    .sort((a, b) => (b.until ?? Number.MAX_SAFE_INTEGER) - (a.until ?? Number.MAX_SAFE_INTEGER));
  const workload = {
    switch: { count: new Set(clashes.map(i => i.entries[0].teacherId)).size, example: clashes[0]?.entries[0] },
    busy: { count: busy.length, example: busy[0] && { entry: busy[0][0], classes: busy[0].length } },
    free: { count: free.length, example: free[0] },
  };

  return {
    issues, hours, branches: branchRows, workload, flagged,
    running: running.length,
    classes: day.length,
    roomsInUse: new Set(running.map(e => e.session.room_id).filter(Boolean)).size,
    rooms: input.rooms.filter(r => r.active).length,
    teachers: perTeacher.size,
    next: day.filter(e => start(e) >= input.now).slice(0, 4),
  };
}
export type TodaySummary = ReturnType<typeof buildToday>;
