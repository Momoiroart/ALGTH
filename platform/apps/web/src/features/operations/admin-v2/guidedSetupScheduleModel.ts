import type { RoomUse } from '../bookingRoomUse';
import { meetingSpan } from '../bookingRoomUse';

export type ScheduleMode = 'routine' | 'single' | 'intensive' | 'custom';
export interface SetupTimeSlot { day: string; time: string; minutes: number }

export interface GuidedSetupScheduleValue {
  mode?: ScheduleMode;
  startDate: string;
  weekdays: number[];
  weeks: number;
  time: string;
  minutes: number;
  roomId: string;
  intensiveDays?: number;
  sessionsPerDay?: number;
  secondTime?: string;
  customSlots?: SetupTimeSlot[];
}

export interface PlannedMeeting {
  day: string;
  time: string;
  minutes: number;
  teacher: string;
  room: string;
}

export type SetupRoomUse = RoomUse & { teacher_id?: string | null };
export type SetupAvailability = 'clear' | 'clash' | 'checking' | 'unavailable';
const DAY = 86_400_000;
/** Matches the 60-meeting limit setupBookingPlan accepts for one booking hand-off. */
export const MAX_SETUP_MEETINGS = 60;
export function defaultGuidedSetupSchedule(now = new Date()): GuidedSetupScheduleValue {
  const startDate = new Date(now.getTime() + 7 * 3_600_000).toISOString().slice(0, 10);
  return {
    mode: 'routine',
    startDate,
    weekdays: [new Date(`${startDate}T00:00:00Z`).getUTCDay()],
    weeks: 4,
    time: '10:00',
    minutes: 90,
    roomId: '',
    intensiveDays: 5,
    sessionsPerDay: 2,
    secondTime: '13:30',
  };
}
/**
 * Generates unique dates for the chosen schedule mode:
 * 1. 'routine': Rolling seven-day windows beginning on startDate, matching weekdays.
 * 2. 'single': Exactly 1 date (startDate).
 * 3. 'intensive': N consecutive days starting from startDate.
 */
export function validSetupDay(day: string): boolean {
  const stamp = Date.parse(`${day}T00:00:00Z`);
  return /^\d{4}-\d{2}-\d{2}$/.test(day) && Number.isFinite(stamp) && new Date(stamp).toISOString().slice(0, 10) === day;
}
export function validSetupSlot(slot: SetupTimeSlot): boolean {
  return validSetupDay(slot.day) && /^([01]\d|2[0-3]):[0-5]\d$/.test(slot.time) && Number.isInteger(slot.minutes) && slot.minutes >= 15 && slot.minutes <= 480;
}
export function generateSetupDates(value: Pick<GuidedSetupScheduleValue, 'startDate' | 'weekdays' | 'weeks'> & { mode?: ScheduleMode; intensiveDays?: number; customSlots?: SetupTimeSlot[] }): string[] {
  if (value.mode === 'custom') return [...new Set((value.customSlots ?? []).filter(slot => validSetupDay(slot.day)).map(slot => slot.day))].sort();
  const start = Date.parse(`${value.startDate}T00:00:00Z`);
  if (!validSetupDay(value.startDate)) return [];

  if (value.mode === 'single') {
    return [value.startDate];
  }

  if (value.mode === 'intensive') {
    const days = value.intensiveDays ?? 5;
    if (!Number.isInteger(days) || days < 1 || days > 30) return [];
    return Array.from({ length: days }, (_, i) => new Date(start + i * DAY).toISOString().slice(0, 10));
  }

  if (!Number.isInteger(value.weeks) || value.weeks < 1 || value.weeks > 52) return [];
  const uniqueWeekdays = Array.from(new Set(value.weekdays));
  return Array.from({ length: value.weeks * 7 }, (_, i) => new Date(start + i * DAY))
    .filter(date => uniqueWeekdays.includes(date.getUTCDay())).map(date => date.toISOString().slice(0, 10));
}

/**
 * Generates all meeting instances, including multiple daily sessions for intensive camps.
 */
export function generateSetupMeetings(value: GuidedSetupScheduleValue, teacherId = ''): PlannedMeeting[] {
  if (value.mode === 'custom') return (value.customSlots ?? []).map(slot => ({ day: slot.day, time: slot.time, minutes: slot.minutes, teacher: teacherId, room: value.roomId }))
    .sort((a, b) => `${a.day}T${a.time}`.localeCompare(`${b.day}T${b.time}`));
  const dates = generateSetupDates(value);
  if (!dates.length) return [];
  if (value.mode === 'intensive' && ![1, 2].includes(value.sessionsPerDay ?? 2)) return [];

  if (value.mode === 'intensive' && (value.sessionsPerDay ?? 2) === 2) {
    const secondTime = value.secondTime ?? '13:30';
    return dates.flatMap(day => [
      { day, time: value.time, minutes: value.minutes, teacher: teacherId, room: value.roomId },
      { day, time: secondTime, minutes: value.minutes, teacher: teacherId, room: value.roomId },
    ]);
  }

  return dates.map(day => ({
    day,
    time: value.time,
    minutes: value.minutes,
    teacher: teacherId,
    room: value.roomId,
  }));
}

/** Invalid rows are retained for editing, but can never be handed to booking. */
export function setupMeetingsValid(meetings: readonly PlannedMeeting[]): boolean {
  if (!meetings.length || meetings.length > MAX_SETUP_MEETINGS || meetings.some(slot => !validSetupSlot(slot))) return false;
  const spans = meetings.map(slot => meetingSpan(slot)!);
  return spans.every((span, index) => spans.slice(index + 1).every(other => span.end <= other.start || other.end <= span.start));
}

/** Check every slot on the date, not only the first session of an intensive camp. */
export function setupDayAvailability(uses: readonly SetupRoomUse[] | undefined, day: string, meetings: readonly PlannedMeeting[], teacherId: string, ready: boolean, failed = false) {
  const slots = meetings.filter(slot => slot.day === day);
  const states = slots.map(slot => setupAvailability(uses, day, { time: slot.time, minutes: slot.minutes, roomId: slot.room }, teacherId, ready, failed));
  const combine = (values: SetupAvailability[]): SetupAvailability => ['unavailable', 'checking', 'clash'].find(state => values.includes(state as SetupAvailability)) as SetupAvailability ?? 'clear';
  const fallback: SetupAvailability = failed ? 'unavailable' : 'checking';
  return { state: slots.length ? combine(states.map(s => s.state)) : fallback, teacher: slots.length ? combine(states.map(s => s.teacher)) : fallback,
    busyRoomIds: new Set(states.flatMap(s => [...s.busyRoomIds])) };
}

/**
 * Calculate estimated teacher pay based strictly on confirmed SalaryRevision rules.
 */
export function calculateEstimatedPay(
  payRates: Array<{ confirmed_at?: string | null; valid_from?: string | null; amount?: number | string | null; per_minutes?: number | string | null }> | undefined,
  meetingsCount: number,
  minutesPerMeeting: number,
  day: string,
): { amount: number; perMinutes: number; total: number; confirmed: boolean } | null {
  if (!payRates || !payRates.length || meetingsCount <= 0 || !/^\d{4}-\d{2}-\d{2}$/.test(day)) return null;
  const confirmedRates = payRates.filter(r =>
    r.confirmed_at &&
    typeof r.valid_from === 'string' &&
    /^\d{4}-\d{2}-\d{2}$/.test(r.valid_from) &&
    r.valid_from <= day &&
    Number.isFinite(Number(r.amount)) &&
    Number(r.amount) > 0 &&
    [60, 90].includes(Number(r.per_minutes))
  );
  if (!confirmedRates.length) return null;
  const topRate = [...confirmedRates].sort((a, b) =>
    (b.valid_from ?? '').localeCompare(a.valid_from ?? '') ||
    Number(b.amount) - Number(a.amount)
  )[0];
  if (!topRate) return null;
  const rateAmount = Number(topRate.amount);
  const perMinutes = Number(topRate.per_minutes);
  const total = Math.round(meetingsCount * (minutesPerMeeting / perMinutes) * rateAmount);
  return { amount: rateAmount, perMinutes, total, confirmed: true };
}

/** A single-rate preview is only honest when every dated slot resolves to that same rule. */
export function calculateSetupPayEstimate(payRates: Parameters<typeof calculateEstimatedPay>[0], meetings: readonly PlannedMeeting[]) {
  if (!setupMeetingsValid(meetings)) return null;
  const estimates = meetings.map(slot => calculateEstimatedPay(payRates, 1, slot.minutes, slot.day));
  const first = estimates[0];
  if (!first || estimates.some(estimate => !estimate || estimate.amount !== first.amount || estimate.perMinutes !== first.perMinutes)) return null;
  return { ...first, total: Math.round(meetings.reduce((sum, slot) => sum + slot.minutes, 0) / first.perMinutes * first.amount) };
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
