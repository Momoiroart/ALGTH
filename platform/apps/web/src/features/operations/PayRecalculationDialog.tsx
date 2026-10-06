import { useEffect, useRef, useState } from 'react';
import { payCorrectionEn, type PayCorrectionCopy } from '../../i18n/payCorrection.en';
import { payCorrectionTh } from '../../i18n/payCorrection.th';
import { opsEn } from '../../i18n/ops.en';
import { opsTh } from '../../i18n/ops.th';
import { formatBangkok, bahtFormatter } from './domain';
import { rpc, type ActionOptions } from './useOps';
import { correctionError, parsePayPreview, validCorrectionReason, type PayPreview, type PaySnapshot } from './payCorrectionModel';
import './calendar.css';
import './pay-correction.css';

type Run = (fn: () => PromiseLike<{ error: { code?: string } | null }>, success?: string, options?: ActionOptions) => Promise<boolean>;

export function PayComparison({ before, after, locale, copy }: { before: PaySnapshot; after: PaySnapshot; locale: 'en' | 'th'; copy: PayCorrectionCopy }) {
  const reasons = (locale === 'en' ? opsEn : opsTh).reasons;
  const money = bahtFormatter(locale);
  return <div className="pay-correction-comparison">{[[copy.before, before], [copy.after, after]].map(([label, raw]) => {
    const pay = raw as PaySnapshot;
    return <section key={label as string}><h3>{label as string}</h3><strong>{money.format(pay.payable ? Number(pay.amount) : 0)}</strong>
      <p>{pay.payable ? copy.payable : copy.notPayable}</p>
      {!!pay.detail?.reasons?.length && <ul>{pay.detail.reasons.map((reason, index) => <li key={`${reason}-${index}`}>{reasons[reason] ?? reason}</li>)}</ul>}
    </section>;
  })}</div>;
}

/** The server produces and verifies both calculations; the browser never computes a pay rate. */
export function PayRecalculationDialog({ logId, context, locale, run, onClose }: {
  logId: string; context: string; locale: 'en' | 'th'; run: Run; onClose: () => void;
}) {
  const copy = locale === 'en' ? payCorrectionEn : payCorrectionTh;
  const dialog = useRef<HTMLDialogElement>(null);
  const title = useRef<HTMLHeadingElement>(null);
  const returnFocus = useRef<HTMLElement | null>(null);
  const reasonInput = useRef<HTMLTextAreaElement>(null);
  const errorRegion = useRef<HTMLParagraphElement>(null);
  const locked = useRef(false);
  const [preview, setPreview] = useState<PayPreview | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [reason, setReason] = useState('');
  const [invalid, setInvalid] = useState(false);
  const [error, setError] = useState('');
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    const node = dialog.current;
    if (!node || node.open) return;
    // Capture before showModal moves focus. Strict Mode's second effect keeps the same trigger.
    returnFocus.current = document.activeElement as HTMLElement | null;
    node.showModal();
    title.current?.focus();
  }, []);
  useEffect(() => {
    if (!error || busy) return;
    const frame = requestAnimationFrame(() => errorRegion.current?.focus());
    return () => cancelAnimationFrame(frame);
  }, [error, busy]);
  useEffect(() => {
    let active = true;
    setLoading(true); setPreview(null); setError('');
    void (async () => {
      try {
        const result = await rpc('preview_teaching_pay', { p_log: logId });
        if (result.error) throw result.error;
        const next = parsePayPreview(result.data, logId);
        if (!next) throw new Error('invalid-preview');
        if (active) setPreview(next);
      } catch (failure) { if (active) setError(correctionError(failure, copy)); }
      finally { if (active) setLoading(false); }
    })();
    return () => { active = false; };
  }, [logId, attempt, copy]);

  return <dialog ref={dialog} className="calendar-dialog pay-correction" aria-labelledby="pay-correction-title"
    aria-describedby="pay-correction-help" onClose={() => {
      if (returnFocus.current?.isConnected) returnFocus.current.focus();
      onClose();
    }} onCancel={event => { if (locked.current) event.preventDefault(); }}>
    <h2 ref={title} id="pay-correction-title" tabIndex={-1}>{copy.title}</h2><p>{context}</p>
    <p id="pay-correction-help" className="ops-muted">{copy.help}</p>
    {loading && <p role="status">{copy.loading}</p>}
    {error && <p ref={errorRegion} tabIndex={-1} role="alert" className="ops-field-error">{error}</p>}
    {preview && <>
      {preview.context.reviewed_at && <p className="ops-muted">{copy.approvedAt}: {formatBangkok(preview.context.reviewed_at, locale)}</p>}
      <PayComparison before={preview.before} after={preview.after} locale={locale} copy={copy} />
      {preview.after.detail?.mixed_pay_mode === 'highest' && <p className="ops-muted">{(locale === 'en' ? opsEn : opsTh).mixedRecalculate}</p>}
      {!preview.changed && <p role="status">{copy.noChange}</p>}
    </>}
    {preview?.changed && <form noValidate onSubmit={async event => {
      event.preventDefault();
      if (locked.current) return;
      if (!validCorrectionReason(reason)) { setInvalid(true); reasonInput.current?.focus(); return; }
      locked.current = true; setBusy(true); setInvalid(false); setError('');
      let failure: unknown;
      try {
        const saved = await run(async () => {
          try {
            const result = await rpc('recalculate_teaching_pay', { p_log: logId, p_reason: reason.trim(), p_expected: preview });
            failure = result.error; return result;
          } catch (caught) { failure = caught; throw caught; }
        }, copy.saved, { showFailureMessage: false, reloadOnFailure: true });
        if (saved) dialog.current?.close();
        else { setPreview(null); setError(correctionError(failure, copy, true)); }
      } catch (caught) { setPreview(null); setError(correctionError(caught, copy, true)); }
      finally { locked.current = false; setBusy(false); }
    }}>
      <label htmlFor="pay-correction-reason">{copy.reason}</label>
      <textarea ref={reasonInput} id="pay-correction-reason" required maxLength={500} rows={3} value={reason} disabled={busy}
        aria-invalid={invalid || undefined} aria-describedby={invalid ? 'pay-correction-invalid' : 'pay-correction-reason-help'}
        onChange={event => { setReason(event.target.value); setInvalid(false); }} />
      <p id="pay-correction-reason-help" className="ops-muted">{copy.reasonHelp}</p>
      {invalid && <p id="pay-correction-invalid" role="alert" className="ops-field-error">{copy.invalidReason}</p>}
      <div className="ops-toolbar"><button type="button" disabled={busy} onClick={() => { if (!locked.current) dialog.current?.close(); }}>{copy.cancel}</button>
        <button type="submit" disabled={busy} aria-busy={busy}>{busy ? copy.saving : copy.confirm}</button></div>
    </form>}
    {!preview?.changed && <div className="ops-toolbar"><button type="button" disabled={busy} onClick={() => { if (!locked.current) dialog.current?.close(); }}>{copy.close}</button>
      {!loading && !preview && error !== copy.closed && error !== copy.denied && <button type="button" disabled={busy} onClick={() => setAttempt(value => value + 1)}>{copy.retry}</button>}</div>}
  </dialog>;
}
