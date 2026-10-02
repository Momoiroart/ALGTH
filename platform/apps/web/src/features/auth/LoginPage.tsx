import { useEffect, useState, type FormEvent } from 'react';
import { Navigate } from 'react-router';
import { Eye, EyeOff, Blocks } from 'lucide-react';
import { STAFF_PASSWORD_PATH, needsStaffPassword, rolePaths, useAuth, useAuthCopy } from './AuthProvider';
import { LoginScene } from './LoginScene';
import './auth.css';

/**
 * The offline sign-out notice (Relief's 01:00 P3 #2): its live region is on the page from the start, empty, and the text
 * is set after mount, so screen readers announce it (a region inserted already filled may not be read; 01:39 P3 #4).
 */
export const SIGN_OUT_NOTICE_DELAY_MS = 250;
export function SignOutNotice({ notice, text }: { notice: 'offline' | null | undefined; text: string }) {
  const [shown, setShown] = useState('');
  // Filled a frame plus about 200 ms after the region is on the page (Relief's 03:38 P3 #2): filled within the same
  // frame, assistive technology may first meet the region already filled and not announce it. Emptied at once.
  useEffect(() => {
    if (notice !== 'offline') { setShown(''); return; }
    const timer = setTimeout(() => setShown(text), SIGN_OUT_NOTICE_DELAY_MS);
    return () => clearTimeout(timer);
  }, [notice, text]);
  return <p className="auth-notice" role="status">{shown}</p>;
}

export function LoginPage() {
  const auth = useAuth(); const t = useAuthCopy();
  const [kind, setKind] = useState<'student' | 'adult'>('student'); const [identifier, setIdentifier] = useState(''); const [password, setPassword] = useState(''); const [visible, setVisible] = useState(false); const [busy, setBusy] = useState(false); const [error, setError] = useState('');
  if (auth.session && auth.status === 'ready') return <Navigate to={auth.student?.must_change_password ? '/first-password' : needsStaffPassword(auth.profile, auth.roles) ? STAFF_PASSWORD_PATH : rolePaths[auth.roles[0] || 'student']} replace/>;
  const submit = async (event: FormEvent) => { event.preventDefault(); if (busy) return; setBusy(true); setError(''); try { await auth.signIn(kind, identifier, password); } catch (e) { setError(e instanceof Error && e.message === 'invalid' ? t.invalid : e instanceof Error && e.message === 'busy' ? t.tooMany : t.network); } finally { setBusy(false); } };
  return <section className="auth-page with-backdrop"><LoginScene/><section className="auth-card"><span className="auth-mark" aria-hidden="true"><Blocks size={32}/></span><h1>{t.login}</h1><p>{t.intro}</p><SignOutNotice notice={auth.signOutNotice} text={t.signedOutOffline}/><div className="auth-kind" role="group" aria-label={t.login}><button type="button" aria-pressed={kind === 'student'} onClick={() => { setKind('student'); setIdentifier(''); setError(''); }}>{t.student}</button><button type="button" aria-pressed={kind === 'adult'} onClick={() => { setKind('adult'); setIdentifier(''); setError(''); }}>{t.adult}</button></div><form onSubmit={submit}><label htmlFor="login-identifier">{kind === 'student' ? t.username : t.email}</label><input id="login-identifier" autoComplete="username" autoCapitalize="none" spellCheck={false} type={kind === 'student' ? 'text' : 'email'} value={identifier} onChange={event => setIdentifier(event.target.value)} required maxLength={254}/><label htmlFor="login-password">{t.password}</label><div className="auth-password"><input id="login-password" type={visible ? 'text' : 'password'} autoComplete="current-password" autoCapitalize="none" autoCorrect="off" spellCheck={false} value={password} onChange={event => setPassword(event.target.value)} required/><button type="button" aria-label={t.show} aria-pressed={visible} onClick={() => setVisible(value => !value)}>{visible ? <EyeOff size={20} aria-hidden="true"/> : <Eye size={20} aria-hidden="true"/>}</button></div>{error && <p className="auth-error" role="alert">{error}</p>}<button className="auth-primary" disabled={busy || auth.status === 'loading'}>{busy ? t.signingIn : t.signIn}</button></form><small>{kind === 'student' ? t.accountHelp : t.adultHelp}</small></section></section>;
}
