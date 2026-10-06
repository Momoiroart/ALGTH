import { useEffect, useRef, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { CalendarDays, ChevronLeft, ChevronRight, CircleSlash, Clock3, DoorOpen, Tag, X } from 'lucide-react';
import { getSupabaseClient } from '../../lib/backend-client';
import { useAuth } from '../auth/AuthProvider';
import { CalendarLegend } from '../operations/CalendarAppearance';
import type { ClassCalendarCopy } from '../schedule/copy';
import { ScheduleWeek } from '../schedule/ScheduleWeek';
import { moveScheduleWeek, scheduleWeekDays, sessionTone, weekAnchor, weekReadRange, type ScheduleRoom, type ScheduleSession, type ScheduleView } from '../schedule/scheduleModel';
import { useFamilyCopy } from './copy';
import { bangkokDay, gridRange, monthGrid } from './familyModel';
import './family.css';
import '../schedule/schedule.css';

type Session = ScheduleSession;

/**
 * The calendar of one child's classes (Bangkok time), as a week or a month; each class opens a pop-up with its details.
 * Both views wear the staff calendar's palette (Owner 5-6 Oct): a colour per branch by the meeting's room, black for a
 * cancelled class with the word and an icon, and the legend. The learner's My schedule page is this same calendar with
 * its own words (`copy`), opening on Week. It reads only `sessions` and `rooms` for the given class ids, as before:
 * row-level security decides what comes back. The chosen view lasts for the visit and is not saved.
 */
export function FamilyCalendar({ classIds, className, copy, defaultView = 'month', scope = 'family-calendar' }: {
  classIds: string[]; className: (id: string) => string; copy?: ClassCalendarCopy; defaultView?: ScheduleView; scope?: string;
}) {
  const auth = useAuth(); const familyCopy = useFamilyCopy(); const t = copy ?? familyCopy; const locale = auth.locale === 'en' ? 'en-GB' : 'th-TH';
  const today = bangkokDay(new Date());
  const [view, setView] = useState<ScheduleView>(defaultView);
  const [cursor, setCursor] = useState(() => { const [year, month] = today.split('-').map(Number); return { year, month: month - 1 }; });
  // Any day of the week shown; Previous and Next keep its weekday.
  const [weekDate, setWeekDate] = useState(today);
  const [selected, setSelected] = useState<Session | null>(null);
  const weeks = monthGrid(cursor.year, cursor.month); const range = view === 'week' ? weekReadRange(weekDate) : gridRange(weeks);
  // The Month key is unchanged; a week's rows are cached apart from the month's.
  const sessions = useQuery({ queryKey: [scope, auth.session?.user.id, classIds.join(','), range.from, ...(view === 'week' ? ['week'] : [])], enabled: classIds.length > 0, queryFn: async () => {
    const client = await getSupabaseClient();
    const result = await client.from('sessions').select('id,class_id,starts_at,ends_at,status,kind,cancel_reason,room_id').in('class_id', classIds).gte('starts_at', range.from).lt('starts_at', range.to).order('starts_at');
    if (result.error) throw result.error;
    const roomIds = [...new Set(result.data.map(row => row.room_id).filter(Boolean))] as string[];
    // The branch gives each class its colour. Rooms that cannot be read leave the "other" colour and no room name.
    const rooms = roomIds.length ? await client.from('rooms').select('id,name,branch').in('id', roomIds) : { data: [], error: null };
    return { sessions: result.data as Session[], rooms: (rooms.data ?? []) as ScheduleRoom[] };
  } });
  const rows = sessions.data?.sessions ?? []; const rooms = sessions.data?.rooms ?? [];
  const roomById = new Map(rooms.map(room => [room.id, room]));
  const tone = (session: Session) => sessionTone(session, roomById);
  const cancelled = (session: Session) => session.status === 'cancelled';
  const cancelledFlag = (size: number) => <span className="sched-flag"><CircleSlash size={size} aria-hidden="true"/>{t.statusCancelled}</span>;
  const byDay = new Map<string, Session[]>();
  for (const session of rows) { const key = bangkokDay(session.starts_at); byDay.set(key, [...(byDay.get(key) ?? []), session]); }
  const time = (value: string) => new Intl.DateTimeFormat(locale, { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Bangkok' }).format(new Date(value));
  const monthLabel = new Intl.DateTimeFormat(locale, { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(Date.UTC(cursor.year, cursor.month, 1)));
  const weekdays = weeks[0].map(day => new Intl.DateTimeFormat(locale, { weekday: 'short', timeZone: 'UTC' }).format(new Date(`${day.key}T00:00:00Z`)));
  const move = (step: number) => setCursor(current => { const date = new Date(Date.UTC(current.year, current.month + step, 1)); return { year: date.getUTCFullYear(), month: date.getUTCMonth() }; });
  const monthKey = `${cursor.year}-${String(cursor.month + 1).padStart(2, '0')}`;
  const monthSessions = rows.filter(session => bangkokDay(session.starts_at).startsWith(monthKey));
  const monthHasClasses = [...byDay.keys()].some(key => key.startsWith(`${cursor.year}-${String(cursor.month + 1).padStart(2, '0')}`));
  // Week: Sunday to Saturday, as the staff Week. Its label names both ends, so a week across two months reads right.
  const weekDays = scheduleWeekDays(weekDate); const previousWeek = moveScheduleWeek(weekDate, -1); const nextWeek = moveScheduleWeek(weekDate, 1);
  const dayText = (key: string, options: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat(locale, { timeZone: 'UTC', ...options }).format(new Date(`${key}T00:00:00Z`));
  const weekLabel = `${dayText(weekDays[0], { day: 'numeric', month: 'short' })} – ${dayText(weekDays[6], { day: 'numeric', month: 'short', year: 'numeric' })}`;
  // Changing the view keeps the place: Month opens on the week's month; Week keeps its week while that week is in the
  // month shown, else it opens on today (this month) or on the month's first day.
  const show = (next: ScheduleView) => {
    if (next === view) return;
    if (next === 'month') { const [year, month] = weekDate.split('-').map(Number); setCursor({ year, month: month - 1 }); }
    else if (!weekDate.startsWith(`${monthKey}-`)) setWeekDate(weekAnchor(cursor.year, cursor.month, today));
    setView(next);
  };

  return <section className="family-panel family-calendar calendar-palette" id="family-calendar" aria-labelledby="family-calendar-title">
    <h2 id="family-calendar-title"><CalendarDays size={20} aria-hidden="true"/>{t.calendar}</h2>
    <div className="sched-view" role="group" aria-label={t.calendarView}>{(['week', 'month'] as const).map(mode =>
      <button key={mode} type="button" aria-pressed={view === mode} onClick={() => show(mode)}>{mode === 'week' ? t.viewWeek : t.viewMonth}</button>)}</div>
    {view === 'week' ? <div className="fam-calendar-bar">
      <button type="button" className="fam-calendar-nav" disabled={!previousWeek} onClick={() => setWeekDate(previousWeek)} aria-label={t.prevWeek}><ChevronLeft size={18}/></button>
      <strong aria-live="polite">{weekLabel}</strong>
      <button type="button" className="fam-calendar-nav" disabled={!nextWeek} onClick={() => setWeekDate(nextWeek)} aria-label={t.nextWeek}><ChevronRight size={18}/></button>
      <button type="button" className="fam-calendar-today" onClick={() => setWeekDate(today)}>{t.today}</button>
    </div> : <div className="fam-calendar-bar">
      <button type="button" className="fam-calendar-nav" onClick={() => move(-1)} aria-label={t.prevMonth}><ChevronLeft size={18}/></button>
      <strong aria-live="polite">{monthLabel}</strong>
      <button type="button" className="fam-calendar-nav" onClick={() => move(1)} aria-label={t.nextMonth}><ChevronRight size={18}/></button>
      <button type="button" className="fam-calendar-today" onClick={() => { const [year, month] = today.split('-').map(Number); setCursor({ year, month: month - 1 }); }}>{t.thisMonth}</button>
    </div>}
    <CalendarLegend locale={auth.locale === 'en' ? 'en' : 'th'}/>
    {sessions.isError ? <div className="sched-state" role="alert"><p>{t.calendarUnavailable}</p><button type="button" onClick={() => void sessions.refetch()}>{t.tryAgain}</button></div>
      : view === 'week' ? <>
        <p className="sched-note">{t.weekNote}</p>
        {/* isLoading, not isPending: with no class there is nothing to wait for, and the week is simply empty. */}
        {sessions.isLoading ? <p className="sched-state" role="status">{t.calendarLoading}</p>
          : <ScheduleWeek sessions={rows} rooms={rooms} date={weekDate} today={today} locale={auth.locale === 'en' ? 'en' : 'th'} t={t} className={className} onSelect={setSelected}/>}
      </> : <>
      <table className="fam-calendar-grid">
        <thead><tr>{weekdays.map(name => <th key={name} scope="col">{name}</th>)}</tr></thead>
        <tbody key={monthKey} className="fam-calendar-body">{weeks.map(week => <tr key={week[0].key}>{week.map(day => <td key={day.key} data-out={!day.inMonth || undefined} data-today={day.key === today || undefined}>
          <span className="fam-calendar-day">{day.day}</span>
          {/* Phones show dots here and use the list below (large tap targets) to open a class. */}
          {byDay.has(day.key) && <span className="fam-calendar-dots" aria-hidden="true">{byDay.get(day.key)!.map(session => <i key={session.id} data-status={session.status} data-branch={tone(session)} data-cancelled={cancelled(session)}/>)}</span>}
          {(byDay.get(day.key) ?? []).map(session => <button key={session.id} type="button" className="fam-calendar-class" data-status={session.status} data-calendar-block data-branch={tone(session)} data-cancelled={cancelled(session)} onClick={() => setSelected(session)}
            aria-label={t.sessionOpen(cancelled(session) ? `${className(session.class_id)} (${t.statusCancelled})` : className(session.class_id), time(session.starts_at))}>
            {cancelled(session) && cancelledFlag(12)}<span className="fam-calendar-class-time">{time(session.starts_at)}</span><span className="fam-calendar-class-name">{className(session.class_id)}</span>
          </button>)}
        </td>)}</tr>)}</tbody>
      </table>
      {!sessions.isPending && !monthHasClasses && <p className="fam-calendar-empty">{t.noSessionsMonth}</p>}
      {/* The same classes as a list, for reading at a glance; each opens the same details. */}
      {monthSessions.length > 0 && <><h3 className="fam-calendar-list-title">{t.monthList}</h3>
        <ul className="fam-calendar-list">{monthSessions.map(session => <li key={session.id}><button type="button" onClick={() => setSelected(session)} data-status={session.status} data-calendar-block data-branch={tone(session)} data-cancelled={cancelled(session)} data-past={Date.parse(session.ends_at) < Date.now() || undefined}>
          <span className="fam-calendar-list-date"><b>{new Intl.DateTimeFormat(locale, { day: 'numeric', timeZone: 'Asia/Bangkok' }).format(new Date(session.starts_at))}</b><small>{new Intl.DateTimeFormat(locale, { weekday: 'short', timeZone: 'Asia/Bangkok' }).format(new Date(session.starts_at))}</small></span>
          <span className="fam-calendar-list-text"><strong>{className(session.class_id)}</strong><small>{time(session.starts_at)}–{time(session.ends_at)} · {t.kinds[session.kind] ?? session.kind}</small></span>
          <span className="fam-calendar-list-status">{cancelled(session) ? cancelledFlag(14) : Date.parse(session.ends_at) < Date.now() ? t.statusDone : t.statusScheduled}</span>
        </button></li>)}</ul></>}
    </>}
    <SessionDialog session={selected} room={rooms.find(room => room.id === selected?.room_id)?.name} className={className} t={t} onClose={() => setSelected(null)}/>
  </section>;
}

function SessionDialog({ session, room, className, t, onClose }: { session: Session | null; room?: string; className: (id: string) => string; t: ClassCalendarCopy; onClose: () => void }) {
  const auth = useAuth(); const dialog = useRef<HTMLDialogElement>(null);
  const locale = auth.locale === 'en' ? 'en-GB' : 'th-TH';
  useEffect(() => { const element = dialog.current; if (!element) return; if (session && !element.open) element.showModal(); if (!session && element.open) element.close(); }, [session]);
  const when = (value: string) => new Intl.DateTimeFormat(locale, { weekday: 'long', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Bangkok' }).format(new Date(value));
  const minutes = session ? Math.round((Date.parse(session.ends_at) - Date.parse(session.starts_at)) / 60000) : 0;
  const status = !session ? '' : session.status === 'cancelled' ? t.statusCancelled : Date.parse(session.ends_at) < Date.now() ? t.statusDone : t.statusScheduled;
  return <dialog ref={dialog} className="fam-calendar-dialog" aria-labelledby="fam-calendar-dialog-title" onClose={onClose} onClick={event => { if (event.target === dialog.current) onClose(); }}>
    {session && <>
      <header><h3 id="fam-calendar-dialog-title">{className(session.class_id)}</h3><button type="button" className="fam-calendar-close" onClick={onClose} aria-label={t.close}><X size={20}/></button></header>
      <dl>
        <div><dt><CalendarDays size={16} aria-hidden="true"/>{t.detailWhen}</dt><dd>{when(session.starts_at)}</dd></div>
        <div><dt><Clock3 size={16} aria-hidden="true"/>{t.detailLength}</dt><dd>{t.detailMinutes(minutes)}</dd></div>
        {room && <div><dt><DoorOpen size={16} aria-hidden="true"/>{t.detailRoom}</dt><dd>{room}</dd></div>}
        <div><dt><Tag size={16} aria-hidden="true"/>{t.detailType}</dt><dd>{t.kinds[session.kind] ?? session.kind}</dd></div>
        <div><dt>{t.detailStatus}</dt><dd data-status={session.status}>{status}</dd></div>
        {session.status === 'cancelled' && session.cancel_reason && <div><dt>{t.detailReason}</dt><dd>{session.cancel_reason}</dd></div>}
      </dl>
    </>}
  </dialog>;
}
