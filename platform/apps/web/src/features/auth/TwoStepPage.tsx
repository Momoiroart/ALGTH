import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import { Link, useLocation } from 'react-router';
import { ShieldCheck } from 'lucide-react';
import { getSupabaseClient } from '../../lib/backend-client';
import { staffReturn, useAuth, useAuthCopy } from './AuthProvider';
import { CodeField } from './TotpCodePage';
import { CODE_LENGTH, MAX_DEVICES, cleanCode, codeFailure, deviceFailure, groupedKey, leftoverFactors, nextDeviceName, type CodeProblem, type DeviceFactor } from './totp';
import './auth.css';

const mfaApi = async () => (await getSupabaseClient()).auth.mfa;
type Problem = { problem: CodeProblem | 'failed'; attempt: number };
type Setup = { id: string; qr: string; secret: string; step: 1 | 2 };

/**
 * /account/two-step (O52): an admin MAY add an authenticator app (up to 2 devices: a phone and a backup), or remove one.
 * Optional: with no device the admin signs in with the password as before. Adding: Turn on → scan the QR that Supabase
 * returns (an SVG data URL), or type the key → type the app's current code to confirm. Removing asks first. A device
 * left unfinished (QR shown, never confirmed) is removed before the next try, as it counts toward the 2. Same card and
 * tips layout as the staff password page.
 */
export function TwoStepPage() {
  const auth = useAuth(); const t = useAuthCopy(); const c = t.twoStep; const location = useLocation();
  const home = staffReturn(location.state, auth.roles);
  const [devices, setDevices] = useState<DeviceFactor[] | null>(null); const [loadFailed, setLoadFailed] = useState(false);
  const [setup, setSetup] = useState<Setup | null>(null); const [code, setCode] = useState('');
  const [problem, setProblem] = useState<Problem | null>(null); const [busy, setBusy] = useState(false);
  const [asking, setAsking] = useState<string | null>(null); const [notice, setNotice] = useState(''); const [copied, setCopied] = useState(false);
  const heading = useRef<HTMLHeadingElement>(null); const stepHeading = useRef<HTMLHeadingElement>(null);
  const codeInput = useRef<HTMLInputElement>(null); const working = useRef(false); const attempts = useRef(0);
  // The remove ask takes the focus on "Yes, remove" (which reads the question), and Cancel gives it back to Remove (O52-4).
  const yesButton = useRef<HTMLButtonElement>(null); const cancelledAsk = useRef<string | null>(null);
  useEffect(() => {
    if (asking) yesButton.current?.focus();
    else if (cancelledAsk.current) { document.getElementById(`two-step-remove-${cancelledAsk.current}`)?.focus(); cancelledAsk.current = null; }
  }, [asking]);

  const reload = useCallback(async () => {
    setLoadFailed(false);
    try {
      const { data, error } = await (await mfaApi()).listFactors();
      if (error || !data) throw error;
      setDevices(data.totp);
    } catch { setLoadFailed(true); }
  }, []);
  useEffect(() => { heading.current?.focus(); void reload(); }, [reload]);
  useEffect(() => { if (setup) { if (setup.step === 2) codeInput.current?.focus(); else stepHeading.current?.focus(); } }, [setup]);

  const fail = (next: Problem['problem']) => { attempts.current += 1; setProblem({ problem: next, attempt: attempts.current }); };
  /** One action at a time; the buttons stay focusable (aria-disabled) and a second press does nothing. */
  const run = async (action: () => Promise<void>) => {
    if (working.current) return;
    working.current = true; setBusy(true); setProblem(null);
    try { await action(); } catch { fail('network'); } finally { working.current = false; setBusy(false); }
  };
  const start = () => run(async () => {
    setNotice(''); setCopied(false);
    try {
      const api = await mfaApi();
      const listed = await api.listFactors();
      if (listed.error) throw listed.error;
      for (const factor of leftoverFactors(listed.data.all)) { const { error } = await api.unenroll({ factorId: factor.id }); if (error) throw error; }
      const name = nextDeviceName(listed.data.totp);
      if (!name) { setDevices(listed.data.totp); return; }
      const { data, error } = await api.enroll({ factorType: 'totp', friendlyName: name, issuer: 'Algorithmics' });
      if (error) throw error;
      setCode(''); setSetup({ id: data.id, qr: data.totp.qr_code, secret: data.totp.secret, step: 1 });
    } catch (error) { fail(deviceFailure(error)); }
  });
  const confirm = (typed: string) => run(async () => {
    if (!setup) return;
    const digits = cleanCode(typed);
    if (digits.length !== CODE_LENGTH) { fail('short'); codeInput.current?.focus(); return; }
    const failure = await (await mfaApi()).challengeAndVerify({ factorId: setup.id, code: digits })
      .then(({ error }) => error ? codeFailure(error.status) : null, () => 'network' as const);
    if (failure) { fail(failure); codeInput.current?.focus(); codeInput.current?.select(); return; }
    setSetup(null); setCode(''); setNotice(c.done); heading.current?.focus();
    await reload(); void auth.refresh().catch(() => {});
  });
  // Cancel removes the unfinished device; if that fails, the next Turn on removes it first.
  const cancel = () => run(async () => {
    const id = setup?.id; setSetup(null); setCode(''); heading.current?.focus();
    if (id) await (await mfaApi()).unenroll({ factorId: id }).catch(() => {});
  });
  const remove = (id: string) => run(async () => {
    try {
      const { error } = await (await mfaApi()).unenroll({ factorId: id });
      if (error) throw error;
      const left = (devices ?? []).filter(device => device.id !== id);
      setAsking(null); setDevices(left); setNotice(left.length ? c.removed : `${c.removed} ${c.removeLast}`); heading.current?.focus();
      await reload(); void auth.refresh().catch(() => {});
    } catch (error) { fail(deviceFailure(error)); }
  });
  const copy = async () => { try { await navigator.clipboard.writeText(setup?.secret ?? ''); setCopied(true); } catch { setCopied(false); } };
  const deviceName = (device: DeviceFactor) => device.friendly_name === 'phone' ? c.phone : device.friendly_name === 'backup' ? c.backup : device.friendly_name || c.phone;
  const text = (current: Problem) => current.problem === 'failed' ? t.failed : c[current.problem];
  const formMessage = problem && !(setup?.step === 2) ? <p key={problem.attempt} role="alert" className="auth-error">{text(problem)}</p> : null;

  return <section className="auth-page staff-password-page"><div className="staff-password-layout">
    <section className="auth-card staff-password-card two-step-card" aria-labelledby="two-step-title">
      <span className="auth-mark" aria-hidden="true"><ShieldCheck size={30}/></span>
      <h1 id="two-step-title" ref={heading} tabIndex={-1}>{c.title}</h1>
      <p>{c.intro}</p>
      <p>{c.optional}</p>
      <p className="two-step-notice" role="status">{notice}</p>
      {setup?.step === 1 ? <div className="two-step-setup">
        <h2 ref={stepHeading} tabIndex={-1}>{c.step1}</h2>
        <p>{c.scan}</p>
        <img className="two-step-qr" src={setup.qr} alt={c.qrAlt} width={200} height={200}/>
        <p>{c.keyLabel}</p>
        <code className="two-step-key">{groupedKey(setup.secret)}</code>
        <button type="button" className="two-step-copy" onClick={() => void copy()}>{c.copyKey}</button>
        <p className="two-step-copied" role="status">{copied ? c.copied : ''}</p>
        {formMessage}
        <div className="staff-password-actions">
          <button type="button" className="auth-primary" onClick={() => setSetup({ ...setup, step: 2 })}>{c.next}</button>
          <button type="button" className="staff-password-cancel" aria-disabled={busy || undefined} onClick={() => void cancel()}>{t.cancel}</button>
        </div>
      </div> : setup?.step === 2 ? <form className="two-step-setup" noValidate onSubmit={(event: FormEvent) => { event.preventDefault(); void confirm(code); }}>
        <h2>{c.step2}</h2>
        <p id="two-step-code-hint">{c.confirmBody}</p>
        <CodeField id="two-step-code" hint="two-step-code-hint" label={c.codeLabel} value={code} input={codeInput} message={problem ? text(problem) : null} attempt={problem?.attempt}
          onChange={value => { setCode(value); setProblem(null); }} onFull={digits => void confirm(digits)}/>
        <div className="staff-password-actions">
          <button className="auth-primary" aria-disabled={busy || undefined}>{busy ? c.checking : c.turnOn}</button>
          <button type="button" className="staff-password-cancel" aria-disabled={busy || undefined} onClick={() => void cancel()}>{t.cancel}</button>
        </div>
      </form> : <>
        <dl className="two-step-status"><dt>{c.status}</dt><dd>{devices === null ? '…' : devices.length ? c.on : c.off}</dd></dl>
        {loadFailed && <><p role="alert" className="auth-error">{c.network}</p><button type="button" onClick={() => void reload()}>{t.retry}</button></>}
        {devices && devices.length > 0 && <>
          <h2>{c.devices}</h2>
          <ul className="two-step-devices">{devices.map(device => <li key={device.id}>
            <span>{deviceName(device)}</span>
            {asking === device.id ? <div className="two-step-ask" role="group" aria-label={`${c.remove}: ${deviceName(device)}`}>
              <p id="two-step-ask-text">{c.removeAsk}{devices.length === 1 ? ` ${c.removeLast}` : ''}</p>
              <button ref={yesButton} type="button" className="two-step-remove" aria-describedby="two-step-ask-text" aria-disabled={busy || undefined} onClick={() => void remove(device.id)}>{c.removeYes}</button>
              <button type="button" onClick={() => { cancelledAsk.current = device.id; setAsking(null); }}>{t.cancel}</button>
            </div> : <button id={`two-step-remove-${device.id}`} type="button" aria-label={`${c.remove}: ${deviceName(device)}`} onClick={() => { setAsking(device.id); setProblem(null); }}>{c.remove}</button>}
          </li>)}</ul>
        </>}
        {formMessage}
        {devices && (devices.length < MAX_DEVICES
          ? <button type="button" className="auth-primary" aria-disabled={busy || undefined} onClick={() => void start()}>{devices.length ? c.addBackup : c.turnOn}</button>
          : <p>{c.maxDevices}</p>)}
        <div className="staff-password-actions"><Link className="staff-password-cancel" to={home}>{t.back}</Link></div>
      </>}
    </section>
    <aside className="staff-password-tips" aria-labelledby="two-step-tips-title">
      <h2 id="two-step-tips-title">{t.tipsTitle}</h2>
      <ul><li>{c.backupHint}</li><li>{c.lostAsk}</li><li>{c.lostTell}</li></ul>
    </aside>
  </div></section>;
}
