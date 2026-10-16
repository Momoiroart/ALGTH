import { useState } from 'react';
import { useSearchParams } from 'react-router';
import { useQuery } from '@tanstack/react-query';
import { getSupabaseClient } from '../../lib/backend-client';
import { useAuth } from '../auth/AuthProvider';
import type { OpsData, Row } from './useOps';
import { auditActionLabel, auditActionLabels, historyCopy, loadAuditPage, readableAuditEvent, validAuditFilters, type AuditFilters, type HistoryData } from './auditHistory';

export function AuditEventDetails({ event, data, locale }: { event: Row; data: HistoryData; locale: 'en' | 'th' }) {
  const copy = historyCopy(locale), display = readableAuditEvent(event,data,locale);
  return <div><strong>{display.title}</strong>
    {display.changes.map(change => <p key={change.label}><strong>{change.label}: </strong>{copy.before}: {change.before} → {copy.after}: {change.after}</p>)}
    {display.reason ? <p><strong>{copy.reason}: </strong>{display.reason}</p> : ['session.edited','session.rescheduled','session.cancelled'].includes(event.action) && <p className="ops-muted">{copy.legacy}</p>}
    <details><summary style={{ minHeight: 44, cursor: 'pointer' }}>{copy.details}</summary><pre style={{ whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>{JSON.stringify(event.detail ?? { before: event.before, after: event.after },null,2)}</pre></details>
  </div>;
}

export function AuditHistory({ data }: { data: OpsData }) {
  const [params,setParams] = useSearchParams();
  // Keying this view makes browser Back/Forward restore the applied filters without stale page state.
  return <AuditHistoryView key={params.toString()} data={data} initial={{ action: params.get('action') ?? '', actor: params.get('actor') ?? '', from: params.get('from') ?? '', to: params.get('to') ?? '', session: params.get('session') ?? '' }} apply={filters => {
    const next = new URLSearchParams();
    Object.entries(filters).forEach(([key,value]) => { if (value) next.set(key,value); });
    setParams(next);
  }} />;
}

function AuditHistoryView({ data, initial, apply }: { data: OpsData; initial: AuditFilters; apply: (filters: AuditFilters) => void }) {
  const auth = useAuth(), copy = historyCopy(auth.locale);
  const [draft,setDraft] = useState(initial), [page,setPage] = useState(0);
  const valid = validAuditFilters(initial);
  const query = useQuery({ queryKey: ['audit-history',auth.session?.user.id,auth.profile?.org_id,initial,page], enabled: !!auth.profile && auth.roles.includes('admin') && valid,
    queryFn: async () => loadAuditPage(await getSupabaseClient(),auth.profile!.org_id,initial,page) });
  const control = { minHeight: 44 };
  const actions = auditActionLabels(auth.locale);
  const date = (value: string) => new Intl.DateTimeFormat(auth.locale === 'en' ? 'en-GB' : 'th-TH', { timeZone: 'Asia/Bangkok', year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }).format(new Date(value));
  return <section aria-label={copy.title}><h2>{copy.title}</h2><p>{copy.help}</p>
    {initial.session && <p>{copy.meeting} · {initial.session}</p>}
    <form style={{ display: 'flex', gap: 12, flexWrap: 'wrap', alignItems: 'end', marginBottom: 16 }} onSubmit={event => { event.preventDefault(); setPage(0); apply(draft); }}>
      <label>{copy.action}<select style={control} value={draft.action} onChange={e => setDraft({...draft,action:e.target.value})}><option value="">{copy.all}</option>{Object.keys(actions).map(action => <option key={action} value={action}>{auditActionLabel(action,auth.locale)}</option>)}{draft.action && !(draft.action in actions) && <option value={draft.action}>{draft.action}</option>}</select></label>
      <label>{copy.actor}<select style={control} value={draft.actor} onChange={e => setDraft({...draft,actor:e.target.value})}><option value="">{copy.everyone}</option>{data.profiles.map(profile => <option key={profile.id} value={profile.id}>{profile.display_name}</option>)}</select></label>
      <label>{copy.from}<input style={control} type="date" value={draft.from} onChange={e => setDraft({...draft,from:e.target.value})}/></label>
      <label>{copy.to}<input style={control} type="date" min={draft.from || undefined} value={draft.to} onChange={e => setDraft({...draft,to:e.target.value})}/></label>
      <button style={control} type="submit">{copy.apply}</button><button style={control} type="button" onClick={() => apply({action:'',actor:'',from:'',to:'',session:''})}>{copy.clear}</button>
    </form>
    {!valid ? <p role="alert">{copy.invalid}</p> : query.isPending ? <p role="status">{copy.loading}</p> : query.isError ? <div role="alert"><p>{copy.error}</p><button style={control} type="button" onClick={() => void query.refetch()}>{copy.retry}</button></div> : <>
      <p role="status">{copy.page(page+1)}{query.isFetching ? ` · ${copy.loading}` : ''}</p>
      {!query.data?.rows.length ? <p>{copy.empty}</p> : <ol className="ops-sessions">{query.data.rows.map(event => <li key={event.id} style={{ display: 'block', overflowWrap: 'anywhere' }}><p><time dateTime={event.created_at}>{date(event.created_at)}</time> · {event.actor_id ? data.profiles.find(p => p.id === event.actor_id)?.display_name ?? event.actor_id : copy.system}</p><AuditEventDetails event={event} data={data} locale={auth.locale}/></li>)}</ol>}
      <nav aria-label={copy.title} style={{ display: 'flex', gap: 12 }}><button style={control} type="button" disabled={page === 0 || query.isFetching} onClick={() => setPage(page-1)}>{copy.previous}</button><button style={control} type="button" disabled={!query.data?.hasNext || query.isFetching} onClick={() => setPage(page+1)}>{copy.next}</button></nav>
    </>}
  </section>;
}
