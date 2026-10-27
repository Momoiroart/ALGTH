import { useQuery } from '@tanstack/react-query';
import { getSupabaseClient } from '../../lib/backend-client';
import { readAllRows, uuidKeys } from './pagedRead';
import { parentPasswordRows, parentPasswordIdentity, type ParentLink } from './parentPasswordRows';
import { useEffect, useId, useReducer, useRef, useState } from 'react';
import { useAuth } from '../auth/AuthProvider';
import { parentPasswordEn, parentPasswordTh } from '../../i18n/parent-password';
import { edge, useOpsCopy, type OpsData, type Row } from './useOps';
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
  const ids = useId(), [query, setQuery] = useState(''), [confirming, setConfirming] = useState<string | null>(null);
  const find = useRef<HTMLInputElement>(null), keep = useRef<HTMLButtonElement>(null), back = useRef<string | null>(null);
  // The safe choice takes focus when the row asks; Keep returns it to that row's New card.
  useEffect(() => {
    if (confirming) keep.current?.focus();
    else if (back.current) { document.getElementById(back.current)?.focus(); back.current = null; }
  }, [confirming]);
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
  const identityOf = (person: string) => links.isSuccess && !links.isFetching ? parentPasswordIdentity(data, links.data, person, org!) : null;
  const labelOf = (person: Row, identity: string | null) => `${person.display_name} — ${identity ?? ''} · ${String(person.id).slice(-8)}`;
  const issue = (person: Row, label: string, confirm: (message: string) => boolean) => void runNewCard({ state, dispatch, copy,
    confirm, call: edge, refetch: async () => {}, actorNow: () => actor.current,
  }, person.id, label);
  const errorAndCard = <>
    {state.error && <p ref={error} tabIndex={-1} role="alert">{state.error}</p>}
    {state.card && <StaffCardView card={state.card} heading={copy.newCardDone(state.card.name)} help={text.cardHelp}
      labels={{ email: copy.cardEmail, password: copy.cardPassword, print: copy.printCard, clear: copy.clearCard }}
      onClear={() => { dispatch({ type: 'clear' }); summary.current?.focus(); }} />}
  </>;
  const loadState = <>
    {links.isPending && <p role="status">{text.loading}</p>}
    {links.isError && <p role="alert">{text.error} <button type="button" onClick={() => void links.refetch()}>{copy.retry}</button></p>}
  </>;
  // M6: the admin workspace gets an open Families page: find a parent, the record beside the list, New card asked in the row.
  if (preview) {
    const shown = parents.filter(person => matchesParent(query, person.display_name, identityOf(person.id)));
    const record = family && family.actor === actor.current && parents.some(person => person.id === family.parent);
    return <section id="families" tabIndex={-1} ref={summary} className="admin-v2 admin-families" aria-labelledby={`${ids}-title`}>
      <header><h2 id={`${ids}-title`}>{familyCopy.pageTitle}</h2><p role="status">{query.trim() ? familyCopy.shownOf(shown.length, parents.length) : familyCopy.count(parents.length)}</p></header>
      <p className="ops-muted">{familyCopy.pageHelp}</p>
      {loadState}
      <div className="admin-families-layout" data-record={record ? 'open' : undefined}>
        <div className="admin-families-list">
          <label className="ops-field">{familyCopy.find}<input ref={find} type="search" value={query} maxLength={100} autoComplete="off" aria-describedby={`${ids}-find`} onChange={event => setQuery(event.target.value)} /></label>
          <p id={`${ids}-find`} className="ops-muted">{familyCopy.findHelp}</p>
          {shown.length ? <ul>{shown.map(person => {
            const identity = identityOf(person.id), label = labelOf(person, identity), open = !!record && family!.parent === person.id;
            return <li key={person.id} data-open={open ? 'true' : undefined}>
              <div><strong>{person.display_name}</strong><span>{identity ?? text.unidentified}</span></div>
              {confirming === person.id ? <div className="admin-families-confirm" role="group" aria-labelledby={`${ids}-confirm`}>
                <p id={`${ids}-confirm`}>{copy.newCardConfirm(label)}</p>
                <button type="button" className="admin-classes-primary" onClick={() => { setConfirming(null); issue(person, label, () => true); }}>{familyCopy.giveCard}</button>
                <button ref={keep} type="button" onClick={() => { back.current = `${ids}-new-${person.id}`; setConfirming(null); }}>{familyCopy.keepCard}</button>
              </div> : <div className="admin-families-actions">
                {auth.roles.includes('admin') && actor.current && <button type="button" aria-label={familyCopy.openFor(person.display_name)} aria-expanded={open} aria-controls={open ? `family-record-${person.id}` : undefined} onClick={event => {
                  familyTrigger.current = event.currentTarget; setFamily({ actor: actor.current!, parent: person.id });
                }}>{familyCopy.open}</button>}
                <button id={`${ids}-new-${person.id}`} type="button" disabled={state.busy !== null || !identity} onClick={() => setConfirming(person.id)}>{state.busy === person.id ? copy.newCardBusy : copy.newCard}</button>
              </div>}
            </li>; })}</ul>
            : <p>{familyCopy.noMatch(query.trim())} <button type="button" onClick={() => { setQuery(''); find.current?.focus(); }}>{familyCopy.clear}</button></p>}
        </div>
        {record && <FamilyRecord key={`${actor.current}:${family!.parent}`} parent={family!.parent} onClose={() => { setFamily(null); familyTrigger.current?.focus(); }} />}
      </div>
      {errorAndCard}
    </section>;
  }
  return <details className="ops-panel">
    <summary ref={summary}>{text.title}</summary><p>{text.help}</p>
    {loadState}
    <ul className="ops-staff-list">{parents.map(person => {
      const identity = identityOf(person.id);
      const label = labelOf(person, identity);
      return <li key={person.id}>
      <span><strong>{person.display_name}</strong><small>{identity ? label : text.unidentified}</small></span>
      <button type="button" disabled={state.busy !== null || !identity} onClick={() => issue(person, label, message => window.confirm(message))}>{state.busy === person.id ? copy.newCardBusy : copy.newCard}</button>
    </li>; })}</ul>
    {errorAndCard}
  </details>;
}

/** M6 find: a parent's name or linked child (name or class code), any case; an empty query keeps everyone. */
export function matchesParent(query: string, name: string, identity: string | null): boolean {
  const q = query.trim().toLocaleLowerCase();
  return !q || `${name} ${identity ?? ''}`.toLocaleLowerCase().includes(q);
}
