import { ClassArchiveGroups } from './ClassArchiveGroups';
import { archiveOrder } from './classArchiveModel';
import { AuditEventDetails } from './AuditHistoryPanel';
import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router';
import { useQuery } from '@tanstack/react-query';
import { useAuth } from '../auth/AuthProvider';
import { getSupabaseClient } from '../../lib/backend-client';
import { classRegisterEn } from '../../i18n/class-register.en';
import { classRegisterTh } from '../../i18n/class-register.th';
import { branchCounts, classPage, CLASS_PAGE_SIZE, NO_BRANCH, NO_TEACHER } from './classBrowserModel';
import { calendarCourseCatalog, courseNameFor } from './operationalCourses';
import { weeklyText } from './classFacts';
import { bangkokToday, formatMeetingSpan } from './domain';
import { classLife, EMPTY_REGISTER_FILTER, loadClassRecord, loadClassRegister, registerRows, type ClassRecord, type ClassRegisterData, type RegisterFilter } from './classRegister';
import type { Row } from './useOps';
import { classDetailsEn } from '../../i18n/class-details.en';
import { classDetailsTh } from '../../i18n/class-details.th';
import { registerPageEn, registerPageTh } from './admin-v2/catalog-pages.i18n';
import { classPageEn, classPageTh } from './admin-v2/class-page.i18n';
import { classAttention, longEnded, type MeetingDates } from './admin-v2/classAttention';
import { ClassAttentionBand } from './admin-v2/ClassAttentionBand';
import { useClassMeetings } from './admin-v2/classMeetings';
import { CourseChip, LifeIcon, meetingSpanText, nextMeetingText, runningCounts, TeacherChip } from './admin-v2/ClassRowParts';
import './calendar-appearance.css';
import './class-register.css';
import './admin-v2/class-page.css';
import './admin-v2/catalog-pages.css';

export const useClassRegisterCopy = () => useAuth().locale === 'en' ? classRegisterEn : classRegisterTh;
const recordDate = (value: string, locale: 'en' | 'th') => new Intl.DateTimeFormat(locale === 'en' ? 'en-GB' : 'th-TH', {
  timeZone: 'Asia/Bangkok', day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit',
}).format(new Date(value));
const dateText = (value: string | null, locale: 'en' | 'th', empty: string) => value
  ? new Intl.DateTimeFormat(locale === 'en' ? 'en-GB' : 'th-TH', { timeZone: 'Asia/Bangkok', day: 'numeric', month: 'short', year: 'numeric' }).format(new Date(`${value}T00:00:00+07:00`)) : empty;

/** Admin-only entry. Teacher routes cannot mount or trigger register reads. */
export function ClassRegisterWorkspace({ preview = false }: { preview?: boolean }) {
  const auth = useAuth();
  return auth.roles.includes('admin') && auth.profile?.org_id
    ? <Register key={`${auth.session?.user.id}:${auth.profile.org_id}`} orgId={auth.profile.org_id} preview={preview} /> : null;
}

/** `preview` = the admin's new workspace: the list stays beside the open record on wide screens. */
function Register({ orgId, preview }: { orgId: string; preview: boolean }) {
  const auth = useAuth(), copy = useClassRegisterCopy();
  const query = useQuery({ queryKey: ['class-register', auth.session?.user.id, orgId], queryFn: async () => loadClassRegister(await getSupabaseClient(), orgId) });
  const [filter, setFilter] = useState<RegisterFilter>(EMPTY_REGISTER_FILTER);
  const [params, setParams] = useSearchParams();
  const selected = params.get('class') ?? '';
  const chooseClass = (id: string) => {
    const next = new URLSearchParams(params);
    if (id) next.set('class', id); else next.delete('class');
    setParams(next);
  };
  const lastSelected = useRef('');
  const launchers = useRef(new Map<string, HTMLButtonElement>());
  const heading = useRef<HTMLHeadingElement>(null);
  const [returnFocus, setReturnFocus] = useState(0);
  const retry = useRef(false);
  useLayoutEffect(() => {
    if (returnFocus && !selected) {
      const button = launchers.current.get(lastSelected.current);
      (button ?? heading.current)?.focus();
    }
  }, [returnFocus, selected]);
  useEffect(() => { if (retry.current && !query.isFetching) { retry.current = false; heading.current?.focus(); } }, [query.isFetching]);
  const reload = () => { retry.current = true; void query.refetch(); };
  const picked = query.data?.classes.find(row => row.id === selected);
  const today = bangkokToday();
  // Card a3-classes: the same "needs you" band as the Classes list, and each row's meetings.
  const meetings = useClassMeetings(preview), navigate = useNavigate(), bandId = useId();
  const attention = preview && query.data ? classAttention(query.data.classes, query.data, today, meetings) : [];
  const directory = <Directory data={query.data!} filter={filter} onFilter={setFilter} today={today} launchers={launchers.current} preview={preview} meetings={meetings} selected={picked?.id ?? ''} onOpen={id => { lastSelected.current = id; chooseClass(id); }} />;
  const dossier = picked && <ClassDossier key={picked.id} row={picked} data={query.data!} orgId={orgId} today={today} preview={preview} onRefresh={() => { void query.refetch(); }} onBack={() => { chooseClass(''); setReturnFocus(n => n + 1); }} />;
  return <section className={preview ? 'class-register register-v2' : 'class-register'}>
    <header className="register-heading">
      <div><h2 tabIndex={-1} ref={heading}>{copy.title}</h2><p>{copy.help}</p></div>
      <div className="register-actions">{!picked && <button type="button" disabled={query.isFetching} onClick={reload}>{copy.refresh}</button>}<Link to="/admin/classes">{copy.create}</Link></div>
    </header>
    {query.isPending && <p role="status">{copy.loading}</p>}
    {query.isError && <div role="alert" className="register-error"><p>{query.data ? copy.refreshError : copy.loadError}</p><button type="button" disabled={query.isFetching} onClick={reload}>{copy.retry}</button></div>}
    {query.data && preview && <ClassAttentionBand items={attention} today={today} locale={auth.locale} id={bandId}
      onOpen={(id, hash) => navigate(`/admin/classes?class=${encodeURIComponent(id)}${hash}`)} />}
    {query.data && (preview
      // CSS hides the list under the open record below 1200px; wider screens keep both.
      ? <div className="register-split" data-open={picked ? 'true' : undefined}><div className="register-directory">{directory}</div>{dossier}</div>
      : <><div hidden={!!picked}>{directory}</div>{dossier}</>)}
  </section>;
}

function Directory({ data, filter, onFilter, today, onOpen, launchers, preview, meetings, selected }: { data: ClassRegisterData; filter: RegisterFilter; onFilter: (filter: RegisterFilter) => void; today: string; onOpen: (id: string) => void; launchers: Map<string, HTMLButtonElement>; preview: boolean; meetings?: ReadonlyMap<string, MeetingDates>; selected: string }) {
  const { locale } = useAuth(), copy = useClassRegisterCopy();
  const rp = locale === 'en' ? registerPageEn : registerPageTh;
  const pc = locale === 'en' ? classPageEn : classPageTh, unavailable = (locale === 'en' ? classDetailsEn : classDetailsTh).teacherUnavailable;
  const search = useRef<HTMLInputElement>(null);
  const filterKey = JSON.stringify(filter);
  const [position, setPosition] = useState({ key: filterKey, page: 1 });
  const rows = registerRows(data, filter, today, locale);
  const result = classPage(archiveOrder(rows, today), position.key === filterKey ? position.page : 1);
  const catalog = calendarCourseCatalog(data);
  const teachers = new Set(data.classes.map(row => row.teacher_id));
  const names = new Map(data.profiles.map(row => [row.id, row.display_name]));
  const counts = new Map<string, number>();
  for (const row of data.classes) counts.set(classLife(row, today), (counts.get(classLife(row, today)) ?? 0) + 1);
  const running = runningCounts(data.classes, today), pupils = new Map<string, number>();
  for (const member of data.class_members) pupils.set(member.class_id, (pupils.get(member.class_id) ?? 0) + 1);
  const filtered = JSON.stringify(filter) !== JSON.stringify(EMPTY_REGISTER_FILTER);
  const clear = () => { onFilter(EMPTY_REGISTER_FILTER); search.current?.focus(); };
  const teacherField = <label className="ops-field">{copy.teacher}<select value={filter.teacher} onChange={e => onFilter({ ...filter, teacher: e.target.value })}>
    <option value="">{copy.allTeachers}</option><option value={NO_TEACHER}>{copy.noTeacher}</option>
    {data.profiles.filter(row => teachers.has(row.id)).sort((a, b) => String(a.display_name).localeCompare(String(b.display_name), locale)).map(row => <option key={row.id} value={row.id}>{row.display_name}</option>)}
  </select></label>;
  const courseField = <label className="ops-field">{copy.course}<select value={filter.course} onChange={e => onFilter({ ...filter, course: e.target.value })}>
    <option value="">{copy.allCourses}</option>{catalog.courses.map(row => <option key={row.id} value={row.id}>{row.title?.[locale] ?? row.title?.en ?? row.slug}</option>)}
  </select></label>;
  const searchField = <label className="ops-field register-search">{copy.search}<input ref={search} type="search" maxLength={100} autoComplete="off" placeholder={copy.searchHint} value={filter.query} onChange={e => onFilter({ ...filter, query: e.target.value })} /></label>;
  const launcher = (row: Row) => <button type="button" ref={node => { if (node) launchers.set(row.id, node); else launchers.delete(row.id); }} data-record-id={row.id} aria-current={preview && row.id === selected ? 'true' : undefined} onClick={() => onOpen(row.id)}><strong>{row.code || row.name}</strong><span aria-hidden="true"> →</span></button>;
  // Card a3-classes: search only; course with its rate, teacher with their load and next meeting, first and last meeting.
  const previewRow = (row: Row) => <li key={row.id} data-selected={row.id === selected ? 'true' : undefined}>
    <div className="register-identity">{launcher(row)}{row.code && <span>{row.name}</span>}<CourseChip data={data} classId={row.id} today={today} locale={locale} empty={copy.noCourse} /></div>
    <div><span className="register-field-label">{copy.teacher}</span><TeacherChip name={row.teacher_id ? String(names.get(row.teacher_id) || unavailable) : null} count={running.get(row.teacher_id) ?? 0} locale={locale} empty={copy.noTeacher} />
      <small>{nextMeetingText(meetings?.get(row.id), meetings, locale)}</small></div>
    <div><span className="register-field-label">{rp.columns.dates}</span><span>{meetingSpanText(meetings?.get(row.id), locale) || `${dateText(row.starts_on, locale, copy.unknown)} – ${dateText(row.ends_on, locale, copy.openEnded)}`}</span></div>
    <div><span className="register-field-label">{rp.columns.pupils}</span><span>{pupils.get(row.id) ?? 0}</span></div>
    <div><LifeBadge row={row} today={today} icon />{row.needs_admin_review && !row.declined_at && <small>{copy.review}</small>}</div>
  </li>;
  return <>
    {!preview && <><div className="register-lifecycle" role="group" aria-label={copy.status}>
      {Object.entries(copy.life).map(([value, label]) => <button type="button" key={value} aria-pressed={filter.life === value} data-life={value}
        onClick={() => onFilter({ ...filter, life: value as RegisterFilter['life'] })}><span>{label}</span><strong>{value === 'all' ? data.classes.length : counts.get(value) ?? 0}</strong></button>)}
    </div>
    <p className="register-help">{copy.lifecycleHelp}</p></>}
    {preview ? <div className="register-filters" role="search" aria-label={copy.search}>{searchField}</div> : <div className="register-filters" role="search" aria-label={copy.search}>
      {searchField}
      <label className="ops-field">{copy.branch}<select value={filter.branch} onChange={e => onFilter({ ...filter, branch: e.target.value })}>
        <option value="">{copy.allBranches}</option>{branchCounts(data.classes).map(item => <option key={item.branch} value={item.branch}>{item.branch === NO_BRANCH ? copy.noBranch : item.branch} ({item.count})</option>)}
      </select></label>
      {teacherField}{courseField}
    </div>}
    <div className="register-results"><p role="status">{copy.count(rows.length)}</p>{filtered && <button type="button" onClick={clear}>{copy.clear}</button>}
      <RecordPages page={result.page} pages={result.pages} onPage={page => setPosition({ key: filterKey, page })} />
      {preview && <p className="ops-muted">{pc.registerNote}</p>}
    </div>
    {preview && !!rows.length && <div className="register-columns" aria-hidden="true">{Object.values(rp.columns).map(label => <span key={label}>{label}</span>)}</div>}
    {rows.length ? <ClassArchiveGroups key={filterKey} rows={result.rows} today={today} locale={locale} listClass="register-list" searching={filtered}
      old={preview ? { test: row => longEnded(row, today), title: pc.oldGroup, note: pc.oldNote } : undefined} renderRow={preview ? previewRow : row => <li key={row.id}>
      <div className="register-identity"><button type="button" ref={node => { if (node) launchers.set(row.id, node); else launchers.delete(row.id); }} data-record-id={row.id} aria-current={preview && row.id === selected ? 'true' : undefined} onClick={() => onOpen(row.id)}><strong>{row.code || row.name}</strong><span aria-hidden="true"> →</span></button>
        {row.code && <span>{row.name}</span>}<small>{row.branch || copy.noBranch} · {courseNameFor(data, row.id, locale) || copy.noCourse}</small></div>
      <div><span className="register-field-label">{copy.teacher}</span><span>{names.get(row.teacher_id) || copy.noTeacher}</span>
        <small>{weeklyText(row.weekly_pattern, locale) || copy.noSchedule}</small></div>
      <div><span className="register-field-label">{copy.dates}</span><span>{dateText(row.starts_on, locale, copy.unknown)} – {dateText(row.ends_on, locale, copy.openEnded)}</span></div>
      <div><LifeBadge row={row} today={today} />{row.needs_admin_review && !row.declined_at && <small>{copy.review}</small>}</div>
    </li>} /> : <div className="register-empty"><h3>{copy.empty}</h3><p>{copy.emptyHelp}</p></div>}
  </>;
}

function LifeBadge({ row, today, icon = false }: { row: Row; today: string; icon?: boolean }) {
  const copy = useClassRegisterCopy(), life = classLife(row, today);
  return <span className="register-badge" data-life={life}>{icon && <LifeIcon life={life} />}{copy.life[life]}</span>;
}

export function RecordPages({ page, pages, onPage }: { page: number; pages: number; onPage: (page: number) => void }) {
  const copy = useClassRegisterCopy(), label = useRef<HTMLSpanElement>(null);
  const [focus, setFocus] = useState(0);
  useLayoutEffect(() => { if (focus) label.current?.focus(); }, [focus]);
  const go = (value: number) => { onPage(value); setFocus(n => n + 1); };
  return <nav className="register-pagination" aria-label={copy.pagination}>
    <button type="button" disabled={page <= 1} onClick={() => go(page - 1)}>{copy.previous}</button>
    <span tabIndex={-1} ref={label}>{copy.page(page, pages)}</span>
    <button type="button" disabled={page >= pages} onClick={() => go(page + 1)}>{copy.next}</button>
  </nav>;
}

function ClassDossier({ row, data, orgId, today, onBack, onRefresh, preview }: { row: Row; data: ClassRegisterData; orgId: string; today: string; onBack: () => void; onRefresh: () => void; preview: boolean }) {
  const auth = useAuth(), copy = useClassRegisterCopy(), heading = useRef<HTMLHeadingElement>(null);
  const rp = auth.locale === 'en' ? registerPageEn : registerPageTh;
  useLayoutEffect(() => { heading.current?.focus(); }, []);
  const query = useQuery({ queryKey: ['class-record', auth.session?.user.id, orgId, row.id], queryFn: async () => loadClassRecord(await getSupabaseClient(), orgId, row.id) });
  const [view, setView] = useState<'sessions' | 'changes'>('sessions');
  const [page, setPage] = useState(1);
  const retry = useRef(false);
  useEffect(() => { if (retry.current && !query.isFetching) { retry.current = false; heading.current?.focus(); } }, [query.isFetching]);
  const reload = () => { retry.current = true; void query.refetch(); onRefresh(); };
  const teacher = data.profiles.find(person => person.id === row.teacher_id)?.display_name || copy.noTeacher;
  const facts = [
    [copy.branch, row.branch || copy.noBranch], [copy.course, courseNameFor(data, row.id, auth.locale) || copy.noCourse],
    [copy.teacher, teacher], [copy.starts, dateText(row.starts_on, auth.locale, copy.unknown)], [copy.ends, dateText(row.ends_on, auth.locale, copy.openEnded)],
    [copy.created, row.created_at ? recordDate(row.created_at, auth.locale) : copy.unknown],
    [copy.pupils, copy.pupilsCount(data.class_members.filter(member => member.class_id === row.id).length)],
    [copy.schedule, weeklyText(row.weekly_pattern, auth.locale) || copy.noSchedule],
  ];
  const result = classPage(query.data ? view === 'sessions' ? query.data.sessions : query.data.events : [], page);
  return <article className="register-dossier">
    <div className="register-actions"><button type="button" onClick={onBack}>{preview ? rp.close : copy.back}</button><Link to={`/admin/classes?class=${encodeURIComponent(row.id)}`}>{copy.manage}</Link><button type="button" disabled={query.isFetching} onClick={reload}>{copy.refresh}</button></div>
    <h2 ref={heading} tabIndex={-1}>{row.code || row.name} · {copy.record}</h2>{row.code && <p>{row.name}</p>}
    <LifeBadge row={row} today={today} />{row.needs_admin_review && !row.declined_at && <p>{copy.review}</p>}
    <dl className="register-facts">{facts.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>
    {preview ? <details className="register-about"><summary>{rp.about}</summary><p>{copy.recordHelp}</p><p>{copy.historyLimit}</p></details>
      : <><p>{copy.recordHelp}</p><p className="register-history-note">{copy.historyLimit}</p></>}
    <div className="register-actions" role="group" aria-label={copy.record}>{(['sessions', 'changes'] as const).map(value => <button key={value} type="button" aria-pressed={view === value} onClick={() => { setView(value); setPage(1); }}>{copy[value]}</button>)}</div>
    {query.isPending && <p role="status">{copy.loading}</p>}
    {query.isError && <div role="alert" className="register-error"><p>{query.data ? copy.refreshError : copy.loadError}</p><button type="button" disabled={query.isFetching} onClick={reload}>{copy.retry}</button></div>}
    {query.data && <>
      <div className="register-results"><p role="status">{copy.meetings(query.data.sessions.length)} · {copy.reports(query.data.reports.length)}</p>
        <RecordPages page={result.page} pages={result.pages} onPage={setPage} /></div>
      {result.rows.length ? <ol className="register-history" start={(result.page - 1) * CLASS_PAGE_SIZE + 1}>{result.rows.map(item => <li key={item.id}>
        {view === 'sessions' ? <MeetingRecord session={item} reports={query.data!.reports.filter(report => report.session_id === item.id)} data={data} />
          : <ChangeRecord event={item} record={query.data!} data={data} />}
      </li>)}</ol> : <p className="register-empty">{view === 'sessions' ? copy.noMeetings : copy.noChanges}</p>}
    </>}
  </article>;
}

function MeetingRecord({ session, reports, data }: { session: Row; reports: Row[]; data: ClassRegisterData }) {
  const { locale } = useAuth(), copy = useClassRegisterCopy();
  const names = new Map(data.profiles.map(row => [row.id, row.display_name]));
  return <div className="register-meeting" data-cancelled={session.status === 'cancelled' || undefined}>
    <Link to={`/admin/audit?session=${encodeURIComponent(session.id)}`} aria-label={`${copy.changes} · ${formatMeetingSpan(session.starts_at, session.ends_at, locale, true)} · ${data.classes.find(row => row.id === session.class_id)?.name ?? copy.eventClass}`}>{copy.changes}</Link><div className="register-meeting-title"><strong>{formatMeetingSpan(session.starts_at, session.ends_at, locale, true)}</strong>
      <span className="register-badge">{session.status === 'cancelled' ? copy.cancelled : new Date(session.ends_at).getTime() < Date.now() ? copy.past : copy.future}</span></div>
    <p>{copy.teacher}: {names.get(session.teacher_id) || copy.noTeacher} · {copy.room}: {data.rooms.find(room => room.id === session.room_id)?.name || copy.noRoom}</p>
    {session.cancel_reason && <p className="register-prose">{copy.cancellation}: {session.cancel_reason}</p>}
    {reports.length ? reports.map(report => <details key={report.id} className="register-report"><summary>{names.get(report.author_id) || copy.teacher} · {copy.reportStatus[report.status as keyof typeof copy.reportStatus] ?? copy.unknown} · {copy.attendance}: {report.present}/{report.total}</summary>
      <p>{copy.lessons}: {report.lessons?.join(', ') || copy.unknown}</p>
      {report.note && <p className="register-prose">{copy.note}: {report.note}</p>}{report.review_reason && <p className="register-prose">{copy.reviewReason}: {report.review_reason}</p>}
    </details>) : <p>{copy.notReported}</p>}
  </div>;
}

function ChangeRecord({ event, record, data }: { event: Row; record: ClassRecord; data: ClassRegisterData }) {
  const { locale } = useAuth(), copy = useClassRegisterCopy();
  if (event.entity === 'sessions' && event.action.startsWith('session.')) return <div><AuditEventDetails event={event} data={data} locale={locale} /><p>{recordDate(event.created_at, locale)} · {data.profiles.find(row => row.id === event.actor_id)?.display_name || copy.system}</p><small>{copy.reference}: {event.id}</small></div>;
  const sessionId = event.entity === 'sessions' ? event.entity_id : record.reports.find(report => report.id === event.entity_id)?.session_id;
  const session = record.sessions.find(row => row.id === sessionId);
  const title = event.action === 'insert' ? copy.eventCreated : event.action === 'update' ? copy.eventUpdated : event.action === 'delete' ? copy.eventRemoved : copy.events[event.action] ?? copy.event;
  const reportStatus = (value: unknown) => typeof value === 'string' ? copy.reportStatus[value as keyof typeof copy.reportStatus] ?? copy.unknown : copy.unknown;
  const at = typeof event.after?.starts_at === 'string' && Number.isFinite(Date.parse(event.after.starts_at)) ? event.after.starts_at : null;
  return <div><strong>{event.entity === 'classes' ? copy.eventClass : event.entity === 'sessions' ? copy.eventSession : copy.eventReport} · {title}</strong><p>{recordDate(event.created_at, locale)} · {data.profiles.find(row => row.id === event.actor_id)?.display_name || copy.system}</p>
    {event.entity === 'teaching_logs' && event.action === 'update' && <p>{reportStatus(event.before)} → {reportStatus(event.after)}</p>}
    {event.entity === 'sessions' && typeof event.after?.status === 'string' && <p>{event.after.status === 'cancelled' ? copy.cancelled : event.after.status === 'scheduled' ? copy.scheduled : copy.unknown}</p>}
    {at ? <p>{copy.eventTime}: {recordDate(at, locale)}</p> : session && <p>{copy.currentMeetingTime}: {recordDate(session.starts_at, locale)}</p>}
    <small>{copy.reference}: {event.id}</small>
  </div>;
}
