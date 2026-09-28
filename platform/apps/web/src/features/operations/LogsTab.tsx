import { useEffect, useRef, useState } from 'react';
import { Plus, X } from 'lucide-react';
import { useSearchParams } from 'react-router';
import { useQuery } from '@tanstack/react-query';
import { useAuth } from '../auth/AuthProvider';
import { formatBangkok } from './domain';
import { rpc, useOpsCopy, type OpsData, type Row } from './useOps';
import { reportsEn } from '../../i18n/reports.en';
import { reportsTh } from '../../i18n/reports.th';
import { reportableSessions } from './reportModel';
import { addReportSelection, reportSelection } from './reportSelectionModel';
import { SessionCalendar } from './SessionCalendar';
import { bangkokDay } from './calendarModel';
import './reports.css';

type Run = (fn: () => PromiseLike<{ error: { code?: string } | null }>, success?: string) => Promise<boolean>;

export function LogsTab({ data, run, admin }: { data: OpsData; run: Run; admin: boolean }) {
  const auth = useAuth();
  const copy = useOpsCopy();
  const me = auth.session?.user.id;
  const teacher = auth.roles.includes('teacher');
  const className = (id: string) => data.classes.find((c) => c.id === id)?.name ?? '';
  const sessionOf = (id: string) => data.sessions.find((s) => s.id === id);
  const myLogs = data.teaching_logs.filter((l) => l.author_id === me).sort((a, b) => b.created_at.localeCompare(a.created_at));
  const toLog = reportableSessions(data.sessions, myLogs, me);
  const reportCopy = auth.locale === 'en' ? reportsEn : reportsTh;
  const myClasses = data.classes.filter(c => data.sessions.some(s => s.class_id === c.id && s.teacher_id === me));
  const currentClasses = data.classes.filter(c => c.status !== 'archived' && c.teacher_id === me);
  const [searchParams] = useSearchParams();
  const initialClass = myClasses.some(c => c.id === searchParams.get('class')) ? searchParams.get('class')! : '';
  const initialSession = toLog.find(s => s.class_id === initialClass);
  const [selectedClass, setSelectedClass] = useState(initialClass);
  const [month, setMonth] = useState((initialSession ? bangkokDay(initialSession.starts_at) : bangkokDay(Date.now())).slice(0, 7));
  const [selectedDate, setSelectedDate] = useState(initialSession ? bangkokDay(initialSession.starts_at) : '');
  const [pickedIds, setPickedIds] = useState<string[]>(initialSession ? [initialSession.id] : []);
  const [dayChoice, setDayChoice] = useState('');
  const [customOpen, setCustomOpen] = useState(false);
  const noCurrentClassHint = useRef<HTMLParagraphElement>(null);
  useEffect(() => {
    if (currentClasses.length === 0 && customOpen) {
      setCustomOpen(false);
      requestAnimationFrame(() => noCurrentClassHint.current?.focus());
    }
  }, [currentClasses.length, customOpen]);
  const calendarSessions = toLog.filter(s => !selectedClass || s.class_id === selectedClass);
  const picked = toLog.filter(s => pickedIds.includes(s.id)).sort((a, b) => a.starts_at.localeCompare(b.starts_at));
  const { sessionsByDay, monthSessions, markedDays } = reportSelection(calendarSessions, month, pickedIds);
  const addPicked = (ids: string[]) => setPickedIds(prev => addReportSelection(prev, ids));
  const togglePicked = (id: string) => setPickedIds(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]);
  const [status, setStatus] = useState('');
  const queue = data.teaching_logs.filter((l) => l.status === 'submitted' && l.author_id !== me);
  const title = (s: Row) => `${className(s.class_id)} · ${formatBangkok(s.starts_at, auth.locale)}`;

  function chooseDay(day: string) {
    setSelectedDate(day);
    const onDay = sessionsByDay.get(day) ?? [];
    if (onDay.length === 1) addPicked([onDay[0].id]);
    else if (onDay.length > 1) setDayChoice(day);
  }

  return (
    <>
      {teacher && (
        <>
          <p className="ops-muted">{reportCopy.pastHelp}</p>
          <div className="report-toolbar">
            <label className="ops-field report-picker">{reportCopy.selectClass}
              <select value={selectedClass} onChange={e => {
                const id = e.target.value; setSelectedClass(id);
                const latest = toLog.find(s => !id || s.class_id === id);
                if (latest) { const day = bangkokDay(latest.starts_at); setMonth(day.slice(0, 7)); }
              }}>
                <option value="">{reportCopy.allMyClasses}</option>
                {myClasses.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </label>
            {currentClasses.length > 0 ? <button type="button" className="report-custom-open" onClick={() => setCustomOpen(true)}><Plus size={18} aria-hidden="true" />{reportCopy.customOpen}</button> : <p ref={noCurrentClassHint} tabIndex={-1} className="ops-muted report-no-current-class">{reportCopy.customNoClasses}</p>}
          </div>
          <div className="report-workspace">
            <section aria-label={reportCopy.selectDays} className="report-days">
              <h2>{reportCopy.selectDays}</h2>
              <p className="ops-muted">{reportCopy.dayHint}</p>
              <SessionCalendar summaryOnly sessions={calendarSessions} month={month} onMonthChange={setMonth} selectedDate={selectedDate} onSelectDate={chooseDay} markedDays={markedDays} locale={auth.locale} titleForSession={s => className(s.class_id)} />
              <div className="report-days-actions">
                <span className="report-count"><strong>{toLog.length}</strong> {reportCopy.toReport}</span>
                {monthSessions.length > 0 && <button type="button" onClick={() => addPicked(monthSessions.map(s => s.id))}>{reportCopy.pickMonth} ({monthSessions.length})</button>}
              </div>
            </section>
            <section aria-label={reportCopy.selectSession} className="report-picked">
              <header className="report-picked-head">
                <h2>{reportCopy.selectSession}</h2>
                {picked.length > 0 && <button type="button" onClick={() => setPickedIds([])}>{reportCopy.clearPicked}</button>}
              </header>
              {picked.length === 0 ? <p className="ops-muted">{reportCopy.pickedNone}</p> : <p className="report-picked-count">{reportCopy.picked}: <strong>{picked.length}</strong></p>}
              {picked.map(s => (
                <LogForm key={s.id} initiallyOpen session={s} data={data} run={run} existing={myLogs.find(l => l.session_id === s.id)} title={title(s)}
                  onRemove={() => togglePicked(s.id)} removeLabel={reportCopy.removePicked} />
              ))}
            </section>
          </div>
          <DayChoiceDialog day={dayChoice} sessions={sessionsByDay.get(dayChoice) ?? []} pickedIds={pickedIds} title={title}
            locale={auth.locale} copy={reportCopy} unscheduledLabel={reportCopy.unscheduled} onClose={() => setDayChoice('')} onAdd={ids => { addPicked(ids); setDayChoice(''); }} />
          <CustomClassDialog open={customOpen && currentClasses.length > 0} classes={currentClasses} rooms={data.rooms.filter(r => r.active)} defaultClass={selectedClass} defaultDay={selectedDate} copy={reportCopy} run={run}
            onClose={() => setCustomOpen(false)} onCreated={session => { setCustomOpen(false); setPickedIds(prev => [...prev, session.id]); const day = bangkokDay(session.starts_at); setSelectedDate(day); setMonth(day.slice(0, 7)); }} />
          <h2>{copy.myLogs}</h2>
          <label className="ops-field report-picker">{reportCopy.reportStatus}<select value={status} onChange={e => setStatus(e.target.value)}><option value="">{reportCopy.allStatuses}</option>{Object.entries(copy.logStatus).map(([key, value]) => <option key={key} value={key}>{value}</option>)}</select></label>
          {myLogs.length === 0 && <p className="ops-muted">{reportCopy.noReports}</p>}
          <ul className="ops-sessions">
            {myLogs.filter(l => !status || l.status === status).map((l) => {
              const s = sessionOf(l.session_id);
              return (
                <li key={l.id} data-status={l.status}>
                  <div>
                    <strong>{s ? className(s.class_id) : ''}{s?.unscheduled && <span className="report-unscheduled">{reportCopy.unscheduled}</span>}</strong>
                    <span>{s && formatBangkok(s.starts_at, auth.locale)} · {copy.present}: {l.present}/{l.total}</span>
                    {l.review_reason && <span className="ops-flag">{copy.reason}: {l.review_reason}</span>}
                  </div>
                  <span className="ops-badge" data-status={l.status}>{copy.logStatus[l.status as keyof typeof copy.logStatus]}</span>
                  {s && (l.status === 'draft' || l.status === 'rejected') && toLog.some(x => x.id === s.id) && !pickedIds.includes(s.id) &&
                    <button type="button" className="report-edit" onClick={() => { addPicked([s.id]); const day = bangkokDay(s.starts_at); setSelectedDate(day); setMonth(day.slice(0, 7)); }}>{copy.writeLog}</button>}
                </li>
              );
            })}
          </ul>
        </>
      )}
      {admin && (
        <>
          <h2>{copy.reviewQueue}</h2>
          {queue.length === 0 ? <p className="ops-muted">{copy.noReview}</p> : queue.map((l) => <ReviewCard key={l.id} log={l} data={data} run={run} />)}
        </>
      )}
    </>
  );
}

export function LogForm({ session, data, run, existing, title, initiallyOpen = false, onRemove, removeLabel }: { session: Row; data: OpsData; run: Run; existing?: Row; title: string; initiallyOpen?: boolean; onRemove?: () => void; removeLabel?: string }) {
  const copy = useOpsCopy();
  const auth = useAuth();
  const reportCopy = auth.locale === 'en' ? reportsEn : reportsTh;
  const [confirmWithdraw, setConfirmWithdraw] = useState(false);
  const canWithdraw = session.unscheduled && session.created_by === auth.session?.user.id && (!existing || existing.status === 'draft' || existing.status === 'rejected');
  const roster = data.class_members.filter((m) => m.org_id === session.org_id && m.class_id === session.class_id && new Date(m.joined_at).getTime() <= new Date(session.ends_at).getTime());
  const name = (id: string) => data.profiles.find((p) => p.id === id)?.display_name ?? '';
  const [open, setOpen] = useState(initiallyOpen);

  async function save(form: HTMLFormElement, submit: boolean) {
    const f = new FormData(form);
    const attendance = roster.map((m) => ({ student_id: m.student_id, present: f.getAll('present').includes(m.student_id), comment: data.attendance.find(a => a.log_id === existing?.id && a.student_id === m.student_id)?.comment ?? '' }));
    const lessons = String(f.get('lessons') || '').split(/[,\s]+/).map((x) => x.trim()).filter(Boolean);
    await run(async () => {
      const saved = await rpc('save_teaching_log', {
        p_session: session.id, p_lessons: lessons, p_attendance: attendance, p_guests: Number(f.get('guests') || 0),
        p_note: String(f.get('note') || ''), p_english: f.get('english') === 'on', p_is_ta: f.get('ta') === 'on',
      });
      if (saved.error || !submit) return saved;
      return rpc('submit_teaching_log', { p_log: (saved.data as Row).id });
    });
  }

  return (
    <details className="ops-panel" open={open} onToggle={(e) => setOpen(e.currentTarget.open)}>
      <summary>{copy.writeLog}: {title}{existing ? ` · ${copy.logStatus[existing.status as keyof typeof copy.logStatus]}` : ''}{session.unscheduled && <span className="report-unscheduled">{reportCopy.unscheduled}</span>}</summary>
      {existing?.review_reason && <p className="ops-flag">{copy.reason}: {existing.review_reason}</p>}
      <form key={existing?.updated_at ?? 'new'} onSubmit={(e) => { e.preventDefault(); void save(e.currentTarget, (e.nativeEvent as SubmitEvent).submitter?.getAttribute('value') === 'submit'); }}>
        <label className="ops-field">{copy.lessonsCovered}<input name="lessons" maxLength={400} defaultValue={existing?.lessons?.join(', ')} /></label>
        <fieldset className="ops-attendance">
          <legend>{copy.present}</legend>
          {roster.map((m) => (
            <label key={m.student_id}><input type="checkbox" name="present" value={m.student_id} defaultChecked={existing ? data.attendance.some(a => a.log_id === existing.id && a.student_id === m.student_id && a.present) : true} />{name(m.student_id)}</label>
          ))}
        </fieldset>
        <label className="ops-field">{copy.guests}<input type="number" name="guests" min={0} max={50} defaultValue={existing?.guests ?? 0} /></label>
        <label className="ops-check"><input type="checkbox" name="english" defaultChecked={existing?.english} />{copy.english}</label>
        <label className="ops-check"><input type="checkbox" name="ta" defaultChecked={existing?.is_ta} />{copy.ta}</label>
        <label className="ops-field">{copy.note}<textarea name="note" rows={3} maxLength={4000} defaultValue={existing?.note} /></label>
        <div className="ops-toolbar">
          <button name="action" value="draft">{copy.saveDraft}</button>
          <button name="action" value="submit" className="primary">{copy.submit}</button>
          {onRemove && <button type="button" className="report-remove" onClick={onRemove}>{removeLabel}</button>}
          {canWithdraw && <button type="button" className="report-withdraw" onClick={() => {
            if (!confirmWithdraw) { setConfirmWithdraw(true); return; }
            void run(() => rpc('withdraw_unscheduled_session', { p_id: session.id }));
          }}>{confirmWithdraw ? reportCopy.withdrawConfirm : reportCopy.withdraw}</button>}
        </div>
      </form>
    </details>
  );
}

function ReviewCard({ log, data, run }: { log: Row; data: OpsData; run: Run }) {
  const auth = useAuth();
  const copy = useOpsCopy();
  const s = data.sessions.find((x) => x.id === log.session_id);
  const reportCopy = auth.locale === 'en' ? reportsEn : reportsTh;
  const evidence = useQuery({
    queryKey: ['evidence', log.id, log.updated_at],
    queryFn: async () => {
      const r = await rpc('teaching_log_evidence', { p_log: log.id });
      if (r.error) throw r.error;
      return r.data as { matches: boolean; flags: string[] };
    },
  });
  return (
    <article className="ops-review">
      <header>
        <strong>{s ? data.classes.find((c) => c.id === s.class_id)?.name : ''}{s?.unscheduled && <span className="report-unscheduled">{reportCopy.unscheduled}</span>}</strong>
        <span>{s && formatBangkok(s.starts_at, auth.locale)} · {data.profiles.find((p) => p.id === log.author_id)?.display_name}</span>
      </header>
      <p>{copy.present}: {log.present}/{log.total} · {log.lessons.join(', ')}{log.english ? ` · ${copy.english}` : ''}{log.is_ta ? ` · ${copy.ta}` : ''}</p>
      {log.note && <p className="ops-muted">{log.note}</p>}
      <div className="ops-evidence" role="status">
        <b>{copy.evidence}:</b>{' '}
        {evidence.data ? (evidence.data.matches ? copy.evidenceOk : evidence.data.flags.map((f) => copy.flags[f] ?? f).join(' · ')) : evidence.isError ? reportCopy.reviewError : copy.loading}
        {evidence.isError && <button type="button" onClick={() => void evidence.refetch()}>{reportCopy.retryEvidence}</button>}
      </div>
      <div className="ops-toolbar">
        <button className="primary" type="button" onClick={() => void run(() => rpc('review_teaching_log', { p_log: log.id, p_approve: true }))}>{copy.approve}</button>
        <button type="button" onClick={() => {
          const reason = window.prompt(copy.rejectReason);
          if (reason?.trim()) void run(() => rpc('review_teaching_log', { p_log: log.id, p_approve: false, p_reason: reason.trim() }));
        }}>{copy.reject}</button>
      </div>
    </article>
  );
}

type ReportText = typeof reportsEn | typeof reportsTh;

/** Pop-up for a day with several classes: pick one or more to report. */
function DayChoiceDialog({ day, sessions, pickedIds, title, locale, copy, unscheduledLabel, onClose, onAdd }: { day: string; sessions: Row[]; pickedIds: string[]; title: (s: Row) => string; locale: 'en' | 'th'; copy: ReportText; unscheduledLabel: string; onClose: () => void; onAdd: (ids: string[]) => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [chosen, setChosen] = useState<string[]>([]);
  useEffect(() => {
    const element = dialog.current; if (!element) return;
    if (day && !element.open) { setChosen(sessions.filter(s => !pickedIds.includes(s.id)).map(s => s.id).slice(0, 1)); element.showModal(); }
    if (!day && element.open) element.close();
  }, [day]); // eslint-disable-line react-hooks/exhaustive-deps
  const heading = day ? new Intl.DateTimeFormat(locale, { dateStyle: 'full', timeZone: 'Asia/Bangkok' }).format(new Date(`${day}T12:00:00+07:00`)) : '';
  return (
    <dialog ref={dialog} className="calendar-dialog report-dialog" aria-labelledby="report-day-title" onClose={onClose}>
      <header><div><h2 id="report-day-title">{copy.pickTitle}</h2><p className="ops-muted">{heading} · {copy.pickHelp}</p></div>
        <button type="button" className="report-dialog-close" aria-label={copy.close} onClick={onClose}><X size={20} aria-hidden="true" /></button></header>
      <ul className="report-day-list">
        {sessions.map(s => <li key={s.id}><label>
          <input type="checkbox" checked={chosen.includes(s.id) || pickedIds.includes(s.id)} disabled={pickedIds.includes(s.id)} onChange={e => setChosen(prev => e.target.checked ? [...prev, s.id] : prev.filter(x => x !== s.id))} />
          <span>{title(s)}{s.unscheduled && <span className="report-unscheduled">{unscheduledLabel}</span>}</span>
        </label></li>)}
      </ul>
      <div className="ops-toolbar"><button type="button" className="primary" disabled={chosen.length === 0} onClick={() => onAdd(chosen)}>{copy.addPicked}</button><button type="button" onClick={onClose}>{copy.cancel}</button></div>
    </dialog>
  );
}

/** Urgent class that is not on the calendar yet: create the session, then report it like any other. */
function CustomClassDialog({ open, classes, rooms, defaultClass, defaultDay, copy, run, onClose, onCreated }: { open: boolean; classes: Row[]; rooms: Row[]; defaultClass: string; defaultDay: string; copy: ReportText; run: Run; onClose: () => void; onCreated: (session: Row) => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [error, setError] = useState('');
  const today = bangkokDay(Date.now());
  useEffect(() => {
    const element = dialog.current; if (!element) return;
    if (open && !element.open) { setError(''); element.showModal(); }
    if (!open && element.open) element.close();
  }, [open]);
  async function create(form: HTMLFormElement) {
    const f = new FormData(form);
    const starts = new Date(`${f.get('date')}T${f.get('time')}:00+07:00`);
    if (Number.isNaN(starts.getTime()) || starts.getTime() > Date.now()) { setError(copy.customFuture); return; }
    let created: Row | undefined;
    const ok = await run(async () => {
      const r = await rpc('create_unscheduled_session', { p_class: f.get('class'), p_starts_at: starts.toISOString(), p_minutes: Number(f.get('minutes')), p_room: f.get('room') || null });
      created = r.data as Row | undefined;
      return r;
    });
    if (ok && created) onCreated(created); else setError(copy.customError);
  }
  return (
    <dialog ref={dialog} className="calendar-dialog report-dialog" aria-labelledby="report-custom-title" onClose={onClose}>
      <header><div><h2 id="report-custom-title">{copy.customTitle}</h2><p className="ops-muted">{copy.customHelp}</p></div>
        <button type="button" className="report-dialog-close" aria-label={copy.close} onClick={onClose}><X size={20} aria-hidden="true" /></button></header>
      {open && <form className="report-custom-form" onSubmit={e => { e.preventDefault(); void create(e.currentTarget); }}>
        <label className="ops-field">{copy.customClass}<select name="class" required defaultValue={classes.some(c => c.id === defaultClass) ? defaultClass : classes[0]?.id}>{classes.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}</select></label>
        <label className="ops-field">{copy.customDate}<input type="date" name="date" required max={today} defaultValue={defaultDay && defaultDay <= today ? defaultDay : today} /></label>
        <label className="ops-field">{copy.customTime}<input type="time" name="time" required step={300} defaultValue="10:00" /></label>
        <label className="ops-field">{copy.customMinutes}<input type="number" name="minutes" required min={15} max={480} step={15} defaultValue={90} /></label>
        <label className="ops-field">{copy.customRoom}<select name="room" defaultValue=""><option value="">{copy.noRoom}</option>{rooms.map(r => <option key={r.id} value={r.id}>{r.name}{r.branch ? ` · ${r.branch}` : ''}</option>)}</select></label>
        {error && <p className="ops-flag" role="alert">{error}</p>}
        <div className="ops-toolbar"><button className="primary">{copy.customCreate}</button><button type="button" onClick={onClose}>{copy.cancel}</button></div>
      </form>}
    </dialog>
  );
}
