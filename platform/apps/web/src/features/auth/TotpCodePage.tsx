import { useEffect, useRef, useState, type FormEvent, type RefObject } from 'react';
import { Navigate, useLocation } from 'react-router';
import { ShieldCheck } from 'lucide-react';
import { getSupabaseClient } from '../../lib/backend-client';
import { staffReturn, useAuth, useAuthCopy } from './AuthProvider';
import { CODE_LENGTH, CodeError, cleanCode, verifyAdminCode, type CodeProblem } from './totp';
import { returnPath } from './returnPath';
import './auth.css';

/**
 * The one-time-code box (O52), shared by the sign-in code page and the device setup: a visible label, a single field
 * that takes typing or pasting (spaces and dashes are ignored, nothing is cut off), the phone's number pad
 * (inputmode numeric) and its "code from messages/app" suggestion (autocomplete one-time-code). The message sits right
 * under the box (role="alert", aria-describedby) and the box keeps what was typed. `onFull` runs once 6 digits are in.
 */
export function CodeField({ id, label, value, onChange, onFull, message, attempt, input, hint }: {
  id: string; label: string; value: string; onChange: (value: string) => void; onFull: (code: string) => void; message: string | null; attempt?: number; input: RefObject<HTMLInputElement | null>;
  /** The id of the instruction above the box (Relief's O52 N2), read with the label. */
  hint?: string;
}) {
  const errorId = `${id}-error`;
  const describedBy = [hint, message ? errorId : null].filter(Boolean).join(' ') || undefined;
  return <>
    <label htmlFor={id}>{label}</label>
    <input ref={input} id={id} name={id} className="auth-code" type="text" inputMode="numeric" autoComplete="one-time-code"
      autoCapitalize="none" autoCorrect="off" spellCheck={false} value={value} aria-invalid={message ? true : undefined} aria-describedby={describedBy}
      onChange={event => { onChange(event.target.value); const digits = cleanCode(event.target.value); if (digits.length === CODE_LENGTH) onFull(digits); }}/>
    {/* A new alert for each failed try (keyed), so a screen reader reads the same message again. */}
    {message && <p key={attempt} id={errorId} role="alert" className="auth-error">{message}</p>}
  </>;
}

/**
 * /sign-in/code (O52): an admin who added an authenticator app types its code after the password. RoleGate sends every
 * page here while auth.codeNeeded is true, with {from} so the code leads back there; once the code is accepted the
 * session is aal2, codeNeeded turns false and this page passes on. Nobody else ever sees it: without codeNeeded it leads
 * straight on. "Lost your phone?" is kind and practical; Sign out is always there.
 */
export function TotpCodePage() {
  const auth = useAuth(); const t = useAuthCopy(); const c = t.twoStep; const location = useLocation();
  const [code, setCode] = useState(''); const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<{ problem: CodeProblem; attempt: number } | null>(null);
  const [signOutFailed, setSignOutFailed] = useState(false);
  const input = useRef<HTMLInputElement>(null); const sending = useRef(false); const attempts = useRef(0);
  // The code was accepted but the reload after it failed: the next try only reloads (the same code may not work twice).
  const verified = useRef(false);
  // The box takes the focus, so the phone offers the code at once.
  useEffect(() => { input.current?.focus(); }, []);
  // The parent invite (?next=/invite on the login page) is kept too, not only the staff spaces (Relief's O52 N5).
  const from = (location.state as { from?: unknown } | null)?.from;
  if (!auth.codeNeeded) return <Navigate to={returnPath(typeof from === 'string' ? from : null) ?? staffReturn(location.state, auth.roles)} replace/>;

  const check = async (typed: string) => {
    // The button stays focusable while checking (aria-disabled), so a second press, or a sixth digit typed meanwhile, does nothing.
    if (sending.current) return;
    sending.current = true; setBusy(true); setProblem(null);
    try {
      if (!verified.current) { await verifyAdminCode((await getSupabaseClient()).auth.mfa, typed); verified.current = true; }
      // A failed reload keeps this page on screen: say so instead of nothing (Relief's O52-1).
      if (!(await auth.refresh())) throw new CodeError('network');
    } catch (error) {
      attempts.current += 1;
      setProblem({ problem: error instanceof CodeError ? error.problem : 'network', attempt: attempts.current });
      input.current?.focus(); input.current?.select();
    } finally { sending.current = false; setBusy(false); }
  };
  const submit = (event: FormEvent) => { event.preventDefault(); void check(code); };
  const signOut = async () => { setSignOutFailed(false); try { await auth.signOut(); } catch { setSignOutFailed(true); } };

  return <section className="auth-page staff-password-page"><div className="staff-password-layout">
    <section className="auth-card staff-password-card" aria-labelledby="totp-title">
      <span className="auth-mark" aria-hidden="true"><ShieldCheck size={30}/></span>
      <h1 id="totp-title">{c.codeTitle}</h1>
      <p id="totp-hint">{c.codeBody}</p>
      <form noValidate onSubmit={submit}>
        <CodeField id="totp-code" hint="totp-hint" label={c.code} value={code} input={input} message={problem ? c[problem.problem] : null} attempt={problem?.attempt}
          onChange={value => { setCode(value); setProblem(null); }} onFull={digits => void check(digits)}/>
        <button className="auth-primary" aria-disabled={busy || undefined}>{busy ? c.checking : c.continue}</button>
        <p className="staff-password-live" aria-live="polite">{busy ? c.checking : ''}</p>
      </form>
      <details className="auth-lost">
        <summary>{c.lost}</summary>
        <ul><li>{c.lostBackup}</li><li>{c.lostAsk}</li><li>{c.lostTell}</li></ul>
      </details>
      <div className="staff-password-actions">
        <button type="button" className="staff-password-cancel" onClick={() => void signOut()}>{t.signOut}</button>
      </div>
      {signOutFailed && <p role="alert" className="auth-error">{t.signOutRetry}</p>}
    </section>
  </div></section>;
}
