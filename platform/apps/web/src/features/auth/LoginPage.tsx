import { useState, type FormEvent } from 'react';
import { Navigate } from 'react-router';
import { Eye, EyeOff, Blocks } from 'lucide-react';
import { rolePaths, useAuth, useAuthCopy } from './AuthProvider';
import { LoginScene } from './LoginScene';
import './auth.css';

export function LoginPage() {
  const auth = useAuth(); const t = useAuthCopy();
  const [kind, setKind] = useState<'student' | 'adult'>('student'); const [identifier, setIdentifier] = useState(''); const [password, setPassword] = useState(''); const [visible, setVisible] = useState(false); const [busy, setBusy] = useState(false); const [error, setError] = useState('');
  if (auth.session && auth.status === 'ready') return <Navigate to={auth.student?.must_change_password ? '/first-password' : rolePaths[auth.roles[0] || 'student']} replace/>;
  const submit = async (event: FormEvent) => { event.preventDefault(); if (busy) return; setBusy(true); setError(''); try { await auth.signIn(kind, identifier, password); } catch (e) { setError(e instanceof Error && e.message === 'invalid' ? t.invalid : t.network); } finally { setBusy(false); } };
  return <section className="auth-page with-scene"><LoginScene/><section className="auth-card"><span className="auth-mark" aria-hidden="true"><Blocks size={32}/></span><h1>{t.login}</h1><p>{t.intro}</p><div className="auth-kind" role="group" aria-label={t.login}><button type="button" aria-pressed={kind === 'student'} onClick={() => { setKind('student'); setIdentifier(''); setError(''); }}>{t.student}</button><button type="button" aria-pressed={kind === 'adult'} onClick={() => { setKind('adult'); setIdentifier(''); setError(''); }}>{t.adult}</button></div><form onSubmit={submit}><label htmlFor="login-identifier">{kind === 'student' ? t.username : t.email}</label><input id="login-identifier" autoComplete="username" autoCapitalize="none" spellCheck={false} type={kind === 'student' ? 'text' : 'email'} value={identifier} onChange={event => setIdentifier(event.target.value)} required maxLength={254}/><label htmlFor="login-password">{t.password}</label><div className="auth-password"><input id="login-password" type={visible ? 'text' : 'password'} autoComplete="current-password" value={password} onChange={event => setPassword(event.target.value)} required/><button type="button" aria-label={visible ? t.hide : t.show} aria-pressed={visible} onClick={() => setVisible(value => !value)}>{visible ? <EyeOff size={20}/> : <Eye size={20}/>}</button></div>{error && <p className="auth-error" role="alert">{error}</p>}<button className="auth-primary" disabled={busy || auth.status === 'loading'}>{busy ? t.signingIn : t.signIn}</button></form><small>{kind === 'student' ? t.accountHelp : t.adultHelp}</small></section></section>;
}
