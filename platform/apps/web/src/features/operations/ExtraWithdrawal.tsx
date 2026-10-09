import { useEffect, useId, useRef, useState } from 'react';
import type { ReportsCopy } from '../../i18n/reports.en';
import { rpc } from './useOps';
import { withdrawalError } from './extraWithdrawalModel';
import './extra-withdrawal.css';

type RpcError = { code?: string; message?: string };
type Run = (fn: () => PromiseLike<{ error: RpcError | null }>, success?: string, options?: { showFailureMessage?: boolean; reloadOnFailure?: boolean }) => Promise<boolean>;

/** Explicit confirmation, single-flight write and local feedback for both entry points. */
export function ExtraWithdrawal({ sessionId, available, disabled = false, copy, run, onWithdrawn, onRefresh }: {
  sessionId: string; available: boolean; disabled?: boolean; copy: ReportsCopy; run: Run;
  onWithdrawn?: () => void; onRefresh?: () => void;
}) {
  const [armed, setArmed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const pending = useRef(false);
  const trigger = useRef<HTMLButtonElement>(null);
  const errorElement = useRef<HTMLParagraphElement>(null);
  const id = useId();
  useEffect(() => { if (error) errorElement.current?.focus(); }, [error]);
  useEffect(() => { if (!available) setArmed(false); }, [available]);

  async function withdraw() {
    if (pending.current || disabled || !available) return;
    if (!armed) { setArmed(true); setError(''); return; }
    pending.current = true; setBusy(true); setError('');
    let failure = copy.withdrawError;
    try {
      const ok = await run(async () => {
        const result = await rpc('withdraw_unscheduled_session', { p_id: sessionId });
        if (result.error) failure = withdrawalError(result.error, copy);
        else if (result.data?.id !== sessionId || result.data?.status !== 'cancelled') return { error: { code: 'invalid_response' } };
        return result;
      }, copy.withdrawDone, { showFailureMessage: false, reloadOnFailure: true });
      if (ok) onWithdrawn?.(); else setError(failure);
    } catch { setError(failure); }
    finally { pending.current = false; setBusy(false); setArmed(false); onRefresh?.(); }
  }

  return <div className="extra-withdrawal" aria-busy={busy || undefined}>
    {available && <>
      {armed && <p id={`${id}-help`} className="ops-muted">{copy.withdrawHelp}</p>}
      <div className="ops-toolbar">
        <button ref={trigger} type="button" className="report-withdraw" disabled={disabled || busy}
          aria-describedby={armed ? `${id}-help` : undefined} onClick={() => void withdraw()}>
          {busy ? copy.withdrawBusy : armed ? copy.withdrawConfirm : copy.withdraw}
        </button>
        {armed && <button type="button" disabled={busy} onClick={() => { setArmed(false); trigger.current?.focus(); }}>{copy.withdrawKeep}</button>}
      </div>
    </>}
    {error && <p id={`${id}-error`} ref={errorElement} className="ops-flag" role="alert" tabIndex={-1}>{error}</p>}
  </div>;
}
