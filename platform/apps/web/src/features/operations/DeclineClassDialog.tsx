import { useEffect, useRef, useState } from 'react';
import { workflowEn } from '../../i18n/workflow.en';
import { workflowTh } from '../../i18n/workflow.th';
import './calendar.css';

/** The caller performs the single atomic operation; this dialog never chains writes. */
export function DeclineClassDialog({ className, locale, error, onClose, onConfirm }: {
  className: string;
  locale: 'en' | 'th';
  error: string;
  onClose: () => void;
  onConfirm: (reason: string) => Promise<boolean | { ok: boolean; invalidReason?: boolean }>;
}) {
  const t = locale === 'en' ? workflowEn : workflowTh;
  const dialog = useRef<HTMLDialogElement>(null);
  const reasonInput = useRef<HTMLTextAreaElement>(null);
  const submitting = useRef(false);
  const [reason, setReason] = useState('');
  const [invalid, setInvalid] = useState(false);
  const [serverInvalid, setServerInvalid] = useState(false);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const [failedAttempt, setFailedAttempt] = useState(0);

  useEffect(() => {
    const element = dialog.current;
    if (element && !element.open) element.showModal();
    // Unmount removes the native dialog. Calling close() in effect cleanup
    // would queue onClose during React StrictMode's development replay.
  }, []);

  useEffect(() => {
    if (!failedAttempt || busy) return;
    // Focus only after React commits both this dialog and its ancestor fieldset
    // back to enabled. A frame queued directly in async finally can run earlier.
    const frame = requestAnimationFrame(() => reasonInput.current?.focus());
    return () => cancelAnimationFrame(frame);
  }, [failedAttempt, busy]);

  return <dialog ref={dialog} className="calendar-dialog ops-decline-dialog" aria-labelledby="decline-class-title"
    aria-describedby="decline-class-impact" onClose={onClose}
    onCancel={event => { if (submitting.current) event.preventDefault(); }}>
    <h2 id="decline-class-title">{t.declineClass}</h2>
    <p className="ops-decline-name">{className}</p>
    <p id="decline-class-impact">{t.declineImpact}</p>
    <form noValidate onSubmit={async event => {
      event.preventDefault();
      if (submitting.current) return;
      const trimmed = reason.trim();
      if (!trimmed || trimmed.length > 500) {
        setInvalid(true);
        reasonInput.current?.focus();
        return;
      }
      submitting.current = true;
      setBusy(true); setInvalid(false); setServerInvalid(false); setFailed(false);
      let accepted = false;
      try {
        const result = await onConfirm(trimmed);
        accepted = typeof result === 'boolean' ? result : result.ok;
        if (accepted) onClose();
        else if (typeof result !== 'boolean' && result.invalidReason) {
          setInvalid(true); setServerInvalid(true);
        }
      } catch {
        setFailed(true);
      } finally {
        submitting.current = false;
        setBusy(false);
        if (!accepted) setFailedAttempt(value => value + 1);
      }
    }}>
      <label className="ops-field" htmlFor="decline-class-reason">{t.declineReason}</label>
      <textarea ref={reasonInput} id="decline-class-reason" name="reason" rows={3} maxLength={500}
        required autoFocus disabled={busy} value={reason} aria-invalid={invalid || undefined}
        aria-describedby={invalid ? 'decline-reason-error' : 'decline-reason-help'}
        onChange={event => { setReason(event.target.value); setInvalid(false); setServerInvalid(false); }} />
      <p id="decline-reason-help" className="ops-muted">{t.declineReasonHelp}</p>
      {invalid && <p id="decline-reason-error" className="ops-field-error" role="alert">{serverInvalid ? t.declineReasonInvalid : t.declineReasonRequired}</p>}
      {(error || failed) && <p className="ops-refresh-error" role="alert">{error || t.declineFailed}</p>}
      <div className="ops-toolbar">
        <button type="button" disabled={busy} onClick={onClose}>{t.keepClass}</button>
        <button type="submit" className="danger" disabled={busy}>{busy ? t.decliningClass : t.declineClass}</button>
      </div>
    </form>
  </dialog>;
}
