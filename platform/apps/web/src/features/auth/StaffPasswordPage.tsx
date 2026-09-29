import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router';
import { CircleCheck, LockKeyhole } from 'lucide-react';
import { staffHome, useAuth, useAuthCopy } from './AuthProvider';
import { PasswordFields } from './PasswordFields';
import { clearsOwnProblem, ownPasswordFailure, ownPasswordProblem, ownPasswordProblemField, type OwnPasswordField, type OwnPasswordProblem } from './password';
import './auth.css';

/**
 * C4 (K20): a teacher or admin changes the own password on /account/password.
 * - Forced: the account still has the card password (profiles.must_change_password). RoleGate sends every page here;
 *   the first box is "Password on the card", there is no Cancel (Sign out stays in the top bar), and the navigation is
 *   hidden until the new password is saved.
 * - Voluntary: "Change my password" in the top bar; Cancel goes back home.
 * The mode is fixed when the page opens, so the success panel keeps its wording after the flag clears.
 * UI/UX Pro Max forms rules, as on the pupil's first password: every message under its own box (role="alert",
 * aria-invalid), focus to that box (the text selected when it has to be replaced), focus back to Save for a form-level
 * message, Save disabled and "Saving…" while busy, success confirmed in a role="status" panel whose heading takes the
 * focus; labels always visible; autocomplete tokens and a hidden username for password managers; noValidate, so the
 * page's own th/en texts show instead of the browser's bubbles. Layout: one column on a phone; from 1024 px the card
 * (at most 520 px) sits beside a short tips column, all in one scroll.
 */
export function StaffPasswordPage() {
  const auth = useAuth(); const t = useAuthCopy(); const navigate = useNavigate();
  const [forced] = useState(() => !!auth.profile?.must_change_password);
  const home = staffHome(auth.roles);
  const [current, setCurrent] = useState(''); const [password, setPassword] = useState(''); const [confirm, setConfirm] = useState('');
  const [show, setShow] = useState(false); const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState<{ problem: OwnPasswordProblem; attempt: number } | null>(null);
  const [done, setDone] = useState<{ othersSignedOut: boolean } | null>(null);
  const attempts = useRef(0);
  const currentInput = useRef<HTMLInputElement>(null); const passwordInput = useRef<HTMLInputElement>(null); const confirmInput = useRef<HTMLInputElement>(null);
  const saveButton = useRef<HTMLButtonElement>(null); const doneHeading = useRef<HTMLHeadingElement>(null);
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
    event.preventDefault(); if (busy) return;
    const problem = ownPasswordProblem(current, password, confirm);
    if (problem) { fail(problem); return; }
    setBusy(true); setFailure(null);
    try {
      const result = await auth.changeOwnPassword(current, password);
      setCurrent(''); setPassword(''); setConfirm(''); setShow(false); setDone(result);
    } catch (error) { fail(await ownPasswordFailure(error)); } finally { setBusy(false); }
  };
  // The card wording in forced mode: the only current password such a person has is the one on the card.
  const text = (problem: OwnPasswordProblem) => forced && problem === 'currentEmpty' ? t.cardEmpty : forced && problem === 'currentWrong' ? t.cardWrong : t[problem];
  const field = failure ? ownPasswordProblemField[failure.problem] : null;
  const message = (at: OwnPasswordField) => failure && field === at ? <p key={failure.attempt} id="own-password-error" role="alert" className="auth-error">{text(failure.problem)}</p> : null;

  return <section className="auth-page staff-password-page"><div className="staff-password-layout">
    <section className="auth-card staff-password-card" aria-labelledby="staff-password-title">
      {done ? <div className="staff-password-done" role="status">
        <CircleCheck size={40} aria-hidden="true"/>
        <h1 id="staff-password-title" ref={doneHeading} tabIndex={-1}>{forced ? t.savedForced : done.othersSignedOut ? t.changedOthers : t.changed}</h1>
        <button type="button" className="auth-primary" onClick={() => navigate(home, { replace: true })}>{forced ? t.continueOn : t.back}</button>
      </div> : <>
        <span className="auth-mark" aria-hidden="true"><LockKeyhole size={30}/></span>
        <h1 id="staff-password-title">{forced ? t.staffForcedTitle : t.changePassword}</h1>
        {forced && <p>{t.staffForcedBody}</p>}
        <form noValidate onSubmit={submit}>
          {/* For password managers: the account this password belongs to. Never shown or sent. */}
          <input hidden readOnly type="email" name="username" autoComplete="username" value={auth.session?.user.email ?? ''}/>
          <label htmlFor="current-password">{forced ? t.cardPassword : t.currentPassword}</label>
          <input ref={currentInput} id="current-password" autoComplete="current-password" autoCapitalize="none" autoCorrect="off" spellCheck={false}
            type={show ? 'text' : 'password'} value={current} onChange={event => edited('current', event.target.value)} required
            aria-invalid={field === 'current' || undefined} aria-describedby={field === 'current' ? 'own-password-error' : undefined}/>
          {message('current')}
          <PasswordFields newLabel={t.staffNewPassword} password={password} confirm={confirm} show={show} errorField={field} errorId="own-password-error" message={message}
            onEdit={edited} onToggleShow={() => setShow(value => !value)} passwordInput={passwordInput} confirmInput={confirmInput}/>
          <small className="staff-password-note">{t.othersNotice}</small>
          {message('form')}
          <div className="staff-password-actions">
            <button ref={saveButton} className="auth-primary" disabled={busy}>{busy ? t.saving : t.saveNewPassword}</button>
            {!forced && <Link className="staff-password-cancel" to={home}>{t.cancel}</Link>}
          </div>
        </form>
      </>}
    </section>
    <aside className="staff-password-tips" aria-labelledby="staff-password-tips-title">
      <h2 id="staff-password-tips-title">{t.tipsTitle}</h2>
      <ul>
        <li>{t.tips.reuse}</li>
        <li>{t.tips.manager}</li>
        {forced && <li>{t.tips.card}</li>}
        <li>{t.tips.forgot}</li>
      </ul>
    </aside>
  </div></section>;
}
