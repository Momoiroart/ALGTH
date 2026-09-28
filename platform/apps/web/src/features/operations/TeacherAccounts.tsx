import { useEffect, useId, useRef, useState } from 'react';
import { getSupabaseClient } from '../../lib/backend-client';
import { teacherAccountsEn } from '../../i18n/teacherAccounts.en';
import { teacherAccountsTh } from '../../i18n/teacherAccounts.th';
import { useAuth } from '../auth/AuthProvider';
import './teacherAccounts.css';

type TeacherCard = { user_id: string; email: string; temporary_password: string };

/** Root renders this in the admin class tools; the Edge handler rechecks role. */
export function TeacherAccounts({ onCreated }: { onCreated?: () => unknown }) {
  const auth = useAuth();
  const copy = auth.locale === 'en' ? teacherAccountsEn : teacherAccountsTh;
  const id = useId();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [card, setCard] = useState<TeacherCard | null>(null);
  const errorRef = useRef<HTMLParagraphElement>(null);
  const actor = useRef(auth.session?.user.id);
  actor.current = auth.session?.user.id;
  const mounted = useRef(true);
  useEffect(() => { mounted.current = true; return () => { mounted.current = false; }; }, []);
  useEffect(() => { setCard(null); setError(''); }, [auth.session?.user.id]);
  useEffect(() => { if (error) errorRef.current?.focus(); }, [error]);
  if (!auth.roles.includes('admin')) return null;

  return <details className="ops-panel teacher-accounts">
    <summary>{copy.title}</summary>
    <p className="ops-muted" id={`${id}-help`}>{copy.help}</p>
    <form aria-describedby={`${id}-help`} aria-busy={busy} onSubmit={async (event) => {
      event.preventDefault();
      if (busy) return;
      const form = event.currentTarget;
      const fields = new FormData(form);
      const requestingActor = auth.session?.user.id;
      setBusy(true); setError(''); setCard(null);
      try {
        const client = await getSupabaseClient();
        const result = await client.functions.invoke('provision-teacher', { body: { email: fields.get('email'), display_name: fields.get('name') } });
        if (result.error || !result.data?.ok) {
          let code = result.data?.error;
          // FunctionsHttpError retains the bounded JSON response. Never show
          // raw provider errors or log the response/password.
          if (!code && result.error && 'context' in result.error && result.error.context instanceof Response) {
            try { code = (await result.error.context.json()).error; } catch { /* generic safe error below */ }
          }
          throw new Error(code === 'provision_cleanup_required' ? 'cleanup' : 'account');
        }
        const next = result.data.card;
        if (!next || typeof next.user_id !== 'string' || typeof next.email !== 'string' || typeof next.temporary_password !== 'string') throw new Error('account');
        if (mounted.current && actor.current === requestingActor) {
          setCard(next); form.reset();
          // A roster refresh failure must not hide a successfully created login.
          try { await onCreated?.(); } catch { /* login card remains visible */ }
        }
      } catch (failure) {
        if (mounted.current && actor.current === requestingActor) setError((failure as Error).message === 'cleanup' ? copy.cleanup : copy.failed);
      } finally {
        if (mounted.current) setBusy(false);
      }
    }}>
      <fieldset className="ops-workspace" disabled={busy || error === copy.cleanup}>
        <label className="ops-field">{copy.name}<input name="name" autoComplete="name" required maxLength={100} /></label>
        <label className="ops-field">{copy.email}<input name="email" type="email" autoComplete="email" required maxLength={254} /></label>
        <button type="submit">{busy ? copy.creating : copy.create}</button>
      </fieldset>
    </form>
    {error && <p role="alert" ref={errorRef} tabIndex={-1} className="ops-flag">{error}</p>}
    {card && <section className="ops-cards" aria-labelledby={`${id}-created`}>
      <h3 id={`${id}-created`}>{copy.created}</h3>
      <p>{copy.cardHelp}</p>
      <div><article><strong>{copy.email}</strong><span>{card.email}</span><strong>{copy.initialPassword}</strong><code>{card.temporary_password}</code></article></div>
      <button type="button" onClick={() => setCard(null)}>{copy.clear}</button>
    </section>}
  </details>;
}
