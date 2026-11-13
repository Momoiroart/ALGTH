import { useEffect, useRef, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { CalendarDays, ChevronLeft, ChevronRight, CircleSlash, Clock3, DoorOpen, Tag, X } from 'lucide-react';
import { getSupabaseClient } from '../../lib/backend-client';
import { useAuth } from '../auth/AuthProvider';
import { statusText, type ClassCalendarCopy } from '../schedule/copy';
import { ScheduleLegend } from '../schedule/ScheduleLegend';
import { ScheduleWeek } from '../schedule/ScheduleWeek';
import { moveScheduleWeek, scheduleWeekDays, sessionState, sessionTone, weekAnchor, weekReadRange, type ClassBranch, type ScheduleRoom, type ScheduleSession, type ScheduleView } from '../schedule/scheduleModel';
import { useFamilyCopy } from './copy';
import { bangkokDay, gridRange, monthGrid } from './familyModel';
import { CalendarBranchLabel } from '../operations/CalendarAppearance';
import { ParentSlip } from '../slips/ParentSlip';
import { nudgeStrip, useScrollEnds } from './scrollEnds';
import './family.css';
import '../schedule/schedule.css';
import './scrollCue.css';

type Session = ScheduleSession;

/**
 * The calendar of one child's classes (Bangkok time), as a week or a month; each class opens a pop-up with its details.
 * Both views wear the staff calendar's palette (Owner 5-6 Oct): a colour per branch by the meeting's room, else by the
 * class's own branch (`classBranch`, from the caller's class rows), black for a cancelled class with the word and an
 * icon, and a legend in the page's words. The learner's My schedule page is this same calendar with its own words
 * (`copy`) and opening on Week. No page shows the staff's cancel reason (Owner, 8 Oct): the column is never read.
 * It reads only `sessions` and `rooms` for the given class ids, as before: row-level security decides what comes back.
 * The chosen view lasts for the visit and is not saved. The parent's page passes `studentId`: a scheduled class then offers
 * the payment-slip control (rule 39), which stays hidden while the school's switch is off.
 */
export function FamilyCalendar({ classIds, className, classBranch, copy, defaultView = 'month', scope = 'family-calendar', studentId }: {
  classIds: string[]; className: (id: string) => string; classBranch?: ClassBranch; copy?: ClassCalendarCopy; defaultView?: ScheduleView; scope?: string; studentId?: string;
}) {
  const auth = useAuth(); const familyCopy = useFamilyCopy(); const t = copy ?? familyCopy; const locale = auth.locale === 'en' ? 'en-GB' : 'th-TH';
  const today = bangkokDay(new Date());
  const [view, setView] = useState<ScheduleView>(defaultView);
  const [cursor, setCursor] = useState(() => { const [year, month] = today.split('-').map(Number); return { year, month: month - 1 }; });
  // Any day of the week shown; Previous and Next keep its weekday.
  const [weekDate, setWeekDate] = useState(today);
  const [selected, setSelected] = useState<Session | null>(null);
  // Month on a narrow screen keeps its class blocks in a wider canvas (Owner layout return); a cue shows it scrolls.
  const monthStrip = useRef<HTMLDivElement>(null);
  const weeks = monthGrid(cursor.year, cursor.month); const range = view === 'week' ? weekReadRange(weekDate) : gridRange(weeks);
  // The Month key is unchanged; a week's rows are cached apart from the month's.
  const sessions = useQuery({ queryKey: [scope, auth.session?.user.id, classIds.join(','), range.from, ...(view === 'week' ? ['week'] : [])], enabled: classIds.length > 0, queryFn: async () => {
    const client = await getSupabaseClient();
    // The learner's page leaves out the staff's free-text cancel reason: it is never read there.
    const columns = 'id,class_id,starts_at,ends_at,status,kind,room_id';
    const result = await client.from('sessions').select(columns).in('class_id', classIds).gte('starts_at', range.from).lt('starts_at', range.to).order('starts_at');
    if (result.error) throw result.error;
    const found = result.data as unknown as Session[];
    const roomIds = [...new Set(found.map(row => row.room_id).filter(Boolean))] as string[];
    // The branch gives each class its colour. Rooms that cannot be read leave the "other" colour and no room name.
    const rooms = roomIds.length ? await client.from('rooms').select('id,name,branch').in('id', roomIds) : { data: [], error: null };
    return { sessions: found, rooms: (rooms.data ?? []) as ScheduleRoom[] };
  } });
  const rows = sessions.data?.sessions ?? []; const rooms = sessions.data?.rooms ?? [];
  const roomById = new Map(rooms.map(room => [room.id, room]));
  const tone = (session: Session) => sessionTone(session, roomById, classBranch);
  const cancelled = (session: Session) => session.status === 'cancelled';
  const cancelledFlag = (size: number) => <span className="sched-flag"><CircleSlash size={size} aria-hidden="true"/>{t.statusCancelled}</span>;
  const byDay = new Map<string, Session[]>();
  for (const session of rows) { const key = bangkokDay(session.starts_at); byDay.set(key, [...(byDay.get(key) ?? []), session]); }
  const time = (value: string) => new Intl.DateTimeFormat(locale, { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Bangkok' }).format(new Date(value));
  const monthLabel = new Intl.DateTimeFormat(locale, { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(Date.UTC(cursor.year, cursor.month, 1)));
  const weekdays = weeks[0].map(day => new Intl.DateTimeFormat(locale, { weekday: 'short', timeZone: 'UTC' }).format(new Date(`${day.key}T00:00:00Z`)));
  const move = (step: number) => setCursor(current => { const date = new Date(Date.UTC(current.year, current.month + step, 1)); return { year: date.getUTCFullYear(), month: date.getUTCMonth() }; });
  const monthKey = `${cursor.year}-${String(cursor.month + 1).padStart(2, '0')}`;
  const monthEnds = useScrollEnds(monthStrip, `${view}:${monthKey}:${sessions.isLoading}`);
  const monthSessions = rows.filter(session => bangkokDay(session.starts_at).startsWith(monthKey));
  const monthHasClasses = [...byDay.keys()].some(key => key.startsWith(`${cursor.year}-${String(cursor.month + 1).padStart(2, '0')}`));
  // Week: Monday to Sunday, as the Month grid (Relief C2, 13 Nov). Its label names both ends, so a week across two months reads right.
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

  return <section className="family-panel family-calendar calendar-palette" id="family-calendar" tabIndex={-1} aria-labelledby="family-calendar-title">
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
    <ScheduleLegend locale={auth.locale === 'en' ? 'en' : 'th'} t={t}/>
    {sessions.isError ? <div className="sched-state" role="alert"><p>{t.calendarUnavailable}</p><button type="button" onClick={() => void sessions.refetch()}>{t.tryAgain}</button></div>
      : view === 'week' ? <>
        <p className="sched-note">{t.weekNote}</p>
        {/* isLoading, not isPending: with no class there is nothing to wait for, and the week is simply empty. */}
        {sessions.isLoading ? <p className="sched-state" role="status">{t.calendarLoading}</p>
          : <ScheduleWeek sessions={rows} rooms={rooms} date={weekDate} today={today} locale={auth.locale === 'en' ? 'en' : 'th'} t={t} className={className} classBranch={classBranch} onSelect={setSelected}/>}
      </> : <>
      {(monthEnds.start || monthEnds.end) && <p className="sched-note fam-month-hint">{t.monthSwipe}</p>}
      <div className="fam-month-cue scroll-cue" data-more-start={monthEnds.start || undefined} data-more-end={monthEnds.end || undefined}>
      <div className="fam-month-viewport" ref={monthStrip} role="region" aria-label={t.viewMonth} tabIndex={0}><table className="fam-calendar-grid">
        <thead><tr>{weekdays.map(name => <th key={name} scope="col">{name}</th>)}</tr></thead>
        <tbody key={monthKey} className="fam-calendar-body">{weeks.map(week => <tr key={week[0].key}>{week.map(day => <td key={day.key} data-out={!day.inMonth || undefined} data-today={day.key === today || undefined}>
          <span className="fam-calendar-day">{day.day}</span>
          {/* Phones show dots here and use the list below (large tap targets) to open a class. */}
          {byDay.has(day.key) && <span className="fam-calendar-dots" aria-hidden="true">{byDay.get(day.key)!.map(session => <i key={session.id} data-status={session.status} data-branch={tone(session)} data-cancelled={cancelled(session)}/>)}</span>}
          {(byDay.get(day.key) ?? []).map(session => <button key={session.id} type="button" className="fam-calendar-class" data-status={session.status} data-calendar-block data-branch={tone(session)} data-cancelled={cancelled(session)} onClick={() => setSelected(session)}
            aria-label={t.sessionOpen(cancelled(session) ? `${className(session.class_id)} (${t.statusCancelled})` : className(session.class_id), time(session.starts_at))}>
            {cancelled(session) ? cancelledFlag(12) : <CalendarBranchLabel tone={tone(session)} locale={auth.locale} otherLabel={t.legendOther}/>}<span className="fam-calendar-class-time">{time(session.starts_at)}</span><span className="fam-calendar-class-name">{className(session.class_id)}</span>
          </button>)}
        </td>)}</tr>)}</tbody>
      </table></div>
      {monthEnds.start && <button type="button" className="scroll-cue-arrow" data-side="start" tabIndex={-1} aria-label={t.monthEarlier} title={t.monthEarlier} onClick={() => nudgeStrip(monthStrip.current, -1)}><ChevronLeft size={20} strokeWidth={1.75} aria-hidden="true"/></button>}
      {monthEnds.end && <button type="button" className="scroll-cue-arrow" data-side="end" tabIndex={-1} aria-label={t.monthLater} title={t.monthLater} onClick={() => nudgeStrip(monthStrip.current, 1)}><ChevronRight size={20} strokeWidth={1.75} aria-hidden="true"/></button>}
      </div>
      {/* isLoading, not isPending: with no class the query never runs (it stays pending), and the month is simply empty. */}
      {!sessions.isLoading && !monthHasClasses && <p className="fam-calendar-empty">{t.noSessionsMonth}</p>}
      {/* The same classes as a list, for reading at a glance; each opens the same details. */}
      {monthSessions.length > 0 && <><h3 className="fam-calendar-list-title">{t.monthList}</h3>
        <ul className="fam-calendar-list">{monthSessions.map(session => <li key={session.id}><button type="button" onClick={() => setSelected(session)} data-status={session.status} data-calendar-block data-branch={tone(session)} data-cancelled={cancelled(session)} data-past={sessionState(session) === 'done' || undefined}>
          <span className="fam-calendar-list-date"><b>{new Intl.DateTimeFormat(locale, { day: 'numeric', timeZone: 'Asia/Bangkok' }).format(new Date(session.starts_at))}</b><small>{new Intl.DateTimeFormat(locale, { weekday: 'short', timeZone: 'Asia/Bangkok' }).format(new Date(session.starts_at))}</small></span>
          <span className="fam-calendar-list-text"><strong>{className(session.class_id)}</strong><small>{time(session.starts_at)}–{time(session.ends_at)} · {t.kinds[session.kind] ?? session.kind}</small></span>
          <span className="fam-calendar-list-status">{cancelled(session) ? cancelledFlag(14) : statusText(sessionState(session), t)}</span>
        </button></li>)}</ul></>}
    </>}
    <SessionDialog session={selected} room={rooms.find(room => room.id === selected?.room_id)?.name} className={className} t={t} studentId={studentId} onClose={() => setSelected(null)}/>
  </section>;
}

function SessionDialog({ session, room, className, t, studentId, onClose }: { session: Session | null; room?: string; className: (id: string) => string; t: ClassCalendarCopy; studentId?: string; onClose: () => void }) {
  const auth = useAuth(); const dialog = useRef<HTMLDialogElement>(null);
  const locale = auth.locale === 'en' ? 'en-GB' : 'th-TH';
  useEffect(() => { const element = dialog.current; if (!element) return; if (session && !element.open) element.showModal(); if (!session && element.open) element.close(); }, [session]);
  const when = (value: string) => new Intl.DateTimeFormat(locale, { weekday: 'long', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Bangkok' }).format(new Date(value));
  const minutes = session ? Math.round((Date.parse(session.ends_at) - Date.parse(session.starts_at)) / 60000) : 0;
  const status = session ? statusText(sessionState(session), t) : '';
  return <dialog ref={dialog} className="fam-calendar-dialog" aria-labelledby="fam-calendar-dialog-title" onClose={onClose} onClick={event => { if (event.target === dialog.current) onClose(); }}>
    {session && <>
      <header><h3 id="fam-calendar-dialog-title">{className(session.class_id)}</h3><button type="button" className="fam-calendar-close" onClick={onClose} aria-label={t.close}><X size={20}/></button></header>
      <dl>
        <div><dt><CalendarDays size={16} aria-hidden="true"/>{t.detailWhen}</dt><dd>{when(session.starts_at)}</dd></div>
        <div><dt><Clock3 size={16} aria-hidden="true"/>{t.detailLength}</dt><dd>{t.detailMinutes(minutes)}</dd></div>
        {room && <div><dt><DoorOpen size={16} aria-hidden="true"/>{t.detailRoom}</dt><dd>{room}</dd></div>}
        <div><dt><Tag size={16} aria-hidden="true"/>{t.detailType}</dt><dd>{t.kinds[session.kind] ?? session.kind}</dd></div>
        <div><dt>{t.detailStatus}</dt><dd data-status={session.status}>{status}</dd></div>
      </dl>
      {studentId && session.status === 'scheduled' && <ParentSlip key={session.id} sessionId={session.id} studentId={studentId}/>}
    </>}
  </dialog>;
}
