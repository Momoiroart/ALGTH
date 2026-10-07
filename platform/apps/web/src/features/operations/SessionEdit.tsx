import { useEffect, useRef, useState } from 'react';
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
import { bangkokInputToIso, formatBangkok } from './domain';
import { sessionTeacherOptions, teacherOptionText } from './classFacts';
import { isDefiniteBatchFailure, parseBatchPreview, type BatchPreview, type MixedPayChoice } from './irregularBookingModel';
import { friendlyError, invalidateCalendarQueries, rpc, useOpsCopy, type OpsData, type Row } from './useOps';

export function SessionEdit({ session, data, disabled, cutover, onSaved, onLocked }: {
  session: Row; data: OpsData; disabled: boolean; cutover?: string; onSaved: () => void; onLocked: (value: boolean) => void;
}) {
  const { locale } = useAuth(), ops = useOpsCopy(), client = useQueryClient();
  const copy = locale === 'en' ? sessionEditEn : sessionEditTh;
  const cc = locale === 'en' ? calendarEn : calendarTh, bc = locale === 'en' ? irregularBookingEn : irregularBookingTh;
  const [start, setStart] = useState(bangkokInput(session.starts_at)), [end, setEnd] = useState(bangkokInput(session.ends_at));
  const [room, setRoom] = useState<string>(session.room_id ?? ''), [teacher, setTeacher] = useState<string>(session.teacher_id);
  const [share, setShare] = useState(session.room_share_requested === true), [mode, setMode] = useState<MixedPayChoice>('');
  const args = () => ({ p_id: session.id as string, p_starts_at: bangkokInputToIso(start), p_ends_at: bangkokInputToIso(end),
    p_room: room || null, p_teacher: teacher, p_share: share, p_mode: mode || null });
  const [prepared, setPrepared] = useState<{ args: ReturnType<typeof args>; preview: BatchPreview } | null>(null);
  const [busy, setBusy] = useState<'check' | 'save' | null>(null), [error, setError] = useState('');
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
    if (!teacher || !Number.isFinite(Date.parse(start)) || !Number.isFinite(Date.parse(end)) || end <= start || ((share || mode) && !room)) {
      setError(copy.invalid); return;
    }
    guard.current = true; setBusy('check'); setError(''); setPrepared(null); setAck(false); attempt.current = null;
    try { const a = args(), result = await rpc('preview_session_edit', a); if (result.error) throw result.error;
      setPrepared({ args: a, preview: parseBatchPreview(result.data, 1) });
    } catch (reason) { setError(errorText(reason) || copy.failed); }
    finally { guard.current = false; setBusy(null); }
  };
  const save = async () => {
    if (guard.current || disabled || !prepared || prepared.preview.issues.length || (prepared.preview.warnings?.length && !ack)) return;
    attempt.current ??= { p_request: crypto.randomUUID(), ...prepared.args, p_expected_settings: prepared.preview.settings, p_acknowledge: ack };
    guard.current = true; setBusy('save'); setError('');
    try { const result = await rpc('save_session_edit', attempt.current); if (result.error) throw result.error;
      if (result.data?.id !== session.id) throw new Error('Missing edit receipt');
      setUncertain(false); attempt.current = null;
      for (const key of ['operations', 'class-meetings', 'class-register']) void client.invalidateQueries({ queryKey: [key] });
      invalidateCalendarQueries(client); onSaved();
    } catch (reason) {
      if (isDefiniteBatchFailure(reason)) { setUncertain(false); setPrepared(null); attempt.current = null; setError(errorText(reason)); }
      else { setUncertain(true); setError(copy.uncertain); }
    } finally { guard.current = false; setBusy(null); }
  };
  const mixed = prepared?.preview.rows[0].mixed;
  const min = cutoverInputMin(cutover, bangkokInput(session.starts_at), start);
  return <details className="ops-panel session-edit"><summary>{cc.manage}</summary>
    <p><Link to={`/admin/classes?class=${encodeURIComponent(session.class_id as string)}`}>{copy.openClass}</Link></p>
    <fieldset disabled={locked} className="ops-workspace"><div className="ops-form-grid">
      <label className="ops-field">{cc.start}<input type="datetime-local" name="start" required min={min} value={start} onChange={e => setStart(e.target.value)} /></label>
      <label className="ops-field">{cc.end}<input type="datetime-local" name="end" required min={min} value={end} onChange={e => setEnd(e.target.value)} /></label>
      <label className="ops-field">{ops.room}<select name="room" value={room} onChange={e => setRoom(e.target.value)}><option value="">{ops.noRoom}</option>{data.rooms.filter(r => r.active || r.id === session.room_id).map(r => <option key={r.id} value={r.id}>{r.name} · {r.branch}</option>)}</select></label>
      <label className="ops-field">{ops.teacher}<select name="teacher" value={teacher} onChange={e => setTeacher(e.target.value)}>{sessionTeacherOptions(data.profiles, data.user_roles, session.teacher_id).map(p => <option key={p.id} value={p.id}>{teacherOptionText(p, ops.frozen)}</option>)}</select></label>
    </div><section className="session-edit-options">
      <label className="ops-check"><input type="checkbox" name="shareRoom" checked={share} onChange={e => setShare(e.target.checked)} />{bc.shareRoom}</label><p className="ops-muted">{copy.sharingHelp}</p>
      <label className="ops-field">{bc.mixedTitle}<select name="mixedPay" value={mode} onChange={e => setMode(e.target.value as MixedPayChoice)}>{Object.entries(bc.mixedOptions).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label><p className="ops-muted">{bc.mixedHelp}</p>
    </section></fieldset>
    <div ref={feedback} tabIndex={-1} className="session-edit-feedback" aria-live="polite">
      {error && <p role="alert" className="ops-flag">{error}</p>}
      {prepared && <><p><strong>{prepared.preview.issues.length ? bc.unknownIssue : copy.ready}</strong></p><p>{copy.preview}</p>
        {!!prepared.preview.issues.length && <ul>{prepared.preview.issues.map((i, n) => <li key={n}>{bc.issues[i.reason] ?? bc.unknownIssue}</li>)}</ul>}
        {prepared.args.p_share && <p className="calendar-booking-tag" data-booking="shared">{copy.shared}</p>}
        {!prepared.args.p_share && prepared.preview.rows[0].shared && <p>{copy.sharedPolicy}</p>}
        {prepared.args.p_mode && !mixed?.issue && (mixed?.group_id ? <section><p><strong>{bc.mixedSummary(mixed.members!.length, mixed.pay_mode === 'highest' ? bc.mixedHighest : bc.mixedSeparate)}</strong></p>
          <ul>{mixed.members!.map(m => { const cls = data.classes.find(c => c.id === m.class_id); return <li key={m.id}><Link to={`/admin/classes?class=${encodeURIComponent(m.class_id)}`}>{cls?.name ?? m.class_id}</Link> · {formatBangkok(m.starts_at, locale)} – {formatBangkok(m.ends_at, locale)}</li>; })}</ul></section> : <p>{copy.noOverlap}</p>)}
        {!!prepared.preview.warnings?.length && <section><h3>{bc.travelTitle}</h3><ul>{prepared.preview.warnings.map((w, n) => <li key={n}>{w.reason === 'travel' ? <>{bc.travelWarning(w.branch, w.other_branch, Math.floor(w.gap_minutes))} {formatBangkok(w.starts_at, locale)} – {formatBangkok(w.ends_at, locale)}</> : bc.travelUnknown}</li>)}</ul>
          <label className="ops-check"><input type="checkbox" checked={ack} disabled={disabled || !!busy || uncertain} onChange={e => setAck(e.target.checked)} />{copy.acknowledge}</label></section>}
      </>}
    </div><div className="ops-toolbar">
      {!prepared && <button ref={checkButton} disabled={disabled || !!busy} onClick={() => void check()}>{busy === 'check' ? copy.checking : copy.check}</button>}
      {prepared && !uncertain && <button disabled={disabled || !!busy} onClick={() => { setPrepared(null); setError(''); attempt.current = null; requestAnimationFrame(() => checkButton.current?.focus()); }}>{copy.edit}</button>}
      {prepared && !prepared.preview.issues.length && <button className="primary" disabled={disabled || !!busy || (!!prepared.preview.warnings?.length && !ack)} onClick={() => void save()}>{busy === 'save' ? copy.saving : uncertain ? copy.retry : copy.save}</button>}
    </div>
  </details>;
}
