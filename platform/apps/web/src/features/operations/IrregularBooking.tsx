import { chosenDateBookingEn, chosenDateBookingTh } from '../../i18n/chosen-date-booking';
import { classTeacherAt } from './classTeacherAccess';
import { adminRefinementEn } from '../../i18n/adminRefinement.en';
import { adminRefinementTh } from '../../i18n/adminRefinement.th';
import { useCallback, useEffect, useId, useRef, useState } from 'react';
import { Link } from 'react-router';
import { BookingClassTeacher } from './BookingClassTeacher';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '../auth/AuthProvider';
import { getSupabaseClient } from '../../lib/backend-client';
import { irregularBookingEn } from '../../i18n/irregular-booking.en';
import { irregularBookingTh } from '../../i18n/irregular-booking.th';
import { classDetailsEn } from '../../i18n/class-details.en';
import { classDetailsTh } from '../../i18n/class-details.th';
import { applyMeetingDefaults, bulkMeetingFields, emptyBulkSelection, batchArgs, isDefiniteBatchFailure, parseBatchPreview, validBatch, type BatchPreview, type BulkMeetingField, type BulkMeetingSelection, type MeetingDraft, type MixedPayChoice } from './irregularBookingModel';
import { loadClassDetails } from './classDetails';
import { bangkokMonth } from './calendarModel';
import { bookingWarningText } from './bookingWarningText';
import { bangkokInputToIso, formatBangkok } from './domain';
import { bookingPayArgs, bookingPayChoice, inheritedCoursePay, loadLatestPayTemplate, type BookingPayChoice } from './coursePayDefaults';
import { BookingPayFields } from './BookingPayFields';
import { busyRooms, meetingSpan, roomDay, useBookingRoomUse } from './bookingRoomUse';
import { operationalCourseFor } from './operationalCourses';
import { invalidateCalendarQueries, rpc, useOpsCopy, type OpsData, type Row } from './useOps';
import { SessionCalendar } from './SessionCalendar';
import { calendarDaySummaries } from './CalendarAppearance';
import './irregular-booking.css';
import { BookingSummary } from './admin-v2/booking-summary';

export function IrregularBooking({ data, disabled = false, initialClassId = '', initiallyOpen = false, preview = false, plannedMeetings }: { data: OpsData; disabled?: boolean; initialClassId?: string; initiallyOpen?: boolean; preview?: boolean; plannedMeetings?: MeetingDraft[] }) {
  const auth = useAuth(), ops = useOpsCopy(), copy = auth.locale === 'en' ? irregularBookingEn : irregularBookingTh;
  const classes = data.classes.filter(c => c.status === 'active' && !c.declined_at), [choice, setChoice] = useState(() => (initialClassId || classes[0]?.id) ?? '');
  const [open, setOpen] = useState(initiallyOpen), [locked, setLocked] = useState(false);
  const previousRow = useRef<Row | undefined>(undefined);
  const summary = useRef<HTMLElement>(null);
  const panel = useRef<HTMLDetailsElement>(null);
  const entryCopy = auth.locale === 'en' ? chosenDateBookingEn : chosenDateBookingTh;
  useEffect(() => { if (initiallyOpen) { panel.current?.setAttribute('open', ''); summary.current?.focus(); summary.current?.scrollIntoView?.({ block: 'center' }); } }, [initiallyOpen]);
  const row = classes.find(c => c.id === choice) ?? (locked ? previousRow.current : !choice && !initialClassId ? classes[0] : undefined);
  if (row) previousRow.current = row;
  return <details ref={panel} id="chosen-booking" className="ops-panel irregular-booking" onToggle={e => { if (e.currentTarget.open) setOpen(true); }}>
    <summary ref={summary}>{initiallyOpen ? entryCopy.action : copy.title}</summary>
    {!row && <p role="status">{entryCopy.unavailable}</p>}
    <label className="ops-field">{ops.classLabel}<select disabled={disabled || locked} value={row?.id ?? ''} onChange={e => setChoice(e.target.value)}>{!row && <option value="">{entryCopy.choose}</option>}{row && !classes.some(c => c.id === row.id) && <option value={row.id}>{row.name}</option>}{classes.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}</select></label>
    {row && open && <IrregularClassDraft key={`${auth.session?.user.id}:${row.id}`} row={row} data={data} disabled={disabled} onLocked={setLocked} preview={preview} plannedMeetings={row.id === initialClassId ? plannedMeetings : undefined} />}
  </details>;
}

export function IrregularClassDraft({ row, data, disabled = false, onLocked, preview = false, plannedMeetings = [] }: { row: Row; data: OpsData; disabled?: boolean; onLocked: (value: boolean) => void; preview?: boolean; plannedMeetings?: MeetingDraft[] }) {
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
  const refinement = auth.locale === 'en' ? adminRefinementEn : adminRefinementTh;
  const defaultTeacherEdited = useRef(false);
  // Planned dates from guided class setup start the draft; they are checked and booked here as usual.
  const initialMeetings = useRef(new Map<string, MeetingDraft>(plannedMeetings.map(m => [m.day, m])));
  const [month, setMonth] = useState(() => bangkokMonth(Date.now()));
  const [defaults, setDefaults] = useState({ time: plannedMeetings[0]?.time ?? '10:00', minutes: plannedMeetings[0]?.minutes ?? 90, teacher: teachers.some(t => t.id === row.teacher_id) ? row.teacher_id as string : '', room: (plannedMeetings[0]?.room ?? null) as string | null, shareRoom: false, mixedPay: '' as MixedPayChoice });
  const [meetings, setMeetings] = useState<MeetingDraft[]>(plannedMeetings), [round, setRound] = useState('');
  const [bulkFields, setBulkFields] = useState({ ...emptyBulkSelection });
  const [bulkUndo, setBulkUndo] = useState<MeetingDraft[] | null>(null);
  const [bulkMessage, setBulkMessage] = useState(''), [bulkError, setBulkError] = useState('');
  const bulkStatus = useRef<HTMLParagraphElement>(null);
  const [kind, setKind] = useState('weekly');
  const [prepared, setPrepared] = useState<{ args: ReturnType<typeof batchArgs>; preview: BatchPreview } | null>(null);
  const [travelAcknowledged, setTravelAcknowledged] = useState(false);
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
  // P2: each room free or busy at the meeting's own time, and the meeting's day's rooms (one read for all chosen dates).
  const activeRooms = data.rooms.filter(r => r.active);
  const roomUse = useBookingRoomUse(meetings.map(m => m.day));
  const roomOptions = (busy: Set<string>) => activeRooms.map(r => <option key={r.id} value={r.id}>{r.name} · {r.branch}{busy.has(r.id) ? ` · ${copy.roomBusy}` : ''}</option>);
  const roomsOfDay = (day: string) => <section className="booking-room-day" aria-label={copy.roomsDay(dateLabel(day))}>
    <h4>{copy.roomsDay(dateLabel(day))}</h4>
    {roomUse.isPending ? <p role="status">{copy.roomsDayLoading}</p> : roomUse.isError ? <p role="alert">{copy.roomsDayFailed}</p>
      : <ul>{roomDay(roomUse.data ?? [], activeRooms.map(r => ({ id: String(r.id) })), day).map(({ roomId, times }) => { const r = activeRooms.find(item => item.id === roomId)!;
        return <li key={roomId} data-room-busy={times.length ? '' : undefined}><strong>{r.name}</strong> <span>{times.length ? times.join(', ') : copy.roomsDayFree}</span></li>; })}</ul>}
  </section>;
  const dateLabel = (day: string) => new Intl.DateTimeFormat(auth.locale, { dateStyle: 'full', timeZone: 'Asia/Bangkok' }).format(new Date(`${day}T12:00:00+07:00`));
  const mayEdit = () => !guard.current && !classTeacherGuard.current && !locked && setupReady;
  const resetBulkFeedback = () => { setBulkUndo(null); setBulkMessage(''); setBulkError(''); };
  const editMeetings = (update: (rows: MeetingDraft[]) => MeetingDraft[]) => {
    if (!mayEdit()) return;
    resetBulkFeedback(); setError(''); setMeetings(update);
  };
  const change = (day: string, field: Partial<MeetingDraft>) => editMeetings(rows => rows.map(m => m.day === day ? { ...m, ...field } : m));
  const applyFields = (fields: readonly BulkMeetingField[]) => {
    if (!mayEdit() || !meetings.length || !fields.length) return;
    const selection = Object.fromEntries(bulkMeetingFields.map(field => [field, fields.includes(field)])) as BulkMeetingSelection;
    const result = applyMeetingDefaults(meetings, { ...defaults, room: roomId }, selection, teachers.map(t => t.id), data.rooms.filter(r => r.active).map(r => r.id));
    if (result.invalid) { setBulkError(copy.bulkInvalid[result.invalid]); setBulkMessage(''); return; }
    setBulkUndo(meetings); setMeetings(result.meetings); setBulkError(''); setError(''); setBulkMessage(copy.bulkApplied(meetings.length));
  };
  const applyBulk = () => applyFields(bulkMeetingFields.filter(field => bulkFields[field]));
  const applyMixedBulk = () => applyFields(['shareRoom', 'mixedPay']);
  const undoBulk = () => {
    if (!mayEdit() || !bulkUndo) return;
    setMeetings(bulkUndo); setBulkUndo(null); setBulkError(''); setBulkMessage(copy.bulkUndone);
    setTimeout(() => bulkStatus.current?.focus(), 0);
  };
  const beginEdit = () => { setPrepared(null); attempt.current = null; setError(''); setTimeout(() => checkButton.current?.focus(), 0); };
  const check = async () => {
    if (guard.current || classTeacherGuard.current || disabled || !setupReady || !payChoice || uncertain) return;
    const pay = bookingPayArgs(payChoice);
    const draft = { classId: row.id, round, kind, payKind: pay.p_pay_kind, levels: pay.p_course_levels, meetings };
    if (!validBatch(draft)) { setError(copy.invalid); return; }
    guard.current = true; resetBulkFeedback(); setTravelAcknowledged(false); setBusy('check'); setError(''); setPrepared(null); attempt.current = null;
    try { const args = batchArgs(draft), r = await rpc('preview_session_batch', args); if (r.error) throw r.error;
      const preview = parseBatchPreview(r.data, meetings.length);
      if (meetings.some(m => m.mixedPay) && (preview.scheduling_version ?? 0) < (meetings.some(m => m.mixedPay === 'separate') ? 3 : 2)) { setError(copy.mixedUnavailable); return; }
      if (meetings.some(m => m.shareRoom) && (preview.scheduling_version ?? 0) < 1) { setError(copy.sharingUnavailable); return; }
      setPrepared({ args, preview });
    } catch (reason) { const code = (reason as { code?: string })?.code; setError(code === '42501' ? copy.denied : code === '55P03' ? copy.busy : code === '22023' && meetings.some(m => m.mixedPay) ? copy.mixedUnavailable : code === '22023' && meetings.some(m => m.shareRoom) ? copy.sharingUnavailable : copy.failed); }
    finally { guard.current = false; setBusy(null); }
  };
  const book = async () => {
    if (guard.current || classTeacherGuard.current || disabled || !prepared || prepared.preview.issues.length || saved || (prepared.preview.warnings?.length && !travelAcknowledged)) return;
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
    <p className="irregular-scope"><strong>{row.name}</strong><br />{copy.draftScope}</p>
    {preview ? <BookingSummary locale={auth.locale} days={ordered.map(meeting => meeting.day)} setupReady={setupReady}
      checked={!!prepared} hasIssues={!!prepared?.preview.issues.length || !!error} uncertain={uncertain} saved={saved} busy={busy}
      stages={[copy.setupStep, copy.datesStep, copy.reviewStep]} workflowTitle={copy.workflowTitle} />
      : <ol className="irregular-steps" aria-label={copy.workflowTitle}><li>{copy.setupStep}</li><li>{copy.datesStep}</li><li>{copy.reviewStep}</li></ol>}
    <p>{copy.help}</p>
    {details.isPending && <p role="status">{copy.settingsLoading}</p>}
    {details.isError && <div role="alert"><p>{copy.settingsFailed}</p><button disabled={details.isFetching} onClick={() => void details.refetch()}>{detailCopy.retry}</button></div>}
    {details.isSuccess && !details.data.available && <p>{detailCopy.unavailable}</p>}
    {payChoice === null && (template.isPending || template.isFetching) && <p role="status">{copy.templateLoading}</p>}
    {payChoice === null && template.isError && <div role="alert"><p>{copy.templateFailed}</p><button disabled={template.isFetching} onClick={() => void template.refetch()}>{detailCopy.retry}</button></div>}
    <BookingClassTeacher key={`${auth.profile?.org_id}:${auth.session?.user.id}:${row.id}`} row={row} teachers={teachers} disabled={locked} onBlocked={blockClassTeacher} />
    <fieldset className="ops-workspace" disabled={locked || classTeacherBlocked || !setupReady}>
      <legend>{copy.setupStep}</legend><p className="ops-muted">{copy.commonHelp}</p>
      <div className="ops-form-grid">
        <label className="ops-field">{ops.teacher}<select data-booking-default="teacher" value={defaults.teacher} onChange={e => { defaultTeacherEdited.current = true; setDefaults({ ...defaults, teacher: e.target.value }); }}><option value="">{detailCopy.unassigned}</option>{teachers.map(t => <option key={t.id} value={t.id}>{t.display_name}</option>)}</select></label>
        <label className="ops-field">{ops.room}<select data-booking-default="room" value={roomId} onChange={e => setDefaults({ ...defaults, room: e.target.value })}><option value="">{copy.roomLater}</option>{roomOptions(new Set())}</select></label>
        <label className="ops-field">{copy.time}<input data-booking-default="time" type="time" value={defaults.time} onChange={e => setDefaults({ ...defaults, time: e.target.value })} /></label>
        <label className="ops-field">{ops.minutes}<input data-booking-default="minutes" type="number" min={15} max={480} value={defaults.minutes} onChange={e => setDefaults({ ...defaults, minutes: Number(e.target.value) })} /></label>
        <label className="ops-field">{copy.round}<input type="number" min={1} max={9999} value={round} onChange={e => setRound(e.target.value)} aria-describedby={`${id}-round`} /><small id={`${id}-round`}>{copy.roundHelp} {copy.currentRound(details.data?.details?.current_round ?? detailCopy.unassigned)}</small></label>
        <label className="ops-field">{ops.sessionType}<select value={kind} onChange={e => setKind(e.target.value)}>{Object.entries(ops.kinds).map(([key, name]) => <option key={key} value={key}>{name}</option>)}</select></label>
      </div>
      <label className="ops-check"><input data-booking-default="shareRoom" type="checkbox" checked={defaults.shareRoom} onChange={e => setDefaults({ ...defaults, shareRoom: e.target.checked })} />{copy.shareRoom}</label>
      <p className="ops-muted">{copy.shareHelp}</p>
      <label className="ops-field">{copy.mixedTitle}<select data-booking-default="mixedPay" name="mixedPay" value={defaults.mixedPay} onChange={e => setDefaults({ ...defaults, mixedPay: e.target.value as MixedPayChoice })}>{Object.entries(copy.mixedOptions).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label>
      <p className="ops-muted">{copy.mixedHelp}</p>
      <section className="irregular-bulk" aria-labelledby={`${id}-bulk-title`}>
        <h3 id={`${id}-bulk-title`}>{copy.bulkTitle}</h3>
        <p id={`${id}-bulk-help`} className="ops-muted">{copy.bulkHelp}</p>
        <div className="irregular-bulk-fields" role="group" aria-describedby={`${id}-bulk-help`} aria-label={copy.bulkTitle}>
          {bulkMeetingFields.map(field => <label key={field} className="irregular-bulk-option">
            <input type="checkbox" data-bulk-field={field} checked={bulkFields[field]} onChange={e => setBulkFields({ ...bulkFields, [field]: e.target.checked })} />
            <span>{({ time: copy.time, minutes: ops.minutes, teacher: ops.teacher, room: ops.room, shareRoom: copy.shareRoom, mixedPay: copy.mixedTitle })[field]}<small>{field === 'teacher' ? teachers.find(t => t.id === defaults.teacher)?.display_name ?? detailCopy.unassigned : field === 'room' ? data.rooms.find(r => r.id === roomId)?.name ?? copy.roomLater : field === 'shareRoom' ? (defaults.shareRoom ? copy.shareOn : copy.shareOff) : field === 'mixedPay' ? copy.mixedOptions[defaults.mixedPay] : defaults[field]}</small></span>
          </label>)}
        </div>
        <div className="irregular-bulk-actions">
          <button type="button" onClick={() => setBulkFields({ time: true, minutes: true, teacher: true, room: true, shareRoom: true, mixedPay: true })}>{copy.bulkAll}</button>
          <button type="button" className="primary" disabled={!meetings.length || !bulkMeetingFields.some(field => bulkFields[field])} onClick={applyBulk}>{copy.bulkApply(meetings.length)}</button>
          {bulkUndo && <button type="button" onClick={undoBulk}>{copy.bulkUndo}</button>}
        </div>
        {bulkError && <p role="alert">{bulkError}</p>}
        <p ref={bulkStatus} tabIndex={-1} role="status" className="irregular-bulk-status">{bulkMessage}</p>
      </section>
      <section className="irregular-mix-bulk" aria-labelledby={`${id}-mix-bulk-title`}>
        <h3 id={`${id}-mix-bulk-title`}>{copy.bulkMixTitle}</h3>
        <p className="ops-muted">{copy.bulkMixHelp}</p>
        <button type="button" className="irregular-mix-bulk-action" disabled={!meetings.length || !defaults.mixedPay} onClick={applyMixedBulk}>{copy.bulkMixApply(meetings.length)}</button>
      </section>
      {payChoice && <BookingPayFields course={course} choice={payChoice} onChange={setPayChoice} onReset={() => setPayChoice(bookingPayChoice(course))} day={ordered[0]?.day ?? ''} />}
      <h3>{copy.datesStep}</h3><p>{copy.datesHelp}</p>
      <div className="irregular-booking-layout">
        <SessionCalendar sessions={calendarSessions} daySummaries={calendarDaySummaries({sessions:calendarSessions,rooms:data.rooms,classes:data.classes,month,locale:auth.locale})} summaryOnly multipleDates month={month} onMonthChange={setMonth} locale={auth.locale} titleForSession={() => ''} markedDays={new Set(meetings.map(m => m.day))} onSelectDate={day => {
          if (!mayEdit()) return;
          if (meetings.some(m => m.day === day)) editMeetings(rows => rows.filter(m => m.day !== day));
          else if (meetings.length < 60) { const meeting = { day, ...defaults, teacher: defaultTeacherEdited.current ? defaults.teacher : (classTeacherAt(row, day) ?? ''), room: roomId }; initialMeetings.current.set(day, meeting); editMeetings(rows => [...rows, meeting]); } else setError(copy.limit);
        }} />
        <section aria-labelledby={`${id}-selected`}><h3 id={`${id}-selected`} aria-live="polite">{copy.selected(meetings.length)}</h3>
          {!meetings.length && <p>{copy.empty}</p>}
          <ol className="irregular-meetings">{ordered.map((m, index) => <li key={m.day}><details className="booking-meeting-editor">
            <summary><span><strong>{dateLabel(m.day)}</strong><span>{m.time} · {m.minutes} {ops.minutes} · {teachers.find(t => t.id === m.teacher)?.display_name ?? detailCopy.unassigned} · {data.rooms.find(r => r.id === m.room)?.name ?? copy.roomLater}</span></span>
              {JSON.stringify(initialMeetings.current.get(m.day)) !== JSON.stringify(m) && <span className="ops-badge">{refinement.changed}</span>}<span className="booking-edit-label">{refinement.edit}</span></summary><fieldset>
            <legend>{copy.item(index + 1)} · {dateLabel(m.day)}</legend>
            <div className="ops-form-grid"><label className="ops-field">{copy.time}<input type="time" value={m.time} onChange={e => change(m.day, { time: e.target.value })} /></label>
              <label className="ops-field">{ops.minutes}<input type="number" min={15} max={480} value={m.minutes} onChange={e => change(m.day, { minutes: Number(e.target.value) })} /></label>
              <label className="ops-field">{ops.teacher}<select value={m.teacher} onChange={e => change(m.day, { teacher: e.target.value })}><option value="">{detailCopy.unassigned}</option>{teachers.map(t => <option key={t.id} value={t.id}>{t.display_name}</option>)}</select></label>
              <label className="ops-field">{ops.room}<select value={m.room} onChange={e => change(m.day, { room: e.target.value })}><option value="">{copy.roomLater}</option>{roomOptions(busyRooms(roomUse.data ?? [], meetingSpan(m)))}</select></label>
            </div>{roomsOfDay(m.day)}{/^([01]\d|2[0-3]):[0-5]\d$/.test(m.time) && m.minutes > 0 && m.minutes <= 480 && <p>{copy.ends}: {formatBangkok(new Date(Date.parse(bangkokInputToIso(`${m.day}T${m.time}`)) + m.minutes * 60000).toISOString(), auth.locale)}</p>}
            <label className="ops-check"><input type="checkbox" checked={!!m.shareRoom} onChange={e => change(m.day, { shareRoom: e.target.checked })} />{copy.shareRoom}</label>
            <label className="ops-field">{copy.mixedTitle}<select name="meetingMixedPay" value={m.mixedPay ?? ''} onChange={e => change(m.day, { mixedPay: e.target.value as MixedPayChoice })}>{Object.entries(copy.mixedOptions).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label>
            <button type="button" onClick={() => { editMeetings(rows => rows.filter(item => item.day !== m.day)); checkButton.current?.focus(); }} aria-label={`${copy.remove}: ${dateLabel(m.day)}`}>{copy.remove}</button>
          </fieldset></details></li>)}</ol>
          {!!meetings.length && <button type="button" onClick={() => editMeetings(() => [])}>{copy.clear}</button>}
        </section>
      </div>
    </fieldset>
    <div ref={feedback} tabIndex={-1} className="irregular-feedback" data-feedback={error || (!saved && prepared?.preview.issues.length) ? 'error' : saved ? 'success' : 'ready'} aria-live="polite">
      {error && <p role="alert">{error}</p>}
      {prepared && !saved && <>{prepared.preview.issues.length ? <ul>{prepared.preview.issues.map((issue, i) => <li key={i}>{copy.item(issue.row)}{issue.other_row && ` / ${copy.item(issue.other_row)}`}: {copy.issues[issue.reason] ?? copy.unknownIssue}</li>)}</ul> : <p>{copy.ready}</p>}<p>{copy.previewHelp}</p>
        {prepared.preview.round && <p>{detailCopy.roundNumber(prepared.preview.round)}</p>}
        {(prepared.preview.scheduling_version ?? 0) < 1 && <p>{copy.travelUnavailable}</p>}
        {prepared.preview.rows.map((meeting, index) => ordered[index]?.mixedPay && !meeting.mixed?.issue ? <section key={index}>
          <h3>{copy.item(index + 1)}</h3>
          {(meeting.mixed?.group_id || meeting.mixed?.teacher_overlap_ok) ? <><p>{meeting.mixed.teacher_overlap_ok ? copy.overlapDetail : copy.mixedSummary(meeting.mixed.members!.length, meeting.mixed.pay_mode === 'highest' ? copy.mixedHighest : copy.mixedSeparate)}</p>
            <ul>{meeting.mixed.members!.map(member => { const cls = data.classes.find(c => c.id === member.class_id); return <li key={member.id}><Link to={`/admin/classes?class=${encodeURIComponent(member.class_id)}`}>{cls?.code ?? cls?.name ?? member.class_id}</Link> · {formatBangkok(member.starts_at, auth.locale)} – {formatBangkok(member.ends_at, auth.locale)}</li>; })}</ul></> : <p>{copy.mixedNone}</p>}
        </section> : null)}
        {!!prepared.preview.warnings?.length && <section className="irregular-travel" aria-labelledby={`${id}-travel`}>
          <h3 id={`${id}-travel`}>{copy.travelTitle}</h3>
          <ul>{prepared.preview.warnings.map((warning, index) => <li key={index}>
            {copy.item(warning.row)}{warning.reason === 'travel' && warning.other_row ? ` / ${copy.item(warning.other_row)}` : ''}: {bookingWarningText(warning, data, auth.locale)}
          </li>)}</ul>
          <label className="ops-check"><input type="checkbox" checked={travelAcknowledged} disabled={!!busy || uncertain || disabled} onChange={e => setTravelAcknowledged(e.target.checked)} />{copy.travelAcknowledge}</label>
        </section>}</>}
      {!!saved && <p role="status">{copy.saved(saved)}</p>}
    </div>
    <footer className="booking-action-bar">
      {!prepared && !saved && <button ref={checkButton} type="button" disabled={disabled || classTeacherBlocked || !!busy || !setupReady} onClick={() => void check()}>{busy === 'check' ? copy.checking : copy.check}</button>}
      {prepared && !uncertain && !saved && <button type="button" disabled={!!busy || disabled} onClick={beginEdit}>{copy.edit}</button>}
      {prepared && !prepared.preview.issues.length && !saved && <button type="button" className="primary" disabled={disabled || classTeacherBlocked || !!busy || (!!prepared.preview.warnings?.length && !travelAcknowledged)} onClick={() => void book()}>{busy === 'book' ? copy.booking : uncertain ? copy.retry : copy.book(meetings.length)}</button>}
      {!!saved && <button type="button" onClick={() => { setSaved(0); setMeetings([]); setPrepared(null); setError(''); resetBulkFeedback(); }}>{copy.another}</button>}
    </footer>
  </div>;
}
