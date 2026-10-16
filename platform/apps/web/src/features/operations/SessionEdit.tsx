import { useEffect, useId, useRef, useState } from 'react';
import { Link } from 'react-router';
import { useQueryClient } from '@tanstack/react-query';
import { useAuth } from '../auth/AuthProvider';
import { calendarEn } from '../../i18n/calendar.en';
import { calendarTh } from '../../i18n/calendar.th';
import { sessionEditEn } from '../../i18n/session-edit.en';
import { sessionEditTh } from '../../i18n/session-edit.th';
import { irregularBookingEn } from '../../i18n/irregular-booking.en';
import { irregularBookingTh } from '../../i18n/irregular-booking.th';
import { bangkokInput, cutoverInputMin, moveErrorText } from './calendarModel';
import { bookingWarningText } from './bookingWarningText';
import { bangkokInputToIso, formatBangkok } from './domain';
import { sessionTeacherOptions, teacherOptionText } from './classFacts';
import { isDefiniteBatchFailure, parseBatchPreview, type BatchPreview, type MixedPayChoice } from './irregularBookingModel';
import { friendlyError, invalidateCalendarQueries, rpc, useOpsCopy, type OpsData, type Row } from './useOps';
import './session-edit.css';
import { historyCopy } from './auditHistory';

export function SessionEdit({ session, data, disabled, cutover, onSaved, onLocked }: {
  session: Row; data: OpsData; disabled: boolean; cutover?: string; onSaved: () => void; onLocked: (value: boolean) => void;
}) {
  const { locale } = useAuth(), ops = useOpsCopy(), client = useQueryClient();
  const copy = locale === 'en' ? sessionEditEn : sessionEditTh;
  const cc = locale === 'en' ? calendarEn : calendarTh, bc = locale === 'en' ? irregularBookingEn : irregularBookingTh;
  // A grouped meeting's current pay choice: the editor starts from it, Reset restores it, and the review's Before shows it.
  const currentMode: MixedPayChoice = session.teacher_overlap_ok === true ? 'separate' : session.mixed_group_id && (session.mixed_pay_mode === 'highest' || session.mixed_pay_mode === 'separate') ? session.mixed_pay_mode : '';
  const [reason, setReason] = useState('');
  const [start, setStart] = useState(bangkokInput(session.starts_at));
  const originalMinutes = (Date.parse(session.ends_at) - Date.parse(session.starts_at)) / 60000;
  const [minutes, setMinutes] = useState(originalMinutes);
  const endClock = Date.parse(`${start}Z`) + minutes * 60000;
  const endDate = new Date(endClock);
  const end = Number.isFinite(endDate.getTime()) ? endDate.toISOString().slice(0, 16) : '';
  const [room, setRoom] = useState<string>(session.room_id ?? ''), [teacher, setTeacher] = useState<string>(session.teacher_id);
  const [share, setShare] = useState(session.room_share_requested === true), [mode, setMode] = useState<MixedPayChoice>(currentMode);
  const id = useId();
  const startInput = useRef<HTMLInputElement>(null);
  // Any move clears an old sharing request (Relief 23:33 P3 4, as M does for a room change); ticking it again is a choice.
  const moveStart = (value: string) => {
    setStart(value); setShare(false); if (session.teacher_overlap_ok) setMode(''); setError('');
  };
  const args = () => ({ p_id: session.id as string, p_starts_at: bangkokInputToIso(start), p_ends_at: bangkokInputToIso(end),
    p_room: room || null, p_teacher: teacher, p_share: share, p_mode: mode || null });
  const [prepared, setPrepared] = useState<{ args: ReturnType<typeof args>; preview: BatchPreview } | null>(null);
  const [busy, setBusy] = useState<'check' | 'save' | null>(null), [error, setError] = useState('');
  const [invalidField, setInvalidField] = useState<'time' | 'teacher' | 'room' | ''>('');
  const [uncertain, setUncertain] = useState(false), [ack, setAck] = useState(false);
  const attempt = useRef<Record<string, unknown> | null>(null), guard = useRef(false), feedback = useRef<HTMLDivElement>(null);
  const checkButton = useRef<HTMLButtonElement>(null);
  const locked = disabled || !!busy || uncertain || !!prepared;
  useEffect(() => { onLocked(!!busy || uncertain); }, [busy, uncertain, onLocked]);
  useEffect(() => () => onLocked(false), [onLocked]);
  useEffect(() => { if (!busy && (error || prepared)) feedback.current?.focus(); }, [busy, error, prepared]);
  const errorText = (reason: unknown) => {
    const e = reason as { code?: string; message?: string };
    if (e.code === 'PGRST202' || e.code === '42883') return copy.unavailable;
    if (e.code === '55P03' || e.code === '40P01') return bc.busy;
    if (e.code === '40001') return copy.changed;
    return moveErrorText(e, cc, other => other.code === '23P01' ? ops.conflict : friendlyError(other, ops));
  };
  const check = async () => {
    if (guard.current || disabled || uncertain) return;
    const invalid = !Number.isFinite(Date.parse(start)) || !Number.isInteger(minutes) || minutes < 15 || minutes > 480 || !end || end <= start ? 'time' : !teacher ? 'teacher' : ((share || mode) && !room) ? 'room' : '';
    setInvalidField(invalid);
    if (invalid) {
      setError(`${copy.invalid} ${invalid === 'time' ? copy.invalidTime : invalid === 'teacher' ? copy.invalidTeacher : copy.invalidRoom}`); return;
    }
    guard.current = true; setBusy('check'); setError(''); setPrepared(null); setAck(false); attempt.current = null;
    try { const a = args(), result = await rpc('preview_session_edit', a); if (result.error) throw result.error;
      const preview = parseBatchPreview(result.data, 1);
      if (a.p_mode === 'separate' && (preview.scheduling_version ?? 0) < 3) { setError(bc.mixedUnavailable); return; }
      setPrepared({ args: a, preview });
    } catch (reason) { setError(errorText(reason) || copy.failed); }
    finally { guard.current = false; setBusy(null); }
  };
  const save = async () => {
    if (guard.current || disabled || !prepared || prepared.preview.issues.length || (prepared.preview.warnings?.length && !ack)) return;
    attempt.current ??= { p_request: crypto.randomUUID(), ...prepared.args, p_expected_settings: prepared.preview.settings, p_acknowledge: ack, p_reason: reason.trim() || null };
    guard.current = true; setBusy('save'); setError('');
    try { const result = await rpc('save_session_edit', attempt.current); if (result.error) throw result.error;
      if (result.data?.id !== session.id) throw new Error('Missing edit receipt');
      setUncertain(false); attempt.current = null;
      for (const key of ['operations', 'class-meetings', 'class-register', 'class-record', 'audit-history']) void client.invalidateQueries({ queryKey: [key] });
      invalidateCalendarQueries(client); onSaved();
    } catch (reason) {
      if (isDefiniteBatchFailure(reason)) { setUncertain(false); setPrepared(null); attempt.current = null; setError(errorText(reason)); }
      else { setUncertain(true); setError(copy.uncertain); }
    } finally { guard.current = false; setBusy(null); }
  };
  const mixed = prepared?.preview.rows[0].mixed;
  const min = cutoverInputMin(cutover, bangkokInput(session.starts_at), start);
  const roomText = (value: string | null) => { const r = data.rooms.find(r => r.id === value); return r ? `${r.name} · ${r.branch}` : ops.noRoom; };
  const teacherText = (value: string) => data.profiles.find(p => p.id === value)?.display_name ?? value;
  const rows = [
    [copy.when, `${formatBangkok(session.starts_at, locale)} – ${formatBangkok(session.ends_at, locale)}`, prepared ? `${formatBangkok(prepared.args.p_starts_at, locale)} – ${formatBangkok(prepared.args.p_ends_at, locale)}` : ''],
    [ops.teacher, teacherText(session.teacher_id), teacherText(prepared?.args.p_teacher ?? teacher)],
    [ops.room, roomText(session.room_id), roomText(prepared?.args.p_room ?? room)],
    [bc.shareRoom, session.room_share_requested === true ? bc.shareOn : bc.shareOff, prepared?.args.p_share ? bc.shareOn : bc.shareOff],
    [bc.mixedTitle, bc.mixedOptions[currentMode], bc.mixedOptions[(prepared ? ((mixed?.group_id || mixed?.teacher_overlap_ok) ? mixed.pay_mode ?? '' : '') : mode) as MixedPayChoice]],
  ];
  const reset = () => {
    setStart(bangkokInput(session.starts_at)); setMinutes(originalMinutes); setReason('');
    setTeacher(session.teacher_id); setRoom(session.room_id ?? ''); setShare(session.room_share_requested === true);
    setMode(currentMode); setError(''); setPrepared(null); setAck(false); attempt.current = null;
    requestAnimationFrame(() => startInput.current?.focus());
  };
  return <section className="ops-panel session-edit" aria-labelledby={`${id}-title`} aria-busy={!!busy}>
    <h3 id={`${id}-title`}>{copy.title}</h3>
    <div className="session-edit-scope"><strong>{data.classes.find(c => c.id === session.class_id)?.name ?? ops.classLabel}</strong>
      <p>{formatBangkok(session.starts_at, locale)} – {formatBangkok(session.ends_at, locale)}</p><p>{copy.scope}</p>
      <Link to={`/admin/classes?class=${encodeURIComponent(session.class_id as string)}`}>{copy.openClass}</Link>
    </div>
    <ol className="session-edit-steps" aria-label={copy.steps}>
      <li aria-current={!prepared ? 'step' : undefined}>{copy.stepEdit}</li><li aria-current={prepared ? 'step' : undefined}>{copy.stepReview}</li><li>{copy.stepSave}</li>
    </ol>
    <fieldset disabled={locked} className="ops-workspace"><legend>{copy.stepEdit}</legend><div className="ops-form-grid">
      <label className="ops-field">{cc.start}<input ref={startInput} type="datetime-local" name="start" required min={min} value={start} aria-invalid={!!error && invalidField === 'time'} aria-describedby={`${id}-feedback`} onChange={e => moveStart(e.target.value)} /></label>
      <label className="ops-field">{ops.minutes}<input type="number" name="minutes" required min={15} max={480} step={1} value={Number.isFinite(minutes) ? minutes : ''} aria-invalid={!!error && invalidField === 'time'} aria-describedby={`${id}-duration ${id}-feedback`} onChange={e => { setMinutes(e.target.value === '' ? NaN : Number(e.target.value)); if (session.teacher_overlap_ok) setMode(''); setError(''); }} /></label>
      <label className="ops-field">{ops.room}<select name="room" value={room} aria-invalid={!!error && invalidField === 'room'} aria-describedby={`${id}-feedback`} onChange={e => { setRoom(e.target.value); if (session.teacher_overlap_ok) setMode(''); setShare(e.target.value === (session.room_id ?? '') && session.room_share_requested === true); setError(''); }}><option value="">{ops.noRoom}</option>{data.rooms.filter(r => r.active || r.id === session.room_id).map(r => <option key={r.id} value={r.id}>{r.name} · {r.branch}</option>)}</select></label>
      <label className="ops-field">{ops.teacher}<select name="teacher" value={teacher} aria-invalid={!!error && invalidField === 'teacher'} aria-describedby={`${id}-feedback`} onChange={e => { setTeacher(e.target.value); if (session.teacher_overlap_ok) setMode(''); setError(''); }}>{sessionTeacherOptions(data.profiles, data.user_roles, session.teacher_id).map(p => <option key={p.id} value={p.id}>{teacherOptionText(p, ops.frozen)}</option>)}</select></label>
    </div><p id={`${id}-duration`}>{copy.durationHelp}</p><p><strong>{cc.end}: </strong><output aria-live="polite">{end && Number.isInteger(minutes) && minutes >= 15 && minutes <= 480 ? formatBangkok(bangkokInputToIso(end), locale) : copy.invalidTime}</output></p><details className="session-edit-options" open={share || !!mode || undefined}>
      <summary>{copy.overlapOptions}</summary>
      <label className="ops-check"><input type="checkbox" name="shareRoom" checked={share} onChange={e => setShare(e.target.checked)} />{bc.shareRoom}</label><p className="ops-muted">{copy.sharingHelp}</p>
      <label className="ops-field">{bc.mixedTitle}<select name="mixedPay" value={mode} onChange={e => setMode(e.target.value as MixedPayChoice)}>{Object.entries(bc.mixedOptions).filter(([value]) => !(session.mixed_group_id && value === '')).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label><p className="ops-muted">{bc.mixedHelp}</p>
    </details><label className="ops-field">{copy.changeReason}<textarea name="changeReason" maxLength={500} aria-describedby={`${id}-reason-help`} value={reason} onChange={e => setReason(e.target.value)} /></label><p id={`${id}-reason-help`} className="ops-muted">{copy.changeReasonHelp} {historyCopy(locale).reasonLimit} {historyCopy(locale).noNames}</p></fieldset>
    <div id={`${id}-feedback`} ref={feedback} tabIndex={-1} className="session-edit-feedback" aria-live="polite">
      {error && <p role="alert" className="ops-flag">{error}</p>}
      {prepared && <><h4>{copy.stepReview}</h4><p><strong>{prepared.preview.issues.length ? bc.unknownIssue : copy.ready}</strong></p><p>{copy.preview}</p>
        <p>{copy.changeReason}: {reason.trim() || copy.noChangeReason}</p><div className="session-edit-comparison"><table><caption>{copy.reviewTitle}</caption><thead><tr><th scope="col">{copy.field}</th><th scope="col">{copy.before}</th><th scope="col">{copy.after}</th></tr></thead><tbody>{rows.map(([label, before, after]) => <tr key={label} data-changed={before !== after}><th scope="row">{label}</th><td>{before}</td><td>{after}{before !== after && <strong className="session-edit-changed">{copy.changedLabel}</strong>}</td></tr>)}</tbody></table></div>
        {!!prepared.preview.issues.length && <ul>{prepared.preview.issues.map((i, n) => <li key={n}>{bc.issues[i.reason] ?? bc.unknownIssue}</li>)}</ul>}
        {prepared.args.p_share && <p className="calendar-booking-tag" data-booking="shared">{copy.shared}</p>}
        {!prepared.args.p_share && prepared.preview.rows[0].shared && <p>{copy.sharedPolicy}</p>}
        {(prepared.args.p_mode || mixed?.group_id) && !mixed?.issue && ((mixed?.group_id || mixed?.teacher_overlap_ok) ? <section><p><strong>{mixed.teacher_overlap_ok ? bc.overlapDetail : bc.mixedSummary(mixed.members!.length, mixed.pay_mode === 'highest' ? bc.mixedHighest : bc.mixedSeparate)}</strong></p>
          <ul>{mixed.members!.map(m => { const cls = data.classes.find(c => c.id === m.class_id); return <li key={m.id}><Link to={`/admin/classes?class=${encodeURIComponent(m.class_id)}`}>{cls?.name ?? m.class_id}</Link> · {formatBangkok(m.starts_at, locale)} – {formatBangkok(m.ends_at, locale)}</li>; })}</ul></section> : <p>{copy.noOverlap}</p>)}
        {!!prepared.preview.warnings?.length && <section><h3>{bc.travelTitle}</h3><ul>{prepared.preview.warnings.map((w, n) => <li key={n}>{bookingWarningText(w, data, locale)}</li>)}</ul>
          <label className="ops-check"><input type="checkbox" checked={ack} disabled={disabled || !!busy || uncertain} onChange={e => setAck(e.target.checked)} />{copy.acknowledge}</label></section>}
      </>}
    </div><div className="ops-toolbar">
      {!prepared && <button ref={checkButton} disabled={disabled || !!busy} onClick={() => void check()}>{busy === 'check' ? copy.checking : copy.check}</button>}
      {!prepared && <button disabled={disabled || !!busy || uncertain} onClick={reset}>{copy.reset}</button>}
      {prepared && !uncertain && <button disabled={disabled || !!busy} onClick={() => { setPrepared(null); setError(''); attempt.current = null; requestAnimationFrame(() => checkButton.current?.focus()); }}>{copy.edit}</button>}
      {prepared && !prepared.preview.issues.length && <button className="primary" disabled={disabled || !!busy || (!!prepared.preview.warnings?.length && !ack)} onClick={() => void save()}>{busy === 'save' ? copy.saving : uncertain ? copy.retry : copy.save}</button>}
    </div>
  </section>;
}
