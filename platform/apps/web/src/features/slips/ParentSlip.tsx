import { useId, useState, type ChangeEvent } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ExternalLink, FileUp, Trash2 } from 'lucide-react';
import { useAuth } from '../auth/AuthProvider';
import { SLIP_TYPES, fileProblem, slipApi, slipError, type OwnSlip } from './api';
import { slipDate, useSlipCopy, type SlipCopy } from './copy';
import './slips.css';

type Note = { kind: 'ok' | 'error' | 'busy'; text: string } | null;

/** Rule 39: the parent's slip control for one session of one linked pupil. Hidden while the school's switch is off
 * (39g); the server refuses uploads then anyway. Lists only the caller's own slips (the RPC decides). */
export function ParentSlip({ sessionId, studentId }: { sessionId: string; studentId: string }) {
  const auth = useAuth(), t = useSlipCopy(), client = useQueryClient(), id = useId();
  const locale = auth.locale === 'en' ? 'en' : 'th';
  const enabled = useQuery({ queryKey: ['payment-slips-enabled', auth.session?.user.id], queryFn: slipApi.enabled, staleTime: 5 * 60_000 });
  const key = ['payment-slips-own', auth.session?.user.id, sessionId];
  const slips = useQuery({ queryKey: key, enabled: enabled.data === true, queryFn: () => slipApi.listOwn(sessionId) });
  const [note, setNote] = useState<Note>(null);
  const busy = note?.kind === 'busy';
  if (enabled.data !== true) return null;
  const mine = (slips.data ?? []).filter(slip => slip.student_id === studentId);

  const choose = async (event: ChangeEvent<HTMLInputElement>) => {
    const input = event.currentTarget; const file = input.files?.[0]; input.value = '';
    if (!file) return;
    const problem = fileProblem(file);
    if (problem) { setNote({ kind: 'error', text: t.errors[problem] }); return; }
    try {
      await slipApi.upload(sessionId, studentId, file, stage => setNote({ kind: 'busy', text: t[stage] }));
      setNote({ kind: 'ok', text: t.done });
    } catch (error) { setNote({ kind: 'error', text: t.errors[slipError(error)] }); }
    void client.invalidateQueries({ queryKey: key });
  };
  const remove = async (slip: OwnSlip) => {
    if (!window.confirm(t.removeConfirm)) return;
    setNote({ kind: 'busy', text: t.remove });
    try { await slipApi.remove(slip.id); setNote({ kind: 'ok', text: t.removed }); }
    catch (error) { setNote({ kind: 'error', text: t.errors[slipError(error)] }); }
    void client.invalidateQueries({ queryKey: key });
  };

  return <section className="slip-box" aria-labelledby={`${id}-title`}>
    <h4 id={`${id}-title`}>{t.title}</h4>
    {slips.isPending ? <p role="status">{t.loading}</p>
      : slips.isError ? <div role="alert"><p>{t.loadError}</p><button type="button" onClick={() => void slips.refetch()}>{t.retry}</button></div>
      : mine.length > 0 && <ul className="slip-list">{mine.map(slip => <li key={slip.id}>
        <span className="slip-status" data-status={slip.status}>{t.statuses[slip.status]}</span>
        <small>{t.sent(slipDate(slip.uploaded_at, locale))}</small>
        <span className="slip-actions">
          <SlipView slipId={slip.id} t={t}/>
          {slip.status === 'submitted' && <button type="button" className="slip-remove" disabled={busy} onClick={() => void remove(slip)}><Trash2 size={16} aria-hidden="true"/>{t.remove}</button>}
        </span>
      </li>)}</ul>}
    <label className="slip-upload" data-busy={busy || undefined}>
      <FileUp size={18} aria-hidden="true"/>{mine.length ? t.another : t.upload}
      <input type="file" accept={SLIP_TYPES.join(',')} disabled={busy} onChange={event => void choose(event)} aria-describedby={`${id}-help`}/>
    </label>
    <p id={`${id}-help`} className="slip-help">{t.help}</p>
    <p className="slip-note" data-kind={note?.kind} role={note?.kind === 'error' ? 'alert' : 'status'} aria-live="polite">{note?.text}</p>
  </section>;
}

/** "Show slip" asks for a 60-second link, then offers it as a plain link (a pop-up after a wait is often blocked). */
export function SlipView({ slipId, t, label }: { slipId: string; t: SlipCopy; label?: string }) {
  const [state, setState] = useState<{ url?: string; error?: string; busy?: boolean }>({});
  if (state.url) return <a className="slip-open" href={state.url} target="_blank" rel="noopener noreferrer" onClick={() => window.setTimeout(() => setState({}), 0)}>
    <ExternalLink size={16} aria-hidden="true"/>{t.open}</a>;
  return <>
    <button type="button" disabled={state.busy} onClick={async () => {
      setState({ busy: true });
      try { const url = await slipApi.view(slipId); setState({ url }); window.setTimeout(() => setState(current => current.url === url ? {} : current), 55_000); }
      catch (error) { setState({ error: t.errors[slipError(error)] }); }
    }}>{label ?? t.view}</button>
    {state.error && <span role="alert" className="slip-inline-error">{state.error}</span>}
  </>;
}
