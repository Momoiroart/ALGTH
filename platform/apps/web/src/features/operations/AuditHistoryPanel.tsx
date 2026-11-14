import { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { getSupabaseClient } from '../../lib/backend-client';
import { useAuth } from '../auth/AuthProvider';
import type { OpsData, Row } from './useOps';
import { auditActionGroups, auditActionLabel, auditActionOptions, auditEntityLabel, auditMeetingTitle, auditSubjects, historyCopy, loadAuditPage, readableAuditEvent, validAuditFilters, type AuditFilters, type HistoryData } from './auditHistory';
import { useSharedAdminWorkspace } from './admin-v2/useAdminWorkspace';
import { bangkokDay } from './calendarModel';
import { auditRecord } from './auditRecord';
import { auditPageEn, auditPageTh } from './admin-v2/log-audit.i18n';
import './admin-v2/school-today.css';
import './admin-v2/catalog-pages.css';
import './admin-v2/log-audit.css';

/** `preview` (new admin view, step 6): the row's sentence names the change, so no title; each change is one struck "before → after" line.
 * One change shows no field name, as in the approved mock; several changes keep their names so each line still says what changed. */
export function AuditEventDetails({ event, data, locale, preview = false }: { event: Row; data: HistoryData; locale: 'en' | 'th'; preview?: boolean }) {
  const copy = historyCopy(locale), display = readableAuditEvent(event,data,locale), named = display.changes.length > 1;
  return <div>{!preview && <strong>{event.entity ? `${auditEntityLabel(event.entity,locale)} · ` : ''}{display.title}</strong>}
    {preview ? display.changes.length > 0 && <ul className="admin-audit-changes">{display.changes.map(change => <li key={change.label}>
      <span className={named ? 'admin-audit-field' : 'school-today-sr-only'}>{change.label}: </span><span className="school-today-sr-only">{copy.before}: </span>
      {change.before === copy.unknown ? <span className="admin-audit-unknown">{change.before}</span> : <s>{change.before}</s>} <span aria-hidden="true">→</span><span className="school-today-sr-only">, {copy.after}:</span> <ins>{change.after}</ins></li>)}</ul>
      : display.changes.map(change => <p key={change.label}><strong>{change.label}: </strong>{copy.before}: {change.before} → {copy.after}: {change.after}</p>)}
    {display.reason ? <p><strong>{copy.reason}: </strong>{display.reason}</p> : ['session.edited','session.rescheduled','session.cancelled'].includes(event.action) && <p className="ops-muted">{copy.legacy}</p>}
    <details><summary style={{ minHeight: 44, cursor: 'pointer' }}>{copy.details}</summary><p>{copy.reference}: {event.entity_id}</p><pre style={{ whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>{JSON.stringify(event.detail ?? { before: event.before, after: event.after },null,2)}</pre></details>
  </div>;
}

export function AuditHistory({ data }: { data: OpsData }) {
  const [params,setParams] = useSearchParams();
  // Keying this view on the form's filters makes browser Back/Forward restore them without stale page state.
  // Subject and list views are left out of the key so their buttons stay mounted and keep keyboard focus.
  const formKey = ['action','actor','from','to','session'].map(key => params.get(key) ?? '').join('|');
  return <AuditHistoryView key={formKey} data={data} initial={{ action: params.get('action') ?? '', actor: params.get('actor') ?? '', from: params.get('from') ?? '', to: params.get('to') ?? '', session: params.get('session') ?? '', subject: params.get('subject') ?? '', lists: params.get('lists') ?? '' }} apply={filters => {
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
  // A new subject or list switch starts again from the first page (set while rendering, so no stale page is fetched).
  const scope = `${initial.subject ?? ''}|${initial.lists ?? ''}`, [shownScope,setShownScope] = useState(scope);
  if (shownScope !== scope) { setShownScope(scope); setPage(0); }
  const valid = validAuditFilters(initial);
  const query = useQuery({ queryKey: ['audit-history',auth.session?.user.id,auth.profile?.org_id,initial,page,preview], enabled: !!auth.profile && auth.roles.includes('admin') && valid,
    placeholderData: keepPreviousData,
    queryFn: async () => loadAuditPage(await getSupabaseClient(),auth.profile!.org_id,initial,page,preview) });
  const control = { minHeight: 44 };
  const date = (value: string) => new Intl.DateTimeFormat(auth.locale === 'en' ? 'en-GB' : 'th-TH', { timeZone: 'Asia/Bangkok', year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }).format(new Date(value));
  const ap = auth.locale === 'en' ? auditPageEn : auditPageTh, intlLocale = auth.locale === 'en' ? 'en-GB' : 'th-TH';
  // New view: the Action list follows the subject button and is grouped by subject; the older view keeps its one plain list.
  const groups = useMemo(() => preview ? auditActionGroups(auth.locale, initial.subject || undefined, ap.anyRecord) : [{ subject: '', options: auditActionOptions(auth.locale) }], [auth.locale, preview, initial.subject, ap]);
  const actionLabel = (action: string) => preview && ap.anyRecord[action] || auditActionLabel(action, auth.locale);
  const dayTitle = new Intl.DateTimeFormat(intlLocale, { timeZone: 'Asia/Bangkok', weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  const clock = new Intl.DateTimeFormat(intlLocale, { timeZone: 'Asia/Bangkok', hour: '2-digit', minute: '2-digit' });
  const actor = (event: Row) => event.actor_id ? data.profiles.find(p => p.id === event.actor_id)?.display_name ?? event.actor_id : copy.system;
  // Subject and list views have their own visible controls, so they are not counted here.
  const filtersOn = [initial.action, initial.actor, initial.from, initial.to, initial.session].filter(Boolean).length;
  const dayOnly = new Intl.DateTimeFormat(intlLocale, { timeZone: 'UTC', day: 'numeric', month: 'short', year: 'numeric' }), fmt = (s: string) => dayOnly.format(new Date(s));
  const dates = initial.from && initial.to ? `${fmt(initial.from)} – ${fmt(initial.to)}` : initial.from ? ap.fromDay(fmt(initial.from)) : initial.to ? ap.toDay(fmt(initial.to)) : ap.anyDate;
  const person = initial.actor ? data.profiles.find(p => p.id === initial.actor)?.display_name ?? initial.actor : ap.everyone;
  const summary = `${ap.personDates(person, dates)}${initial.action ? ` · ${actionLabel(initial.action)}` : ''}`;
  const sentence = (event: Row) => {
    const did = ap.did[event.action] ?? ap.did[`${event.action} ${event.entity}`];
    return <><b>{actor(event)}</b> {did ?? `· ${event.entity ? `${auditEntityLabel(event.entity,auth.locale)} · ` : ''}${auditActionLabel(event.action,auth.locale)}`}</>;
  };
  const today = bangkokDay(new Date());
  const recordLink = (event: Row) => {
    const record = auditRecord(event, data, auth.locale, auth.session?.user.id, auth.profile?.org_id, preview);
    return record && <> · {record.href ? <Link to={record.href}>{record.label}</Link> : <span>{record.label}</span>}</>;
  };
  // New view: one heading per Bangkok day; rows keep the server's newest-first order.
  const days = (query.data?.rows ?? []).reduce<[string, Row[]][]>((groups, event) => {
    const day = bangkokDay(event.created_at), last = groups.at(-1);
    if (last?.[0] === day) last[1].push(event); else groups.push([day, [event]]);
    return groups;
  }, []);
  const filterButtons = <><button style={control} className={preview ? 'primary' : undefined} type="submit">{copy.apply}</button><button style={control} type="button" onClick={() => apply({action:'',actor:'',from:'',to:'',session:'',subject:initial.subject,lists:initial.lists})}>{copy.clear}</button></>;
  const hidden = query.data?.hiddenToday ?? 0;
  const form = <form className={preview ? 'admin-audit-filters' : undefined} aria-label={preview ? ap.filters : undefined} style={preview ? undefined : { display: 'flex', gap: 12, flexWrap: 'wrap', alignItems: 'end', marginBottom: 16 }} onSubmit={event => { event.preventDefault(); setPage(0); apply({...draft, subject: initial.subject, lists: initial.lists}); }}>
      <label>{copy.action}<select style={control} value={draft.action} onChange={e => setDraft({...draft,action:e.target.value})}><option value="">{copy.all}</option>{groups.map(group => {
        const options = group.options.map(option => <option key={option.value} value={option.value}>{option.label}</option>);
        return group.subject ? <optgroup key={group.subject} label={group.subject === 'any' ? ap.anyGroup : ap.subjects[group.subject]}>{options}</optgroup> : options;
      })}{draft.action && !groups.some(group => group.options.some(option => option.value === draft.action)) &&<option value={draft.action}>{actionLabel(draft.action)}</option>}</select></label>
      <label>{copy.actor}<select style={control} value={draft.actor} onChange={e => setDraft({...draft,actor:e.target.value})}><option value="">{copy.everyone}</option>{data.profiles.map(profile => <option key={profile.id} value={profile.id}>{profile.display_name}</option>)}</select></label>
      <label>{copy.from}<input style={control} type="date" value={draft.from} onChange={e => setDraft({...draft,from:e.target.value})}/></label>
      <label>{copy.to}<input style={control} type="date" min={draft.from || undefined} value={draft.to} onChange={e => setDraft({...draft,to:e.target.value})}/></label>
      {preview ? <div className="admin-audit-filter-actions">{filterButtons}{filtersOn > 0 && <span>{ap.filtersOn(filtersOn)}</span>}</div> : filterButtons}
    </form>;
  return <section aria-label={copy.title} className={preview ? 'admin-audit' : undefined}><h2 className={preview ? 'school-today-sr-only' : undefined}>{copy.title}</h2><p className={preview ? 'admin-audit-help' : undefined}>{preview ? ap.help : copy.help}</p>
    {initial.session && <p>{copy.meeting} · {auditMeetingTitle(initial.session,data,auth.locale)}</p>}
    {preview ? <>
      <div className="admin-audit-subjects" role="group" aria-label={ap.subject}>{['', ...auditSubjects].map(subject => <button key={subject} type="button" aria-pressed={(initial.subject ?? '') === subject} onClick={() => apply({...initial, subject})}>{ap.subjects[subject || 'all']}</button>)}</div>
      <div className="admin-audit-controls">
        <label className="admin-audit-lists"><input type="checkbox" checked={!!initial.lists} onChange={e => apply({...initial, lists: e.target.checked ? '1' : ''})} />{ap.showLists}</label>
        <details className="admin-audit-more" open={filtersOn > 0}><summary>{summary}</summary>{form}</details>
      </div>
      {!initial.lists && hidden > 0 && <p className="admin-audit-hidden">{ap.hidden(hidden)}</p>}
    </> : form}
    {!valid ? <p role="alert">{copy.invalid}</p> : query.isPending ? <p role="status">{copy.loading}</p> : query.isError ? <div role="alert"><p>{copy.error}</p><button style={control} type="button" onClick={() => void query.refetch()}>{copy.retry}</button></div> : <>
      <p role="status">{query.isPlaceholderData ? copy.loading : copy.page(page+1)}{query.isFetching && !query.isPlaceholderData ? ` · ${copy.loading}` : ''}</p>
      {!query.data?.rows.length ? <p>{copy.empty}</p> : preview ? <ol className="admin-audit-days" aria-busy={query.isFetching}>{days.map(([day, rows]) => <li key={day}>
        <h3>{day === today ? `${ap.today} · ` : ''}{dayTitle.format(new Date(rows[0].created_at))}</h3>
        <ol className="admin-audit-events">{rows.map(event => <li key={event.id}><time dateTime={event.created_at}>{clock.format(new Date(event.created_at))}</time>
          <div><span className="admin-audit-subject">{ap.subjects[event.subject] ?? ap.subjects.other}</span><p className="admin-audit-line">{sentence(event)}{recordLink(event)}</p>
            <AuditEventDetails event={event} data={data} locale={auth.locale} preview /></div></li>)}</ol>
      </li>)}</ol> : <ol className="ops-sessions" aria-busy={query.isFetching}>{query.data.rows.map(event => <li key={event.id} style={{ display: 'block', overflowWrap: 'anywhere' }}><p><time dateTime={event.created_at}>{date(event.created_at)}</time> · {event.actor_id ? data.profiles.find(p => p.id === event.actor_id)?.display_name ?? event.actor_id : copy.system}</p><AuditEventDetails event={event} data={data} locale={auth.locale} preview={preview}/></li>)}</ol>}
    </>}
    <nav aria-label={copy.title} className={preview ? 'admin-audit-pager' : undefined} style={{ display: 'flex', gap: 12 }}><button style={control} type="button" aria-disabled={page === 0 || query.isFetching} onClick={() => { if (page > 0 && !query.isFetching) setPage(page-1); }}>{copy.previous}</button><button style={control} type="button" aria-disabled={!valid || !query.data?.hasNext || query.isFetching || query.isError} onClick={() => { if (valid && query.data?.hasNext && !query.isFetching && !query.isError) setPage(page+1); }}>{copy.next}</button></nav>
  </section>;
}
