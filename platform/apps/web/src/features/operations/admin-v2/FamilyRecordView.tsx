import { useEffect, useRef, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useAuth } from '../../auth/AuthProvider';
import { getSupabaseClient } from '../../../lib/backend-client';
import { familyRecordKey, loadFamily, loadFamilyClasses, type FamilyClass } from './familyRecord';
import { familyRecordEn, familyRecordTh } from './family-record.i18n';
import './family-record.css';

type Copy = typeof familyRecordEn;
export function FamilyError({ error, copy, retry }: { error: unknown; copy: Copy; retry: () => void }) {
  const reason = error instanceof Error ? error.message : 'load';
  return <p role="alert">{reason === 'permission' ? copy.permissionError : reason === 'unavailable' ? copy.unavailableError : copy.error}
    {reason !== 'permission' && reason !== 'unavailable' && <> <button type="button" onClick={retry}>{copy.retry}</button></>}
  </p>;
}
function date(value: string, locale: 'en' | 'th', copy: Copy) {
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? copy.invalidDate : new Intl.DateTimeFormat(locale === 'th' ? 'th-TH' : 'en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Asia/Bangkok' }).format(parsed);
}
function status(value: string | null, copy: Copy) {
  return value === 'active' ? copy.active : value === 'frozen' ? copy.frozen : value === 'paused' ? copy.paused : value === 'archived' ? copy.archived : copy.unavailable;
}
function Pager({ page, more, onChange, copy }: { page: number; more: boolean; onChange: (page: number) => void; copy: Copy }) {
  return <div className="admin-family-pager"><button type="button" disabled={!page} onClick={() => onChange(page - 1)}>{copy.previous}</button>
    <span>{copy.page(page + 1)}</span><button type="button" disabled={!more} onClick={() => onChange(page + 1)}>{copy.next}</button></div>;
}
export function FamilyClassRows({ classes, locale }: { classes: FamilyClass[]; locale: 'en' | 'th' }) {
  const copy = locale === 'th' ? familyRecordTh : familyRecordEn;
  return <ul className="admin-family-classes">{classes.map(row => <li key={row.id}>
    <div><strong>{row.name ?? copy.unknownClass}</strong><span>{row.teacher ?? copy.noTeacher}</span><span>{status(row.status, copy)}</span></div>
    <dl><div><dt>{copy.joined}</dt><dd>{date(row.joined, locale, copy)}</dd></div>
      {row.left && <div><dt>{copy.left}</dt><dd>{date(row.left, locale, copy)}</dd></div>}</dl>
  </li>)}</ul>;
}
function Memberships({ actor, org, parent, child, past, locale }: { actor: string; org: string; parent: string; child: string; past: boolean; locale: 'en' | 'th' }) {
  const [page, setPage] = useState(0);
  const results = useRef<HTMLDivElement>(null);
  const copy = locale === 'th' ? familyRecordTh : familyRecordEn;
  const query = useQuery({ queryKey: familyRecordKey(actor, org, parent, child, past ? 'past' : 'current', page),
    queryFn: async () => loadFamilyClasses(await getSupabaseClient(), org, parent, child, past, page), retry: false, gcTime: 0 });
  return <div ref={results} tabIndex={-1} aria-label={`${past ? copy.past : copy.current}, ${copy.page(page + 1)}`} aria-busy={query.isFetching}>
    <p className="admin-family-note">{past ? copy.historyHelp : copy.currentHelp} {copy.teacherHelp}</p>
    {query.isPending ? <p role="status">{copy.loading}</p> : query.isError ? <FamilyError error={query.error} copy={copy} retry={() => void query.refetch()} />
      : <><div aria-live="polite">{query.data.classes.length ? <FamilyClassRows classes={query.data.classes} locale={locale} /> : <p>{copy.noClasses}</p>}</div>
        {(page > 0 || query.data.mayHaveMore) && <Pager page={page} more={query.data.mayHaveMore} onChange={next => { results.current?.focus(); setPage(next); }} copy={copy} />}</>}
  </div>;
}
function ChildMemberships(props: { actor: string; org: string; parent: string; child: string; locale: 'en' | 'th' }) {
  const [past, setPast] = useState(false);
  const copy = props.locale === 'th' ? familyRecordTh : familyRecordEn;
  return <><h5>{copy.current}</h5><Memberships {...props} past={false} />
    <details onToggle={event => setPast(event.currentTarget.open)}><summary>{copy.past}</summary>{past && <Memberships {...props} past />}</details></>;
}

/** Mounted only by the opted-in admin account surface, keyed to actor and parent. */
export function FamilyRecord({ parent, onClose }: { parent: string; onClose: () => void }) {
  const auth = useAuth();
  const actor = auth.session?.user.id, org = auth.profile?.org_id;
  const allowed = !!actor && !!org && auth.roles.includes('admin');
  const copy = auth.locale === 'th' ? familyRecordTh : familyRecordEn;
  const [page, setPage] = useState(0), [selected, setSelected] = useState<string | null>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => { heading.current?.focus(); }, []);
  const query = useQuery({ queryKey: familyRecordKey(actor ?? '', org ?? '', parent, page), enabled: allowed,
    queryFn: async () => loadFamily(await getSupabaseClient(), org!, parent, page), retry: false, gcTime: 0 });
  if (!allowed) return null;
  const child = query.data?.children.find(row => row.id === selected) ?? query.data?.children[0];
  return <section id={`family-record-${parent}`} className="admin-family-record" aria-busy={query.isFetching}>
    <header><h3 tabIndex={-1} ref={heading}>{copy.title}</h3><button type="button" onClick={onClose}>{copy.close}</button></header>
    {query.isPending ? <p role="status">{copy.loading}</p> : query.isError ? <FamilyError error={query.error} copy={copy} retry={() => void query.refetch()} /> : <>
      <div className="admin-family-person"><h4>{query.data.person.display_name}</h4><span>{status(query.data.person.status, copy)}</span>
        <p>{copy.since} {date(query.data.person.created_at, auth.locale, copy)}</p></div>
      <h4>{copy.children}</h4>
      {query.data.children.length ? <ul className="admin-family-children">{query.data.children.map(row => <li key={row.id}>
        <button type="button" aria-pressed={child?.id === row.id} onClick={() => setSelected(row.id)}><strong>{row.name ?? copy.unknownChild}</strong>
          <span>{row.username ?? copy.noLogin}</span><span>{row.verified ? copy.verified : copy.unverified}</span>{child?.id === row.id && <span className="admin-family-selected">{copy.selected}</span>}</button>
      </li>)}</ul> : <p>{copy.noChildren}</p>}
      {(page > 0 || query.data.mayHaveMore) && <Pager page={page} more={query.data.mayHaveMore} onChange={next => { heading.current?.focus(); setPage(next); setSelected(null); }} copy={copy} />}
      {child && <div className="admin-family-child"><h4>{child.name ?? copy.unknownChild}</h4>
        <ChildMemberships key={child.id} actor={actor!} org={org!} parent={parent} child={child.id} locale={auth.locale} /></div>}
      <p className="admin-family-note">{copy.contact}</p>
    </>}
  </section>;
}
