import { useEffect, useRef, useState, type FormEvent, type MouseEvent } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router';
import { CircleCheck, Eye, EyeOff, LockKeyhole } from 'lucide-react';
import { staffLeave, staffReturn, useAuth, useAuthCopy, type OwnPasswordDone } from './AuthProvider';
import { PasswordFields } from './PasswordFields';
import {
  OwnPasswordChangeError, clearsOwnProblem, ownPasswordAfterFailure, ownPasswordFailure, ownPasswordProblem, ownPasswordProblemField, ownPasswordSavePlan,
  type OwnPasswordField, type OwnPasswordProblem,
} from './password';
import { OWN_PASSWORD_MEMORY_MS, forgetReloadMarker, readReloadMarker, readUnconfirmed, rememberUnconfirmed, type ReloadMarker } from './own-password-memory';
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
 * Review of 31f699e: the unconfirmed form lives at most 55 minutes and goes at sign-out or with another person's session
 * (own-password-memory.ts); while saving, every link that leaves the page is held too (heldWhileSaving), and a result
 * that arrives after the page was left anyway (the browser's Back) is kept by the provider and shown by the next page,
 * which waits ("Saving…") instead of starting a second change; after a reload a forced change that went through opens
 * on its success panel, and a wrong card adds a line to type the same passwords again; "the earlier try" line is named
 * by the success heading (aria-describedby) and shows only when the new password saved is not the one typed last;
 * before migration 20260930050000 the page is not offered.
 * Relief's 09:18 review: every sign-in with the new password runs on a throwaway client (password.ts), so a late answer
 * never signs anyone in again; the unconfirmed form lives at most 55 minutes, under the server's hour; when the earlier
 * new password works but that change can no longer be completed, the page forgets the form and says to type that
 * password in the first box (earlierIsCurrent, under that box, kept until the next Save); a forced change on its way
 * keeps the shell's forced step (staffPasswordStep); the brand keeps the page's state, and Cancel leaves a click with
 * Ctrl/⌘, Shift or Alt to the browser (a new tab or window).
 * Review of 3c59802: a handover still on its way never lands after a sign-out or another person's sign-in (its token
 * check is cancelled); a Save whose person is no longer the one signed in (another tab) stops with "sign-in ended" and
 * sends nothing more; the catch below keeps nothing for anyone but the person signed in now, and the same form kept
 * again keeps its first 55 minutes (own-password-memory.ts); every probe client is disposed.
 */
type Done = { othersSignedOut: boolean; earlier: boolean };
/** A confirmed change the provider kept (pure): shown when it is this person's and younger than 55 minutes, in the mode it
 * was saved in (a forced change keeps the forced wording and the card tips on a page opened after the flag cleared). */
export function keptOwnPasswordDone(kept: OwnPasswordDone | null | undefined, userId: string, now = Date.now()): { forced: boolean; done: Done } | null {
  if (!kept || !userId || kept.userId !== userId || !(now - kept.at < OWN_PASSWORD_MEMORY_MS)) return null;
  return { forced: kept.forced, done: { othersSignedOut: kept.othersSignedOut, earlier: kept.earlier } };
}
/**
 * What the page opens with (pure). A reload marker of this person, with no form in memory, means the page was reloaded
 * after "not confirmed". If that change was the forced one and the flag already reads false, it went through and was
 * recorded: the page opens on the forced success panel (with "the earlier try"), and the marker goes. If the page is
 * still forced, a "wrong card" answer may mean the change reached Auth but was not recorded: `reloadHint` adds a line
 * to type the same passwords as before the reload (the server's resend then completes that change).
 */
export function staffPasswordStart(flagged: boolean, userId: string, marker: ReloadMarker | null, formInMemory: boolean):
  { forced: boolean; done: Done | null; reloadHint: boolean; clearMarker: boolean } {
  const reloaded = !!userId && marker?.userId === userId && !formInMemory;
  if (reloaded && marker?.forced === true && !flagged) return { forced: true, done: { othersSignedOut: false, earlier: true }, reloadHint: false, clearMarker: true };
  return { forced: flagged, done: null, reloadHint: reloaded && flagged, clearMarker: false };
}
/** A click the page handles itself: the main button with no Ctrl/⌘, Shift or Alt. Any other click on a link is the
 * browser's (a new tab or window), which does not leave this page, so it is never prevented (Relief's 09:18 P3 #8). */
export function isPlainClick(event: { button: number; metaKey: boolean; ctrlKey: boolean; shiftKey: boolean; altKey: boolean }): boolean {
  return event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey;
}
/** The message for a problem on this page. The card wording in forced mode: the only current password such a person
 * has is the one on the card. The page has two new-password boxes besides the current one, so a mismatch names them.
 * `reloadHint` (a forced page opened after a reload that followed "not confirmed"): "does not match the card" gets one
 * more line, since the card may no longer work because that change reached Auth (staffPasswordStart). */
export function ownPasswordText(t: ReturnType<typeof useAuthCopy>, problem: OwnPasswordProblem, forced: boolean, reloadHint = false): string {
  if (problem === 'mismatch') return t.staffMismatch;
  if (forced && problem === 'currentEmpty') return t.cardEmpty;
  if (forced && problem === 'currentWrong') return reloadHint ? `${t.cardWrong} ${t.reloadRetry}` : t.cardWrong;
  if (forced && problem === 'samePassword') return t.cardSame;
  if (forced && problem === 'tooManyTries') return t.cardTooManyTries;
  return t[problem];
}

export function StaffPasswordPage() {
  const auth = useAuth(); const t = useAuthCopy(); const navigate = useNavigate(); const location = useLocation();
  const userId = auth.session?.user.id ?? '';
  const [start] = useState(() => staffPasswordStart(!!auth.profile?.must_change_password, userId, readReloadMarker(), readUnconfirmed()?.userId === userId));
  // The mode is fixed when the page opens; only a confirmed change sets it (to the mode that change was saved in).
  const [forced, setForced] = useState(start.forced);
  const home = staffReturn(location.state, auth.roles);
  const [current, setCurrent] = useState(''); const [password, setPassword] = useState(''); const [confirm, setConfirm] = useState('');
  const [show, setShow] = useState(false); const [showCurrent, setShowCurrent] = useState(false); const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState<{ problem: OwnPasswordProblem; attempt: number } | null>(null);
  const [done, setDone] = useState<Done | null>(start.done);
  const attempts = useRef(0);
  // The busy guard: Save stays focusable while saving (aria-disabled), so a second press must do nothing. A change of
  // this person that a page left while saving started is still on its way too: this page waits for it.
  const saving = useRef(false);
  const waiting = busy || auth.passwordSaving === true;
  const currentInput = useRef<HTMLInputElement>(null); const passwordInput = useRef<HTMLInputElement>(null); const confirmInput = useRef<HTMLInputElement>(null);
  const saveButton = useRef<HTMLButtonElement>(null); const title = useRef<HTMLHeadingElement>(null); const doneHeading = useRef<HTMLHeadingElement>(null);
  useEffect(() => { title.current?.focus(); }, []);
  useEffect(() => { if (start.clearMarker) forgetReloadMarker(); }, [start]);
  // A confirmed change of this person, saved on this page or on one that was left while saving: shown here, once.
  const kept = auth.ownPasswordDone;
  useEffect(() => {
    if (!kept || kept.userId !== userId) return;
    auth.ownPasswordDoneSeen?.(kept);
    const shown = keptOwnPasswordDone(kept, userId);
    if (!shown) return;
    setForced(shown.forced); setDone(shown.done);
    setCurrent(''); setPassword(''); setConfirm(''); setShow(false); setShowCurrent(false); setFailure(null);
  }, [kept, userId]); // auth.ownPasswordDoneSeen is stable (useCallback)
  useEffect(() => {
    if (!failure || busy) return;
    const field = ownPasswordProblemField[failure.problem];
    if (field === 'form') { if (!saveButton.current?.form?.contains(document.activeElement)) saveButton.current?.focus(); return; }
    const input = field === 'current' ? currentInput.current : field === 'password' ? passwordInput.current : confirmInput.current;
    input?.focus();
    if (['currentWrong', 'pwned', 'weak', 'samePassword', 'earlierIsCurrent'].includes(failure.problem)) input?.select();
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
    event.preventDefault(); if (saving.current || auth.passwordSaving === true) return;
    const problem = ownPasswordProblem(current, password, confirm);
    if (problem) { fail(problem); return; }
    const plan = ownPasswordSavePlan(readUnconfirmed(), readReloadMarker()?.userId ?? null, userId, forced);
    saving.current = true; setBusy(true); setFailure(null);
    try {
      // The provider keeps the result until a page shows it (the effect above): this page, or the next one if this one
      // was left while saving. The boxes are emptied there.
      await auth.changeOwnPassword(current, password, plan);
      rememberUnconfirmed(null, forced);
    } catch (error) {
      const refused = await ownPasswordFailure(error);
      const next = ownPasswordAfterFailure(refused, userId, error instanceof OwnPasswordChangeError ? error.form : { current, password });
      rememberUnconfirmed(next.pending, forced);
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
  const cancel = (event: MouseEvent) => { if (!isPlainClick(event)) return; event.preventDefault(); if (!waiting) leave(); };
  const text = (problem: OwnPasswordProblem) => ownPasswordText(t, problem, forced, start.reloadHint);
  const field = failure ? ownPasswordProblemField[failure.problem] : null;
  const message = (at: OwnPasswordField) => failure && field === at ? <p key={failure.attempt} id="own-password-error" role="alert" className="auth-error">{text(failure.problem)}</p> : null;
  const currentDescribedBy = [field === 'current' ? 'own-password-error' : '', forced ? 'current-password-help' : ''].filter(Boolean).join(' ') || undefined;

  // Before migration 20260930050000 (no flag column) change-own-password cannot work: the page is not offered.
  if (auth.passwordChangeAvailable === false) return <Navigate to={home} replace/>;
  return <section className="auth-page staff-password-page"><div className="staff-password-layout">
    <section className="auth-card staff-password-card" aria-labelledby="staff-password-title">
      {done ? <div className="staff-password-done" role="status">
        <CircleCheck size={40} aria-hidden="true"/>
        {/* The heading takes the focus; "the earlier try" is part of its description, so a screen reader says it too. */}
        <h1 id="staff-password-title" ref={doneHeading} tabIndex={-1} aria-describedby={done.earlier ? 'staff-password-earlier' : undefined}>
          {forced ? t.savedForced : done.othersSignedOut ? t.changedOthers : t.changed}
        </h1>
        {done.earlier && <p id="staff-password-earlier">{t.savedEarlier}</p>}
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
            <button ref={saveButton} className="auth-primary" aria-disabled={waiting || undefined}>{waiting ? t.saving : t.saveNewPassword}</button>
            {!forced && <Link className="staff-password-cancel" to={home} onClick={cancel} aria-disabled={waiting || undefined}>{t.cancel}</Link>}
          </div>
          <p className="staff-password-live" aria-live="polite">{waiting ? t.saving : ''}</p>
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
