import type { RoomUse } from '../bookingRoomUse';
import { meetingSpan } from '../bookingRoomUse';

export interface GuidedSetupScheduleValue { startDate: string; weekdays: number[]; weeks: number; time: string; minutes: number; roomId: string }
export type SetupRoomUse = RoomUse & { teacher_id?: string | null };
export type SetupAvailability = 'clear' | 'clash' | 'checking' | 'unavailable';
const DAY = 86_400_000;
/** Matches the 60-meeting limit setupBookingPlan accepts for one booking hand-off. */
export const MAX_SETUP_MEETINGS = 60;
export function defaultGuidedSetupSchedule(now = new Date()): GuidedSetupScheduleValue {
  const startDate = new Date(now.getTime() + 7 * 3_600_000).toISOString().slice(0, 10);
  return { startDate, weekdays: [new Date(`${startDate}T00:00:00Z`).getUTCDay()], weeks: 4, time: '10:00', minutes: 90, roomId: '' };
}
/** Weeks are rolling seven-day windows beginning on startDate, inclusive. */
export function generateSetupDates(value: Pick<GuidedSetupScheduleValue, 'startDate' | 'weekdays' | 'weeks'>): string[] {
  const start = Date.parse(`${value.startDate}T00:00:00Z`);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value.startDate) || !Number.isFinite(start) || new Date(start).toISOString().slice(0, 10) !== value.startDate || !Number.isInteger(value.weeks) || value.weeks < 1 || value.weeks > 52) return [];
  return Array.from({ length: value.weeks * 7 }, (_, i) => new Date(start + i * DAY))
    .filter(date => value.weekdays.includes(date.getUTCDay())).map(date => date.toISOString().slice(0, 10));
}
/** The staff RPC permits at most 32 days; leave space for a meeting crossing midnight. */
export function setupDateGroups(dates: readonly string[]): string[][] {
  const groups: string[][] = [];
  for (const date of dates) {
    const group = groups.at(-1);
    if (!group || Date.parse(date) - Date.parse(group[0]) >= 28 * DAY) groups.push([date]);
    else group.push(date);
  }
  return groups;
}
export function setupAvailability(uses: readonly SetupRoomUse[] | undefined, day: string, value: Pick<GuidedSetupScheduleValue, 'time' | 'minutes' | 'roomId'>, teacherId: string, ready: boolean, failed = false) {
  const span = meetingSpan({ day, time: value.time, minutes: value.minutes });
  const unknown = { state: (failed ? 'unavailable' : 'checking') as SetupAvailability, teacher: 'checking' as SetupAvailability, busyRoomIds: new Set<string>() };
  if (!ready || !uses || !span) return unknown;
  const overlapping = uses.filter(use => use.status !== 'cancelled' && Date.parse(use.starts_at) < span.end && Date.parse(use.ends_at) > span.start);
  const busyRoomIds = new Set(overlapping.flatMap(use => use.room_id ? [use.room_id] : []));
  // A missing field is older/incomplete coverage, not evidence that this teacher is free.
  const teacher: SetupAvailability = teacherId && overlapping.some(use => use.teacher_id === teacherId) ? 'clash' : !teacherId || overlapping.some(use => !Object.hasOwn(use, 'teacher_id')) ? 'checking' : 'clear';
  return { state: (teacher === 'checking' ? 'checking' : teacher === 'clash' || (value.roomId && busyRoomIds.has(value.roomId)) ? 'clash' : 'clear') as SetupAvailability, teacher, busyRoomIds };
}
