import { CircleSlash, Merge, Users, CheckCheck } from 'lucide-react';
import { irregularBookingEn } from '../../i18n/irregular-booking.en';
import { irregularBookingTh } from '../../i18n/irregular-booking.th';
import { sessionEditEn } from '../../i18n/session-edit.en';
import { sessionEditTh } from '../../i18n/session-edit.th';
import { opsEn } from '../../i18n/ops.en';
import { opsTh } from '../../i18n/ops.th';
import { calendarEn } from '../../i18n/calendar.en';
import { calendarTh } from '../../i18n/calendar.th';
import { denseCalendarEn } from '../../i18n/denseCalendar.en';
import { denseCalendarTh } from '../../i18n/denseCalendar.th';
import { weekCalendarEn } from '../../i18n/week-calendar.en';
import { weekCalendarTh } from '../../i18n/week-calendar.th';
import { classStatus } from './classBrowserModel';
import { groupSessionsByDay } from './calendarModel';
import { denseBranchIdentity } from './denseDayModel';
import { buildSafeDay, dayConflicts, safeRoom } from './dayLanesModel';
import './calendar-appearance.css';

export const calendarBranchTone = (key: string) => key === 'branch:ekkamai' ? 'eakamai' : ['branch:samyan', 'branch:pinklao', 'branch:eakamai', 'branch:online'].includes(key) ? key.slice(7) : 'other';

export function CalendarMixedStatus({ session, locale, shared = session.room_shared === true }: { shared?: boolean; session: Record<string, any>; locale: 'en' | 'th' }) {
  const copy = locale === 'en' ? opsEn : opsTh;
  const edit = locale === 'en' ? sessionEditEn : sessionEditTh;
  if (session.status === 'cancelled' || (!session.mixed_group_id && !session.teacher_overlap_ok && !shared)) return null;
  return <span className="calendar-booking-tags">
    {session.teacher_overlap_ok && <span className="calendar-booking-tag" data-booking="approved-overlap"><CheckCheck size={14} aria-hidden="true"/>{(locale === 'en' ? irregularBookingEn : irregularBookingTh).overlapBadge}</span>}
    {session.mixed_group_id && <span className="calendar-booking-tag" data-booking="mixed" title={session.mixed_pay_mode === 'highest' ? copy.mixedHighest : copy.mixedSeparate}><Merge size={14} aria-hidden="true"/>{session.mixed_pay_mode === 'highest' ? edit.highestBadge : edit.separateBadge}</span>}
    {shared && <span className="calendar-booking-tag" data-booking="shared"><Users size={14} aria-hidden="true"/>{edit.sharedNotice}</span>}
  </span>;
}

export function calendarBookingLabel(session: Record<string, any>, locale: 'en' | 'th', shared = session.room_shared === true) {
  const copy = locale === 'en' ? sessionEditEn : sessionEditTh;
  if (session.status === 'cancelled') return '';
  return [session.teacher_overlap_ok ? (locale === 'en' ? irregularBookingEn : irregularBookingTh).overlapBadge : '', session.mixed_group_id ? session.mixed_pay_mode === 'highest' ? copy.highestBadge : copy.separateBadge : '', shared ? copy.sharedNotice : ''].filter(Boolean).join(' · ');
}

export function CalendarBookingNotice({ session, locale, shared = session.room_shared === true }: { shared?: boolean; session: Record<string, any>; locale: 'en' | 'th' }) {
  const copy = locale === 'en' ? sessionEditEn : sessionEditTh;
  const ops = locale === 'en' ? opsEn : opsTh;
  if (session.status === 'cancelled') return null;
  return <div className="calendar-booking-notices">
    {session.teacher_overlap_ok && <section className="calendar-booking-notice" data-booking="approved-overlap"><strong><CheckCheck size={20} aria-hidden="true"/>{(locale === 'en' ? irregularBookingEn : irregularBookingTh).overlapNotice}</strong><p>{(locale === 'en' ? irregularBookingEn : irregularBookingTh).overlapDetail}</p></section>}
    {session.mixed_group_id && <section className="calendar-booking-notice" data-booking="mixed"><strong><Merge size={20} aria-hidden="true"/>{copy.mixedNotice}</strong><p>{session.mixed_pay_mode === 'highest' ? ops.mixedHighest : ops.mixedSeparate}</p></section>}
    {shared && <section className="calendar-booking-notice" data-booking="shared"><strong><Users size={20} aria-hidden="true"/>{copy.sharedNotice}</strong><p>{copy.sharedDetail}</p></section>}
  </div>;
}

export function calendarClassStatus(row: Record<string, any> | undefined, locale: 'en' | 'th') {
  const t = locale === 'en' ? weekCalendarEn : weekCalendarTh;
  const cc = locale === 'en' ? calendarEn : calendarTh;
  if (!row) return { key: 'unknown', label: t.unknownStatus };
  const key = classStatus(row);
  return { key, label: key === 'review' ? t.review : key === 'declined' ? t.declined : cc.classStatuses[key] ?? t.unknownStatus };
}

export function CalendarClassStatus({ row, locale, compact = false }: { row?: Record<string, any>; compact?: boolean; locale: 'en' | 'th' }) {
  const t = locale === 'en' ? weekCalendarEn : weekCalendarTh;
  const status = calendarClassStatus(row, locale);
  return <span className="calendar-class-status" data-status={status.key} aria-label={`${t.status}: ${status.label}`}>{!compact && `${t.status}: `}{status.label}</span>;
}

/** Shared, translated branch cue for compact calendar blocks. No data lookup. */
export function CalendarBranchLabel({ tone, locale, otherLabel, cancelled = false }: { tone: string; locale: 'en' | 'th'; otherLabel?: string; cancelled?: boolean }) {
  const t = locale === 'en' ? weekCalendarEn : weekCalendarTh;
  const dc = locale === 'en' ? denseCalendarEn : denseCalendarTh;
  const label = cancelled ? t.cancelled : dc.branchNames[`branch:${tone}`] ?? otherLabel ?? t.other;
  return <span className="calendar-branch-label" title={label}>{cancelled && <CircleSlash size={12} aria-hidden="true"/>}{label}</span>;
}

/** Visual legend only: no staff actions, data access or role assumptions. */
export function CalendarLegend({ locale }: { locale: 'en' | 'th' }) {
  const t = locale === 'en' ? weekCalendarEn : weekCalendarTh;
  const dc = locale === 'en' ? denseCalendarEn : denseCalendarTh;
  return <ul className="calendar-legend" aria-label={t.colourLegend}>
    {['samyan', 'pinklao', 'eakamai', 'online'].map(tone => <li key={tone} data-branch={tone}><i aria-hidden="true" />{dc.branchNames[`branch:${tone}`]}</li>)}
    <li data-branch="other"><i aria-hidden="true" />{t.other}</li>
    <li data-cancelled="true"><i aria-hidden="true" /><CircleSlash size={14} aria-hidden="true" />{t.cancelled}</li>
  </ul>;
}

export interface CalendarDaySummary { tone: string; label: string; count: number; cancelled: boolean }

export function CalendarCancelledCount({ count, locale }: { count: number; locale: 'en' | 'th' }) {
  const t = locale === 'en' ? weekCalendarEn : weekCalendarTh;
  return count > 0 ? <span className="calendar-cancelled-count"><CircleSlash size={14} aria-hidden="true" />{count.toLocaleString(locale)} {t.cancelled}</span> : null;
}

/** Count visible affected meetings, using authorized unfiltered rows as context.
 * Never count hidden meetings, cancelled meetings, or conflict pairs twice. */
export function calendarDayConflictCounts(input: { sessions: Record<string, any>[]; allSessions?: Record<string, any>[]; rooms: Record<string, any>[]; month: string }) {
  const context = groupSessionsByDay(input.allSessions ?? input.sessions, input.month);
  return new Map([...groupSessionsByDay(input.sessions, input.month)].map(([day, sessions]) => {
    const flags = dayConflicts(buildSafeDay({ sessions: context.get(day) ?? [], rooms: input.rooms, classes: [], profiles: [], selectedDate: day, locale: 'en' }));
    return [day, sessions.filter(s => flags.get(s.id)?.teacher || flags.get(s.id)?.room).length];
  }));
}

/** Counts only, built from the caller's already role-scoped and filtered rows.
 * Cancelled meetings are their own black category, never counted twice. */
export function calendarDaySummaries(input: { sessions: Record<string, any>[]; rooms: Record<string, any>[]; classes: Record<string, any>[]; month: string; locale: 'en' | 'th' }) {
  const t = input.locale === 'en' ? weekCalendarEn : weekCalendarTh;
  const dc = input.locale === 'en' ? denseCalendarEn : denseCalendarTh;
  const rooms = new Map(input.rooms.map(row => [row.id, row]));
  const classes = new Map(input.classes.map(row => [row.id, row]));
  const result = new Map<string, CalendarDaySummary[]>();
  for (const [day, sessions] of groupSessionsByDay(input.sessions, input.month)) {
    const counts = new Map<string, CalendarDaySummary>();
    for (const session of sessions) {
      const cancelled = session.status === 'cancelled';
      const tone = calendarBranchTone(denseBranchIdentity(safeRoom(rooms.get(session.room_id)).branch || safeRoom(classes.get(session.class_id)).branch).key);
      const key = cancelled ? 'cancelled' : tone;
      const item = counts.get(key) ?? { tone, label: cancelled ? t.cancelled : dc.branchNames[`branch:${tone}`] ?? t.other, count: 0, cancelled };
      item.count++; counts.set(key, item);
    }
    const order = ['samyan', 'pinklao', 'eakamai', 'online', 'other', 'cancelled'];
    result.set(day, [...counts.entries()].sort(([a], [b]) => order.indexOf(a) - order.indexOf(b)).map(([, item]) => item));
  }
  return result;
}
