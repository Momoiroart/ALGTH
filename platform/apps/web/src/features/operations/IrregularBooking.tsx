import { useCallback, useEffect, useId, useRef, useState } from 'react';
import { BookingClassTeacher } from './BookingClassTeacher';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '../auth/AuthProvider';
import { getSupabaseClient } from '../../lib/backend-client';
import { irregularBookingEn } from '../../i18n/irregular-booking.en';
import { irregularBookingTh } from '../../i18n/irregular-booking.th';
import { classDetailsEn } from '../../i18n/class-details.en';
import { classDetailsTh } from '../../i18n/class-details.th';
import { batchArgs, isDefiniteBatchFailure, parseBatchPreview, validBatch, type BatchPreview, type MeetingDraft } from './irregularBookingModel';
import { loadClassDetails } from './classDetails';
import { bangkokMonth } from './calendarModel';
import { bangkokInputToIso, formatBangkok } from './domain';
import { bookingPayArgs, bookingPayChoice, inheritedCoursePay, loadLatestPayTemplate, type BookingPayChoice } from './coursePayDefaults';
import { BookingPayFields } from './BookingPayFields';
import { operationalCourseFor } from './operationalCourses';
import { invalidateCalendarQueries, rpc, useOpsCopy, type OpsData, type Row } from './useOps';
import { SessionCalendar } from './SessionCalendar';
import { calendarDaySummaries } from './CalendarAppearance';
import './irregular-booking.css';

export function IrregularBooking({ data, disabled = false }: { data: OpsData; disabled?: boolean }) {
  const auth = useAuth(), ops = useOpsCopy(), copy = auth.locale === 'en' ? irregularBookingEn : irregularBookingTh;
  const classes = data.classes.filter(c => c.status === 'active' && !c.declined_at), [choice, setChoice] = useState(() => classes[0]?.id ?? '');
  const [open, setOpen] = useState(false), [locked, setLocked] = useState(false);
  const previousRow = useRef<Row | undefined>(undefined);
  const row = classes.find(c => c.id === choice) ?? (locked ? previousRow.current : classes[0]);
  if (row) previousRow.current = row;
  return <details className="ops-panel irregular-booking" onToggle={e => { if (e.currentTarget.open) setOpen(true); }}>
    <summary>{copy.title}</summary>
    <label className="ops-field">{ops.classLabel}<select disabled={disabled || locked} value={row?.id ?? ''} onChange={e => setChoice(e.target.value)}>{row && !classes.some(c => c.id === row.id) && <option value={row.id}>{row.name}</option>}{classes.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}</select></label>
    {row && open && <IrregularClassDraft key={`${auth.session?.user.id}:${row.id}`} row={row} data={data} disabled={disabled} onLocked={setLocked} />}
  </details>;
}

export function IrregularClassDraft({ row, data, disabled = false, onLocked }: { row: Row; data: OpsData; disabled?: boolean; onLocked: (value: boolean) => void }) {
  const auth = useAuth(), client = useQueryClient(), ops = useOpsCopy();
  const copy = auth.locale === 'en' ? irregularBookingEn : irregularBookingTh, detailCopy = auth.locale === 'en' ? classDetailsEn : classDetailsTh;
  const details = useQuery({ queryKey: ['class-details', auth.profile?.org_id, auth.session?.user.id, row.id], retry: false,
    queryFn: async () => loadClassDetails(await getSupabaseClient(), row.id) });
  const teachers = data.profiles.filter(p => p.status === 'active' && data.user_roles.some(r => r.role === 'teacher' && r.user_id === p.id));
  const course = operationalCourseFor(data, row.id);
  const [initialCourse] = useState(course);
  const [payChoice, setPayChoice] = useState<BookingPayChoice | null>(() => inheritedCoursePay(course) ? bookingPayChoice(course) : null);
  const template = useQuery({ queryKey: ['booking-pay-template', auth.profile?.org_id, auth.session?.user.id, row.id],
    enabled: payChoice === null, retry: false, staleTime: 0,
    queryFn: async () => loadLatestPayTemplate(await getSupabaseClient(), row.id) });
  useEffect(() => {
    // Capture once, after the fresh read. Calendar navigation and background
    // metadata refresh must not rewrite this draft's pay choice.
    if (payChoice === null && template.isSuccess && !template.isFetching)
      setPayChoice(bookingPayChoice(initialCourse, template.data ?? undefined));
  }, [payChoice, template.isSuccess, template.isFetching, template.data, initialCourse]);
  const [month, setMonth] = useState(() => bangkokMonth(Date.now()));
  const [defaults, setDefaults] = useState({ time: '10:00', minutes: 90, teacher: teachers.some(t => t.id === row.teacher_id) ? row.teacher_id as string : '', room: null as string | null });
  const [meetings, setMeetings] = useState<MeetingDraft[]>([]), [round, setRound] = useState('');
  const [kind, setKind] = useState('weekly');
  const [prepared, setPrepared] = useState<{ args: ReturnType<typeof batchArgs>; preview: BatchPreview } | null>(null);
  const [busy, setBusy] = useState<'check' | 'book' | null>(null), [error, setError] = useState(''), [uncertain, setUncertain] = useState(false), [saved, setSaved] = useState(0);
  const attempt = useRef<{ p_request: string; args: ReturnType<typeof batchArgs>; settings: Record<string, unknown> } | null>(null), guard = useRef(false);
  const feedback = useRef<HTMLDivElement>(null), checkButton = useRef<HTMLButtonElement>(null), id = useId();
  const roomId = defaults.room ?? (data.rooms.some(r => r.active && r.id === details.data?.details?.default_room_id) ? details.data?.details?.default_room_id ?? '' : '');
  const setupReady = details.isSuccess && details.data.available && payChoice !== null;
  const locked = disabled || !!busy || uncertain || saved > 0 || !!prepared;
  const [classTeacherBlocked, setClassTeacherBlocked] = useState(false), classTeacherGuard = useRef(false);
  const blockClassTeacher = useCallback((value: boolean) => { classTeacherGuard.current = value; setClassTeacherBlocked(value); }, []);
  useEffect(() => { onLocked(meetings.length > 0 || !!busy || uncertain || classTeacherBlocked); }, [meetings.length, busy, uncertain, classTeacherBlocked, onLocked]);
  useEffect(() => () => onLocked(false), [onLocked]);
  useEffect(() => { if (!busy && (error || prepared || saved)) feedback.current?.focus(); }, [busy, error, prepared, saved]);
  const ordered = [...meetings].sort((a, b) => a.day.localeCompare(b.day) || a.time.localeCompare(b.time));
  const calendarSessions = data.sessions.filter(s => s.class_id === row.id);
  const dateLabel = (day: string) => new Intl.DateTimeFormat(auth.locale, { dateStyle: 'full', timeZone: 'Asia/Bangkok' }).format(new Date(`${day}T12:00:00+07:00`));
  const change = (day: string, field: Partial<MeetingDraft>) => setMeetings(rows => rows.map(m => m.day === day ? { ...m, ...field } : m));
  const beginEdit = () => { setPrepared(null); attempt.current = null; setError(''); setTimeout(() => checkButton.current?.focus(), 0); };
  const check = async () => {
    if (guard.current || classTeacherGuard.current || disabled || !setupReady || !payChoice || uncertain) return;
    const pay = bookingPayArgs(payChoice);
    const draft = { classId: row.id, round, kind, payKind: pay.p_pay_kind, levels: pay.p_course_levels, meetings };
    if (!validBatch(draft)) { setError(copy.invalid); return; }
    guard.current = true; setBusy('check'); setError(''); setPrepared(null); attempt.current = null;
    try { const args = batchArgs(draft), r = await rpc('preview_session_batch', args); if (r.error) throw r.error;
      setPrepared({ args, preview: parseBatchPreview(r.data, meetings.length) });
    } catch (reason) { const code = (reason as { code?: string })?.code; setError(code === '42501' ? copy.denied : code === '55P03' ? copy.busy : copy.failed); }
    finally { guard.current = false; setBusy(null); }
  };
  const book = async () => {
    if (guard.current || classTeacherGuard.current || disabled || !prepared || prepared.preview.issues.length || saved) return;
    if (!attempt.current) attempt.current = { p_request: crypto.randomUUID(), args: prepared.args, settings: prepared.preview.settings };
    guard.current = true; setBusy('book'); setError('');
    try {
      const r = await rpc('book_session_batch', { p_request: attempt.current.p_request, ...attempt.current.args, p_expected_settings: attempt.current.settings });
      if (r.error) throw r.error;
      if (!Array.isArray(r.data?.session_ids) || r.data.count !== meetings.length || r.data.session_ids.length !== meetings.length) throw new Error('No receipt');
      setSaved(r.data.count); setUncertain(false); attempt.current = null;
      for (const key of ['operations', 'class-meetings']) void client.invalidateQueries({ queryKey: [key] });
    } catch (reason) {
      if (isDefiniteBatchFailure(reason)) { attempt.current = null; setPrepared(null); setUncertain(false);
        const { code, message } = reason as { code?: string; message?: string }; setError(code === '42501' ? message === 'Pay period is locked' ? copy.issues['pay-locked'] : copy.denied : code === '55P03' || code === '40P01' ? copy.busy : copy.changed);
      } else { setUncertain(true); setError(copy.uncertain); }
    } finally { guard.current = false; setBusy(null); invalidateCalendarQueries(client); }
  };
  return <div>
    <p>{copy.help}</p>
    {details.isPending && <p role="status">{copy.settingsLoading}</p>}
    {details.isError && <div role="alert"><p>{copy.settingsFailed}</p><button disabled={details.isFetching} onClick={() => void details.refetch()}>{detailCopy.retry}</button></div>}
    {details.isSuccess && !details.data.available && <p>{detailCopy.unavailable}</p>}
    {payChoice === null && (template.isPending || template.isFetching) && <p role="status">{copy.templateLoading}</p>}
    {payChoice === null && template.isError && <div role="alert"><p>{copy.templateFailed}</p><button disabled={template.isFetching} onClick={() => void template.refetch()}>{detailCopy.retry}</button></div>}
    <BookingClassTeacher key={`${auth.profile?.org_id}:${auth.session?.user.id}:${row.id}`} row={row} teachers={teachers} disabled={locked} onBlocked={blockClassTeacher} />
    <fieldset className="ops-workspace" disabled={locked || classTeacherBlocked || !setupReady}>
      <legend>{copy.defaults}</legend><p className="ops-muted">{copy.commonHelp}</p>
      <div className="ops-form-grid">
        <label className="ops-field">{ops.teacher}<select value={defaults.teacher} onChange={e => setDefaults({ ...defaults, teacher: e.target.value })}><option value="">{detailCopy.unassigned}</option>{teachers.map(t => <option key={t.id} value={t.id}>{t.display_name}</option>)}</select></label>
        <label className="ops-field">{ops.room}<select value={roomId} onChange={e => setDefaults({ ...defaults, room: e.target.value })}><option value="">{ops.noRoom}</option>{data.rooms.filter(r => r.active).map(r => <option key={r.id} value={r.id}>{r.name} · {r.branch}</option>)}</select></label>
        <label className="ops-field">{copy.time}<input type="time" value={defaults.time} onChange={e => setDefaults({ ...defaults, time: e.target.value })} /></label>
        <label className="ops-field">{ops.minutes}<input type="number" min={15} max={480} value={defaults.minutes} onChange={e => setDefaults({ ...defaults, minutes: Number(e.target.value) })} /></label>
        <label className="ops-field">{copy.round}<input type="number" min={1} max={9999} value={round} onChange={e => setRound(e.target.value)} aria-describedby={`${id}-round`} /><small id={`${id}-round`}>{copy.roundHelp} {copy.currentRound(details.data?.details?.current_round ?? detailCopy.unassigned)}</small></label>
        <label className="ops-field">{ops.sessionType}<select value={kind} onChange={e => setKind(e.target.value)}>{Object.entries(ops.kinds).map(([key, name]) => <option key={key} value={key}>{name}</option>)}</select></label>
      </div>
      {payChoice && <BookingPayFields course={course} choice={payChoice} onChange={setPayChoice} onReset={() => setPayChoice(bookingPayChoice(course))} day={ordered[0]?.day ?? ''} />}
      <div className="irregular-booking-layout">
        <SessionCalendar sessions={calendarSessions} daySummaries={calendarDaySummaries({sessions:calendarSessions,rooms:data.rooms,classes:data.classes,month,locale:auth.locale})} summaryOnly multipleDates month={month} onMonthChange={setMonth} locale={auth.locale} titleForSession={() => ''} markedDays={new Set(meetings.map(m => m.day))} onSelectDate={day => {
          setError(''); if (meetings.some(m => m.day === day)) setMeetings(rows => rows.filter(m => m.day !== day));
          else if (meetings.length < 60) setMeetings(rows => [...rows, { day, ...defaults, room: roomId }]); else setError(copy.limit);
        }} />
        <section aria-labelledby={`${id}-selected`}><h3 id={`${id}-selected`} aria-live="polite">{copy.selected(meetings.length)}</h3>
          {!meetings.length && <p>{copy.empty}</p>}
          <ol className="irregular-meetings">{ordered.map((m, index) => <li key={m.day}><fieldset>
            <legend>{copy.item(index + 1)} · {dateLabel(m.day)}</legend>
            <div className="ops-form-grid"><label className="ops-field">{copy.time}<input type="time" value={m.time} onChange={e => change(m.day, { time: e.target.value })} /></label>
              <label className="ops-field">{ops.minutes}<input type="number" min={15} max={480} value={m.minutes} onChange={e => change(m.day, { minutes: Number(e.target.value) })} /></label>
              <label className="ops-field">{ops.teacher}<select value={m.teacher} onChange={e => change(m.day, { teacher: e.target.value })}><option value="">{detailCopy.unassigned}</option>{teachers.map(t => <option key={t.id} value={t.id}>{t.display_name}</option>)}</select></label>
              <label className="ops-field">{ops.room}<select value={m.room} onChange={e => change(m.day, { room: e.target.value })}><option value="">{ops.noRoom}</option>{data.rooms.filter(r => r.active).map(r => <option key={r.id} value={r.id}>{r.name} · {r.branch}</option>)}</select></label>
            </div>{/^([01]\d|2[0-3]):[0-5]\d$/.test(m.time) && m.minutes > 0 && m.minutes <= 480 && <p>{copy.ends}: {formatBangkok(new Date(Date.parse(bangkokInputToIso(`${m.day}T${m.time}`)) + m.minutes * 60000).toISOString(), auth.locale)}</p>}
            <button type="button" onClick={() => { setMeetings(rows => rows.filter(item => item.day !== m.day)); checkButton.current?.focus(); }} aria-label={`${copy.remove}: ${dateLabel(m.day)}`}>{copy.remove}</button>
          </fieldset></li>)}</ol>
          {!!meetings.length && <button type="button" onClick={() => setMeetings([])}>{copy.clear}</button>}
        </section>
      </div>
    </fieldset>
    <div ref={feedback} tabIndex={-1} className="irregular-feedback" data-feedback={error || (!saved && prepared?.preview.issues.length) ? 'error' : saved ? 'success' : 'ready'} aria-live="polite">
      {error && <p role="alert">{error}</p>}
      {prepared && !saved && <>{prepared.preview.issues.length ? <ul>{prepared.preview.issues.map((issue, i) => <li key={i}>{copy.item(issue.row)}{issue.other_row && ` / ${copy.item(issue.other_row)}`}: {copy.issues[issue.reason] ?? copy.unknownIssue}</li>)}</ul> : <p>{copy.ready}</p>}<p>{copy.previewHelp}</p>
        {prepared.preview.round && <p>{detailCopy.roundNumber(prepared.preview.round)}</p>}</>}
      {!!saved && <p role="status">{copy.saved(saved)}</p>}
    </div>
    <footer>
      {!prepared && !saved && <button ref={checkButton} type="button" disabled={disabled || classTeacherBlocked || !!busy || !setupReady} onClick={() => void check()}>{busy === 'check' ? copy.checking : copy.check}</button>}
      {prepared && !uncertain && !saved && <button type="button" disabled={!!busy || disabled} onClick={beginEdit}>{copy.edit}</button>}
      {prepared && !prepared.preview.issues.length && !saved && <button type="button" className="primary" disabled={disabled || classTeacherBlocked || !!busy} onClick={() => void book()}>{busy === 'book' ? copy.booking : uncertain ? copy.retry : copy.book(meetings.length)}</button>}
      {!!saved && <button type="button" onClick={() => { setSaved(0); setMeetings([]); setPrepared(null); setError(''); }}>{copy.another}</button>}
    </footer>
  </div>;
}
