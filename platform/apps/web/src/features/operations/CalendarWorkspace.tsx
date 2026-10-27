import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router';
import { useAuth } from '../auth/AuthProvider';
import { calendarEn } from '../../i18n/calendar.en';
import { calendarTh } from '../../i18n/calendar.th';
import { CalendarTab } from './CalendarTab';
import { useCalendarData } from './calendarData';
import { bangkokDay, isValidCalendarMonth, MAX_CALENDAR_MONTH, MIN_CALENDAR_MONTH } from './calendarModel';
import { useOpsAction, useOpsCopy } from './useOps';
import { reportsEn } from '../../i18n/reports.en';
import { reportsTh } from '../../i18n/reports.th';
import type { CalendarView } from './WeekCalendar';
import { isCalendarDate } from './weekCalendarModel';

/** Keeps navigation state while loading only the selected month or week. */
export function CalendarWorkspace({ admin, preview = false }: { admin: boolean; preview?: boolean }) {
  const auth = useAuth();
  const copy = useOpsCopy();
  const calendarCopy = auth.locale === 'en' ? calendarEn : calendarTh;
  const [initial] = useState(() => {
    // Card o28-changes: Schedule changes links open that meeting's day.
    const asked = new URLSearchParams(globalThis.location?.search ?? '').get('date') ?? '';
    if (isCalendarDate(asked)) return { month: asked.slice(0, 7), day: asked, view: 'day' as CalendarView };
    const day = bangkokDay(Date.now());
    const currentMonth = day.slice(0, 7);
    const boundedMonth = currentMonth < MIN_CALENDAR_MONTH ? MIN_CALENDAR_MONTH
      : currentMonth > MAX_CALENDAR_MONTH ? MAX_CALENDAR_MONTH : currentMonth;
    return { month: boundedMonth, day: currentMonth === boundedMonth ? day : `${boundedMonth}-01`, view: (preview ? 'day' : 'month') as CalendarView };
  });
  const [month, setMonth] = useState(initial.month);
  const [selectedDate, setSelectedDate] = useState(initial.day);
  const [view, setView] = useState<CalendarView>(initial.view);
  const query = useCalendarData(month, view === 'week' ? selectedDate : undefined);
  const action = useOpsAction(() => query.refetch());
  const retry = useRef<HTMLButtonElement>(null);
  const workspace = useRef<HTMLDivElement>(null);
  const retrying = useRef(false);
  const retryGeneration = useRef(0);
  const previousError = useRef(false);
  const [retryBusy, setRetryBusy] = useState(false);
  const [errorAttempt, setErrorAttempt] = useState(0);
  const [recovered, setRecovered] = useState(false);
  const hasError = query.isError || query.monthError;
  async function retryCalendar() {
    if (retrying.current) return;
    const generation = ++retryGeneration.current;
    retrying.current = true;
    setRetryBusy(true);
    setRecovered(false);
    try {
      const results = await (query.isError ? query.refetch() : query.retryMonth());
      if (generation !== retryGeneration.current) return;
      const failed = Array.isArray(results) ? results.some(result => result.isError) : results.isError;
      if (failed) {
        retrying.current = false;
        setErrorAttempt(value => value + 1);
        requestAnimationFrame(() => retry.current?.focus());
      }
    } catch {
      if (generation !== retryGeneration.current) return;
      retrying.current = false;
      setErrorAttempt(value => value + 1);
      requestAnimationFrame(() => retry.current?.focus());
    } finally { if (generation === retryGeneration.current) setRetryBusy(false); }
  }
  useEffect(() => {
    if (hasError && !previousError.current && document.activeElement === document.body)
      requestAnimationFrame(() => retry.current?.focus());
    if (!hasError && !!query.data && !query.monthPending && !retryBusy && retrying.current) {
      retrying.current = false;
      setRecovered(true);
      requestAnimationFrame(() => workspace.current?.querySelector<HTMLInputElement>('[data-calendar-anchor], .calendar-month-control input')?.focus());
    }
    if (hasError) setRecovered(false);
    previousError.current = hasError;
  }, [hasError, !!query.data, query.monthPending, retryBusy]);
  if (query.isPending && !query.data) return preview ? <div className="admin-calendar-skeleton" role="status" aria-busy="true">
    <p>{copy.loading}</p><div aria-hidden="true">{Array.from({ length: 8 }, (_, index) => <span key={index} />)}</div>
  </div> : <p role="status">{copy.loading}</p>;
  if (query.isError && !query.data) return <><p key={errorAttempt} role="alert">{copy.loadError}</p><button ref={retry} type="button" disabled={retryBusy} onClick={() => void retryCalendar()}>{copy.retry}</button></>;
  return <>
    {!preview && auth.roles.includes('teacher') && <p><Link className="report-custom-open" to={`${admin ? '/admin' : '/teach'}/logs?extra=today`}>{(auth.locale === 'en' ? reportsEn : reportsTh).extraOpen}</Link></p>}
    {action.message && <p role="status" className="ops-message">{action.message}</p>}
    {recovered && <p role="status" className="ops-calendar-recovered">{calendarCopy.recovered}</p>}
    {query.monthPending && (preview ? <div className="admin-calendar-skeleton" role="status" aria-busy="true"><p>{copy.loading}</p><div aria-hidden="true">{Array.from({ length: 8 }, (_, index) => <span key={index}/>)}</div></div> : <p role="status">{copy.loading}</p>)}
    {hasError && <div key={errorAttempt} role="alert"><p>{copy.loadError}</p><button ref={retry} type="button" disabled={retryBusy} onClick={() => void retryCalendar()}>{copy.retry}</button></div>}
    <div ref={workspace} className="ops-workspace" aria-busy={query.monthPending || retryBusy}>
      <CalendarTab dataCurrent={query.dataCurrent} preview={preview} data={query.data!} run={action.run} admin={admin} month={month} coverage={query.coverage}
        view={view} onViewChange={value => {
          retryGeneration.current++;
          retrying.current = false;
          setRetryBusy(false);
          setRecovered(false);
          setView(value);
        }}
        selectedDate={selectedDate} onSelectDate={date => {
          retryGeneration.current++;
          retrying.current = false;
          setRetryBusy(false);
          setRecovered(false);
          setSelectedDate(date);
        }}
        unavailableText={hasError ? copy.loadError : query.monthPending ? copy.loading : undefined}
        mutationsDisabled={action.busy || query.monthPending || hasError}
        onStaleDialogClosed={() => requestAnimationFrame(() => {
          (retry.current ?? workspace.current?.querySelector<HTMLElement>('[data-calendar-anchor], .calendar-day[data-selected="true"] .calendar-date'))?.focus();
        })}
        onMonthChange={value => {
          if (!isValidCalendarMonth(value)) return;
          // A retry belongs to its month. An older unresolved request must not
          // disable Retry or move focus after the viewer navigates elsewhere.
          retryGeneration.current++;
          retrying.current = false;
          setRetryBusy(false);
          setRecovered(false);
          setMonth(value);
          setSelectedDate(`${value}-01`);
        }} />
    </div>
    {preview && auth.roles.includes('teacher') && <p><Link className="report-custom-open" to={`${admin ? '/admin' : '/teach'}/logs?extra=today`}>{(auth.locale === 'en' ? reportsEn : reportsTh).extraOpen}</Link></p>}
  </>;
}
