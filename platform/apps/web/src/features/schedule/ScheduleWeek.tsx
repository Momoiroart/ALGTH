import { useMemo } from 'react';
import { CircleSlash } from 'lucide-react';
import { statusText, type ClassCalendarCopy } from './copy';
import { buildScheduleWeek, scheduleListDays, sessionState, SCHEDULE_SCALE, type ClassBranch, type ScheduleCard, type ScheduleRoom, type ScheduleSession } from './scheduleModel';
import { CalendarBranchLabel } from '../operations/CalendarAppearance';
import './schedule.css';

/**
 * One week of the viewer's own classes in Bangkok time, in the staff Week's look: a seven-day grid (Monday first since 13 Nov) whose
 * blocks are as tall as the class is long, side by side when two of them overlap, coloured by branch and black when
 * cancelled (always with the word and an icon). The same classes follow as a day-by-day list of large buttons, shown at
 * every width: a calendar narrower than 620px (a phone, or the parent's side column) shows only that list. The list is
 * the one keyboard and screen-reader path, so each class is one tab stop and is read once: the grid is a picture for
 * the eye and the mouse (hidden from assistive technology, its blocks out of the tab order). Read-only: every block and
 * list item opens the caller's details. The wrapper supplies .calendar-palette, the legend and the toolbar.
 */
export function ScheduleWeek({ sessions, rooms, date, today, locale, t, className, classBranch, onSelect }: {
  sessions: readonly ScheduleSession[]; rooms: readonly ScheduleRoom[]; date: string; today: string; locale: 'en' | 'th';
  t: ClassCalendarCopy; className: (id: string) => string; classBranch?: ClassBranch; onSelect: (session: ScheduleSession) => void;
}) {
  const week = useMemo(() => buildScheduleWeek(sessions, rooms, date, classBranch), [sessions, rooms, date, classBranch]);
  const intl = locale === 'en' ? 'en-GB' : 'th-TH';
  // Day keys are plain calendar dates, so they are formatted in UTC; instants are formatted in Bangkok time.
  const dayText = (key: string, options: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat(intl, { timeZone: 'UTC', ...options }).format(new Date(`${key}T00:00:00Z`));
  const time = (value: string) => new Intl.DateTimeFormat(intl, { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Bangkok' }).format(new Date(value));
  const hours = (card: ScheduleCard) => `${time(card.session.starts_at)}–${time(card.session.ends_at)}`;
  const roomName = (card: ScheduleCard) => rooms.find(room => room.id === card.session.room_id)?.name ?? '';
  const status = (card: ScheduleCard) => statusText(sessionState(card.session), t);
  const across = (card: ScheduleCard) => card.startedBefore ? t.startedBefore : card.endsAfter ? t.endsAfter : '';
  // Read aloud: the class, cancelled or not, the day and the hours. Never colour alone, and never a child's name.
  const label = (card: ScheduleCard, day: string) => [t.sessionOpen(card.cancelled ? `${className(card.session.class_id)} (${t.statusCancelled})` : className(card.session.class_id),
    `${dayText(day, { weekday: 'long', day: 'numeric', month: 'long' })} ${hours(card)}`), across(card)].filter(Boolean).join(' · ');
  const cancelledFlag = <span className="sched-flag"><CircleSlash size={14} aria-hidden="true"/>{t.statusCancelled}</span>;
  if (week.count === 0) return <p className="fam-calendar-empty sched-empty">{t.noSessionsWeek}</p>;
  const ticks = Array.from({ length: (week.to - week.from) / 60 }, (_, index) => week.from + index * 60);
  return <>
    <div className="sched-grid" aria-hidden="true">
      <div className="sched-head"><span aria-hidden="true"/>{week.days.map(day => <div key={day.date} className="sched-day-head" data-today={day.date === today || undefined}>
        <span>{dayText(day.date, { weekday: 'short' })}</span><strong>{dayText(day.date, { day: 'numeric' })}</strong>
        {day.date === today && <small>{t.todayBadge}</small>}
      </div>)}</div>
      <div className="sched-body" style={{ height: (week.to - week.from) * SCHEDULE_SCALE }}>
        <div className="sched-hours" aria-hidden="true">{ticks.map(tick => <span key={tick} style={{ top: (tick - week.from) * SCHEDULE_SCALE }}>{String(tick / 60).padStart(2, '0')}:00</span>)}</div>
        {week.days.map(day => <div key={day.date} className="sched-column" data-today={day.date === today || undefined}>
          {day.cards.map(card => <button key={card.session.id} type="button" tabIndex={-1} className="sched-block" data-calendar-block data-branch={card.tone} data-cancelled={card.cancelled}
            aria-label={label(card, day.date)} title={label(card, day.date)} onClick={() => onSelect(card.session)}
            style={{ top: (card.start - week.from) * SCHEDULE_SCALE, height: (card.end - card.start) * SCHEDULE_SCALE, left: `${card.column * 100 / card.columns}%`, width: `${100 / card.columns}%` }}>
            {/* A cancelled class says so first, where even a short block still shows it. */}
            <span className="sched-block-text" aria-hidden="true">{card.cancelled ? cancelledFlag : <CalendarBranchLabel tone={card.tone} locale={locale} otherLabel={t.legendOther}/>}<strong>{className(card.session.class_id)}</strong><span>{hours(card)}</span></span>
          </button>)}
        </div>)}
      </div>
    </div>
    <h3 className="fam-calendar-list-title sched-list-title">{t.weekList}</h3>
    {scheduleListDays(week.days).map(day => <div key={day.date} className="sched-list-day">
      <h4>{dayText(day.date, { weekday: 'long', day: 'numeric', month: 'long' })}{day.date === today && <span className="sched-today">{t.todayBadge}</span>}</h4>
      <ul className="sched-list">{day.cards.map(card => <li key={card.session.id}><button type="button" data-calendar-block data-branch={card.tone} data-cancelled={card.cancelled} onClick={() => onSelect(card.session)}>
        <span className="sched-list-time">{hours(card)}{across(card) && <small>{across(card)}</small>}</span>
        <span className="sched-list-text">{!card.cancelled && <CalendarBranchLabel tone={card.tone} locale={locale} otherLabel={t.legendOther}/>}<strong>{className(card.session.class_id)}</strong><small>{[t.kinds[card.session.kind] ?? card.session.kind, roomName(card)].filter(Boolean).join(' · ')}</small></span>
        <span className="sched-list-status">{card.cancelled ? cancelledFlag : status(card)}</span>
      </button></li>)}</ul>
    </div>)}
  </>;
}
