import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Navigate } from 'react-router';
import { useAuth, useAuthCopy } from './AuthProvider';
import { MIN_PASSWORD_LENGTH, firstPasswordProblem, passwordFailure, passwordProblemField, passwordStrength, type PasswordField, type PasswordProblem } from './password';
import './auth.css';

// UI/UX Pro Max forms rules: the message sits under the field it is about (error-placement), says what is
// wrong and what to do (error-clarity), is announced (role="alert"), and focus moves to that field
// (focus-management). The form uses these localized messages instead of the browser's own bubbles.
export function FirstPasswordPage() {
  const auth = useAuth(); const t = useAuthCopy(); const [password, setPassword] = useState(''); const [confirm, setConfirm] = useState(''); const [show, setShow] = useState(false); const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState<{ problem: PasswordProblem } | null>(null);
  const passwordInput = useRef<HTMLInputElement>(null); const confirmInput = useRef<HTMLInputElement>(null);
  // Runs after the message is on screen, once per attempt (a new object each time). After a leaked or weak
  // password the text is selected, so the next one replaces it.
  useEffect(() => {
    if (!failure) return;
    const field = passwordProblemField[failure.problem];
    const input = field === 'password' ? passwordInput.current : field === 'confirm' ? confirmInput.current : null;
    input?.focus();
    if (failure.problem === 'pwned' || failure.problem === 'weak') input?.select();
  }, [failure]);
  if (auth.status === 'ready' && auth.student && !auth.student.must_change_password) return <Navigate to="/onboarding" replace/>;
  const submit = async (event: FormEvent) => {
    event.preventDefault(); if (busy) return;
    const problem = firstPasswordProblem(password, confirm);
    if (problem) { setFailure({ problem }); return; }
    setBusy(true); setFailure(null);
    try { await auth.changeFirstPassword(password); } catch (error) { setFailure({ problem: await passwordFailure(error) }); } finally { setBusy(false); }
  };
  const field = failure ? passwordProblemField[failure.problem] : null;
  const message = (at: PasswordField) => failure && field === at ? <p id="first-password-error" role="alert" className="auth-error">{t[failure.problem]}</p> : null;
  const level = passwordStrength(password);
  return <section className="auth-page"><section className="auth-card"><h1>{t.firstTitle}</h1><p>{t.firstBody}</p><form noValidate onSubmit={submit}>
    <label htmlFor="new-password">{t.newPassword}</label>
    <input ref={passwordInput} id="new-password" autoComplete="new-password" type={show ? 'text' : 'password'} value={password} onChange={event => setPassword(event.target.value)} required minLength={MIN_PASSWORD_LENGTH} aria-invalid={field === 'password' || undefined} aria-describedby={field === 'password' ? 'password-help first-password-error' : 'password-help'}/>
    <small id="password-help">{t.passwordHint}</small>
    {/* By length only: red below the minimum, amber when long enough, green when nice and long. */}
    <meter min={0} max={3} low={2} high={2.5} optimum={3} value={level} aria-label={t.strengthLabel}/>
    <small className="auth-strength" aria-live="polite">{level ? t.strength[level - 1] : ''}</small>
    {message('password')}
    <label htmlFor="confirm-password">{t.confirm}</label>
    <input ref={confirmInput} id="confirm-password" autoComplete="new-password" type={show ? 'text' : 'password'} value={confirm} onChange={event => setConfirm(event.target.value)} required aria-invalid={field === 'confirm' || undefined} aria-describedby={field === 'confirm' ? 'first-password-error' : undefined}/>
    {message('confirm')}
    <button type="button" aria-pressed={show} onClick={() => setShow(value => !value)}>{show ? t.hide : t.show}</button>
    {message('form')}
    <button className="auth-primary" disabled={busy}>{busy ? t.saving : t.savePassword}</button>
  </form></section></section>;
}
