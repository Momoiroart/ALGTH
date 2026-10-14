import { isValidCalendarMonth, MAX_CALENDAR_MONTH, MIN_CALENDAR_MONTH } from './calendarModel';
import { buildSafeDay, dayConflicts, safeRoom, type Conflict } from './dayLanesModel';
import { denseBranchIdentity, denseCanonicalBranches, denseUnassignedBranch, filterDenseDay, type DenseDayEntry, type DenseDayInput } from './denseDayModel';

const DAY = 86_400_000;
const MINUTE = 60_000;
const OFFSET = 7 * 3_600_000;
const firstDate = `${MIN_CALENDAR_MONTH}-01`;
const lastDate = `${MAX_CALENDAR_MONTH}-31`;
const key = (value: number) => new Date(value).toISOString().slice(0, 10);

/** Validate a Gregorian date before Date can silently roll an invalid day over. */
export function isCalendarDate(date: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !isValidCalendarMonth(date.slice(0, 7))) return false;
  const value = Date.parse(`${date}T00:00:00Z`);
  return Number.isFinite(value) && key(value) === date;
}

/** Sunday first, matching the existing Month calendar. Date keys use UTC only
 * for arithmetic; the read window is always midnight in Asia/Bangkok. */
export function calendarWeek(date: string) {
  if (!isCalendarDate(date)) throw new RangeError('Invalid calendar date');
  const value = Date.parse(`${date}T00:00:00Z`);
  const start = value - new Date(value).getUTCDay() * DAY;
  const days = Array.from({ length: 7 }, (_, index) => {
    const date = key(start + index * DAY);
    return { date, available: date >= firstDate && date <= lastDate };
  });
  return {
    days,
    from: new Date(Math.max(start, Date.parse(`${firstDate}T00:00:00Z`)) - OFFSET).toISOString(),
    to: new Date(Math.min(start + 7 * DAY, Date.parse(`${lastDate}T00:00:00Z`) + DAY) - OFFSET).toISOString(),
  };
}

/** Keep the chosen weekday, clamping only within a partly supported edge week.
 * An empty destination disables navigation beyond the supported calendar. */
export function moveCalendarWeek(date: string, direction: -1 | 1): string {
  if (!isCalendarDate(date)) return '';
  const target = key(Date.parse(`${date}T00:00:00Z`) + direction * 7 * DAY);
  const bounded = target < firstDate ? firstDate : target > lastDate ? lastDate : target;
  return calendarWeek(bounded).days[0].date === calendarWeek(date).days[0].date ? '' : bounded;
}

export function moveCalendarDay(date: string, direction: -1 | 1): string {
  if (!isCalendarDate(date)) return '';
  const target = key(Date.parse(`${date}T00:00:00Z`) + direction * DAY);
  return isCalendarDate(target) ? target : '';
}

export interface WeekCard {
  entry: DenseDayEntry;
  /** Exact clipped minutes since this day's Bangkok midnight; no minimum height. */
  start: number;
  end: number;
  column: number;
  columns: number;
  /** Room-lane position on a crowded day; unset on quiet days. */
  laneColumn?: number;
  laneColumns?: number;
  conflict: Conflict;
}

/** The calendar's room filter value for meetings that have no room yet (P2 of the class-setup plan). */
export const NO_ROOM_YET = 'none';
export const roomMatches = (filter: string | undefined, roomId: unknown) => !filter || (filter === NO_ROOM_YET ? !roomId : roomId === filter);

export interface WeekFilters {
  /** Role-visible meetings before optional user filters, for honest empties. */
  scopeIds?: ReadonlySet<string>;
  branchKey?: string;
  roomId?: string;
  teacherId?: string;
  query?: string;
  /** Existing class/course/status filters may reduce visible IDs, never the
   * authorized conflict source. The caller enforces teacher display scope here. */
  visibleIds?: ReadonlySet<string>;
}

/** Partition actual intervals, not painted rectangles. A connected overlap
 * cluster shares a column count; isolated later meetings regain the full width. */
function partition(cards: WeekCard[]): WeekCard[] {
  let cluster: WeekCard[] = [];
  let occupied: number[] = [];
  let end = -1;
  const finish = () => {
    for (const card of cluster) card.columns = occupied.length;
    cluster = [];
    occupied = [];
  };
  for (const card of cards) {
    if (card.start >= end) finish();
    let column = occupied.findIndex(until => until <= card.start);
    if (column < 0) column = occupied.length;
    occupied[column] = card.end;
    card.column = column;
    cluster.push(card);
    end = Math.max(card.end, end);
  }
  finish();
  return cards;
}

/** A day is crowded once this many meetings sit side by side. Quiet days keep the plain layout. */
export const WEEK_CROWDED_COLUMNS = 4;
const ONLINE = denseBranchIdentity('Online').key;
const branchRank = (key: string) => {
  const canonical = denseCanonicalBranches.findIndex(name => denseBranchIdentity(name).key === key);
  return canonical >= 0 ? canonical : key === denseUnassignedBranch ? Number.MAX_SAFE_INTEGER : denseCanonicalBranches.length;
};

/** One booked room of a crowded day. offset and units count card columns from the day's left edge. */
export interface WeekLane { key: string; label: string; branchKey: string; offset: number; units: number }

/** Crowded days: every booked room keeps one lane all day, ordered by branch then room; meetings without a
 * room share the last lane. Meetings that overlap inside one lane (a room clash, or an allowed shared room)
 * sit side by side in that lane, so every meeting stays a full card and a clash is two cards under one room. */
function roomLanes(cards: WeekCard[]): WeekLane[] {
  const groups = new Map<string, { lane: WeekLane; cards: WeekCard[] }>();
  for (const card of cards) {
    const room = card.entry.session.room_id;
    const key = room ? `${card.entry.branchKey}/${room}` : 'unassigned';
    const group = groups.get(key) ?? { lane: { key, label: card.entry.roomName, branchKey: room ? card.entry.branchKey : denseUnassignedBranch, offset: 0, units: 1 }, cards: [] };
    group.cards.push(card);
    groups.set(key, group);
  }
  const ordered = [...groups.values()].sort((a, b) => Number(a.lane.key === 'unassigned') - Number(b.lane.key === 'unassigned')
    || branchRank(a.lane.branchKey) - branchRank(b.lane.branchKey) || a.lane.branchKey.localeCompare(b.lane.branchKey)
    || a.lane.label.localeCompare(b.lane.label, undefined, { numeric: true }) || a.lane.key.localeCompare(b.lane.key));
  let offset = 0;
  for (const group of ordered) {
    const occupied: number[] = [];
    for (const card of group.cards) {
      let track = occupied.findIndex(until => until <= card.start);
      if (track < 0) track = occupied.length;
      occupied[track] = card.end;
      card.laneColumn = offset + track;
    }
    group.lane.offset = offset;
    group.lane.units = occupied.length;
    offset += occupied.length;
  }
  for (const card of cards) card.laneColumns = offset;
  return ordered.map(group => group.lane);
}

export interface WeekRoomUse {
  /** Minutes since midnight of the hour this row describes. */
  hour: number;
  /** Physical branches: rooms needed (distinct booked rooms plus meetings still without a room) against rooms the branch has. */
  branches: { key: string; need: number; total: number; state: 'free' | 'full' | 'over' }[];
  online: number;
  /** Meetings with no room and no branch to count them under. */
  noRoom: number;
}

/** Rooms in use per hour, from every scheduled meeting the calendar loaded for the day (before display filters). */
function roomUse(entries: DenseDayEntry[], rooms: DenseDayInput['rooms'], midnight: number, from: number, to: number): WeekRoomUse[] {
  const totals = new Map<string, number>();
  for (const room of rooms) {
    if (room.active === false) continue;
    const key = denseBranchIdentity(safeRoom(room).branch).key;
    if (key !== ONLINE && key !== denseUnassignedBranch) totals.set(key, (totals.get(key) ?? 0) + 1);
  }
  const live = entries.filter(entry => entry.session.status === 'scheduled').map(entry => ({ entry,
    start: (Date.parse(entry.session.starts_at) - midnight) / MINUTE, end: (Date.parse(entry.session.ends_at) - midnight) / MINUTE }));
  const rows: WeekRoomUse[] = [];
  for (let hour = from; hour < to; hour += 60) {
    const now = live.filter(item => item.start < hour + 60 && item.end > hour);
    const used = new Map<string, Set<string>>(), loose = new Map<string, number>();
    let online = 0, noRoom = 0;
    for (const { entry } of now) {
      const key = entry.branchKey;
      if (key === ONLINE) online++;
      else if (key === denseUnassignedBranch) noRoom++;
      else if (entry.session.room_id) used.set(key, (used.get(key) ?? new Set()).add(entry.session.room_id));
      else loose.set(key, (loose.get(key) ?? 0) + 1);
    }
    const keys = [...new Set([...used.keys(), ...loose.keys()])].sort((a, b) => branchRank(a) - branchRank(b) || a.localeCompare(b));
    rows.push({ hour, online, noRoom, branches: keys.map(key => {
      const need = (used.get(key)?.size ?? 0) + (loose.get(key) ?? 0), total = totals.get(key) ?? 0;
      return { key, need, total, state: need > total ? 'over' : need === total ? 'full' : 'free' };
    }) });
  }
  return rows;
}

/** A bounded, colour-independent Week projection. It retains the safe W9
 * labels, never pupil data/notes, and computes warnings before display filters.
 * Warnings describe only authorized rows loaded by the calendar, not a global
 * booking-availability guarantee. */
export function buildWeekCalendar(input: DenseDayInput, filters: WeekFilters = {},
  courseForSession?: Parameters<typeof buildSafeDay>[1]) {
  const week = calendarWeek(input.selectedDate);
  let from = 8 * 60, to = 21 * 60;
  const days = week.days.map(day => {
    const entries = day.available ? buildSafeDay({ ...input, selectedDate: day.date }, courseForSession) : [];
    const flags = dayConflicts(entries);
    const scopeIds = filters.scopeIds ?? filters.visibleIds;
    const scoped = entries.filter(entry => (!scopeIds || scopeIds.has(entry.session.id))
      // Standalone callers historically use teacherId as their role scope.
      // CalendarTab supplies explicit scopeIds before all user filters.
      && (filters.scopeIds !== undefined || !filters.teacherId || entry.teacherId === filters.teacherId));
    const visible = filterDenseDay(scoped, filters).filter(entry => (!filters.visibleIds || filters.visibleIds.has(entry.session.id))
      && (!filters.teacherId || entry.teacherId === filters.teacherId)
      && roomMatches(filters.roomId, entry.session.room_id));
    const midnight = Date.parse(`${day.date}T00:00:00+07:00`);
    const cards = visible.map((entry): WeekCard => ({
      entry,
      start: Math.max(0, (Date.parse(entry.session.starts_at) - midnight) / MINUTE),
      end: Math.min(1440, (Date.parse(entry.session.ends_at) - midnight) / MINUTE),
      column: 0, columns: 1,
      conflict: flags.get(entry.session.id)!,
    })).sort((a, b) => a.start - b.start || a.end - b.end || String(a.entry.session.id).localeCompare(String(b.entry.session.id)));
    for (const card of cards) {
      from = Math.min(from, Math.floor(card.start / 60) * 60);
      to = Math.max(to, Math.ceil(card.end / 60) * 60);
    }
    partition(cards);
    const crowded = Math.max(1, ...cards.map(card => card.columns)) >= WEEK_CROWDED_COLUMNS;
    const lanes = crowded ? roomLanes(cards) : [];
    return { ...day, cards, crowded, lanes, entries, midnight, scopeCount: scoped.length,
      // Affected visible meetings, not conflict pairs; shared rooms aren't warnings.
      conflictCount: cards.filter(card => card.conflict.teacher || card.conflict.room).length };
  });
  return { readRange: { from: week.from, to: week.to }, from, to,
    days: days.map(({ entries, midnight, ...day }) => ({ ...day, units: Math.max(1, ...day.cards.map(card => card.laneColumns ?? 1)),
      roomUse: day.crowded ? roomUse(entries, input.rooms, midnight, from, to) : [] })) };
}
