import { useEffect, useRef, useState } from 'react';
import { CalendarTab } from './CalendarTab';
import { useCalendarData } from './calendarData';
import { bangkokDay, bangkokMonth, isValidCalendarMonth } from './calendarModel';
import { useOpsAction, useOpsCopy } from './useOps';

/** Keeps navigation state while loading only the selected calendar month. */
export function CalendarWorkspace({ admin }: { admin: boolean }) {
  const copy = useOpsCopy();
  const [month, setMonth] = useState(() => bangkokMonth(Date.now()));
  const [selectedDate, setSelectedDate] = useState(() => bangkokDay(Date.now()));
  const query = useCalendarData(month);
  const action = useOpsAction(() => query.refetch());
  const retry = useRef<HTMLButtonElement>(null);
  const workspace = useRef<HTMLDivElement>(null);
  const retrying = useRef(false);
  const previousError = useRef(false);
  const hasError = query.isError || query.monthError;
  useEffect(() => {
    if (hasError && !previousError.current && document.activeElement === document.body)
      requestAnimationFrame(() => retry.current?.focus());
    if (!hasError && previousError.current && retrying.current) {
      retrying.current = false;
      requestAnimationFrame(() => workspace.current?.querySelector<HTMLInputElement>('input[type="month"]')?.focus());
    }
    previousError.current = hasError;
  }, [hasError]);
  if (query.isPending && !query.data) return <p role="status">{copy.loading}</p>;
  if (query.isError && !query.data) return <><p role="alert">{copy.loadError}</p><button ref={retry} type="button" onClick={() => { retrying.current = true; void query.refetch(); }}>{copy.retry}</button></>;
  return <>
    {action.message && <p role="status" className="ops-message">{action.message}</p>}
    {query.monthPending && <p role="status">{copy.loading}</p>}
    {hasError && <div role="alert"><p>{copy.loadError}</p><button ref={retry} type="button" onClick={() => { retrying.current = true; void (query.isError ? query.refetch() : query.retryMonth()); }}>{copy.retry}</button></div>}
    <div ref={workspace} className="ops-workspace" aria-busy={query.monthPending}>
      <CalendarTab data={query.data!} run={action.run} admin={admin} month={month}
        selectedDate={selectedDate} onSelectDate={setSelectedDate}
        unavailableText={hasError ? copy.loadError : query.monthPending ? copy.loading : undefined}
        mutationsDisabled={action.busy || query.monthPending || hasError}
        onStaleDialogClosed={() => requestAnimationFrame(() => retry.current?.focus())}
        onMonthChange={value => { if (!isValidCalendarMonth(value)) return; setMonth(value); setSelectedDate(`${value}-01`); }} />
    </div>
  </>;
}
