import { useQuery } from '@tanstack/react-query';
import { getSupabaseClient } from '../../lib/backend-client';
import { readAllRows, uuidKeys } from './pagedRead';
import { parentPasswordRows, parentPasswordIdentity, type ParentLink } from './parentPasswordRows';
import { useEffect, useReducer, useRef, useState } from 'react';
import { useAuth } from '../auth/AuthProvider';
import { parentPasswordEn, parentPasswordTh } from '../../i18n/parent-password';
import { edge, useOpsCopy, type OpsData } from './useOps';
import { newCardReducer, NO_NEW_CARD, runNewCard } from './staffCards';
import { StaffCardView } from './StaffCard';
import { useSharedAdminWorkspace } from './admin-v2/useAdminWorkspace';
import { FamilyRecord } from './admin-v2/FamilyRecordView';
import { familyRecordEn, familyRecordTh } from './admin-v2/family-record.i18n';

export function ParentPasswordCards({ data }: { data: OpsData }) {
  const auth = useAuth(), copy = useOpsCopy();
  const text = auth.locale === 'th' ? parentPasswordTh : parentPasswordEn;
  const [state, dispatch] = useReducer(newCardReducer, NO_NEW_CARD);
  const { enabled: preview } = useSharedAdminWorkspace();
  const [family, setFamily] = useState<{ actor: string; parent: string } | null>(null);
  const familyTrigger = useRef<HTMLButtonElement | null>(null);
  const familyCopy = auth.locale === 'th' ? familyRecordTh : familyRecordEn;
  const actor = useRef(auth.session?.user.id), summary = useRef<HTMLElement>(null), error = useRef<HTMLParagraphElement>(null);
  actor.current = auth.session?.user.id;
  useEffect(() => { dispatch({ type: 'actorChanged' }); }, [auth.session?.user.id]);
  useEffect(() => { if (state.error) error.current?.focus(); }, [state.error]);
  const parents = parentPasswordRows(data, actor.current, auth.profile?.org_id);
  const org = auth.profile?.org_id;
  const links = useQuery({ queryKey: ['parent-card-links', actor.current, org], enabled: !!org && parents.length > 0,
    staleTime: 0, retry: false,
    queryFn: async () => {
      const client = await getSupabaseClient();
      return readAllRows<ParentLink>(() => client.from('guardian_links').select('guardian_id,student_id,org_id,verified_at').eq('org_id', org!), uuidKeys('guardian_id', 'student_id', 'org_id'));
    },
  });
  if (!parents.length) return preview ? <section id="families" tabIndex={-1} className="ops-panel"><h2>{familyCopy.title}</h2><p>{familyCopy.noParents}</p></section> : null;
  return <details id={preview ? 'families' : undefined} className="ops-panel">
    <summary ref={summary}>{text.title}</summary><p>{text.help}</p>
    {links.isPending && <p role="status">{text.loading}</p>}
    {links.isError && <p role="alert">{text.error} <button type="button" onClick={() => void links.refetch()}>{copy.retry}</button></p>}
    <ul className="ops-staff-list">{parents.map(person => {
      const identity = links.isSuccess && !links.isFetching ? parentPasswordIdentity(data, links.data, person.id, org!) : null;
      const label = `${person.display_name} — ${identity ?? ''} · ${String(person.id).slice(-8)}`;
      return <li key={person.id}>
      <span><strong>{person.display_name}</strong><small>{identity ? label : text.unidentified}</small></span>
      {preview && auth.roles.includes('admin') && actor.current && <button type="button" aria-label={familyCopy.openFor(person.display_name)} aria-expanded={family?.parent === person.id && family?.actor === actor.current} aria-controls={family?.parent === person.id ? `family-record-${person.id}` : undefined} onClick={event => {
        familyTrigger.current = event.currentTarget; setFamily({ actor: actor.current!, parent: person.id });
      }}>{familyCopy.open}</button>}
      <button type="button" disabled={state.busy !== null || !identity} onClick={() => void runNewCard({ state, dispatch, copy,
        confirm: message => window.confirm(message), call: edge, refetch: async () => {}, actorNow: () => actor.current,
      }, person.id, label)}>{state.busy === person.id ? copy.newCardBusy : copy.newCard}</button>
    </li>; })}</ul>
    {preview && family && family.actor === actor.current && parents.some(person => person.id === family.parent) && <FamilyRecord
      key={`${actor.current}:${family.parent}`} parent={family.parent} onClose={() => { setFamily(null); familyTrigger.current?.focus(); }} />}
    {state.error && <p ref={error} tabIndex={-1} role="alert">{state.error}</p>}
    {state.card && <StaffCardView card={state.card} heading={copy.newCardDone(state.card.name)} help={text.cardHelp}
      labels={{ email: copy.cardEmail, password: copy.cardPassword, print: copy.printCard, clear: copy.clearCard }}
      onClear={() => { dispatch({ type: 'clear' }); summary.current?.focus(); }} />}
  </details>;
}
