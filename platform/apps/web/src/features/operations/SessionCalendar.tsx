import { useEffect, useId, useState, type ReactNode } from 'react';
import { ChevronLeft, ChevronRight, CircleSlash, TriangleAlert } from 'lucide-react';
import { calendarEn } from '../../i18n/calendar.en';
import { calendarTh } from '../../i18n/calendar.th';
import { bangkokDay, bangkokMonth, groupSessionsByDay, isValidCalendarMonth, MAX_CALENDAR_MONTH, MIN_CALENDAR_MONTH, monthDays, shiftMonth } from './calendarModel';
import type { Row } from './useOps';
import './calendar.css';
import { CalendarBranchLabel, CalendarCancelledCount, CalendarLegend, type CalendarDaySummary } from './CalendarAppearance';
import { weekCalendarEn } from '../../i18n/week-calendar.en';
import { weekCalendarTh } from '../../i18n/week-calendar.th';

export interface SessionCalendarProps {
  sessions: Row[]; month: string; onMonthChange: (value: string) => void;
  selectedDate?: string; onSelectDate?: (value: string) => void;
  onSelectSession?: (session: Row) => void; locale: 'en' | 'th'; titleForSession: (session: Row) => string;
  /** Dense staff calendar uses a single day agenda outside the month grid. */
  summaryOnly?: boolean;
  /** Full Month workspace: bounded Week-style blocks, overflow opens the selected day. */
  board?: boolean;
  renderSession?: (session: Row) => ReactNode;
  branchForSession?: (session: Row) => string;
  /** Days that hold something the user has picked (the report list), shown with a check ring. */
  markedDays?: Set<string>;
  /** Optional report-selection annotation; date focus and selection are distinct. */
  markedDayLabel?: string;
  /** Date-picking mode: each marked day is a toggled selection, not a session count. */
  multipleDates?: boolean;
  /** Preserve dates while telling assistive technology that counts are unknown. */
  unavailableText?: string;
  /** Optional branch counts, also used by the small date pickers. */
  daySummaries?: ReadonlyMap<string, CalendarDaySummary[]>;
  dayConflicts?: ReadonlyMap<string, number>;
  minDate?: string; maxDate?: string;
}

export function SessionCalendar({ sessions, month, onMonthChange, selectedDate, onSelectDate, onSelectSession, locale, titleForSession, summaryOnly = false, board = false, renderSession, branchForSession, markedDays, markedDayLabel, multipleDates = false, unavailableText, daySummaries, dayConflicts, minDate, maxDate }: SessionCalendarProps) {
  const copy = locale === 'en' ? calendarEn : calendarTh;
  const weekCopy = locale === 'en' ? weekCalendarEn : weekCalendarTh;
  const id = useId();
  const [monthInputType] = useState<'month' | 'text'>(() => {
    if (typeof document === 'undefined') return 'month';
    const probe = document.createElement('input');
    probe.type = 'month';
    return probe.type === 'month' ? 'month' : 'text';
  });
  const [monthDraft, setMonthDraft] = useState(month);
  useEffect(() => setMonthDraft(month), [month]);
  const groups = groupSessionsByDay(sessions, month);
  const today = bangkokDay(Date.now());
  const previousMonth = shiftMonth(month, -1); const nextMonth = shiftMonth(month, 1);
  const currentMonth = bangkokMonth(Date.now());
  const changeMonth = (value: string) => { if (isValidCalendarMonth(value)) { setMonthDraft(value); onMonthChange(value); } };
  const formatDay = (day: string) => new Intl.DateTimeFormat(locale, { dateStyle: 'full', timeZone: 'Asia/Bangkok' }).format(new Date(`${day}T12:00:00+07:00`));
  const time = (value: string) => new Intl.DateTimeFormat(locale, { hour: '2-digit', minute: '2-digit', ...(board ? { hourCycle: 'h23' as const } : {}), timeZone: 'Asia/Bangkok' }).format(new Date(value));
  const disabledDate = (day: string) => !!((minDate && day < minDate) || (maxDate && day > maxDate));
  const dateLabel = (day: string) => [
    `${copy.chooseDay}: ${formatDay(day)}`,
    unavailableText ?? ((!multipleDates || daySummaries) ? `${groups.get(day)?.length ?? 0} ${copy.sessionCount}` : ''),
    !unavailableText && daySummaries ? (daySummaries.get(day) ?? []).map(item => `${item.label}: ${item.count.toLocaleString(locale)}`).join(' · ') : '',
    !unavailableText && !daySummaries && groups.get(day)?.some(s => s.status === 'cancelled') ? copy.statuses.cancelled : '',
    !unavailableText && dayConflicts?.get(day) ? weekCopy.conflicts(dayConflicts.get(day)!) : '',
    markedDayLabel && markedDays?.has(day) ? markedDayLabel : '',
  ].filter(Boolean).join(' · ');
  return <section className="session-calendar calendar-palette" data-summary-only={summaryOnly} data-month-board={board || undefined} aria-labelledby={`${id}-title`}>
    <header className="calendar-heading">
      <div><h2 id={`${id}-title`}>{new Intl.DateTimeFormat(locale, { month: 'long', year: 'numeric', timeZone: 'Asia/Bangkok' }).format(new Date(`${month}-01T12:00:00+07:00`))}</h2><small>{copy.timezone}</small></div>
      <div className="calendar-navigation">
        <button type="button" aria-label={copy.previous} disabled={!previousMonth} onClick={() => changeMonth(previousMonth)}><ChevronLeft size={20} aria-hidden="true" /></button>
        <label className="calendar-month-control"><span className="calendar-sr-only">{copy.month}</span><input type={monthInputType} min={MIN_CALENDAR_MONTH} max={MAX_CALENDAR_MONTH} value={monthDraft} onChange={(e) => { const value = e.target.value; setMonthDraft(value); changeMonth(value); }} onBlur={() => { if (!isValidCalendarMonth(monthDraft)) setMonthDraft(month); }} /></label>
        <button type="button" aria-label={copy.next} disabled={!nextMonth} onClick={() => changeMonth(nextMonth)}><ChevronRight size={20} aria-hidden="true" /></button>
        <button type="button" disabled={!isValidCalendarMonth(currentMonth)} onClick={() => changeMonth(currentMonth)}>{copy.today}</button>
      </div>
    </header>
    {daySummaries && <CalendarLegend locale={locale} />}
    <div className="calendar-grid-viewport" role={board ? 'region' : undefined} aria-label={board ? copy.monthBoard : undefined} tabIndex={board ? 0 : undefined}>
    <div className="calendar-weekdays" aria-hidden="true">{copy.weekdays.map((day) => <span key={day}>{day}</span>)}</div>
    <div className="calendar-days">
      {monthDays(month).map((day, i) => day ? <div key={day} className="calendar-day" data-today={day === today} data-selected={day === selectedDate} data-marked={markedDays?.has(day) || undefined}>
        <button type="button" className="calendar-date" disabled={disabledDate(day)} data-cancelled={groups.get(day)?.some((s) => s.status === 'cancelled')} aria-label={dateLabel(day)} aria-pressed={multipleDates ? !!markedDays?.has(day) : day === selectedDate} onClick={() => { if (!disabledDate(day)) onSelectDate?.(day); }}>
          <time dateTime={day}>{Number(day.slice(-2))}</time>
          {(multipleDates || markedDayLabel) && markedDays?.has(day) && <span className="report-selected-mark" aria-hidden="true">✓</span>}
          {!unavailableText && !!groups.get(day)?.length && <small className="calendar-date-count" aria-hidden="true">{groups.get(day)!.length}</small>}
          {board && !unavailableText && <CalendarCancelledCount count={(groups.get(day) ?? []).filter(s => s.status === 'cancelled').length} locale={locale}/>}
          {!unavailableText && daySummaries && <span className="calendar-day-summary" aria-hidden="true">{(daySummaries.get(day) ?? []).map(item => <span key={item.cancelled ? 'cancelled' : item.tone} data-calendar-block data-branch={item.tone} data-cancelled={item.cancelled} title={`${item.label}: ${item.count.toLocaleString(locale)}`}>{item.cancelled && <CircleSlash size={12} aria-hidden="true"/>}{item.count.toLocaleString(locale)}</span>)}</span>}
          {!unavailableText && !!dayConflicts?.get(day) && <span className="calendar-day-conflicts" aria-hidden="true" title={weekCopy.conflicts(dayConflicts.get(day)!)}><TriangleAlert size={14}/>{dayConflicts.get(day)!.toLocaleString(locale)}</span>}
        </button>
        {!summaryOnly && !unavailableText && <div className="calendar-day-sessions">{(board ? (groups.get(day) ?? []).slice(0, 3) : groups.get(day) ?? []).map((s) => <button type="button" key={s.id} aria-label={`${titleForSession(s)} · ${time(s.starts_at)}–${time(s.ends_at)} · ${copy.statuses[s.status] ?? s.status}`} title={titleForSession(s)} className="calendar-session" data-calendar-block={board || undefined} data-branch={branchForSession?.(s)} data-cancelled={s.status === 'cancelled'} data-status={s.status} onClick={() => onSelectSession ? onSelectSession(s) : onSelectDate?.(day)}>
          {board && <CalendarBranchLabel tone={branchForSession?.(s) ?? 'other'} locale={locale} cancelled={s.status === 'cancelled'}/>}<span className="calendar-session-time">{time(s.starts_at)}{!board && <>–{time(s.ends_at)}</>}</span><strong>{titleForSession(s)}</strong>{renderSession?.(s)}<small>{s.status === 'cancelled' && <CircleSlash size={12} aria-hidden="true"/>}{copy.statuses[s.status] ?? s.status}</small>
        </button>)}{board && (groups.get(day)?.length ?? 0) > 3 && <button type="button" className="calendar-more" aria-label={`${weekCopy.openDay}: ${formatDay(day)} · ${groups.get(day)!.length} ${copy.sessionCount}`} onClick={() => onSelectDate?.(day)}>{locale === 'th' ? '\u0e14\u0e39\u0e17\u0e31\u0e49\u0e07\u0e2b\u0e21\u0e14' : 'View all'} {groups.get(day)!.length} {copy.sessionCount}</button>}</div>}
      </div> : <div key={`empty-${i}`} className="calendar-empty" aria-hidden="true" />)}
    </div>
    </div>
    {!summaryOnly && !board && <div className="calendar-mobile-agenda">
      <h3>{selectedDate ? formatDay(selectedDate) : copy.selectedDay}</h3>
      {(groups.get(selectedDate ?? '') ?? []).length === 0 && <p className="ops-muted">{copy.noDaySessions}</p>}
      {(groups.get(selectedDate ?? '') ?? []).map((s) => <button type="button" key={s.id} className="calendar-session" data-status={s.status} onClick={() => onSelectSession?.(s)}><span>{time(s.starts_at)}–{time(s.ends_at)}</span><strong>{titleForSession(s)}</strong><small>{copy.statuses[s.status] ?? s.status}</small></button>)}
    </div>}
  </section>;
}
