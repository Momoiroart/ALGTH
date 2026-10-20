import { useEffect, useId, useRef, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '../../auth/AuthProvider';
import { useInboxCopy, type InboxCopy } from './copy';
import { STATUSES, inboxError, registrationApi, type MatchResult, type RegistrationRow, type RegistrationStatus } from './api';
import './registrations.css';
import { ArrowLeft, CircleCheck, Clock, Inbox, Ban } from 'lucide-react';
import { useSharedAdminWorkspace } from '../admin-v2/useAdminWorkspace';
import { schoolInboxEn, schoolInboxTh } from '../admin-v2/school-inbox.i18n';
import '../admin-v2/school-inbox.css';

type Locale = 'th' | 'en';
type Note = { kind: 'ok' | 'error'; text: string } | null;
type Run = (work: () => Promise<unknown>, done?: keyof InboxCopy['done']) => Promise<boolean>;

/** A Bangkok calendar date with the year; date-only values are read as that day. */
export const formatDay = (value: string, locale: Locale) => {
  const date = new Date(value.length === 10 ? `${value}T12:00:00Z` : value);
  if (!Number.isFinite(date.getTime())) return (locale === 'en' ? schoolInboxEn : schoolInboxTh).unknownDate;
  return new Intl.DateTimeFormat(locale === 'en' ? 'en-GB' : 'th-TH', { timeZone: 'Asia/Bangkok', day: 'numeric', month: 'short', year: 'numeric' }).format(date);
};
export const childLine = (row: RegistrationRow, copy: InboxCopy) => row.children.map(c => `${c.nickname} (${copy.born} ${c.birth_year})`).join(', ');

export function registrationAge(value: string, locale: Locale, now = Date.now()) {
  const delta = Date.parse(value) - now;
  if (!Number.isFinite(delta)) return (locale === 'en' ? schoolInboxEn : schoolInboxTh).unknownDate;
  const formatter = new Intl.RelativeTimeFormat(locale, { numeric: 'auto' });
  // Allow one minute of device/server clock skew without flagging a future request.
  if (delta > 60000) return (locale === 'en' ? schoolInboxEn : schoolInboxTh).futureDate(formatDay(value, locale));
  if (delta > 0) return formatter.format(0, 'minute');
  const day = (time: number) => Math.floor((time + 7 * 3600000) / 86400000);
  const days = day(Date.parse(value)) - day(now);
  if (Math.abs(days) >= 1) return formatter.format(days, 'day');
  const hours = Math.trunc(delta / 3600000);
  return Math.abs(hours) >= 1 ? formatter.format(hours, 'hour') : formatter.format(Math.trunc(delta / 60000), 'minute');
}

/** Admin inbox of the public registration form (rule 38d-e). Every read and action is rechecked and audited on the server. */
export function RegistrationInbox() {
  const auth = useAuth(), copy = useInboxCopy(), client = useQueryClient(), id = useId();
  const preview = useSharedAdminWorkspace().enabled && auth.roles.includes('admin');
  const text = auth.locale === 'en' ? schoolInboxEn : schoolInboxTh;
  const detail = useRef<HTMLDivElement>(null), listTrigger = useRef<HTMLButtonElement | null>(null), filter = useRef<HTMLSelectElement>(null);
  const locale: Locale = auth.locale === 'en' ? 'en' : 'th';
  const [status, setStatus] = useState<RegistrationStatus | 'all'>('new');
  const [selected, setSelected] = useState<string | null>(null);
  const [busy, setBusy] = useState(false), [note, setNote] = useState<Note>(null);
  const activeStatus = status === 'all' && !preview ? 'new' : status;
  const key = ['parent-registrations', auth.session?.user.id, activeStatus];
  const query = useQuery({ queryKey: key, enabled: auth.roles.includes('admin'), queryFn: () => registrationApi.list(activeStatus === 'all' ? null : activeStatus) });
  const run: Run = async (work, done) => {
    setBusy(true); setNote(null);
    try { await work(); if (done) setNote({ kind: 'ok', text: copy.done[done] }); return true; }
    catch (error) {
      const kind = inboxError(error); setNote({ kind: 'error', text: copy.errors[kind] });
      if (kind === 'changed' || kind === 'missing') void client.invalidateQueries({ queryKey: ['parent-registrations'] });
      return false;
    } finally { setBusy(false); if (done) void client.invalidateQueries({ queryKey: ['parent-registrations'] }); }
  };
  useEffect(() => { if (preview && selected) detail.current?.focus(); }, [preview, selected]);
  const closeDetail = () => { setSelected(null); requestAnimationFrame(() => { if (listTrigger.current?.isConnected) listTrigger.current.focus(); else filter.current?.focus(); }); };
  const row = query.data?.find(r => r.id === selected) ?? null;
  return <section className={`reg-inbox${preview ? ' school-inbox' : ''}`} data-detail={preview && !!row || undefined} aria-labelledby={`${id}-title`}>
    <header><h2 id={`${id}-title`}>{copy.title}</h2><p className="ops-muted">{copy.intro}</p></header>
    <label className="ops-field reg-inbox-filter" htmlFor={`${id}-status`}>{copy.status}
      <select ref={filter} disabled={preview && busy} id={`${id}-status`} value={activeStatus} onChange={e => { setStatus(e.target.value as RegistrationStatus | 'all'); setSelected(null); setNote(null); }}>
        {preview && <option value="all">{text.all}</option>}
        {STATUSES.map(s => <option key={s} value={s}>{copy.statuses[s]}</option>)}
      </select></label>
    <div role="status" aria-live="polite">{note?.kind === 'ok' && <p className="ops-message">{note.text}</p>}</div>
    {note?.kind === 'error' && <p role="alert" className="reg-inbox-error">{note.text}</p>}
    {query.isPending ? <p role="status">{copy.loading}</p>
      : query.isError ? <div role="alert"><p>{copy.loadError}</p><p>{copy.errors[inboxError(query.error)]}</p><button type="button" onClick={() => void query.refetch()}>{copy.retry}</button></div>
      : <div className="reg-inbox-layout">
        {!(query.data ?? []).length ? (preview ? <div className="school-inbox-empty"><p className="ops-muted">{copy.empty}</p><p>{text.emptyHelp}</p></div> : <p className="ops-muted">{copy.empty}</p>) : <ul className="reg-inbox-list" aria-label={preview ? text.list : undefined}>
          {(query.data ?? []).map(r => <li key={r.id}><button type="button" disabled={preview && busy} aria-pressed={r.id === selected} aria-label={`${copy.open}: ${r.email}`} onClick={event => { listTrigger.current = event.currentTarget; setSelected(r.id); setNote(null); }}>
            <span className="reg-inbox-top"><strong>{r.email}</strong>{r.known_parent && <span className="ops-badge">{copy.known}</span>}</span>
            {preview && <span className="school-inbox-status" data-status={r.status}>{r.status === 'linked' ? <CircleCheck size={15} aria-hidden="true"/> : r.status === 'new' ? <Inbox size={15} aria-hidden="true"/> : r.status === 'in_review' ? <Clock size={15} aria-hidden="true"/> : <Ban size={15} aria-hidden="true"/>}{copy.statuses[r.status]}</span>}
            <small>{preview ? <time dateTime={r.created_at} title={formatDay(r.created_at, locale)}>{registrationAge(r.created_at, locale)}</time> : formatDay(r.created_at, locale)} · {r.course ?? copy.noCourse}</small>
            <small>{childLine(r, copy)}</small>
          </button></li>)}
        </ul>}
        <div ref={detail} className="reg-inbox-detail" tabIndex={preview ? -1 : undefined} aria-label={preview ? text.detail : undefined}>{preview && row && <button className="school-inbox-back" type="button" disabled={busy} onClick={closeDetail}><ArrowLeft size={18} aria-hidden="true"/>{text.back}</button>}{row ? <Detail key={row.id} row={row} copy={copy} locale={locale} busy={busy} run={run} onGone={preview ? closeDetail : () => setSelected(null)}/> : <p className="ops-muted">{copy.pick}</p>}</div>
      </div>}
  </section>;
}

function Detail({ row, copy, locale, busy, run, onGone }: { row: RegistrationRow; copy: InboxCopy; locale: Locale; busy: boolean; run: Run; onGone: () => void }) {
  const id = useId();
  const [contact, setContact] = useState<{ contact_name: string; phone: string } | null>(null);
  const [match, setMatch] = useState<MatchResult | null>(null);
  const [parent, setParent] = useState('');
  const [picks, setPicks] = useState<Record<number, string>>({});
  const linked = row.status === 'linked';
  const checkMatches = () => run(async () => {
    const result = await registrationApi.match(row.id);
    setMatch(result); setParent(result.parent?.id ?? '');
    setPicks(Object.fromEntries(result.children.filter(c => c.candidates.length === 1).map(c => [c.position, c.candidates[0]])));
  });
  const link = async () => {
    const children = Object.entries(picks).filter(([, student]) => student).map(([position, student_id]) => ({ position: Number(position), student_id }));
    if (await run(() => registrationApi.link(row.id, parent, children), 'linked')) onGone();
  };
  const remove = async () => {
    if (!window.confirm(copy.deleteConfirm)) return;
    if (await run(() => registrationApi.remove(row.id), 'deleted')) onGone();
  };
  return <article className="reg-detail" aria-labelledby={`${id}-h`}>
    <h3 id={`${id}-h`}>{row.email}</h3>
    <dl className="reg-facts">
      <div><dt>{copy.status}</dt><dd>{copy.statuses[row.status]}</dd></div>
      <div><dt>{copy.received}</dt><dd>{formatDay(row.created_at, locale)}</dd></div>
      <div><dt>{copy.course}</dt><dd>{row.course ?? copy.noCourse}</dd></div>
      <div><dt>{copy.children}</dt><dd>{childLine(row, copy)}</dd></div>
      <div><dt>{copy.weekdays}</dt><dd>{row.weekdays.length ? row.weekdays.map(d => copy.days[d - 1]).join(', ') : '–'}</dd></div>
      <div><dt>{copy.time}</dt><dd>{copy.bands[row.time_band]}</dd></div>
      {row.delete_after && <div><dt>{copy.deleteAfter}</dt><dd>{formatDay(row.delete_after, locale)}</dd></div>}
    </dl>

    {!linked && <section className="reg-detail-block"><p className="ops-muted" id={`${id}-logged`}>{copy.contactLogged}</p>
      {contact ? <dl className="reg-facts"><div><dt>{copy.contactName}</dt><dd>{contact.contact_name}</dd></div><div><dt>{copy.phone}</dt><dd><a href={`tel:${contact.phone.replace(/[^\d+]/g, '')}`}>{contact.phone}</a></dd></div></dl>
        : <button type="button" disabled={busy} aria-describedby={`${id}-logged`} onClick={() => void run(async () => setContact(await registrationApi.reveal(row.id)))}>{copy.showContact}</button>}
    </section>}

    <section className="reg-detail-block">
      <button type="button" disabled={busy} onClick={() => void checkMatches()}>{copy.checkMatches}</button>
      {match && <MatchView match={match} row={row} copy={copy} locale={locale}/>}
    </section>

    {!linked && match?.parent && <section className="reg-detail-block" aria-labelledby={`${id}-link`}>
      <h4 id={`${id}-link`}>{copy.link}</h4><p className="ops-muted">{copy.linkHelp}</p>
      <label className="ops-field" htmlFor={`${id}-parent`}>{copy.linkParent}
        <select id={`${id}-parent`} value={parent} onChange={e => setParent(e.target.value)}><option value={match.parent.id}>{match.parent.display_name}</option></select></label>
      {row.children.map(child => <label key={child.position} className="ops-field" htmlFor={`${id}-child-${child.position}`}>{copy.linkChild(child.nickname)}
        <select id={`${id}-child-${child.position}`} value={picks[child.position] ?? ''} onChange={e => setPicks(p => ({ ...p, [child.position]: e.target.value }))}>
          <option value="">{copy.noPupil}</option>
          {match.parent!.children.map(k => <option key={k.student_id} value={k.student_id}>{k.display_name}{match.children.find(c => c.position === child.position)?.candidates.includes(k.student_id) ? ` ✓` : ''}</option>)}
        </select></label>)}
      <button type="button" className="primary" disabled={busy || !parent} onClick={() => void link()}>{copy.link}</button>
    </section>}

    <section className="reg-detail-block reg-detail-actions" aria-label={copy.setStatus}>
      {!linked && <div className="reg-status-buttons" role="group" aria-label={copy.setStatus}>
        {(['new', 'in_review', 'declined', 'spam'] as const).filter(s => s !== row.status).map(s => <button key={s} type="button" disabled={busy} onClick={() => void run(() => registrationApi.setStatus(row.id, s), 'status')}>{copy.statuses[s]}</button>)}
      </div>}
      <button type="button" className="reg-delete" disabled={busy} onClick={() => void remove()}>{copy.delete}</button>
    </section>
  </article>;
}

export function MatchView({ match, row, copy, locale }: { match: MatchResult; row: RegistrationRow; copy: InboxCopy; locale: Locale }) {
  const name = (student: string) => match.parent?.children.find(k => k.student_id === student)?.display_name ?? student;
  return <div className="reg-match">
    {!match.parent ? <p>{copy.matchNone}</p> : <>
      <h4>{copy.parent}: {match.parent.display_name}</h4>
      {!match.parent.children.length ? <p className="ops-muted">{copy.noChildren}</p> : <ul>
        {match.parent.children.map(k => <li key={k.student_id}><strong>{k.display_name}</strong> · {k.active ? copy.active : copy.returning(k.last_class_ended && formatDay(k.last_class_ended, locale))}</li>)}
      </ul>}
      <ul>{row.children.map(child => {
        const candidates = match.children.find(c => c.position === child.position)?.candidates ?? [];
        return <li key={child.position}>{child.nickname} ({child.birth_year}): {candidates.length ? `${copy.candidates}: ${candidates.map(name).join(', ')}` : copy.noCandidate}</li>;
      })}</ul>
    </>}
    <h4>{copy.earlier}</h4>
    {!match.earlier_entries.length ? <p className="ops-muted">{copy.noEarlier}</p> : <ul>
      {match.earlier_entries.map(e => <li key={e.id}>{formatDay(e.created_at, locale)} · {copy.statuses[e.status]} · {e.same_email ? copy.sameEmail : copy.samePhone}</li>)}
    </ul>}
  </div>;
}
