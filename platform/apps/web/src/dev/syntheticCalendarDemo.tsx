import React, { useEffect, useState } from 'react';
import ReactDOM from 'react-dom/client';
import { Activity, AlertTriangle } from 'lucide-react';
import '@fontsource/nunito/latin-400.css';
import '@fontsource/nunito/latin-700.css';
import '@fontsource/nunito/latin-800.css';
import '@fontsource/noto-sans-thai/thai-400.css';
import '@fontsource/noto-sans-thai/thai-700.css';
import '@algorithmics/ui/tokens.css';
import '../app.css';
import '../features/operations/operations.css';
import { RoomBoard } from '../features/operations/admin-v2/RoomBoard';
import { AdminPeriodBoard } from '../features/operations/admin-v2/AdminPeriodBoard';
import { isCalendarDate } from '../features/operations/weekCalendarModel';
import { syntheticCalendarCopy } from '../i18n/synthetic-calendar';
import { syntheticCalendarInput, syntheticCoverage, syntheticSelectedDay, syntheticStartDate, syntheticWorkload } from './syntheticCalendarFixture';
import './synthetic-calendar-demo.css';

function SyntheticCalendarDemo() {
  const [locale, setLocale] = useState<'en' | 'th'>('en');
  const [view, setView] = useState<'day' | 'week' | 'month'>('week');
  const [date, setDate] = useState(syntheticStartDate);
  const [branch, setBranch] = useState('');
  const [lens, setLens] = useState<'rooms' | 'teachers'>('rooms');
  const [comfortable, setComfortable] = useState(true);
  const [pickedId, setPickedId] = useState('');
  const [requestedIssue, setRequestedIssue] = useState<{ date: string; issueId: string }>();
  const copy = syntheticCalendarCopy[locale];
  const input = syntheticCalendarInput(date, locale);
  const day = syntheticSelectedDay(input, branch);
  const load = syntheticWorkload(day);
  const picked = syntheticSelectedDay(input).agenda.find(entry => entry.session.id === pickedId);
  useEffect(() => { document.documentElement.lang = locale; document.title = copy.title; }, [locale, copy.title]);
  const onDate = (value: string) => { if (isCalendarDate(value)) { setDate(value); setPickedId(''); setRequestedIssue(undefined); } };
  const shared = { input, allSessions: input.sessions, branch, onBranchChange: (value: string) => { setBranch(value); setPickedId(''); },
    lens, onLensChange: setLens, comfortable, onComfortableChange: setComfortable,
    onSelect: (session: Record<string, any>) => setPickedId(session.id) };
  return <main className="ops-page synthetic-calendar-demo" lang={locale}>
    <header><h1>{copy.title}</h1><p>{copy.intro}</p><p><strong>{copy.coverage}</strong></p></header>
    <div className="synthetic-controls">
      <label>{copy.language}<select value={locale} onChange={event => setLocale(event.target.value as 'en' | 'th')}><option value="en">{copy.english}</option><option value="th">{copy.thai}</option></select></label>
      <label>{copy.date}<input type="date" value={date} onChange={event => onDate(event.target.value)} /></label>
      <div className="calendar-view-options">{(['day', 'week', 'month'] as const).map(value => <button key={value} type="button" aria-pressed={view === value} onClick={() => setView(value)}>{copy[value]}</button>)}</div>
    </div>
    <p>{copy.guide}</p>
    <section className="synthetic-summary" aria-live="polite" aria-atomic="true">
      <div><h2><Activity size={20} aria-hidden="true" />{copy.workload}</h2><strong>{date} · {copy[load.level]}</strong><p>{copy.scheduled}: {load.scheduled ?? copy.unknown} · {copy.cancelled}: {load.cancelled ?? copy.unknown}</p></div>
      <div><h2><AlertTriangle size={20} aria-hidden="true" />{copy.staffing}</h2><p>{copy.overlap}: {load.overlap ?? copy.unknown} · {copy.missingTeacher}: {load.missingTeacher ?? copy.unknown}</p></div>
    </section>
    <details className="synthetic-explanation"><summary>{copy.thresholds}</summary><p>{copy.freeMeaning}</p></details>
    {view === 'day' ? <RoomBoard {...shared} dataCurrent={day.available} unavailableText={day.available ? undefined : copy.unknownDay} requestedIssue={requestedIssue} />
      : <AdminPeriodBoard {...shared} view={view} dataCurrent coverage={syntheticCoverage} onDate={onDate} onOpenDay={(value, issueId) => { onDate(value); setView('day'); setRequestedIssue(issueId ? { date: value, issueId } : undefined); }} />}
    <section className="synthetic-details" aria-labelledby="synthetic-details-title" aria-live="polite">
      <h2 id="synthetic-details-title">{copy.details}</h2>
      {picked ? <><button type="button" onClick={() => setPickedId('')}>{copy.close}</button><dl>
        <dt>{copy.class}</dt><dd>{picked.classCode}</dd>
        <dt>{copy.time}</dt><dd>{date} · {picked.startTime}–{picked.endTime}</dd>
        <dt>{copy.room}</dt><dd>{picked.roomName}</dd>
        <dt>{copy.teacher}</dt><dd>{picked.teacherName || copy.missingTeacher}</dd>
        <dt>{copy.status}</dt><dd>{picked.session.status === 'cancelled' ? copy.cancelled : copy.scheduled}</dd>
      </dl></> : <p>{copy.noSelection}</p>}
    </section>
  </main>;
}

// This sibling HTML entry is intentionally absent from production routes/build inputs.
if (import.meta.env.DEV) ReactDOM.createRoot(document.getElementById('root')!).render(<React.StrictMode><SyntheticCalendarDemo /></React.StrictMode>);
