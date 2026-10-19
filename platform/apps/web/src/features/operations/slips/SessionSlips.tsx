import { useId, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '../../auth/AuthProvider';
import { slipApi, slipError, type AdminSlip } from '../../slips/api';
import { slipDate, useSlipCopy } from '../../slips/copy';
import { SlipView } from '../../slips/ParentSlip';
import '../../slips/slips.css';

/** Rule 39: the admin's slips of one session, with view, accept, reject and remove. Every call is rechecked and audited
 * on the server; a non-admin gets nothing (the component renders nothing for them). */
export function SessionSlips({ sessionId }: { sessionId: string }) {
  const auth = useAuth(), t = useSlipCopy(), client = useQueryClient(), id = useId();
  const locale = auth.locale === 'en' ? 'en' : 'th';
  const admin = auth.roles.includes('admin');
  const key = ['payment-slips-session', auth.session?.user.id, sessionId];
  const slips = useQuery({ queryKey: key, enabled: admin, queryFn: () => slipApi.listSession(sessionId) });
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
  return <section className="slip-admin" aria-labelledby={`${id}-title`}>
    <h4 id={`${id}-title`}>{t.adminTitle}</h4>
    <p className="slip-help">{t.adminNote}</p>
    {slips.isPending ? <p role="status">{t.loading}</p>
      : slips.isError ? <div role="alert"><p>{t.loadError}</p><button type="button" onClick={() => void slips.refetch()}>{t.retry}</button></div>
      : !rows.length ? <p className="slip-help">{t.adminEmpty}</p>
      : <ul className="slip-list">{rows.map(slip => <li key={slip.id}>
        <span>
          <strong>{t.pupil}: {slip.student_name}</strong><br/>
          <small>{t.uploader}: {slip.parent_name} · {t.sent(slipDate(slip.uploaded_at, locale))}</small><br/>
          <span className="slip-status" data-status={slip.status}>{t.statuses[slip.status]}</span>
        </span>
        <span className="slip-actions">
          <SlipView slipId={slip.id} t={t}/>
          <button type="button" disabled={busy || slip.status === 'accepted'} onClick={() => void run(() => slipApi.review(slip.id, 'accepted'), t.reviewed)}>{t.accept}</button>
          <button type="button" disabled={busy || slip.status === 'rejected'} onClick={() => void run(() => slipApi.review(slip.id, 'rejected'), t.reviewed)}>{t.reject}</button>
          <button type="button" className="slip-remove" disabled={busy} onClick={() => remove(slip)}>{t.remove}</button>
        </span>
      </li>)}</ul>}
    <p className="slip-note" data-kind={note?.kind} role={note?.kind === 'error' ? 'alert' : 'status'} aria-live="polite">{note?.text}</p>
  </section>;
}
