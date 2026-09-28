import { useEffect, useRef, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { CalendarDays, ChevronLeft, ChevronRight, Clock3, DoorOpen, Tag, X } from 'lucide-react';
import { getSupabaseClient } from '../../lib/backend-client';
import { useAuth } from '../auth/AuthProvider';
import { useFamilyCopy } from './copy';
import { bangkokDay, gridRange, monthGrid } from './familyModel';

type Session = { id: string; class_id: string; starts_at: string; ends_at: string; status: string; kind: string; cancel_reason: string | null; room_id: string | null };

/** A month calendar of the child's classes (Bangkok time). Each class opens a pop-up with its details. */
export function FamilyCalendar({ classIds, className }: { classIds: string[]; className: (id: string) => string }) {
  const auth = useAuth(); const t = useFamilyCopy(); const locale = auth.locale === 'en' ? 'en-GB' : 'th-TH';
  const today = bangkokDay(new Date());
  const [cursor, setCursor] = useState(() => { const [year, month] = today.split('-').map(Number); return { year, month: month - 1 }; });
  const [selected, setSelected] = useState<Session | null>(null);
  const weeks = monthGrid(cursor.year, cursor.month); const range = gridRange(weeks);
  const sessions = useQuery({ queryKey: ['family-calendar', auth.session?.user.id, classIds.join(','), range.from], enabled: classIds.length > 0, queryFn: async () => {
    const client = await getSupabaseClient();
    const result = await client.from('sessions').select('id,class_id,starts_at,ends_at,status,kind,cancel_reason,room_id').in('class_id', classIds).gte('starts_at', range.from).lt('starts_at', range.to).order('starts_at');
    if (result.error) throw result.error;
    const roomIds = [...new Set(result.data.map(row => row.room_id).filter(Boolean))] as string[];
    const rooms = roomIds.length ? await client.from('rooms').select('id,name').in('id', roomIds) : { data: [], error: null };
    return { sessions: result.data as Session[], rooms: (rooms.data ?? []) as { id: string; name: string }[] };
  } });
  const byDay = new Map<string, Session[]>();
  for (const session of sessions.data?.sessions ?? []) { const key = bangkokDay(session.starts_at); byDay.set(key, [...(byDay.get(key) ?? []), session]); }
  const time = (value: string) => new Intl.DateTimeFormat(locale, { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Bangkok' }).format(new Date(value));
  const monthLabel = new Intl.DateTimeFormat(locale, { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(Date.UTC(cursor.year, cursor.month, 1)));
  const weekdays = weeks[0].map(day => new Intl.DateTimeFormat(locale, { weekday: 'short', timeZone: 'UTC' }).format(new Date(`${day.key}T00:00:00Z`)));
  const move = (step: number) => setCursor(current => { const date = new Date(Date.UTC(current.year, current.month + step, 1)); return { year: date.getUTCFullYear(), month: date.getUTCMonth() }; });
  const monthKey = `${cursor.year}-${String(cursor.month + 1).padStart(2, '0')}`;
  const monthSessions = (sessions.data?.sessions ?? []).filter(session => bangkokDay(session.starts_at).startsWith(monthKey));
  const monthHasClasses = [...byDay.keys()].some(key => key.startsWith(`${cursor.year}-${String(cursor.month + 1).padStart(2, '0')}`));

  return <section className="family-panel family-calendar" id="family-calendar" aria-labelledby="family-calendar-title">
    <h2 id="family-calendar-title"><CalendarDays size={20} aria-hidden="true"/>{t.calendar}</h2>
    <div className="fam-calendar-bar">
      <button type="button" className="fam-calendar-nav" onClick={() => move(-1)} aria-label={t.prevMonth}><ChevronLeft size={18}/></button>
      <strong aria-live="polite">{monthLabel}</strong>
      <button type="button" className="fam-calendar-nav" onClick={() => move(1)} aria-label={t.nextMonth}><ChevronRight size={18}/></button>
      <button type="button" className="fam-calendar-today" onClick={() => { const [year, month] = today.split('-').map(Number); setCursor({ year, month: month - 1 }); }}>{t.thisMonth}</button>
    </div>
    {sessions.isError ? <p role="status">{t.calendarUnavailable}</p> : <>
      <table className="fam-calendar-grid">
        <thead><tr>{weekdays.map(name => <th key={name} scope="col">{name}</th>)}</tr></thead>
        <tbody key={monthKey} className="fam-calendar-body">{weeks.map(week => <tr key={week[0].key}>{week.map(day => <td key={day.key} data-out={!day.inMonth || undefined} data-today={day.key === today || undefined}>
          <span className="fam-calendar-day">{day.day}</span>
          {/* Phones show dots here and use the list below (large tap targets) to open a class. */}
          {byDay.has(day.key) && <span className="fam-calendar-dots" aria-hidden="true">{byDay.get(day.key)!.map(session => <i key={session.id} data-status={session.status}/>)}</span>}
          {(byDay.get(day.key) ?? []).map(session => <button key={session.id} type="button" className="fam-calendar-class" data-status={session.status} onClick={() => setSelected(session)} aria-label={t.sessionOpen(className(session.class_id), time(session.starts_at))}>
            <span className="fam-calendar-class-time">{time(session.starts_at)}</span><span className="fam-calendar-class-name">{className(session.class_id)}</span>
          </button>)}
        </td>)}</tr>)}</tbody>
      </table>
      {!sessions.isPending && !monthHasClasses && <p className="fam-calendar-empty">{t.noSessionsMonth}</p>}
      {/* The same classes as a list, for reading at a glance; each opens the same details. */}
      {monthSessions.length > 0 && <><h3 className="fam-calendar-list-title">{t.monthList}</h3>
        <ul className="fam-calendar-list">{monthSessions.map(session => <li key={session.id}><button type="button" onClick={() => setSelected(session)} data-status={session.status} data-past={Date.parse(session.ends_at) < Date.now() || undefined}>
          <span className="fam-calendar-list-date"><b>{new Intl.DateTimeFormat(locale, { day: 'numeric', timeZone: 'Asia/Bangkok' }).format(new Date(session.starts_at))}</b><small>{new Intl.DateTimeFormat(locale, { weekday: 'short', timeZone: 'Asia/Bangkok' }).format(new Date(session.starts_at))}</small></span>
          <span className="fam-calendar-list-text"><strong>{className(session.class_id)}</strong><small>{time(session.starts_at)}–{time(session.ends_at)} · {t.kinds[session.kind] ?? session.kind}</small></span>
          <span className="fam-calendar-list-status">{session.status === 'cancelled' ? t.statusCancelled : Date.parse(session.ends_at) < Date.now() ? t.statusDone : t.statusScheduled}</span>
        </button></li>)}</ul></>}
    </>}
    <SessionDialog session={selected} room={sessions.data?.rooms.find(room => room.id === selected?.room_id)?.name} className={className} onClose={() => setSelected(null)}/>
  </section>;
}

function SessionDialog({ session, room, className, onClose }: { session: Session | null; room?: string; className: (id: string) => string; onClose: () => void }) {
  const auth = useAuth(); const t = useFamilyCopy(); const dialog = useRef<HTMLDialogElement>(null);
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
