import type { SetupPupil } from '../classSetup';
import type { GuidedSetupScheduleValue, ScheduleMode, SetupTimeSlot } from './guidedSetupScheduleModel';

/** What a saved setup keeps: the class fields, the schedule, the step and the pupil rows. Never a password, never a
 *  family tick or a "Use this family" choice; those are given again on Resume. */
export interface SetupDraftPayload {
  name: string; teacher: string; platform: string; code: string; branch: string;
  chosenDates: boolean; schedule: GuidedSetupScheduleValue; pupils: SetupPupil[];
}
export interface SetupDraft { id: string; step: number; savedAt: string; payload: SetupDraftPayload }

const text = (value: unknown, max: number) => typeof value === 'string' ? value.slice(0, max) : '';
const uuid = /^[\da-f]{8}-[\da-f]{4}-[\da-f]{4}-[\da-f]{4}-[\da-f]{12}$/i;

/** Builds the payload field by field, so nothing else a row may carry (such as a temporary password) is sent. */
export function setupDraftPayload(fields: Omit<SetupDraftPayload, 'pupils' | 'schedule'>, schedule: GuidedSetupScheduleValue, pupils: SetupPupil[]): SetupDraftPayload {
  return {
    name: text(fields.name, 120), teacher: text(fields.teacher, 36), platform: text(fields.platform, 20), code: text(fields.code, 60), branch: text(fields.branch, 40),
    chosenDates: fields.chosenDates === true,
    schedule: {
      mode: ['routine', 'single', 'intensive', 'custom'].includes(schedule.mode as string) ? schedule.mode : 'routine',
      startDate: schedule.startDate,
      weekdays: [...schedule.weekdays],
      weeks: schedule.weeks,
      time: schedule.time,
      minutes: schedule.minutes,
      roomId: schedule.roomId,
      intensiveDays: schedule.intensiveDays,
      sessionsPerDay: schedule.sessionsPerDay,
      secondTime: schedule.secondTime,
      customSlots: Array.isArray(schedule.customSlots)
        ? schedule.customSlots.filter(s => s && typeof s.day === 'string' && typeof s.time === 'string' && Number.isInteger(s.minutes))
            .map(s => ({ day: text(s.day, 10), time: text(s.time, 5), minutes: s.minutes }))
        : undefined,
    },
    pupils: pupils.slice(0, 25).map(row => ({ row_id: row.row_id, display_name: row.display_name, username: row.username, parent_email: row.parent_email })),
  };
}

function readSchedule(value: unknown): GuidedSetupScheduleValue | null {
  if (!value || typeof value !== 'object') return null;
  const s = value as Record<string, unknown>;
  const weekdays = Array.isArray(s.weekdays) ? s.weekdays.filter((d): d is number => Number.isInteger(d) && d >= 0 && d <= 6) : [];
  if (typeof s.startDate !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(s.startDate) || typeof s.time !== 'string' || !/^\d{2}:\d{2}$/.test(s.time)
    || !Number.isInteger(s.weeks) || !Number.isInteger(s.minutes) || typeof s.roomId !== 'string') return null;
  const mode = ['routine', 'single', 'intensive', 'custom'].includes(s.mode as string) ? (s.mode as ScheduleMode) : 'routine';
  const customSlots = Array.isArray(s.customSlots)
    ? s.customSlots.filter((slot): slot is SetupTimeSlot => slot && typeof slot === 'object' && typeof (slot as SetupTimeSlot).day === 'string' && typeof (slot as SetupTimeSlot).time === 'string' && Number.isInteger((slot as SetupTimeSlot).minutes))
    : undefined;
  return {
    mode,
    startDate: s.startDate,
    weekdays,
    weeks: s.weeks as number,
    time: s.time,
    minutes: s.minutes as number,
    roomId: s.roomId,
    intensiveDays: typeof s.intensiveDays === 'number' ? s.intensiveDays : undefined,
    sessionsPerDay: typeof s.sessionsPerDay === 'number' ? s.sessionsPerDay : undefined,
    secondTime: typeof s.secondTime === 'string' ? s.secondTime : undefined,
    customSlots,
  };
}

/** Reads the server list; a malformed entry is skipped rather than half restored. */
export function parseSetupDrafts(raw: unknown): SetupDraft[] {
  if (!Array.isArray(raw)) return [];
  return raw.flatMap(item => {
    if (!item || typeof item !== 'object') return [];
    const { id, step, saved_at: savedAt, payload } = item as Record<string, unknown>;
    if (typeof id !== 'string' || !uuid.test(id) || !Number.isInteger(step) || (step as number) < 0 || (step as number) > 3
      || typeof savedAt !== 'string' || Number.isNaN(Date.parse(savedAt)) || !payload || typeof payload !== 'object') return [];
    const p = payload as Record<string, unknown>, schedule = readSchedule(p.schedule);
    if (!schedule || typeof p.name !== 'string' || !p.name.trim()) return [];
    const pupils = Array.isArray(p.pupils) ? p.pupils.flatMap(row => row && typeof row === 'object' && typeof (row as SetupPupil).row_id === 'string'
      ? [{ row_id: (row as SetupPupil).row_id, display_name: text((row as SetupPupil).display_name, 100), username: text((row as SetupPupil).username, 40), parent_email: text((row as SetupPupil).parent_email, 254) }] : []).slice(0, 25) : [];
    return [{ id, step: step as number, savedAt, payload: setupDraftPayload({ name: p.name, teacher: text(p.teacher, 36), platform: text(p.platform, 20) || 'ours',
      code: text(p.code, 60), branch: text(p.branch, 40), chosenDates: p.chosenDates === true }, schedule, pupils) }];
  });
}

/** "Python Start · Sat 10:30" when dates were chosen, else the class name alone. Weekdays follow Date.getUTCDay (0 = Sunday). */
export function setupDraftTitle(draft: SetupDraft, locale: 'en' | 'th') {
  const { name, chosenDates, schedule } = draft.payload;
  if (!chosenDates) return name;
  if (schedule.mode === 'single') return `${name} · ${schedule.startDate} ${schedule.time}`;
  if (schedule.mode === 'intensive') return `${name} · ${schedule.intensiveDays ?? 5}d ${schedule.time}`;
  if (schedule.mode === 'custom') return `${name} · ${schedule.customSlots?.length ?? 0} slots`;
  if (!schedule.weekdays.length) return name;
  const names = locale === 'th' ? ['อา.', 'จ.', 'อ.', 'พ.', 'พฤ.', 'ศ.', 'ส.'] : ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const days = [...new Set(schedule.weekdays)].sort((a, b) => a - b).map(d => names[d]).join(', ');
  return `${name} · ${days} ${schedule.time}`;
}

/** Saved time in Bangkok: "18:40" today, else "28 Oct 18:40". */
export function setupDraftSavedAt(savedAt: string, locale: 'en' | 'th', now = new Date()) {
  const tag = locale === 'th' ? 'th-TH' : 'en-GB', zone = 'Asia/Bangkok', when = new Date(savedAt);
  const day = (date: Date) => new Intl.DateTimeFormat('en-CA', { timeZone: zone }).format(date);
  const time = new Intl.DateTimeFormat(tag, { hour: '2-digit', minute: '2-digit', hour12: false, timeZone: zone }).format(when);
  return day(when) === day(now) ? time : `${new Intl.DateTimeFormat(tag, { day: 'numeric', month: 'short', timeZone: zone }).format(when)} ${time}`;
}
