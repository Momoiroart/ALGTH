import React, { useEffect, useMemo, useRef, useState } from 'react';
import ReactDOM from 'react-dom/client';
import { Activity, AlertTriangle, Calendar, CheckCircle2, Clock, DoorOpen, User, X, ArrowRight, Ban } from 'lucide-react';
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
import { bangkokDay } from '../features/operations/calendarModel';
import { RoomColour } from '../features/operations/RoomColour';
import '../features/operations/admin-v2/workspace.css';
import { syntheticCalendarCopy } from '../i18n/synthetic-calendar';
import {
  syntheticCalendarInput,
  syntheticCoverage,
  syntheticSelectedDay,
  syntheticStartDate,
  syntheticWorkload,
} from './syntheticCalendarFixture';
import './synthetic-calendar-demo.css';

const bangkokClock = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Bangkok', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
const minutesBetween = (start: string, end: string) => Math.round((Date.parse(end) - Date.parse(start)) / 60000);

// Keeps Tab inside the open dialog; the drawer contains only buttons.
function trapTab(event: React.KeyboardEvent<HTMLElement>) {
  if (event.key !== 'Tab') return;
  const items = event.currentTarget.querySelectorAll<HTMLElement>('button:not(:disabled)');
  const first = items[0], last = items[items.length - 1];
  if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
  else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
}

function SyntheticCalendarDemo() {
  const [locale, setLocale] = useState<'en' | 'th'>('en');
  const [view, setView] = useState<'day' | 'week' | 'month'>('week');
  const [date, setDate] = useState(syntheticStartDate);
  const [branch, setBranch] = useState<string[]>([]);
  const [lens, setLens] = useState<'rooms' | 'teachers'>('rooms');
  const [comfortable, setComfortable] = useState(true);
  const [pickedId, setPickedId] = useState('');
  const [requestedIssue, setRequestedIssue] = useState<{ date: string; issueId: string }>();
  const closeButtonRef = useRef<HTMLButtonElement | null>(null);
  const openerRef = useRef<HTMLElement | null>(null);

  const copy = syntheticCalendarCopy[locale];
  const input = useMemo(() => syntheticCalendarInput(date, locale), [date, locale]);
  const day = useMemo(() => syntheticSelectedDay(input, branch), [input, branch]);
  const load = useMemo(() => syntheticWorkload(day), [day]);

  // Lookup maps for fast catalog resolution
  const courseTitlesMap = useMemo(() => new Map(input.classes.map(c => [c.id, c.course_name])), [input.classes]);
  const roomsById = useMemo(() => new Map(input.rooms.map(r => [r.id, r])), [input.rooms]);
  const teachersById = useMemo(() => new Map(input.profiles.map(p => [p.id, p])), [input.profiles]);

  // Find picked session across all sessions
  const pickedSession = useMemo(() => input.sessions.find(s => s.id === pickedId), [input.sessions, pickedId]);
  const pickedRoom = pickedSession ? roomsById.get(pickedSession.room_id) : undefined;
  const pickedTeacher = pickedSession?.teacher_id ? teachersById.get(pickedSession.teacher_id) : undefined;
  const pickedClass = pickedSession ? input.classes.find(c => c.id === pickedSession.class_id) : undefined;
  const pickedEntry = useMemo(() => day.agenda.find(entry => entry.session.id === pickedId), [day.agenda, pickedId]);

  // Check if picked session is involved in an issue
  const pickedIssues = useMemo(() => {
    if (!pickedId) return [];
    return day.issues.filter(issue => issue.entries.some(e => e.session.id === pickedId));
  }, [day.issues, pickedId]);
  const isOverlap = pickedIssues.some(i => i.kind === 'teacher');
  const isCoverGap = pickedSession ? pickedSession.teacher_id === null && pickedSession.status === 'scheduled' : false;

  useEffect(() => {
    document.documentElement.lang = locale;
    document.title = copy.title;
  }, [locale, copy.title]);

  // Focus close button on drawer open
  useEffect(() => {
    if (pickedId) {
      closeButtonRef.current?.focus();
    }
  }, [pickedId]);

  const pick = (sessionId: string) => {
    openerRef.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    setPickedId(sessionId);
  };
  // Focus returns to the opener; if it left the page (view changed), to the active view button.
  const closeDrawer = () => {
    const opener = openerRef.current;
    setPickedId('');
    requestAnimationFrame(() => (opener?.isConnected ? opener
      : document.querySelector<HTMLElement>('.calendar-view-options [aria-pressed="true"]'))?.focus());
  };

  // Escape key closes drawer
  useEffect(() => {
    if (!pickedId) return;
    const handleKeyDown = (e: KeyboardEvent) => { if (e.key === 'Escape') closeDrawer(); };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [pickedId]);

  const onDate = (value: string) => {
    if (isCalendarDate(value)) {
      setDate(value);
      setPickedId('');
      setRequestedIssue(undefined);
    }
  };

  const shared = {
    input,
    allSessions: input.sessions,
    branch,
    onBranchChange: (value: string[]) => { setBranch(value); setPickedId(''); },
    lens,
    onLensChange: setLens,
    comfortable,
    onComfortableChange: setComfortable,
    onSelect: (session: Record<string, any>) => pick(session.id),
    catalogCourseTitles: courseTitlesMap,
    courseForSession: (session: Record<string, any>) => courseTitlesMap.get(session.class_id) ?? '',
  };

  const openPickedInDay = () => {
    if (!pickedSession) return;
    const sessionDay = bangkokDay(pickedSession.starts_at);
    setDate(sessionDay);
    setView('day');
    setRequestedIssue(pickedIssues[0] ? { date: sessionDay, issueId: pickedIssues[0].id } : undefined);
    closeDrawer();
  };

  return (
    <main className="admin-v2-frame ops-page admin-v2 synthetic-calendar-demo" lang={locale}>
      <header>
        <h1>{copy.title}</h1>
        <p>{copy.intro}</p>
        <p><strong>{copy.coverage}</strong></p>
      </header>

      <div className="synthetic-controls">
        <label>
          {copy.language}
          <select value={locale} onChange={e => setLocale(e.target.value as 'en' | 'th')}>
            <option value="en">{copy.english}</option>
            <option value="th">{copy.thai}</option>
          </select>
        </label>
        <label>
          {copy.date}
          <input type="date" value={date} onChange={e => onDate(e.target.value)} />
        </label>
        <div className="calendar-view-options">
          {(['day', 'week', 'month'] as const).map(value => (
            <button
              key={value}
              type="button"
              aria-pressed={view === value}
              onClick={() => setView(value)}
            >
              {copy[value]}
            </button>
          ))}
        </div>
      </div>

      <p className="synthetic-guide">{copy.guide}</p>

      <section className="synthetic-summary" aria-live="polite" aria-atomic="true">
        <div>
          <h2><Activity size={20} aria-hidden="true" />{copy.workload}</h2>
          <strong>{date} · {copy[load.level]}</strong>
          <p>{copy.scheduled}: {load.scheduled ?? copy.unknown} · {copy.cancelled}: {load.cancelled ?? copy.unknown}</p>
        </div>
        <div>
          <h2><AlertTriangle size={20} aria-hidden="true" />{copy.staffing}</h2>
          <p>{copy.overlap}: {load.overlap ?? copy.unknown} · {copy.missingTeacher}: {load.missingTeacher ?? copy.unknown}</p>
        </div>
      </section>

      <details className="synthetic-explanation">
        <summary>{copy.thresholds}</summary>
        <p>{copy.freeMeaning}</p>
      </details>

      {view === 'day' ? (
        <RoomBoard
          {...shared}
          dataCurrent={day.available}
          unavailableText={day.available ? undefined : copy.unknownDay}
          requestedIssue={requestedIssue}
          eligibleTeachers={input.profiles}
        />
      ) : (
        <AdminPeriodBoard
          {...shared}
          view={view}
          dataCurrent
          coverage={syntheticCoverage}
          onDate={onDate}
          onOpenDay={(value, issueId) => {
            onDate(value);
            setView('day');
            setRequestedIssue(issueId ? { date: value, issueId } : undefined);
          }}
        />
      )}

      {/* Selected day agenda for direct inspection in week view */}
      {view !== 'day' && day.available && day.agenda.length > 0 && (
        <section className="synthetic-day-agenda-section" aria-label={copy.sessionsOnDate}>
          <h3>{copy.sessionsOnDate} ({date})</h3>
          <ul className="synthetic-agenda-grid">
            {day.agenda.map(entry => {
              const sess = entry.session;
              const isPicked = sess.id === pickedId;
              const hasOverlap = day.issues.some(i => i.kind === 'teacher' && i.entries.some(e => e.session.id === sess.id));
              const isMissing = !sess.teacher_id && sess.status === 'scheduled';
              return (
                <li key={sess.id}>
                  <button
                    type="button"
                    className="synthetic-agenda-card"
                    data-picked={isPicked}
                    data-status={sess.status}
                    data-alert={hasOverlap || isMissing}
                    onClick={() => pick(sess.id)}
                  >
                    <div className="synthetic-agenda-card-head">
                      <span className="synthetic-agenda-time">{entry.startTime}–{entry.endTime}</span>
                      <span className="synthetic-agenda-room">
                        <RoomColour room={roomsById.get(sess.room_id)} />
                        {entry.roomName}
                      </span>
                    </div>
                    <div className="synthetic-agenda-card-body">
                      <strong>{entry.courseName || entry.classCode}</strong>
                      <span>{entry.teacherName || copy.missingTeacher}</span>
                    </div>
                    {(hasOverlap || isMissing) && (
                      <div className="synthetic-agenda-card-badge" data-kind={hasOverlap ? 'overlap' : 'cover'}>
                        <AlertTriangle size={14} aria-hidden="true" />
                        {hasOverlap ? copy.overlap : copy.missingTeacher}
                      </div>
                    )}
                    {sess.status === 'cancelled' && (
                      <div className="synthetic-agenda-card-badge" data-kind="cancelled">
                        <Ban size={14} aria-hidden="true" />
                        {copy.cancelled}
                      </div>
                    )}
                  </button>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      {/* Docked Eye-Level Meeting Detail Drawer */}
      {pickedSession && (
        <>
          <div
            className="synthetic-drawer-backdrop"
            onClick={closeDrawer}
            aria-hidden="true"
          />
          <aside
            className="synthetic-drawer"
            role="dialog"
            aria-modal="true"
            aria-labelledby="synthetic-drawer-title"
            onKeyDown={trapTab}
          >
            <div className="synthetic-drawer-header">
              <div>
                <h2 id="synthetic-drawer-title">{copy.details}</h2>
                <span className="synthetic-drawer-subtitle">{pickedClass?.code ?? pickedSession.id.slice(0, 8)}</span>
              </div>
              <button
                ref={closeButtonRef}
                type="button"
                className="synthetic-drawer-close"
                onClick={closeDrawer}
                aria-label={copy.close}
              >
                <X size={20} aria-hidden="true" />
              </button>
            </div>

            <div className="synthetic-drawer-content">
              {/* Course & Status Pill */}
              <div className="synthetic-drawer-hero">
                <h3>{pickedClass?.course_name ?? pickedEntry?.courseName ?? copy.unknown}</h3>
                <div className="synthetic-drawer-status-bar">
                  <span
                    className="synthetic-drawer-status-pill"
                    data-status={pickedSession.status}
                    data-shared={pickedSession.room_shared}
                  >
                    {pickedSession.status === 'cancelled' ? (
                      <><Ban size={14} aria-hidden="true" />{copy.cancelled}</>
                    ) : pickedSession.room_shared ? (
                      <><CheckCircle2 size={14} aria-hidden="true" />{copy.approved}</>
                    ) : (
                      <><CheckCircle2 size={14} aria-hidden="true" />{copy.scheduled}</>
                    )}
                  </span>
                  {pickedRoom && (
                    <span className="synthetic-drawer-branch-pill">
                      {copy.branch}: {pickedRoom.branch}
                    </span>
                  )}
                </div>
              </div>

              {/* Conflict / Staffing Alerts */}
              {isOverlap && (
                <div className="synthetic-drawer-alert" data-severity="danger" role="alert">
                  <AlertTriangle size={18} aria-hidden="true" />
                  <div>
                    <strong>{copy.overlap}</strong>
                    <p>{copy.overlapAlert}</p>
                  </div>
                </div>
              )}

              {isCoverGap && (
                <div className="synthetic-drawer-alert" data-severity="warning" role="alert">
                  <AlertTriangle size={18} aria-hidden="true" />
                  <div>
                    <strong>{copy.missingTeacher}</strong>
                    <p>{copy.coverAlert}</p>
                  </div>
                </div>
              )}

              {/* Meeting Info Grid */}
              <div className="synthetic-drawer-card">
                <div className="synthetic-drawer-row">
                  <span className="synthetic-drawer-row-label">
                    <Calendar size={16} aria-hidden="true" />
                    {copy.time}
                  </span>
                  <div className="synthetic-drawer-row-val">
                    <strong>{bangkokDay(pickedSession.starts_at)}</strong>
                    <span>
                      {bangkokClock.format(new Date(pickedSession.starts_at))}–{bangkokClock.format(new Date(pickedSession.ends_at))} (+07:00)
                    </span>
                    <small className="synthetic-drawer-duration">
                      {copy.duration}: {minutesBetween(pickedSession.starts_at, pickedSession.ends_at)} {copy.minutes}
                    </small>
                  </div>
                </div>

                <div className="synthetic-drawer-row">
                  <span className="synthetic-drawer-row-label">
                    <DoorOpen size={16} aria-hidden="true" />
                    {copy.room}
                  </span>
                  <div className="synthetic-drawer-row-val">
                    <div className="synthetic-drawer-room-badge">
                      <RoomColour room={pickedRoom} />
                      <strong>{pickedRoom?.name ?? copy.unknown}</strong>
                    </div>
                    <span className="synthetic-drawer-branch-note">{pickedRoom?.branch}</span>
                  </div>
                </div>

                <div className="synthetic-drawer-row">
                  <span className="synthetic-drawer-row-label">
                    <User size={16} aria-hidden="true" />
                    {copy.teacher}
                  </span>
                  <div className="synthetic-drawer-row-val">
                    {pickedTeacher ? (
                      <strong>{pickedTeacher.display_name}</strong>
                    ) : (
                      <span className="synthetic-drawer-missing-tag">
                        <AlertTriangle size={14} aria-hidden="true" />
                        {copy.missingTeacher}
                      </span>
                    )}
                  </div>
                </div>
              </div>

              {/* Navigation Action for Week/Month view */}
              {view !== 'day' && (
                <div className="synthetic-drawer-actions">
                  <button
                    type="button"
                    className="synthetic-drawer-btn-day"
                    onClick={openPickedInDay}
                  >
                    <Clock size={16} aria-hidden="true" />
                    {copy.viewInDay}
                    <ArrowRight size={16} aria-hidden="true" />
                  </button>
                </div>
              )}
            </div>

            <div className="synthetic-drawer-footer">
              <button
                type="button"
                className="synthetic-drawer-btn-close"
                onClick={closeDrawer}
              >
                {copy.close}
              </button>
            </div>
          </aside>
        </>
      )}
    </main>
  );
}

// This sibling HTML entry is intentionally absent from production routes/build inputs.
if (import.meta.env.DEV) {
  ReactDOM.createRoot(document.getElementById('root')!).render(
    <React.StrictMode>
      <SyntheticCalendarDemo />
    </React.StrictMode>
  );
}
