// The week timetable of one viewer's own classes (a parent's child, or the learner). Pure, so it can be unit tested.
// It has no staff concepts: no conflicts, class status, filters or export. The week geometry (Monday first since
// 13 Nov, like the Month grid; Bangkok time), the branch tone and its rule (the room's branch, else the class's own) are taken from the staff calendar's
// code, so a class gets the colour the staff see as long as both read the same room and class rows. The pages read
// those rows themselves, so a room or class the viewer cannot read still leaves the "other" colour here.
import { calendarBranchTone } from '../operations/CalendarAppearance';
import { safeRoom } from '../operations/dayLanesModel';
import { denseBranchIdentity } from '../operations/denseDayModel';
import { isCalendarDate, moveCalendarWeek } from '../operations/weekCalendarModel';

/** No family or learner page reads the staff's cancel reason (Owner, 8 Oct): it may concern one family. */
export type ScheduleSession = { id: string; class_id: string; starts_at: string; ends_at: string; status: string; kind: string; room_id: string | null };
export type ScheduleRoom = { id: string; name: string; branch?: string | null };
export type ScheduleView = 'week' | 'month';
/** The class's own branch (classes.branch), the colour of a meeting with no room or a room with no branch. */
export type ClassBranch = (classId: string) => string | null | undefined;
const noClassBranch: ClassBranch = () => '';
export type SessionState = 'cancelled' | 'done' | 'now' | 'scheduled';

/** What a class is at `now`: cancelled, finished (by its end, not its start), happening now, or still to come. */
export function sessionState(session: Pick<ScheduleSession, 'status' | 'starts_at' | 'ends_at'>, now = Date.now()): SessionState {
  if (session.status === 'cancelled') return 'cancelled';
  if (Date.parse(session.ends_at) < now) return 'done';
  return Date.parse(session.starts_at) <= now ? 'now' : 'scheduled';
}

const DAY_MS = 86_400_000;
const MINUTE_MS = 60_000;
/** Screen pixels per minute, the staff Week's own scale: a block's height is its real length, with no minimum. */
export const SCHEDULE_SCALE = 1.5;

const BANGKOK_MS = 7 * 60 * MINUTE_MS;
const dayKey = (ms: number) => new Date(ms).toISOString().slice(0, 10);
/** The seven Bangkok days (Monday first, as the Month grid and Thai schools: Relief run-now C2, 13 Nov) of the week
 * holding `date` ('YYYY-MM-DD'). The staff Week keeps its own Sunday-first geometry. */
export function scheduleWeekDays(date: string) {
  if (!isCalendarDate(date)) throw new RangeError('Invalid calendar date');
  const value = Date.parse(`${date}T00:00:00Z`);
  const monday = value - ((new Date(value).getUTCDay() + 6) % 7) * DAY_MS;
  return Array.from({ length: 7 }, (_, index) => dayKey(monday + index * DAY_MS));
}
/** The same weekday one week earlier or later; '' at the edge of the supported calendar (the button is then disabled). */
export const moveScheduleWeek = (date: string, direction: -1 | 1) => moveCalendarWeek(date, direction);

/** The instants to ask for: the pages read meetings by their start, so the window opens one day early. A class that
 * began on Sunday night and ends after midnight is then still drawn on Monday; buildScheduleWeek drops the rest. */
export function weekReadRange(date: string) {
  const days = scheduleWeekDays(date);
  const monday = Date.parse(`${days[0]}T00:00:00Z`) - BANGKOK_MS;
  return { from: new Date(monday - DAY_MS).toISOString(), to: new Date(monday + 7 * DAY_MS).toISOString() };
}

/** The day Week opens on when coming from a month (month is 0-11): today when it is in that month, else its first. */
export function weekAnchor(year: number, month: number, today: string) {
  const key = `${String(year).padStart(4, '0')}-${String(month + 1).padStart(2, '0')}`;
  if (today.startsWith(`${key}-`)) return today;
  return isCalendarDate(`${key}-01`) ? `${key}-01` : today;
}

/** samyan, pinklao, eakamai or online as the staff calendar derives it: the meeting's room's branch, else the class's
 * own branch (an online class often has no room); 'other' when neither is known. A class name is never read for it. */
export function sessionTone(session: Pick<ScheduleSession, 'room_id' | 'class_id'>, rooms: ReadonlyMap<string, ScheduleRoom>, classBranch: ClassBranch = noClassBranch) {
  const room = session.room_id ? rooms.get(session.room_id) : undefined;
  return calendarBranchTone(denseBranchIdentity(safeRoom(room).branch || safeRoom({ branch: classBranch(session.class_id) }).branch).key);
}

export interface ScheduleCard {
  session: ScheduleSession;
  tone: string;
  cancelled: boolean;
  /** Minutes since this day's Bangkok midnight, clipped to the day. */
  start: number;
  end: number;
  /** Side by side when the viewer's own classes overlap: this card's column of `columns`. */
  column: number;
  columns: number;
  startedBefore: boolean;
  endsAfter: boolean;
}
export interface ScheduleDay { date: string; cards: ScheduleCard[] }

/** Real intervals, not painted boxes: meetings that overlap (directly or through a third) share a column count; a
 * later meeting standing alone takes the full width again. */
function sideBySide(cards: ScheduleCard[]) {
  let cluster: ScheduleCard[] = []; let occupied: number[] = []; let end = -1;
  const finish = () => { for (const card of cluster) card.columns = occupied.length; cluster = []; occupied = []; };
  for (const card of cards) {
    if (card.start >= end) finish();
    let column = occupied.findIndex(until => until <= card.start);
    if (column < 0) column = occupied.length;
    occupied[column] = card.end; card.column = column; cluster.push(card);
    end = Math.max(end, card.end);
  }
  finish();
  return cards;
}

/**
 * The week holding `date`: every meeting on each Bangkok day it touches (one that crosses midnight is on both days,
 * clipped), cancelled ones included. `from` and `to` are the whole hours to draw (minutes since midnight): the week's
 * earliest start to its latest end, with an hour of air on each side where the day allows.
 */
export function buildScheduleWeek(sessions: readonly ScheduleSession[], rooms: readonly ScheduleRoom[], date: string, classBranch: ClassBranch = noClassBranch) {
  const roomById = new Map(rooms.map(room => [room.id, room]));
  let first = 1440; let last = 0;
  const days: ScheduleDay[] = scheduleWeekDays(date).map(day => {
    const midnight = Date.parse(`${day}T00:00:00+07:00`);
    const cards: ScheduleCard[] = [];
    for (const session of sessions) {
      const startsAt = Date.parse(session.starts_at); const endsAt = Date.parse(session.ends_at);
      if (!Number.isFinite(startsAt) || !Number.isFinite(endsAt) || endsAt < startsAt) continue;
      // A meeting with no length still shows on the day it starts.
      if (startsAt >= midnight + DAY_MS || (endsAt <= midnight && !(endsAt === startsAt && startsAt === midnight))) continue;
      cards.push({ session, tone: sessionTone(session, roomById, classBranch),cancelled: session.status === 'cancelled',
        start: Math.max(0, (startsAt - midnight) / MINUTE_MS), end: Math.min(1440, (endsAt - midnight) / MINUTE_MS),
        column: 0, columns: 1, startedBefore: startsAt < midnight, endsAfter: endsAt > midnight + DAY_MS });
    }
    cards.sort((a, b) => a.start - b.start || a.end - b.end || a.session.id.localeCompare(b.session.id));
    for (const card of cards) { first = Math.min(first, card.start); last = Math.max(last, card.end); }
    return { date: day, cards: sideBySide(cards) };
  });
  const count = days.reduce((sum, day) => sum + day.cards.length, 0);
  const from = count ? Math.max(0, Math.floor(first / 60) * 60 - 60) : 8 * 60;
  const to = count ? Math.min(1440, Math.max(Math.ceil(last / 60) * 60, from + 60) + 60) : 18 * 60;
  return { days, from, to, count };
}

/** The phone's day-by-day list (also under the grid on wider screens): only the days with a class, in week order. */
export const scheduleListDays = (days: readonly ScheduleDay[]) => days.filter(day => day.cards.length > 0);
