/**
 * Owner #10775 / #11777: inside the pupil's row, the admin types the parent's email (and, if they like, name, phone and
 * LINE ID), ticks the consent line and presses one button. The reply is the parent's sign-in card, shown in the same row:
 * print it, or copy a ready message for LINE (Q4 b). A parent the school already has is linked with no new password.
 * The card lives in this component's state only; "Done" forgets it.
 */
import { useEffect, useId, useRef, useState, type FormEvent } from 'react';
import { Check, Copy, Printer, X } from 'lucide-react';
import { WizardButton } from '@algorithmics/ui';
import { EMPTY_LINK_FORM, isLinkParentReply, lineMessage, linkParentBody, linkParentProblem, type LinkParentForm, type LinkParentReply } from './parentLink';
import { parentLinkEn, parentLinkTh } from './parent-link.i18n';
import '../staffCard.css';

const i = (Icon: typeof Check) => <Icon size={20} strokeWidth={1.75} aria-hidden="true" />;
export type LinkCall = (body: ReturnType<typeof linkParentBody>) => Promise<unknown>;

export function LinkParentPanel({ studentId, child, locale, call, onLinked, onClose, signInUrl }: {
  studentId: string; child: string; locale: 'en' | 'th'; call: LinkCall;
  onLinked: (answer: LinkParentReply) => void; onClose: () => void; signInUrl: string;
}) {
  const t = locale === 'en' ? parentLinkEn : parentLinkTh, id = useId();
  const [form, setForm] = useState<LinkParentForm>(EMPTY_LINK_FORM);
  const typedName = useRef('');
  const [problem, setProblem] = useState<ReturnType<typeof linkParentProblem>>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [reply, setReply] = useState<LinkParentReply | null>(null);
  const [copied, setCopied] = useState<'ok' | 'failed' | null>(null);
  // One request id per form: a retry after a lost reply reuses it, so the server never makes a second account.
  const requestId = useRef(crypto.randomUUID());
  const emailInput = useRef<HTMLInputElement>(null), heading = useRef<HTMLHeadingElement>(null), result = useRef<HTMLHeadingElement>(null);
  const section = useRef<HTMLElement>(null);
  useEffect(() => { emailInput.current?.focus(); }, []);
  useEffect(() => { if (reply) result.current?.focus(); }, [reply]);
  const set = (key: keyof LinkParentForm) => (event: { currentTarget: HTMLInputElement }) => {
    if (key === 'name') typedName.current = event.currentTarget.value;
    const value = key === 'consent' ? event.currentTarget.checked : event.currentTarget.value;
    setForm(old => ({ ...old, [key]: value }));
    if (problem) setProblem(null);
    // A changed email is a different parent: the next press is a new request.
    if (key === 'email') requestId.current = crypto.randomUUID();
  };
  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (busy) return;
    const wrong = linkParentProblem(form);
    setProblem(wrong); setError('');
    if (wrong) { document.getElementById(`${id}-${wrong}`)?.focus(); return; }
    setBusy(true);
    try {
      const answer = await call(linkParentBody(requestId.current, studentId, form));
      if (!isLinkParentReply(answer)) throw Object.assign(new Error('reply'), { code: 'other' });
      const enteredName = typedName.current || form.name;
      const named = { ...answer, display_name: enteredName.trim() || answer.display_name };
      setReply(named); onLinked(named);
    } catch (failure) {
      const code = String((failure as { code?: unknown } | null)?.code ?? 'other');
      setError((t.errors as Record<string, string>)[code] ?? t.errors.other);
    } finally { setBusy(false); }
  };
  const print = () => {
    const node = section.current; if (!node) return;
    node.setAttribute('data-print', '');
    const done = () => { node.removeAttribute('data-print'); window.removeEventListener('afterprint', done); };
    window.addEventListener('afterprint', done);
    window.print();
  };
  const copy = async () => {
    if (!reply?.card) return;
    try { await navigator.clipboard.writeText(lineMessage(reply.card, child, signInUrl, locale)); setCopied('ok'); }
    catch { setCopied('failed'); }
  };
  const close = () => { setReply(null); onClose(); };
  const describedBy = (field: string, help?: string) => [help, problem === field ? `${id}-problem` : null].filter(Boolean).join(' ') || undefined;

  if (reply) {
    const done = reply.card ? t.doneNew(child) : reply.already_linked ? t.doneAgain(child) : t.doneExisting(child);
    return <section ref={section} className="ops-cards staff-card admin-parent-link" aria-labelledby={`${id}-done`} data-state="done">
      <h4 id={`${id}-done`} ref={result} tabIndex={-1}><span className="admin-parent-link-ok">{i(Check)}</span>{done}</h4>
      {reply.card && <>
        <p>{t.cardHelp}</p>
        <div><article><strong>{t.cardEmail}</strong><span>{reply.card.email}</span><strong>{t.cardPassword}</strong><code>{reply.card.temporary_password}</code></article></div>
        <p className="staff-card-actions">
          <WizardButton variant="outline" icon={i(Copy)} onClick={() => void copy()}>{t.copy}</WizardButton>
          <WizardButton variant="outline" icon={i(Printer)} onClick={print}>{t.print}</WizardButton>
        </p>
        {copied && <p role="status" className={copied === 'failed' ? 'ops-flag' : 'ops-muted'}>{copied === 'ok' ? t.copied : t.copyFailed}</p>}
      </>}
      <p className="staff-card-actions"><WizardButton variant="quiet" icon={i(X)} onClick={close}>{reply.card ? t.clear : t.cancel}</WizardButton></p>
    </section>;
  }

  return <form className="admin-parent-link admin-class-panel-box" aria-labelledby={`${id}-title`} noValidate onSubmit={event => void submit(event)}
    onKeyDown={event => { if (event.key === 'Escape' && !busy) { event.preventDefault(); event.stopPropagation(); onClose(); } }}>
    <h4 id={`${id}-title`} ref={heading} tabIndex={-1}>{t.title(child)}</h4>
    <p className="ops-muted">{t.intro}</p>
    <label className="ops-field">{t.email}
      <input id={`${id}-email`} ref={emailInput} type="email" inputMode="email" maxLength={254} autoComplete="off" required value={form.email} onChange={set('email')}
        aria-invalid={problem === 'email' || undefined} aria-describedby={describedBy('email')} /></label>
    <div className="admin-parent-link-contact">
      <label className="ops-field">{t.name}<input maxLength={100} autoComplete="off" value={form.name} onChange={set('name')} /></label>
      <label className="ops-field">{t.phone}<input id={`${id}-phone`} type="tel" inputMode="tel" maxLength={30} autoComplete="off" value={form.phone} onChange={set('phone')}
        aria-invalid={problem === 'phone' || undefined} aria-describedby={describedBy('phone', `${id}-phone-help`)} />
        <small id={`${id}-phone-help`} className="ops-muted">{t.phoneHelp}</small></label>
      <label className="ops-field">{t.line}<input id={`${id}-line`} maxLength={50} autoComplete="off" spellCheck={false} value={form.line_id} onChange={set('line_id')}
        aria-invalid={problem === 'line' || undefined} aria-describedby={describedBy('line')} /></label>
    </div>
    <p className="ops-muted admin-parent-link-note">{t.contactHelp}</p>
    <label className="ops-check admin-parent-link-consent"><input id={`${id}-consent`} type="checkbox" checked={form.consent} onChange={set('consent')}
      aria-invalid={problem === 'consent' || undefined} aria-describedby={describedBy('consent')} />{t.consent}</label>
    {problem && <p id={`${id}-problem`} role="alert" className="ops-flag">{t.problems[problem]}</p>}
    {error && <p role="alert" className="ops-flag">{error}</p>}
    <p className="admin-parent-link-actions">
      <button type="submit" className="admin-classes-primary" aria-disabled={busy || undefined}>{busy ? t.busy : t.submit}</button>
      <button type="button" disabled={busy} onClick={onClose}>{t.cancel}</button>
    </p>
  </form>;
}
