import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Navigate } from 'react-router';
import { useAuth, useAuthCopy } from './AuthProvider';
import {
  MIN_PASSWORD_LENGTH, clearsProblem, firstPasswordProblem, passwordFailure, passwordProblemField, passwordStrength, strengthMeterValue,
  type PasswordField, type PasswordProblem,
} from './password';
import './auth.css';

// UI/UX Pro Max forms rules: the message sits directly under the field it is about (error-placement), says
// what is wrong and what to do (error-clarity, error-recovery), is announced (role="alert", aria-live-errors),
// and focus moves to that field, or back to Save for "not confirmed" (focus-management). A message goes away
// as soon as the box it is about is edited, so it never contradicts the meter. The form uses these localized
// messages instead of the browser's own bubbles.
export function FirstPasswordPage() {
  const auth = useAuth(); const t = useAuthCopy(); const [password, setPassword] = useState(''); const [confirm, setConfirm] = useState(''); const [show, setShow] = useState(false); const [busy, setBusy] = useState(false);
  // Each failed attempt is a new object with its own number. The focus effect runs once per attempt, and the
  // message is keyed by the number, so the same message after a second Save is a new alert and is read again.
  const [failure, setFailure] = useState<{ problem: PasswordProblem; attempt: number } | null>(null);
  const attempts = useRef(0);
  const passwordInput = useRef<HTMLInputElement>(null); const confirmInput = useRef<HTMLInputElement>(null); const saveButton = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!failure || busy) return;
    const field = passwordProblemField[failure.problem];
    if (field === 'form') {
      // Save is disabled while busy, which drops its focus. Bring focus back next to the message, unless the
      // person is still in a box (Enter pressed there).
      if (!saveButton.current?.form?.contains(document.activeElement)) saveButton.current?.focus();
      return;
    }
    const input = field === 'password' ? passwordInput.current : confirmInput.current;
    input?.focus();
    // After a leaked or weak password the text is selected, so the next one replaces it.
    if (failure.problem === 'pwned' || failure.problem === 'weak') input?.select();
  }, [failure, busy]);
  if (auth.status === 'ready' && auth.student && !auth.student.must_change_password) return <Navigate to="/onboarding" replace/>;
  const fail = (problem: PasswordProblem) => {
    attempts.current += 1; setFailure({ problem, attempt: attempts.current });
    // The second box holds a copy of a refused password, so empty it: the next Save then checks the new one.
    if (passwordProblemField[problem] === 'password') setConfirm('');
  };
  const edited = (box: 'password' | 'confirm', value: string) => {
    if (box === 'password') setPassword(value); else setConfirm(value);
    setFailure(old => old && clearsProblem(box, old.problem) ? null : old);
  };
  const submit = async (event: FormEvent) => {
    event.preventDefault(); if (busy) return;
    const problem = firstPasswordProblem(password, confirm);
    if (problem) { fail(problem); return; }
    setBusy(true); setFailure(null);
    try { await auth.changeFirstPassword(password); } catch (error) { fail(await passwordFailure(error)); } finally { setBusy(false); }
  };
  const field = failure ? passwordProblemField[failure.problem] : null;
  const message = (at: PasswordField) => failure && field === at ? <p key={failure.attempt} id="first-password-error" role="alert" className="auth-error">{t[failure.problem]}</p> : null;
  const strength = passwordStrength(password);
  const strengthWord = strength === 'empty' ? '' : t.strength[strength];
  return <section className="auth-page"><section className="auth-card"><h1>{t.firstTitle}</h1><p>{t.firstBody}</p><form noValidate onSubmit={submit}>
    <label htmlFor="new-password">{t.newPassword}</label>
    <input ref={passwordInput} id="new-password" autoComplete="new-password" type={show ? 'text' : 'password'} value={password} onChange={event => edited('password', event.target.value)} required minLength={MIN_PASSWORD_LENGTH} aria-invalid={field === 'password' || undefined} aria-describedby={field === 'password' ? 'first-password-error password-help' : 'password-help'}/>
    {message('password')}
    <small id="password-help">{t.passwordHint}</small>
    {/* By length only: red below the minimum, amber when long enough, green when nice and long, red again when
        too long for the system. The word is also the meter's value text, so it is not read as a percentage. */}
    <meter min={0} max={3} low={2} high={2.5} optimum={3} value={strengthMeterValue[strength]} aria-label={t.strengthLabel} aria-valuetext={strengthWord || undefined}/>
    <small className="auth-strength" aria-live="polite">{strengthWord}</small>
    <label htmlFor="confirm-password">{t.confirm}</label>
    <input ref={confirmInput} id="confirm-password" autoComplete="new-password" type={show ? 'text' : 'password'} value={confirm} onChange={event => edited('confirm', event.target.value)} required aria-invalid={field === 'confirm' || undefined} aria-describedby={field === 'confirm' ? 'first-password-error' : undefined}/>
    {message('confirm')}
    <button type="button" aria-pressed={show} onClick={() => setShow(value => !value)}>{show ? t.hide : t.show}</button>
    {message('form')}
    <button ref={saveButton} className="auth-primary" disabled={busy}>{busy ? t.saving : t.savePassword}</button>
  </form></section></section>;
}
