import { useEffect, useState, type FormEvent } from 'react';
import { Navigate, useSearchParams } from 'react-router';
import { returnPath } from './returnPath';
import { ADMIN_CODE_PATH } from './totp';
import { Eye, EyeOff, Blocks } from 'lucide-react';
import { STAFF_PASSWORD_PATH, needsStaffPassword, rolePaths, useAuth, useAuthCopy } from './AuthProvider';
import { playCue, stopCues } from '../../lib/sound';
import { BoatJourney } from './journey/BoatJourney';
import './auth.css';

/**
 * The offline sign-out notice (Relief's 01:00 P3 #2), in two parts. What the eye sees shows at once, aria-hidden so it
 * is not read twice. What assistive technology hears is a visually hidden status region, on the page from the start and
 * empty, filled SIGN_OUT_NOTICE_DELAY_MS later: a region met already filled may not be announced (01:39 P3 #4, 03:38
 * P3 #2). Only the spoken part waits, so the form does not jump when the box appears (12:15 P3 #1). A new text while the
 * region already speaks (a language switch) is set at once; the notice ending empties both at once.
 */
export const SIGN_OUT_NOTICE_DELAY_MS = 250;
export function SignOutNotice({ notice, text }: { notice: 'offline' | null | undefined; text: string }) {
  const on = notice === 'offline';
  const [spoken, setSpoken] = useState('');
  useEffect(() => {
    if (!on) { setSpoken(''); return; }
    if (spoken) { setSpoken(text); return; }
    const timer = setTimeout(() => setSpoken(text), SIGN_OUT_NOTICE_DELAY_MS);
    return () => clearTimeout(timer);
  }, [on, text, spoken]);
  return <>{on && <p className="auth-notice" aria-hidden="true">{text}</p>}<p className="auth-sr-only" role="status">{spoken}</p></>;
}

export function LoginPage() {
  const auth = useAuth(); const t = useAuthCopy();
  // Sent here by a page that wants the person back (the parent invite): adults sign in there, so start on that choice.
  const [params] = useSearchParams(); const back = returnPath(params.get('next'));
  const [kind, setKind] = useState<'student' | 'adult'>(back ? 'adult' : 'student'); const [identifier, setIdentifier] = useState(''); const [password, setPassword] = useState(''); const [visible, setVisible] = useState(false); const [busy, setBusy] = useState(false); const [error, setError] = useState('');
  // A half-done sign-in (the password was right, the space did not load) keeps its session, so the top bar offers Sign
  // out while this form says it could not connect. When the session ends, that line belongs to an attempt that is over
  // (Relief's 17:00 P3 #1). Only the end clears it: the half-done sign-in's own session arrives with its error.
  useEffect(() => { if (!auth.session) setError(''); }, [auth.session]);
  useEffect(() => { if (kind === 'adult') stopCues(); }, [kind]);
  // The error is already rendered; no credentials or entered text go to the sound engine.
  useEffect(() => { if (kind === 'student' && error === t.invalid) playCue('look'); }, [error, kind, t.invalid]);
  // O52: an admin who added an authenticator app types its code next; everyone else goes on exactly as before.
  if (auth.session && auth.status === 'ready' && auth.codeNeeded) return <Navigate to={ADMIN_CODE_PATH} state={{ from: back }} replace/>;
  if (auth.session && auth.status === 'ready') return <Navigate to={auth.student?.must_change_password ? '/first-password' : needsStaffPassword(auth.profile, auth.roles) ? STAFF_PASSWORD_PATH : back ?? rolePaths[auth.roles[0] || 'student']} replace/>;
  const submit = async (event: FormEvent) => { event.preventDefault(); if (busy) return; setBusy(true); setError(''); try { await auth.signIn(kind, identifier, password); } catch (e) { setError(e instanceof Error && e.message === 'invalid' ? t.invalid : e instanceof Error && e.message === 'busy' ? t.tooMany : t.network); } finally { setBusy(false); } };
  return <BoatJourney locale={auth.locale} kind={kind} showSignIn={auth.signOutNotice === 'offline'} onAdult={() => { setKind('adult'); setIdentifier(''); setError(''); }} onStudent={() => { setKind('student'); setIdentifier(''); setError(''); }}><section className="auth-card"><span className="auth-mark" aria-hidden="true"><Blocks size={32}/></span><h1>{t.login}</h1><p>{t.intro}</p><SignOutNotice notice={auth.signOutNotice} text={t.signedOutOffline}/>{back === '/invite' && kind === 'adult' && <p className="auth-notice" role="status">{auth.locale === 'th' ? 'คำเชิญผู้ปกครอง: เข้าสู่ระบบด้วยอีเมลและรหัสผ่านของผู้ปกครอง (ไม่ใช่รหัสบัตรนักเรียน)' : 'Parent Invitation: Sign in with your parent email and password (not the student username).'}</p>}<div className="auth-kind" role="group" aria-label={t.login}><button type="button" aria-pressed={kind === 'student'} onClick={() => { setKind('student'); setIdentifier(''); setError(''); }}>{t.student}</button><button type="button" aria-pressed={kind === 'adult'} onClick={() => { setKind('adult'); setIdentifier(''); setError(''); }}>{t.adult}</button></div><form onSubmit={submit}><label htmlFor="login-identifier">{kind === 'student' ? t.username : t.email}</label><input id="login-identifier" autoComplete="username" autoCapitalize="none" spellCheck={false} type={kind === 'student' ? 'text' : 'email'} value={identifier} aria-invalid={error === t.invalid || undefined} aria-describedby={error ? 'login-error' : undefined} onChange={event => setIdentifier(event.target.value)} required maxLength={254}/><label htmlFor="login-password">{t.password}</label><div className="auth-password"><input id="login-password" type={visible ? 'text' : 'password'} autoComplete="current-password" autoCapitalize="none" autoCorrect="off" spellCheck={false} value={password} aria-invalid={error === t.invalid || undefined} aria-describedby={error ? 'login-error' : undefined} onChange={event => setPassword(event.target.value)} required/><button type="button" aria-label={t.show} aria-pressed={visible} onClick={() => setVisible(value => !value)}>{visible ? <EyeOff size={20} aria-hidden="true"/> : <Eye size={20} aria-hidden="true"/>}</button></div>{error && <p id="login-error" className="auth-error" role="alert">{error}</p>}<button data-cue="lock" className="auth-primary" disabled={busy || auth.status === 'loading'}>{busy ? t.signingIn : t.signIn}</button></form><small>{kind === 'student' ? t.accountHelp : t.adultHelp}</small></section></BoatJourney>;
}
