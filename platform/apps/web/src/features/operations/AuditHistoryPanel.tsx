import { useState } from 'react';
import { useSearchParams } from 'react-router';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { getSupabaseClient } from '../../lib/backend-client';
import { useAuth } from '../auth/AuthProvider';
import type { OpsData, Row } from './useOps';
import { auditActionLabel, auditActionLabels, auditEntityLabel, auditMeetingTitle, historyCopy, loadAuditPage, readableAuditEvent, validAuditFilters, type AuditFilters, type HistoryData } from './auditHistory';
import { AuditChanges } from './admin-v2/audit-changes';
import { useSharedAdminWorkspace } from './admin-v2/useAdminWorkspace';
import { bangkokDay } from './calendarModel';
import { auditPageEn, auditPageTh } from './admin-v2/log-audit.i18n';
import './admin-v2/school-today.css';
import './admin-v2/log-audit.css';

export function AuditEventDetails({ event, data, locale, preview = false }: { event: Row; data: HistoryData; locale: 'en' | 'th'; preview?: boolean }) {
  const copy = historyCopy(locale), display = readableAuditEvent(event,data,locale);
  return <div><strong>{event.entity ? `${auditEntityLabel(event.entity,locale)} · ` : ''}{display.title}</strong>
    {preview ? <AuditChanges changes={display.changes} locale={locale} contextName={`${display.title} · ${copy.reference}: ${event.id}`} /> : display.changes.map(change => <p key={change.label}><strong>{change.label}: </strong>{copy.before}: {change.before} → {copy.after}: {change.after}</p>)}
    {display.reason ? <p><strong>{copy.reason}: </strong>{display.reason}</p> : ['session.edited','session.rescheduled','session.cancelled'].includes(event.action) && <p className="ops-muted">{copy.legacy}</p>}
    <details><summary style={{ minHeight: 44, cursor: 'pointer' }}>{copy.details}</summary><p>{copy.reference}: {event.entity_id}</p><pre style={{ whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>{JSON.stringify(event.detail ?? { before: event.before, after: event.after },null,2)}</pre></details>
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
  const workspace = useSharedAdminWorkspace();
  const preview = workspace.enabled && auth.roles.includes('admin');
  const [draft,setDraft] = useState(initial), [page,setPage] = useState(0);
  const valid = validAuditFilters(initial);
  const query = useQuery({ queryKey: ['audit-history',auth.session?.user.id,auth.profile?.org_id,initial,page], enabled: !!auth.profile && auth.roles.includes('admin') && valid,
    placeholderData: keepPreviousData,
    queryFn: async () => loadAuditPage(await getSupabaseClient(),auth.profile!.org_id,initial,page) });
  const control = { minHeight: 44 };
  const actions = auditActionLabels(auth.locale);
  const date = (value: string) => new Intl.DateTimeFormat(auth.locale === 'en' ? 'en-GB' : 'th-TH', { timeZone: 'Asia/Bangkok', year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }).format(new Date(value));
  const ap = auth.locale === 'en' ? auditPageEn : auditPageTh, intlLocale = auth.locale === 'en' ? 'en-GB' : 'th-TH';
  const dayTitle = new Intl.DateTimeFormat(intlLocale, { timeZone: 'Asia/Bangkok', weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  const clock = new Intl.DateTimeFormat(intlLocale, { timeZone: 'Asia/Bangkok', hour: '2-digit', minute: '2-digit' });
  const actor = (event: Row) => event.actor_id ? data.profiles.find(p => p.id === event.actor_id)?.display_name ?? event.actor_id : copy.system;
  const filtersOn = Object.values(initial).filter(Boolean).length;
  // New view: one heading per Bangkok day; rows keep the server's newest-first order.
  const days = (query.data?.rows ?? []).reduce<[string, Row[]][]>((groups, event) => {
    const day = bangkokDay(event.created_at), last = groups.at(-1);
    if (last?.[0] === day) last[1].push(event); else groups.push([day, [event]]);
    return groups;
  }, []);
  const filterButtons = <><button style={control} className={preview ? 'primary' : undefined} type="submit">{copy.apply}</button><button style={control} type="button" onClick={() => apply({action:'',actor:'',from:'',to:'',session:''})}>{copy.clear}</button></>;
  return <section aria-label={copy.title} className={preview ? 'admin-audit' : undefined}><h2 className={preview ? 'school-today-sr-only' : undefined}>{copy.title}</h2><p>{copy.help}</p>
    {initial.session && <p>{copy.meeting} · {auditMeetingTitle(initial.session,data,auth.locale)}</p>}
    <form className={preview ? 'admin-audit-filters' : undefined} aria-label={preview ? ap.filters : undefined} style={preview ? undefined : { display: 'flex', gap: 12, flexWrap: 'wrap', alignItems: 'end', marginBottom: 16 }} onSubmit={event => { event.preventDefault(); setPage(0); apply(draft); }}>
      <label>{copy.action}<select style={control} value={draft.action} onChange={e => setDraft({...draft,action:e.target.value})}><option value="">{copy.all}</option>{Object.keys(actions).map(action => <option key={action} value={action}>{auditActionLabel(action,auth.locale)}</option>)}{draft.action && !(draft.action in actions) && <option value={draft.action}>{draft.action}</option>}</select></label>
      <label>{copy.actor}<select style={control} value={draft.actor} onChange={e => setDraft({...draft,actor:e.target.value})}><option value="">{copy.everyone}</option>{data.profiles.map(profile => <option key={profile.id} value={profile.id}>{profile.display_name}</option>)}</select></label>
      <label>{copy.from}<input style={control} type="date" value={draft.from} onChange={e => setDraft({...draft,from:e.target.value})}/></label>
      <label>{copy.to}<input style={control} type="date" min={draft.from || undefined} value={draft.to} onChange={e => setDraft({...draft,to:e.target.value})}/></label>
      {preview ? <div className="admin-audit-filter-actions">{filterButtons}{filtersOn > 0 && <span>{ap.filtersOn(filtersOn)}</span>}</div> : filterButtons}
    </form>
    {!valid ? <p role="alert">{copy.invalid}</p> : query.isPending ? <p role="status">{copy.loading}</p> : query.isError ? <div role="alert"><p>{copy.error}</p><button style={control} type="button" onClick={() => void query.refetch()}>{copy.retry}</button></div> : <>
      <p role="status">{query.isPlaceholderData ? copy.loading : copy.page(page+1)}{query.isFetching && !query.isPlaceholderData ? ` · ${copy.loading}` : ''}</p>
      {!query.data?.rows.length ? <p>{copy.empty}</p> : preview ? <ol className="admin-audit-days" aria-busy={query.isFetching}>{days.map(([day, rows]) => <li key={day}>
        <h3>{dayTitle.format(new Date(rows[0].created_at))}</h3>
        <ol className="admin-audit-events">{rows.map(event => <li key={event.id}><time dateTime={event.created_at}>{clock.format(new Date(event.created_at))}</time>
          <div><p className="admin-audit-actor">{actor(event)}</p><AuditEventDetails event={event} data={data} locale={auth.locale} preview /></div></li>)}</ol>
      </li>)}</ol> : <ol className="ops-sessions" aria-busy={query.isFetching}>{query.data.rows.map(event => <li key={event.id} style={{ display: 'block', overflowWrap: 'anywhere' }}><p><time dateTime={event.created_at}>{date(event.created_at)}</time> · {event.actor_id ? data.profiles.find(p => p.id === event.actor_id)?.display_name ?? event.actor_id : copy.system}</p><AuditEventDetails event={event} data={data} locale={auth.locale} preview={preview}/></li>)}</ol>}
    </>}
    <nav aria-label={copy.title} className={preview ? 'admin-audit-pager' : undefined} style={{ display: 'flex', gap: 12 }}><button style={control} type="button" aria-disabled={page === 0 || query.isFetching} onClick={() => { if (page > 0 && !query.isFetching) setPage(page-1); }}>{copy.previous}</button><button style={control} type="button" aria-disabled={!valid || !query.data?.hasNext || query.isFetching || query.isError} onClick={() => { if (valid && query.data?.hasNext && !query.isFetching && !query.isError) setPage(page+1); }}>{copy.next}</button></nav>
  </section>;
}
