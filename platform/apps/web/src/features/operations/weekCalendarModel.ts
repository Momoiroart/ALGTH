import { isValidCalendarMonth, MAX_CALENDAR_MONTH, MIN_CALENDAR_MONTH } from './calendarModel';
import { buildSafeDay, dayConflicts, type Conflict } from './dayLanesModel';
import { filterDenseDay, type DenseDayEntry, type DenseDayInput } from './denseDayModel';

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
  conflict: Conflict;
}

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
      && (!filters.roomId || entry.session.room_id === filters.roomId));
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
    return { ...day, cards: partition(cards), scopeCount: scoped.length,
      // Affected visible meetings, not conflict pairs; shared rooms aren't warnings.
      conflictCount: cards.filter(card => card.conflict.teacher || card.conflict.room).length };
  });
  return { readRange: { from: week.from, to: week.to }, days, from, to };
}
