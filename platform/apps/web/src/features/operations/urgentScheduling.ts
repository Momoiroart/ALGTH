import { bangkokDay, isValidCalendarMonth } from './calendarModel';
export type UrgentPurpose = 'report' | 'schedule';

/** Separate retrospective reporting from planning ahead; both use Bangkok civil time. */
export function urgentStart(date: string, time: string, purpose: UrgentPurpose, now = Date.now()):
  { startsAt: string; error: null } | { startsAt: null; error: 'date' | 'time' | 'future' | 'today' } {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !isValidCalendarMonth(date.slice(0, 7))) return { startsAt: null, error: 'date' };
  if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(time)) return { startsAt: null, error: 'time' };
  const starts = new Date(`${date}T${time}:00+07:00`);
  if (!Number.isFinite(starts.getTime()) || bangkokDay(starts) !== date || !Number.isFinite(now)) return { startsAt: null, error: 'date' };
  if (purpose === 'schedule' && (date !== bangkokDay(now) || starts.getTime() < now)) return { startsAt: null, error: 'today' };
  if (purpose === 'report' && starts.getTime() > now) return { startsAt: null, error: 'future' };
  return { startsAt: starts.toISOString(), error: null };
}

export function urgentRpc(purpose: UrgentPurpose, newClass: boolean): string {
  return purpose === 'schedule' ? (newClass ? 'schedule_extra_class_session' : 'schedule_extra_session')
    : (newClass ? 'create_unscheduled_class_session' : 'create_unscheduled_session');
}

export function nextExtraTime(now = Date.now()): string {
  const next = new Date(Math.ceil((now + 60_000) / 900_000) * 900_000);
  if (bangkokDay(next) !== bangkokDay(now)) return '23:59';
  return new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Bangkok', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(next);
}
