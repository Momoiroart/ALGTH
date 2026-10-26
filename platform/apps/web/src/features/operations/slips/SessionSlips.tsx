import { useEffect, useId, useRef, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '../../auth/AuthProvider';
import { slipApi, slipError, type AdminSlip, type SlipCheck } from '../../slips/api';
import { slipDate, useSlipCopy, type SlipCopy } from '../../slips/copy';
import { SlipView } from '../../slips/ParentSlip';
import '../../slips/slips.css';
import { useSharedAdminWorkspace } from '../admin-v2/useAdminWorkspace';
import { listWaitingSlips } from '../admin-v2/queueModel';
import { SlipEvidence } from '../admin-v2/SlipEvidence';
import { schoolSlipsEn, schoolSlipsTh } from '../admin-v2/school-slips.i18n';
import '../admin-v2/school-slips.css';

/** Rule 39: the admin's slips of one session, with view, accept, reject and remove. Every call is rechecked and audited
 * on the server; a non-admin gets nothing (the component renders nothing for them). */
export function SessionSlips({ sessionId, classIds, empty }: { sessionId?: string; classIds?: string[]; empty?: string }) {
  const auth = useAuth(), t = useSlipCopy(), client = useQueryClient(), id = useId();
  const locale = auth.locale === 'en' ? 'en' : 'th';
  const admin = auth.roles.includes('admin');
  const preview = useSharedAdminWorkspace().enabled && admin;
  const copy = locale === 'th' ? schoolSlipsTh : schoolSlipsEn;
  const [selected, setSelected] = useState<string | null>(null);
  const trigger = useRef<HTMLButtonElement | null>(null);
  const detail = useRef<HTMLUListElement | null>(null);
  useEffect(() => { if (preview && selected) detail.current?.focus(); }, [preview, selected]);
  // With classIds (the /admin/queue): only slips still waiting across those classes, oldest first.
  const key = classIds ? ['payment-slips-waiting', auth.session?.user.id, classIds] : ['payment-slips-session', auth.session?.user.id, sessionId];
  // A remount (the calendar dialog's parent re-rendering it) reuses a read under 30 s old; this panel's own
  // actions invalidate the key, so a decision shows at once. The QR switch is a school setting, read like ParentSlip's.
  const slips = useQuery({ queryKey: key, enabled: admin, staleTime: 30_000, queryFn: () => classIds ? listWaitingSlips(classIds) : slipApi.listSession(sessionId!) });
  const qrOn = useQuery({ queryKey: ['payment-slip-qr-enabled', auth.session?.user.id], enabled: admin, staleTime: 5 * 60_000, queryFn: slipApi.qrEnabled }).data === true;
  const [busy, setBusy] = useState(false), [note, setNote] = useState<{ kind: 'ok' | 'error'; text: string } | null>(null);
  if (!admin) return null;
  // A finished query with no data (null, as a shared query mock gives) is an empty list, never a crash in the dialog.
  const rows = slips.data ?? [];
  const run = async (work: () => Promise<unknown>, done: string) => {
    setBusy(true); setNote(null);
    try { await work(); setNote({ kind: 'ok', text: done }); }
    catch (error) { setNote({ kind: 'error', text: t.errors[slipError(error)] }); }
    finally { setBusy(false); void client.invalidateQueries({ queryKey: key }); }
  };
  const remove = (slip: AdminSlip) => { if (window.confirm(t.removeConfirm)) void run(() => slipApi.remove(slip.id), t.removed); };
  const selectedExists = rows.some(row => row.id === selected);
  return <section className={`slip-admin${preview ? ' school-slip-preview' : ''}`} data-selected={preview && selectedExists} aria-labelledby={`${id}-title`}>
    <h4 id={`${id}-title`}>{t.adminTitle}</h4>
    <p className="slip-help">{t.adminNote}</p>
    {slips.isPending ? <p role="status">{t.loading}</p>
      : slips.isError ? <div role="alert"><p>{t.loadError}</p><button type="button" onClick={() => void slips.refetch()}>{t.retry}</button></div>
      : !rows.length ? <p className="slip-help">{empty ?? t.adminEmpty}</p>
      : <div className={preview ? 'school-slip-columns' : undefined}>
        {preview && <ul className="school-slip-picker">{rows.map(slip => <li key={slip.id}><button type="button" disabled={busy} aria-pressed={selected === slip.id} onClick={event => { trigger.current = event.currentTarget; setSelected(slip.id); }}>
          <strong>{slip.student_name}</strong><small>{slip.parent_name} · {slipDate(slip.uploaded_at, locale)}</small><span className="slip-status" data-status={slip.status}>{t.statuses[slip.status]}</span>
        </button></li>)}</ul>}
        {preview && !selectedExists && <p>{copy.choose}</p>}
        <ul className="slip-list" ref={detail} tabIndex={preview ? -1 : undefined} aria-label={preview ? copy.evidence : undefined}>{(preview ? rows.filter(row => row.id === selected) : rows).map(slip => <li key={slip.id}>
        {preview && <button type="button" disabled={busy} className="school-slip-back" onClick={() => { setSelected(null); requestAnimationFrame(() => trigger.current?.focus()); }}>{copy.back}</button>}
        <span>
          <strong>{t.pupil}: {slip.student_name}</strong><br/>
          <small>{t.uploader}: {slip.parent_name} · {t.sent(slipDate(slip.uploaded_at, locale))}</small><br/>
          <span className="slip-status" data-status={slip.status}>{t.statuses[slip.status]}</span>
          {slip.check && <QrCheck check={slip.check} t={t} locale={locale}/>}
        </span>
        {preview && <SlipEvidence slip={slip} rows={rows} locale={locale} />}
        <span className="slip-actions">
          <SlipView slipId={slip.id} t={t}/>
          <button type="button" disabled={busy || slip.status === 'accepted'} onClick={() => void run(() => slipApi.review(slip.id, 'accepted'), t.reviewed)}>{t.accept}</button>
          <button type="button" disabled={busy || slip.status === 'rejected'} onClick={() => void run(() => slipApi.review(slip.id, 'rejected'), t.reviewed)}>{t.reject}</button>
          {qrOn && slip.mime !== 'application/pdf' && <button type="button" disabled={busy} onClick={() => void run(() => slipApi.qrCheck(slip.id), t.check.done)}>{t.check.again}</button>}
          <button type="button" className="slip-remove" disabled={busy} onClick={() => remove(slip)}>{t.remove}</button>
        </span>
      </li>)}</ul></div>}
    {(qrOn || preview) && <p className="slip-help">{t.check.advisory}</p>}
    <p className="slip-note" data-kind={note?.kind} role={note?.kind === 'error' ? 'alert' : 'status'} aria-live="polite">{note?.text}</p>
  </section>;
}

/** Rule 39i: the QR check result beside a slip. Calm by design: it advises, the admin decides. */
function QrCheck({ check, t, locale }: { check: SlipCheck; t: SlipCopy; locale: 'th' | 'en' }) {
  const date = (value: string) => Number.isFinite(Date.parse(value)) ? slipDate(value, locale) : t.check.unknown;
  const c = t.check, kind = check.reused_of ? 'reused' : check.verdict;
  const mark = (value: boolean | null) => value === null ? c.unknown : value ? `✓ ${c.yes}` : `✗ ${c.no}`;
  const money = (value: number) => new Intl.NumberFormat(locale === 'en' ? 'en-GB' : 'th-TH', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(value);
  return <span className="slip-check-box">
    <span className="slip-check" data-kind={kind}>{c.verdicts[kind]}</span>
    {check.reason && <small> · {c.reasons[check.reason] ?? check.reason}</small>}
    {check.verdict === 'valid' && <small className="slip-check-facts">
      {check.amount !== null && <span>{c.amount(money(check.amount))}</span>}
      {check.transferred_at && <span>{c.transferred(date(check.transferred_at))}</span>}
      <span>{c.receiver}: {mark(check.receiver_match)}</span>
      <span>{c.amountMatch}: {check.amount_match === null ? c.notCompared : mark(check.amount_match)}</span>
    </small>}
    <small className="slip-check-facts"><span>{c.checked(date(check.checked_at))}</span></small>
    {check.reused_of && <SlipView slipId={check.reused_of} t={t} label={c.earlier}/>}
  </span>;
}
