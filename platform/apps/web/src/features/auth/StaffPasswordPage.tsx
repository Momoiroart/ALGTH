import { useEffect, useRef, useState, type FormEvent, type MouseEvent } from 'react';
import { Link, useLocation, useNavigate } from 'react-router';
import { CircleCheck, Eye, EyeOff, LockKeyhole } from 'lucide-react';
import { staffLeave, staffReturn, useAuth, useAuthCopy } from './AuthProvider';
import { PasswordFields } from './PasswordFields';
import {
  OwnPasswordChangeError, clearsOwnProblem, ownPasswordAfterFailure, ownPasswordFailure, ownPasswordProblem, ownPasswordProblemField, ownPasswordSavePlan,
  type OwnPasswordField, type OwnPasswordProblem, type PendingOwnChange,
} from './password';
import './auth.css';

/**
 * C4 (K20): a teacher or admin changes the own password on /account/password.
 * - Forced: the account still has the card password (profiles.must_change_password). RoleGate sends every page here;
 *   the first box is "Password on the card" (with the hint that it is the password used to sign in, which stays true
 *   if a change went through but was not recorded), there is no Cancel (Sign out stays in the top bar), and the
 *   navigation is hidden until the new password is saved.
 * - Voluntary: "Change my password" in the top bar, which passes {from: <path>}; Cancel and Back return there (so a
 *   teacher+admin who came from teaching goes back to teaching), else to the staff home.
 * The mode is fixed when the page opens, so the success panel keeps its wording after the flag clears.
 * UI/UX Pro Max forms rules, as on the pupil's first password: the heading takes the focus when the page opens (a
 * screen reader hears the new page; the phone keyboard does not cover the explanation), every message under its own
 * box (role="alert", aria-invalid), focus to that box (the text selected when it has to be replaced), focus back to
 * Save for a form-level message, "Saving…" on Save while busy, success confirmed in a role="status" panel
 * whose heading takes the focus; labels always visible; autocomplete tokens and a hidden username for password
 * managers; noValidate, so the page's own th/en texts show instead of the browser's bubbles; each password box row has
 * its own show button (error-recovery: "not confirmed" tells the person to press Save again unchanged, and that second
 * Save first checks whether the change already went through). Layout: one column on a phone; from 1024 px the card
 * (at most 520 px) sits beside a short tips column, all in one scroll.
 * Relief's 08:05 review: while saving, Save, Cancel and Sign out are aria-disabled (they keep the focus; a second press
 * does nothing) and a polite live region says "Saving…" (P3 #9, #10); a refusal that no second Save changes has its
 * own form-level text and reloads the account (P3 #7); an unconfirmed change is tested first on the next Save, even
 * with edited boxes or after leaving the page, and after a reload the forced change reads the flag back first (P3
 * #8); Cancel, Back and Continue go back one step or replace the page, so the browser's Back never reopens the form
 * (P3 #11).
 */
/** The unconfirmed change, in memory only: it outlives leaving the page (the SPA keeps this module), not a reload. */
let unconfirmedChange: PendingOwnChange | null = null;
/** After a reload only this survives: the person's ID for up to an hour (the server keeps a lost change open that
 * long), never a password. */
const RELOAD_MARKER = 'c4.staffPasswordUnconfirmed';
function readReloadMarker(): string | null {
  try {
    const stored = JSON.parse(window.sessionStorage.getItem(RELOAD_MARKER) ?? 'null') as { userId?: unknown; at?: unknown } | null;
    return typeof stored?.userId === 'string' && typeof stored.at === 'number' && Date.now() - stored.at < 3600_000 ? stored.userId : null;
  } catch { return null; }
}
function rememberUnconfirmed(pending: PendingOwnChange | null) {
  unconfirmedChange = pending;
  try {
    if (pending) window.sessionStorage.setItem(RELOAD_MARKER, JSON.stringify({ userId: pending.userId, at: Date.now() }));
    else window.sessionStorage.removeItem(RELOAD_MARKER);
  } catch { /* no storage: the in-memory copy still works until a reload */ }
}
/** The message for a problem on this page. The card wording in forced mode: the only current password such a person
 * has is the one on the card. The page has two new-password boxes besides the current one, so a mismatch names them. */
export function ownPasswordText(t: ReturnType<typeof useAuthCopy>, problem: OwnPasswordProblem, forced: boolean): string {
  if (problem === 'mismatch') return t.staffMismatch;
  if (forced && problem === 'currentEmpty') return t.cardEmpty;
  if (forced && problem === 'currentWrong') return t.cardWrong;
  if (forced && problem === 'samePassword') return t.cardSame;
  if (forced && problem === 'tooManyTries') return t.cardTooManyTries;
  return t[problem];
}

export function StaffPasswordPage() {
  const auth = useAuth(); const t = useAuthCopy(); const navigate = useNavigate(); const location = useLocation();
  const [forced] = useState(() => !!auth.profile?.must_change_password);
  const home = staffReturn(location.state, auth.roles);
  const [current, setCurrent] = useState(''); const [password, setPassword] = useState(''); const [confirm, setConfirm] = useState('');
  const [show, setShow] = useState(false); const [showCurrent, setShowCurrent] = useState(false); const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState<{ problem: OwnPasswordProblem; attempt: number } | null>(null);
  const [done, setDone] = useState<{ othersSignedOut: boolean; earlier: boolean } | null>(null);
  const attempts = useRef(0);
  // The busy guard: Save stays focusable while saving (aria-disabled), so a second press must do nothing.
  const saving = useRef(false);
  const currentInput = useRef<HTMLInputElement>(null); const passwordInput = useRef<HTMLInputElement>(null); const confirmInput = useRef<HTMLInputElement>(null);
  const saveButton = useRef<HTMLButtonElement>(null); const title = useRef<HTMLHeadingElement>(null); const doneHeading = useRef<HTMLHeadingElement>(null);
  useEffect(() => { title.current?.focus(); }, []);
  useEffect(() => {
    if (!failure || busy) return;
    const field = ownPasswordProblemField[failure.problem];
    if (field === 'form') { if (!saveButton.current?.form?.contains(document.activeElement)) saveButton.current?.focus(); return; }
    const input = field === 'current' ? currentInput.current : field === 'password' ? passwordInput.current : confirmInput.current;
    input?.focus();
    if (['currentWrong', 'pwned', 'weak', 'samePassword'].includes(failure.problem)) input?.select();
  }, [failure, busy]);
  useEffect(() => { if (done) doneHeading.current?.focus(); }, [done]);

  const fail = (problem: OwnPasswordProblem) => {
    attempts.current += 1; setFailure({ problem, attempt: attempts.current });
    // The second box holds a copy of a refused new password, so it is emptied: the next Save checks the new one.
    if (ownPasswordProblemField[problem] === 'password') setConfirm('');
  };
  const edited = (box: 'current' | 'password' | 'confirm', value: string) => {
    if (box === 'current') setCurrent(value); else if (box === 'password') setPassword(value); else setConfirm(value);
    setFailure(old => old && clearsOwnProblem(box, old.problem) ? null : old);
  };
  const submit = async (event: FormEvent) => {
    event.preventDefault(); if (saving.current) return;
    const problem = ownPasswordProblem(current, password, confirm);
    if (problem) { fail(problem); return; }
    const userId = auth.session?.user.id ?? '';
    const plan = ownPasswordSavePlan(unconfirmedChange, readReloadMarker(), userId, forced);
    saving.current = true; setBusy(true); setFailure(null);
    try {
      const result = await auth.changeOwnPassword(current, password, plan);
      rememberUnconfirmed(null);
      setCurrent(''); setPassword(''); setConfirm(''); setShow(false); setShowCurrent(false); setDone(result);
    } catch (error) {
      const refused = await ownPasswordFailure(error);
      const next = ownPasswordAfterFailure(refused, userId, error instanceof OwnPasswordChangeError ? error.form : { current, password });
      rememberUnconfirmed(next.pending);
      // Paused, no longer staff, or an admin's new card on its way: the reload shows what the account may do now.
      if (next.refresh) void auth.refresh().catch(() => {});
      fail(refused);
    } finally { saving.current = false; setBusy(false); }
  };
  // Cancel, Back and Continue: one step back after the top-bar link, else replace the page (see staffLeave).
  const leave = () => {
    const way = staffLeave(location.state, location.key, auth.roles);
    if ('back' in way) void navigate(-1); else void navigate(way.to, { replace: true });
  };
  const cancel = (event: MouseEvent) => { event.preventDefault(); if (!busy) leave(); };
  const text = (problem: OwnPasswordProblem) => ownPasswordText(t, problem, forced);
  const field = failure ? ownPasswordProblemField[failure.problem] : null;
  const message = (at: OwnPasswordField) => failure && field === at ? <p key={failure.attempt} id="own-password-error" role="alert" className="auth-error">{text(failure.problem)}</p> : null;
  const currentDescribedBy = [field === 'current' ? 'own-password-error' : '', forced ? 'current-password-help' : ''].filter(Boolean).join(' ') || undefined;

  return <section className="auth-page staff-password-page"><div className="staff-password-layout">
    <section className="auth-card staff-password-card" aria-labelledby="staff-password-title">
      {done ? <div className="staff-password-done" role="status">
        <CircleCheck size={40} aria-hidden="true"/>
        <h1 id="staff-password-title" ref={doneHeading} tabIndex={-1}>{forced ? t.savedForced : done.othersSignedOut ? t.changedOthers : t.changed}</h1>
        {done.earlier && <p>{t.savedEarlier}</p>}
        <button type="button" className="auth-primary" onClick={leave}>{forced ? t.continueOn : t.back}</button>
      </div> : <>
        <span className="auth-mark" aria-hidden="true"><LockKeyhole size={30}/></span>
        <h1 id="staff-password-title" ref={title} tabIndex={-1}>{forced ? t.staffForcedTitle : t.changePassword}</h1>
        {forced && <p>{t.staffForcedBody}</p>}
        <form noValidate onSubmit={submit}>
          {/* For password managers: the account this password belongs to. Never shown or sent. */}
          <input hidden readOnly type="email" name="username" autoComplete="username" value={auth.session?.user.email ?? ''}/>
          <label htmlFor="current-password">{forced ? t.cardPassword : t.currentPassword}</label>
          <div className="auth-password">
            <input ref={currentInput} id="current-password" autoComplete="current-password" autoCapitalize="none" autoCorrect="off" spellCheck={false}
              type={showCurrent ? 'text' : 'password'} value={current} onChange={event => edited('current', event.target.value)} required
              aria-invalid={field === 'current' || undefined} aria-describedby={currentDescribedBy}/>
            <button type="button" aria-label={forced ? t.showCard : t.showCurrent} aria-pressed={showCurrent} onClick={() => setShowCurrent(value => !value)}>
              {showCurrent ? <EyeOff size={20} aria-hidden="true"/> : <Eye size={20} aria-hidden="true"/>}
            </button>
          </div>
          {message('current')}
          {forced && <small id="current-password-help">{t.cardHint}</small>}
          <PasswordFields newLabel={t.staffNewPassword} confirmLabel={t.staffConfirm} toggleLabel={t.showNew} password={password} confirm={confirm} show={show}
            errorField={field} errorId="own-password-error" message={message}
            onEdit={edited} onToggleShow={() => setShow(value => !value)} passwordInput={passwordInput} confirmInput={confirmInput}/>
          <small className="staff-password-note">{t.othersNotice}</small>
          {message('form')}
          <div className="staff-password-actions">
            <button ref={saveButton} className="auth-primary" aria-disabled={busy || undefined}>{busy ? t.saving : t.saveNewPassword}</button>
            {!forced && <Link className="staff-password-cancel" to={home} onClick={cancel} aria-disabled={busy || undefined}>{t.cancel}</Link>}
          </div>
          <p className="staff-password-live" aria-live="polite">{busy ? t.saving : ''}</p>
        </form>
      </>}
    </section>
    <aside className="staff-password-tips" aria-labelledby="staff-password-tips-title">
      <h2 id="staff-password-tips-title">{t.tipsTitle}</h2>
      <ul>
        <li>{t.tips.reuse}</li>
        <li>{t.tips.manager}</li>
        {forced && <li>{t.tips.card}</li>}
        <li>{forced ? t.tips.cardLost : t.tips.forgot}</li>
      </ul>
    </aside>
  </div></section>;
}
