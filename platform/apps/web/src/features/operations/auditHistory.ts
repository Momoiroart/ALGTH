import { historyEn } from '../../i18n/history.en';
import { historyTh } from '../../i18n/history.th';
import { classRegisterEn } from '../../i18n/class-register.en';
import { classRegisterTh } from '../../i18n/class-register.th';
import { AUDIT_ACTION_KEYS, auditActionNamesEn,auditActionNamesTh, auditEntityNamesEn, auditEntityNamesTh, auditFallbackEn, auditFallbackTh } from '../../i18n/audit-actions';
import type { Row } from './useOps';
import { getSupabaseClient } from '../../lib/backend-client';
import { bangkokDay } from './calendarModel';

export type HistoryData = { profiles: Row[]; rooms: Row[] };
export const historyCopy = (locale: 'en' | 'th') => locale === 'en' ? historyEn : historyTh;
export const auditActionLabels = (locale: 'en' | 'th'): Record<string,string> => {
  const copy = locale === 'en' ? classRegisterEn : classRegisterTh;
  return { insert: copy.eventCreated, update: copy.eventUpdated, delete: copy.eventRemoved, ...copy.events, ...historyCopy(locale).actions };
};
// Every known key gets a plain name; an unknown key gets a humane generic name, never the raw key.
export const auditEntityLabel = (entity: string, locale: 'en' | 'th') =>
  (historyCopy(locale).entities as Record<string,string>)[entity] ?? (locale === 'en' ? auditEntityNamesEn : auditEntityNamesTh)[entity] ?? (locale === 'en' ? auditFallbackEn : auditFallbackTh).entity;
export function auditMeetingTitle(sessionId: string, data: HistoryData & { sessions: Row[]; classes: Row[] }, locale: 'en' | 'th') {
  const session = data.sessions.find(row => row.id === sessionId);
  if (!session) return historyCopy(locale).meetingUnavailable;
  const cls = data.classes.find(row => row.id === session.class_id);
  const when = new Intl.DateTimeFormat(locale === 'en' ? 'en-GB' : 'th-TH', { timeZone: 'Asia/Bangkok', year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }).format(new Date(session.starts_at));
  return [cls?.name ?? historyCopy(locale).entities.sessions, when, data.profiles.find(row => row.id === session.teacher_id)?.display_name, data.rooms.find(row => row.id === session.room_id)?.name].filter(Boolean).join(' · ');
}
export const auditActionLabel = (action: string, locale: 'en' | 'th') =>
  auditActionLabels(locale)[action] ?? (locale === 'en' ? auditActionNamesEn : auditActionNamesTh)[action] ?? (locale === 'en' ? auditFallbackEn : auditFallbackTh).action;
/** The Action filter: every action the app writes or names, by its plain name, in name order. */
export function auditActionOptions(locale: 'en' | 'th') {
  const keys = new Set<string>([...AUDIT_ACTION_KEYS, ...Object.keys(auditActionLabels(locale))]);
  const collator = new Intl.Collator(locale === 'en' ? 'en-GB' : 'th-TH');
  return [...keys].map(value => ({ value, label: auditActionLabel(value, locale) })).sort((a, b) => collator.compare(a.label, b.label));
}
export function readableAuditEvent(event: Row, data: HistoryData, locale: 'en' | 'th') {
  const copy = historyCopy(locale), detail = event.detail ?? {};
  const before = detail.from ?? detail.before ?? event.before;
  const after = detail.to ?? detail.after ?? event.after;
  const value = (key: string, item: unknown) => {
    if (item == null || item === '') return copy.unknown;
    if (key.endsWith('_at') && typeof item === 'string' && Number.isFinite(Date.parse(item))) return new Intl.DateTimeFormat(locale === 'en' ? 'en-GB' : 'th-TH', { timeZone: 'Asia/Bangkok', year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }).format(new Date(item));
    if (key === 'teacher_id') return data.profiles.find(p => p.id === item)?.display_name ?? String(item);
    if (key === 'room_id') return data.rooms.find(p => p.id === item)?.name ?? String(item);
    if (typeof item === 'boolean') return item ? copy.yes : copy.no;
    if (key === 'status') return (copy.statuses as Record<string,string>)[String(item)] ?? String(item);
    if (key === 'mixed_pay_mode') return (copy.modes as Record<string,string>)[String(item)] ?? String(item);
    return String(item);
  };
  const changes: { label: string; before: string; after: string }[] = [];
  if (['session.rescheduled','session.moved'].includes(event.action) && typeof before === 'string' && typeof after === 'string') {
    changes.push({ label: copy.fields.starts_at, before: value('starts_at', before), after: value('starts_at', after) });
  } else if (before && after && typeof before === 'object' && typeof after === 'object') {
    for (const [key, label] of Object.entries(copy.fields)) if (key in before && key in after && before[key] !== after[key]) changes.push({ label, before: value(key,before[key]), after: value(key,after[key]) });
  } else if (after && typeof after === 'object') {
    for (const [key,label] of Object.entries(copy.fields)) if (key in after) changes.push({label,before:copy.unknown,after:value(key,after[key])});
  } else if (typeof before === 'string' || typeof after === 'string') changes.push({label:copy.fields.status,before:value('status',before),after:value('status',after)});
  return { title: auditActionLabel(event.action, locale), reason: typeof detail.reason === 'string' && detail.reason.trim() ? detail.reason : null, changes };
}

const sessionSnapshotFields = ['status','starts_at','room_id'];
function genericSessionUpdate(event: Row) {
  return event.action === 'update' && event.entity === 'sessions' && event.detail?.after &&
    Object.keys(event.detail).every(key => key === 'after') &&
    Object.keys(event.detail.after).every(key => sessionSnapshotFields.includes(key)) &&
    typeof event.detail.after.status === 'string' && typeof event.detail.after.starts_at === 'string';
}
/** Fold only exact transaction/entity matches whose recorded information is retained by a richer event. */
export function dedupeAuditEvents(events: Row[]): Row[] {
  return events.filter(event => !events.some(other =>
    other.org_id === event.org_id && other.entity === event.entity && other.entity_id === event.entity_id &&
    other.actor_id === event.actor_id && other.created_at === event.created_at &&
    (event.action === 'session.rescheduled' && other.action === 'session.edited' &&
      typeof event.detail?.from === 'string' && typeof event.detail?.to === 'string' &&
      other.detail?.from?.starts_at === event.detail.from && other.detail?.to?.starts_at === event.detail.to ||
      genericSessionUpdate(event) && ['session.edited','session.cancelled'].includes(other.action) && other.detail?.to &&
      sessionSnapshotFields.every(key => (event.detail.after[key] ?? null) === (other.detail.to[key] ?? null)))));
}

// Step 6: subject and lists ('1' shows list views) are read by the new admin view only.
export type AuditFilters = { action: string; actor: string; from: string; to: string; session: string; subject?: string; lists?: string };
/** The subject buttons; audit_events.subject also has 'other', shown only under All. */
export const auditSubjects = ['accounts','classes','reports','pay','lessons','families'] as const;
export const auditPageSize = 25;
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export function validAuditFilters(filters: AuditFilters) {
  const date = (s: string) => !s || /^\d{4}-\d{2}-\d{2}$/.test(s) && Number.isFinite(Date.parse(s)) && new Date(s).toISOString().slice(0,10) === s;
  return (!filters.session || uuid.test(filters.session)) && (!filters.actor || uuid.test(filters.actor)) && date(filters.from) && date(filters.to) && (!filters.from || !filters.to || filters.from <= filters.to)
    && (!filters.subject || (auditSubjects as readonly string[]).includes(filters.subject)) && (!filters.lists || filters.lists === '1');
}
/** `changes` is the new admin view: it reads audit_events, filters by subject and hides list views unless asked. */
export async function loadAuditPage(client: Awaited<ReturnType<typeof getSupabaseClient>>, org: string, filters: AuditFilters, page: number, changes = false) {
  if (!org || !validAuditFilters(filters)) throw new Error('invalid');
  let query = client.from(changes ? 'audit_events' : 'audit_log').select(`id,org_id,created_at,actor_id,action,entity,entity_id,detail${changes ? ',subject' : ''}`).eq('org_id', org);
  const hideLists = changes && !filters.lists;
  if (changes && filters.subject) query = query.eq('subject', filters.subject);
  if (hideLists) query = query.eq('list_view', false);
  if (filters.session) query = query.eq('entity', 'sessions').eq('entity_id', filters.session);
  if (filters.action) query = query.eq('action', filters.action);
  if (filters.actor) query = query.eq('actor_id', filters.actor);
  if (filters.from) query = query.gte('created_at', `${filters.from}T00:00:00+07:00`);
  if (filters.to) { const next = new Date(`${filters.to}T00:00:00+07:00`); next.setUTCDate(next.getUTCDate()+1); query = query.lt('created_at', next.toISOString()); }
  const start = Math.max(0,page) * auditPageSize;
  const result = await query.order('created_at', { ascending: false }).order('id', { ascending: false }).range(start,start+auditPageSize);
  if (result.error) throw new Error('load');
  const pageRows = (result.data ?? []).slice(0,auditPageSize) as Row[];
  // Keep page offsets tied to stored rows, not the presentation fold. A matching
  // edit can be on either neighbouring page; query it independently rather than
  // relying on this page's rows. Exact actor/time/entity also preserves every
  // other applied filter. Explicit action filters always show the original rows.
  const hidden = await Promise.all(pageRows.map(async event => {
    const move = event.action === 'session.rescheduled' && typeof event.detail?.from === 'string' && typeof event.detail?.to === 'string';
    const generic = genericSessionUpdate(event);
    if (filters.action || !move && !generic) return false;
    let companion = client.from('audit_log').select('id').eq('org_id',org)
      .eq('entity',event.entity).eq('entity_id',event.entity_id).eq('created_at',event.created_at);
    if (move) companion = companion.eq('action','session.edited').eq('detail->from->>starts_at',event.detail.from).eq('detail->to->>starts_at',event.detail.to);
    else {
      companion = companion.in('action',['session.edited','session.cancelled']);
      for (const field of sessionSnapshotFields) companion = event.detail.after[field] == null
        ? companion.is(`detail->to->>${field}`,null) : companion.eq(`detail->to->>${field}`,event.detail.after[field]);
    }
    companion = event.actor_id == null ? companion.is('actor_id',null) : companion.eq('actor_id',event.actor_id);
    const match = await companion.limit(1);
    if (match.error) throw new Error('load');
    return !!match.data?.length;
  }));
  let hiddenToday = 0;
  if (hideLists) {
    const lists = await client.from('audit_events').select('id', { count: 'exact', head: true }).eq('org_id', org).eq('list_view', true)
      .gte('created_at', `${bangkokDay(new Date())}T00:00:00+07:00`);
    if (lists.error) throw new Error('load');
    hiddenToday = lists.count ?? 0;
  }
  return { rows: pageRows.filter((_,index) => !hidden[index]), hasNext: (result.data?.length ?? 0) > auditPageSize, hiddenToday };
}
