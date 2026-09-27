import { useState, type FormEvent } from 'react';
import { Link } from 'react-router';
import { useAuth } from '../auth/AuthProvider';
import { getSupabaseClient } from '../../lib/backend-client';
import { useFamilyCopy } from './copy';
import './family.css';

/** Authenticated, including adults without a role; Edge verifies confirmed invite recipient. */
export function AcceptInvitePage() {
  const auth = useAuth(); const t = useFamilyCopy();
  const [token, setToken] = useState(''); const [busy, setBusy] = useState(false); const [state, setState] = useState<'idle' | 'success' | 'error'>('idle');
  const submit = async (event: FormEvent) => {
    event.preventDefault(); setBusy(true); setState('idle');
    try {
      const client = await getSupabaseClient();
      const { data, error } = await client.functions.invoke('accept-parent-invite', { body: { token: token.trim() } });
      if (error || data?.ok !== true) throw new Error('invite');
      setToken(''); await auth.refresh(); setState('success');
    } catch { setState('error'); } finally { setBusy(false); }
  };
  return <section className="family-page family-accept"><h1>{t.acceptTitle}</h1><p>{t.acceptIntro}</p>
    {auth.status === 'loading' ? <p role="status">{t.checkingAccount}</p>
      : !auth.session ? <><p>{t.signInFirst}</p><Link to="/login">{t.signIn}</Link></>
      : state === 'success' ? <div role="status"><p>{t.acceptLinked}</p><Link to="/family">{t.openFamily}</Link></div>
      : <form onSubmit={event => void submit(event)}>
        <label>{t.inviteCode}<input required pattern="[a-f0-9]{48}" value={token} onChange={event => setToken(event.target.value)} autoComplete="off" spellCheck={false}/></label>
        <button disabled={busy}>{busy ? t.linking : t.acceptButton}</button>
        {state === 'error' && <p role="alert">{t.inviteFailed}</p>}
      </form>}
  </section>;
}
