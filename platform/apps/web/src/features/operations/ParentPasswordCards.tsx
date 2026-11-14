import { useQuery } from '@tanstack/react-query';
import { focusAuditAccount } from './auditAccountFocus';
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
import { FamilyAttentionBand } from './admin-v2/FamilyAttentionBand';
import { loadFamilyAttention, parentKids, parentState } from './admin-v2/familyAttention';
export function ParentPasswordCards({ data, accountTarget }: { data: OpsData; accountTarget?: string | null }) {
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
  const targetVisible = !!accountTarget && parents.some(person => person.id === accountTarget);
  useEffect(() => {
    if (targetVisible) setQuery('');
  }, [accountTarget, targetVisible]);
  const focusedTarget = useRef<string | null>(null);
  useEffect(() => {
    if (!targetVisible) { focusedTarget.current = null; return; }
    if (!query && focusedTarget.current !== accountTarget && focusAuditAccount(accountTarget!)) focusedTarget.current = accountTarget!;
  });
  const org = auth.profile?.org_id;
  const links = useQuery({ queryKey: ['parent-card-links', actor.current, org], enabled: !!org && parents.length > 0,
    staleTime: 0, retry: false,
    queryFn: async () => {
      const client = await getSupabaseClient();
      return readAllRows<ParentLink>(() => client.from('guardian_links').select('guardian_id,student_id,org_id,verified_at').eq('org_id', org!), uuidKeys('guardian_id', 'student_id', 'org_id'));
    },
  });
  const admin = auth.roles.includes('admin');
  // Card a7-families: the "families need you" box is admin only and read once per visit, in one size-limited call.
  const attention = useQuery({ queryKey: ['family-attention', actor.current, org], enabled: preview && admin && !!org && !!actor.current,
    staleTime: 0, retry: false, queryFn: async () => loadFamilyAttention(await getSupabaseClient()) });
  const openFamily = (parent: string, trigger: HTMLButtonElement) => {
    if (!actor.current) return;
    familyTrigger.current = trigger; setFamily({ actor: actor.current, parent });
  };
  const band = preview && admin ? <FamilyAttentionBand attention={attention.data} failed={attention.isError} locale={auth.locale} id={ids} now={new Date()}
    onParent={(parent, trigger) => { if (!parents.some(person => person.id === parent)) return; setQuery(''); openFamily(parent, trigger); }}
    retry={() => void attention.refetch()} /> : null;
  if (!parents.length) return preview ? <section id="families" tabIndex={-1} className="admin-v2 admin-families" aria-label={familyCopy.pageTitle}>
    <header><p className="ops-muted">{familyCopy.pageHelp}</p></header>{band}<p>{familyCopy.noParents}</p></section> : null;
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
    const linksReady = links.isSuccess && !links.isFetching;
    const kidsOf = (person: string) => linksReady ? parentKids(data, links.data, person, org!) : [];
    const signedIn = new Set(attention.data?.signed_in ?? []);
    const shown = parents.filter(person => matchesParent(query, person.display_name,
      `${identityOf(person.id) ?? ''} ${kidsOf(person.id).map(kid => `${kid.name} ${kid.classes.join(' ')}`).join(' ')}`));
    const record = family && family.actor === actor.current && parents.some(person => person.id === family.parent);
    const recordParent = record ? parents.find(person => person.id === family!.parent)! : null;
    const recordIdentity = recordParent ? identityOf(recordParent.id) : null;
    const stateText = { unchecked: familyCopy.unchecked, not_signed_in: familyCopy.notSignedIn, signed_in: familyCopy.signedIn } as const;
    return <section id="families" tabIndex={-1} ref={summary} className="admin-v2 admin-families" aria-label={familyCopy.pageTitle}>
      <header><p className="ops-muted">{familyCopy.pageHelp}</p><p role="status">{query.trim() ? familyCopy.shownOf(shown.length, parents.length) : familyCopy.count(parents.length)}</p></header>
      {band}
      {loadState}
      <div className="admin-families-layout" data-record={record ? 'open' : undefined}>
        <div className="admin-families-list">
          <label className="ops-field">{familyCopy.find}<input ref={find} type="search" value={query} maxLength={100} autoComplete="off" aria-describedby={`${ids}-find`} onChange={event => setQuery(event.target.value)} /></label>
          <p id={`${ids}-find`} className="ops-muted">{familyCopy.findHelp}</p>
          {shown.length ? <ul>{shown.map(person => {
            const identity = identityOf(person.id), label = labelOf(person, identity), open = !!record && family!.parent === person.id;
            const kids = kidsOf(person.id), sign = attention.isSuccess && linksReady ? parentState(kids, signedIn.has(person.id)) : null;
            return <li key={person.id} id={accountTarget === person.id ? `account-${person.id}` : undefined} tabIndex={accountTarget === person.id ? -1 : undefined} data-open={open ? 'true' : undefined}>
              <div><strong>{person.display_name}</strong>
                {!linksReady ? <span>{text.unidentified}</span> : kids.length ? <span className="admin-families-kids">{kids.map(kid => <span key={kid.id}>{kid.name}
                  {kid.classes.map(cls => <span key={cls} className="admin-families-chip">{cls}</span>)}</span>)}</span> : <span className="ops-muted">{familyCopy.noKids}</span>}
                {sign && <span className="admin-families-state" data-tone={sign === 'signed_in' ? undefined : 'warn'}>{stateText[sign]}</span>}</div>
              {confirming === person.id ? <div className="admin-families-confirm" role="group" aria-labelledby={`${ids}-confirm`}>
                <p id={`${ids}-confirm`}>{copy.newCardConfirm(label)}</p>
                <button type="button" className="admin-classes-primary" onClick={() => { setConfirming(null); issue(person, label, () => true); }}>{familyCopy.giveCard}</button>
                <button ref={keep} type="button" onClick={() => { back.current = `${ids}-new-${person.id}`; setConfirming(null); }}>{familyCopy.keepCard}</button>
              </div> : <div className="admin-families-actions">
                {admin && actor.current && <button type="button" aria-label={familyCopy.openFor(person.display_name)} aria-expanded={open} aria-controls={open ? `family-record-${person.id}` : undefined}
                  onClick={event => openFamily(person.id, event.currentTarget)}>{familyCopy.open}</button>}
                <button id={`${ids}-new-${person.id}`} type="button" aria-label={state.busy === person.id ? undefined : familyCopy.newCardFor(String(person.display_name))} disabled={state.busy !== null || !identity} onClick={() => setConfirming(person.id)}>{state.busy === person.id ? copy.newCardBusy : copy.newCard}</button>
              </div>}
            </li>; })}</ul>
            : <p>{familyCopy.noMatch(query.trim())} <button type="button" onClick={() => { setQuery(''); find.current?.focus(); }}>{familyCopy.clear}</button></p>}
        </div>
        {recordParent && <FamilyRecord key={`${actor.current}:${recordParent.id}`} parent={recordParent.id} onClose={() => { setFamily(null); familyTrigger.current?.focus(); }}
          kidClasses={Object.fromEntries(kidsOf(recordParent.id).map(kid => [kid.id, kid.classes]))}
          newCard={{ label: state.busy === recordParent.id ? copy.newCardBusy : copy.newCard, disabled: state.busy !== null || !recordIdentity,
            // The ask stays in the parent's row, so a search that hides the row is cleared first.
            onClick: () => { if (!shown.some(person => person.id === recordParent.id)) setQuery(''); setConfirming(recordParent.id); } }} />}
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
      return <li key={person.id} id={accountTarget === person.id ? `account-${person.id}` : undefined} tabIndex={-1}>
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
