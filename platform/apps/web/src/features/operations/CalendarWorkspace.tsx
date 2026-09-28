import { useState } from 'react';
import { CalendarTab } from './CalendarTab';
import { useCalendarData } from './calendarData';
import { bangkokDay, bangkokMonth } from './calendarModel';
import { useOpsAction, useOpsCopy } from './useOps';

/** Keeps navigation state while loading only the selected calendar month. */
export function CalendarWorkspace({ admin }: { admin: boolean }) {
  const copy = useOpsCopy();
  const [month, setMonth] = useState(() => bangkokMonth(Date.now()));
  const [selectedDate, setSelectedDate] = useState(() => bangkokDay(Date.now()));
  const query = useCalendarData(month);
  const action = useOpsAction(() => query.refetch());
  if (query.isPending) return <p role="status">{copy.loading}</p>;
  if (query.isError) return <><p role="alert">{copy.loadError}</p><button type="button" onClick={() => void query.refetch()}>{copy.retry}</button></>;
  return <>
    {action.message && <p role="status" className="ops-message">{action.message}</p>}
    <fieldset disabled={action.busy} className="ops-workspace">
      <CalendarTab data={query.data} run={action.run} admin={admin} month={month}
        selectedDate={selectedDate} onSelectDate={setSelectedDate}
        onMonthChange={value => { setMonth(value); setSelectedDate(`${value}-01`); }} />
    </fieldset>
  </>;
}
