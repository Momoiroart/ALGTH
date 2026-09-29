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
  onConfirm: (reason: string) => Promise<boolean>;
}) {
  const t = locale === 'en' ? workflowEn : workflowTh;
  const dialog = useRef<HTMLDialogElement>(null);
  const reasonInput = useRef<HTMLTextAreaElement>(null);
  const submitting = useRef(false);
  const [reason, setReason] = useState('');
  const [invalid, setInvalid] = useState(false);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const element = dialog.current;
    if (element && !element.open) element.showModal();
    // Unmount removes the native dialog. Calling close() in effect cleanup
    // would queue onClose during React StrictMode's development replay.
  }, []);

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
      setBusy(true); setInvalid(false); setFailed(false);
      try {
        if (await onConfirm(trimmed)) onClose();
      } catch {
        setFailed(true);
      } finally {
        submitting.current = false;
        setBusy(false);
      }
    }}>
      <label className="ops-field" htmlFor="decline-class-reason">{t.declineReason}</label>
      <textarea ref={reasonInput} id="decline-class-reason" name="reason" rows={3} maxLength={500}
        required autoFocus disabled={busy} value={reason} aria-invalid={invalid || undefined}
        aria-describedby={invalid ? 'decline-reason-error' : 'decline-reason-help'}
        onChange={event => { setReason(event.target.value); setInvalid(false); }} />
      <p id="decline-reason-help" className="ops-muted">{t.declineReasonHelp}</p>
      {invalid && <p id="decline-reason-error" className="ops-field-error">{t.declineReasonRequired}</p>}
      {(error || failed) && <p className="ops-refresh-error" role="alert">{error || t.declineFailed}</p>}
      <div className="ops-toolbar">
        <button type="button" disabled={busy} onClick={onClose}>{t.keepClass}</button>
        <button type="submit" className="primary" disabled={busy}>{busy ? t.decliningClass : t.declineClass}</button>
      </div>
    </form>
  </dialog>;
}
