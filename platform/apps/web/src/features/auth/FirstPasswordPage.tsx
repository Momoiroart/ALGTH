import { useState, type FormEvent } from 'react';
import { Navigate } from 'react-router';
import { useAuth, useAuthCopy } from './AuthProvider';
import './auth.css';

export function FirstPasswordPage() {
  const auth = useAuth(); const t = useAuthCopy(); const [password, setPassword] = useState(''); const [confirm, setConfirm] = useState(''); const [show, setShow] = useState(false); const [busy, setBusy] = useState(false); const [error, setError] = useState('');
  if (auth.status === 'ready' && auth.student && !auth.student.must_change_password) return <Navigate to="/onboarding" replace/>;
  const submit = async (event: FormEvent) => { event.preventDefault(); if (busy) return; if (password.length < 6) { setError(t.short); return; } if (password !== confirm) { setError(t.mismatch); return; } setBusy(true); setError(''); try { await auth.changeFirstPassword(password); } catch { setError(t.passwordPending); } finally { setBusy(false); } };
  return <section className="auth-page"><section className="auth-card"><h1>{t.firstTitle}</h1><p>{t.firstBody}</p><form onSubmit={submit}><label htmlFor="new-password">{t.newPassword}</label><input id="new-password" autoComplete="new-password" type={show ? 'text' : 'password'} value={password} onChange={event => setPassword(event.target.value)} required minLength={6} aria-describedby="password-help"/><small id="password-help">{t.passwordHint}</small><meter min={0} max={3} value={password.length >= 16 ? 3 : password.length >= 8 ? 2 : password.length ? 1 : 0} aria-label={t.password}/><small>{t.strength[password.length >= 16 ? 2 : password.length >= 8 ? 1 : 0]}</small><label htmlFor="confirm-password">{t.confirm}</label><input id="confirm-password" autoComplete="new-password" type={show ? 'text' : 'password'} value={confirm} onChange={event => setConfirm(event.target.value)} required/><button type="button" aria-pressed={show} onClick={() => setShow(value => !value)}>{show ? t.hide : t.show}</button>{error && <p role="alert" className="auth-error">{error}</p>}<button className="auth-primary" disabled={busy}>{busy ? t.saving : t.savePassword}</button></form></section></section>;
}
