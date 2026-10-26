import { useState, type FormEvent } from 'react';
import { Link } from 'react-router';
import { useAuth } from '../auth/AuthProvider';
import { getSupabaseClient } from '../../lib/backend-client';
import { useFamilyCopy } from './copy';
import { inviteFailure, isStaffAccount } from './familyModel';
import { signInReturningTo } from '../auth/returnPath';
import './family.css';

/** JSON body of a failed Edge call (supabase-js keeps the Response on the error's context). */
async function errorBody(error: unknown) {
  try { return await (error as { context?: Response }).context?.clone().json(); } catch { return null; }
}

// A code typed before signing in waits in this tab until the parent is back (A10 finding 5), then is cleared once linked.
const KEPT = 'algo-invite-code';
const keptCode = () => { try { return sessionStorage.getItem(KEPT) ?? ''; } catch { return ''; } };
const keepCode = (value: string) => { try { if (value) sessionStorage.setItem(KEPT, value); else sessionStorage.removeItem(KEPT); } catch { /* private mode: retype */ } };

/** Authenticated, including adults without a role; Edge verifies confirmed invite recipient. */
export function AcceptInvitePage() {
  const auth = useAuth(); const t = useFamilyCopy();
  const [token, setToken] = useState(keptCode); const [busy, setBusy] = useState(false); const [state, setState] = useState<'idle' | 'success' | 'error' | 'staff'>('idle');
  // Owner 28 Sep: staff accounts are never parents; say so before an attempt the server would refuse.
  const staff = isStaffAccount(auth.roles);
  const submit = async (event: FormEvent) => {
    event.preventDefault(); setBusy(true); setState('idle');
    try {
      const client = await getSupabaseClient();
      const { data, error } = await client.functions.invoke('accept-parent-invite', { body: { token: token.trim() } });
      if (error) { setState(inviteFailure(await errorBody(error)) === 'staff' ? 'staff' : 'error'); return; }
      if (data?.ok !== true) throw new Error('invite');
      setToken(''); keepCode(''); await auth.refresh(); setState('success');
    } catch { setState('error'); } finally { setBusy(false); }
  };
  return <section className="family-page family-accept"><h1>{t.acceptTitle}</h1><p id="accept-intro">{t.acceptIntro}</p>
    {auth.status === 'loading' ? <p role="status">{t.checkingAccount}</p>
      : !auth.session ? <><p>{t.signInFirst}</p><label>{t.inviteCode}<input pattern="[a-f0-9]{48}" value={token} onChange={event => { const code = event.target.value.trim().toLowerCase(); setToken(code); keepCode(code); }} autoComplete="off" spellCheck={false} aria-describedby="accept-intro"/></label><Link className="family-accept-signin" to={signInReturningTo('/invite')}>{t.signIn}</Link></>
      : staff ? <p className="family-staff-note">{t.staffAccount}</p>
      : state === 'success' ? <div role="status"><p>{t.acceptLinked}</p><Link to="/family">{t.openFamily}</Link></div>
      : <form onSubmit={event => void submit(event)}>
        <label>{t.inviteCode}<input required pattern="[a-f0-9]{48}" value={token} onChange={event => { const code = event.target.value.trim().toLowerCase(); setToken(code); keepCode(code); }} autoComplete="off" spellCheck={false} aria-describedby={state === 'error' || state === 'staff' ? 'accept-intro accept-note' : 'accept-intro'} aria-invalid={state === 'error' || undefined}/></label>
        <button disabled={busy}>{busy ? t.linking : t.acceptButton}</button>
        {state === 'error' && <p id="accept-note" className="family-invite-note" data-state="error" role="alert">{t.inviteFailed}</p>}
        {state === 'staff' && <p id="accept-note" className="family-invite-note" data-state="error" role="alert">{t.staffAccount}</p>}
      </form>}
  </section>;
}
