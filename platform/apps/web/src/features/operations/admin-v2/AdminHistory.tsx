import { useId, useState } from 'react';
import { Link, Navigate, useLocation, useSearchParams } from 'react-router';
import { useInfiniteQuery, useQuery } from '@tanstack/react-query';
import { locationPath, useAuth, useAuthCopy } from '../../auth/AuthProvider';
import { TWO_STEP_PATH } from '../../auth/totp';
import { getSupabaseClient } from '../../../lib/backend-client';
import { useSharedAdminWorkspace } from './useAdminWorkspace';
import { bangkokToday } from './feeModel';
import { bangkokTime, defaultRange, historyErrorKey, MAX_SEARCH, nextCursor, PAGE_SIZE, shownCount, validId, validRange,
  type ClassCursor, type HistoryClass, type HistoryMeeting, type HistoryMeetingDetail, type MeetingCursor, type MonthCount, type Page, type Preview } from './historyModel';
import { historyEn, historyTh } from './history.i18n';
import '../operations.css';
import './workspace.css';
import './history.css';

type Copy = typeof historyEn;
type Ctx = { copy: Copy; locale: 'en' | 'th'; uid?: string; params: URLSearchParams };

const read = async <T,>(name: string, args: Record<string, unknown>) => {
  const { data, error } = await (await getSupabaseClient()).rpc(name, args);
  if (error) throw error;
  return data as T;
};
// Imported history does not change while it is read, so nothing reloads on focus or retries by itself.
const onRequest = { staleTime: Infinity, refetchOnWindowFocus: false, retry: false } as const;
/** The same address with some search values changed; filters live in the address so Back keeps them. */
const href = (params: URLSearchParams, change: Record<string, string | null>) => {
  const next = new URLSearchParams(params);
  for (const [key, value] of Object.entries(change)) if (value) next.set(key, value); else next.delete(key);
  return `?${next}`;
};

/** H3 (/admin/history): imported classes and meetings, read only, for admins with two-step verification (H0e reads). */
export function AdminHistory() {
  const auth = useAuth(), workspace = useSharedAdminWorkspace(), [params] = useSearchParams();
  const locale = auth.locale === 'en' ? 'en' : 'th', copy = locale === 'en' ? historyEn : historyTh;
  if (!auth.roles.includes('admin') || !workspace.enabled) return <Navigate to="/admin/registrations" replace />;
  const ctx: Ctx = { copy, locale, uid: auth.session?.user.id, params }, meeting = params.get('meeting');
  return <section className="ops-page admin-v2 admin-history">
    <header><h1>{copy.title}</h1><p className="ops-muted">{copy.intro}</p><p className="admin-history-badge">{copy.badge}</p></header>
    {validId(meeting) ? <MeetingDetail key={meeting} id={meeting} ctx={ctx} /> : <Browse ctx={ctx} />}
  </section>;
}

function LoadError({ copy, error, retry }: { copy: Copy; error: unknown; retry: () => void }) {
  const key = historyErrorKey(error), location = useLocation(), twoStep = useAuthCopy().twoStep.link;
  // A refusal has no retry; it leads to the two-step page instead, which returns here (Relief 30 Oct).
  return <div role="alert" className="admin-history-note"><p>{key ? copy.errors[key] : copy.loadError}</p>
    {key === 'denied' ? <Link to={TWO_STEP_PATH} state={{ from: locationPath(location), back: true }}>{twoStep}</Link>
      : <button type="button" onClick={retry}>{copy.retry}</button>}</div>;
}

function Browse({ ctx }: { ctx: Ctx }) {
  const { copy, params, uid } = ctx, [, setParams] = useSearchParams(), id = useId(), [rangeError, setRangeError] = useState(false);
  const fallback = defaultRange(bangkokToday()), from = params.get('from') ?? fallback.from, to = params.get('to') ?? fallback.to;
  const valid = validRange(from, to);
  // The month counts open the page; a refusal there (no two-step admin) is shown once instead of under every list.
  const months = useQuery({ queryKey: ['history-months', uid, from, to], enabled: valid, ...onRequest,
    queryFn: () => read<{ rows: MonthCount[] }>('history_month_counts', { p_from: from, p_to: to }) });
  // That refusal comes first, above the dates, so an admin without two-step reads why before any form (Relief 30 Oct).
  const denied = valid && months.isError && historyErrorKey(months.error) === 'denied';
  return <>
    {denied && <LoadError copy={copy} error={months.error} retry={() => void months.refetch()} />}
    <section className="admin-history-block" aria-labelledby={`${id}-range`}>
      <h2 id={`${id}-range`}>{copy.rangeTitle}</h2>
      <form key={`${from}/${to}`} className="admin-history-form" onSubmit={event => {
        event.preventDefault();
        const form = new FormData(event.currentTarget), nextFrom = String(form.get('from')), nextTo = String(form.get('to'));
        setRangeError(!validRange(nextFrom, nextTo));
        if (validRange(nextFrom, nextTo)) setParams(href(params, { from: nextFrom, to: nextTo, class: null, code: null }));
      }}>
        <label>{copy.from}<input type="date" name="from" required min="2000-01-01" max="2099-12-31" defaultValue={from} aria-describedby={`${id}-help`} /></label>
        <label>{copy.to}<input type="date" name="to" required min="2000-01-01" max="2099-12-31" defaultValue={to} aria-describedby={`${id}-help`} /></label>
        <button type="submit" className="primary">{copy.show}</button>
      </form>
      <p id={`${id}-help`} className="ops-muted">{copy.rangeHelp}</p>
      {(rangeError || !valid) && <p role="alert" className="admin-history-error">{copy.rangeInvalid}</p>}
    </section>
    {valid && !denied && (months.isError ? <LoadError copy={copy} error={months.error} retry={() => void months.refetch()} />
      : !months.data ? <p role="status">{copy.loading}</p>
      : <>
        <MonthTable rows={months.data.rows} ctx={ctx} />
        <ClassList ctx={ctx} />
        <MeetingList from={from} to={to} ctx={ctx} />
      </>)}
  </>;
}

function MonthTable({ rows, ctx }: { rows: MonthCount[]; ctx: Ctx }) {
  const { copy, locale } = ctx, id = useId(), n = (value: number) => shownCount(value, copy.unknown, locale);
  const monthName = (month: string) => new Intl.DateTimeFormat(locale === 'th' ? 'th-TH' : 'en-GB', { timeZone: 'UTC', month: 'short', year: 'numeric' })
    .format(new Date(`${month}-01T00:00:00Z`));
  return <section className="admin-history-block" aria-labelledby={`${id}-months`}>
    <h2 id={`${id}-months`}>{copy.monthsTitle}</h2><p className="ops-muted">{copy.monthsNote}</p>
    <div className="admin-history-scroll" role="region" aria-labelledby={`${id}-months`} tabIndex={0}>
      <table className="admin-history-table">
        <thead><tr>{[copy.month, copy.meetings, copy.reports, copy.present, copy.absent, copy.status.unknown, copy.sourceRows, copy.classNotes, copy.comments]
          .map(label => <th key={label} scope="col">{label}</th>)}</tr></thead>
        <tbody>{rows.map(row => <tr key={row.month}>
          <th scope="row">{monthName(row.month)}</th><td>{n(row.meetings)}</td><td>{n(row.reports)}</td><td>{n(row.people.present)}</td>
          <td>{n(row.people.absent)}</td><td>{n(row.people.unknown)}</td><td>{n(row.source_rows)}</td><td>{n(row.notes.class)}</td><td>{n(row.notes.comment)}</td>
        </tr>)}</tbody>
      </table>
    </div>
  </section>;
}

function ClassList({ ctx }: { ctx: Ctx }) {
  const { copy, locale, params, uid } = ctx, [, setParams] = useSearchParams(), id = useId(), q = params.get('q') ?? '';
  const list = useInfiniteQuery({ queryKey: ['history-classes', uid, q], ...onRequest, initialPageParam: null as ClassCursor | null,
    queryFn: ({ pageParam }) => read<Page<HistoryClass, ClassCursor>>('history_class_page', { p_q: q || null, p_branch: null, p_after: pageParam, p_limit: PAGE_SIZE }),
    getNextPageParam: nextCursor });
  const rows = list.data?.pages.flatMap(page => page.rows) ?? [];
  return <section className="admin-history-block" aria-labelledby={`${id}-classes`}>
    <h2 id={`${id}-classes`}>{copy.classesTitle}</h2>
    <form key={q} className="admin-history-form" role="search" onSubmit={event => {
      event.preventDefault();
      setParams(href(params, { q: String(new FormData(event.currentTarget).get('q')).trim() || null }));
    }}>
      <label>{copy.searchLabel}<input type="search" name="q" defaultValue={q} maxLength={MAX_SEARCH} autoComplete="off" /></label>
      <button type="submit">{copy.search}</button>
      {q && <Link className="admin-history-quiet" to={href(params, { q: null })}>{copy.clear}</Link>}
    </form>
    {list.isError && !rows.length ? <LoadError copy={copy} error={list.error} retry={() => void list.refetch()} />
      : !list.data ? <p role="status">{copy.loading}</p>
      : !rows.length ? <p className="ops-muted">{copy.noClasses}</p>
      : <ul className="admin-history-list">{rows.map(row => <li key={row.id}>
          <span className="admin-history-main">
            <strong>{row.code ?? row.class_name ?? copy.unknown}</strong>
            <small>{[row.course?.name, row.branch, row.starts_on && `${row.starts_on} – ${row.ends_on ?? ''}`].filter(Boolean).join(' · ')}</small>
          </span>
          {!row.current && <span className="admin-history-chip">{copy.archived}</span>}
          <span className="admin-history-count">{copy.meetingCount(shownCount(row.meetings, copy.unknown, locale))}</span>
          <Link to={href(params, { class: row.id, code: row.code ?? row.class_name ?? '' })}>{copy.showMeetings}</Link>
        </li>)}</ul>}
    <More list={list} copy={copy} />
  </section>;
}

function MeetingList({ from, to, ctx }: { from: string; to: string; ctx: Ctx }) {
  const { copy, locale, params, uid } = ctx, id = useId(), classId = validId(params.get('class')) ? params.get('class') : null;
  const list = useInfiniteQuery({ queryKey: ['history-meetings', uid, from, to, classId], ...onRequest, initialPageParam: null as MeetingCursor | null,
    queryFn: ({ pageParam }) => read<Page<HistoryMeeting, MeetingCursor>>('history_meeting_page', { p_from: from, p_to: to, p_class: classId, p_branch: null,
      p_after_starts: pageParam?.starts_at ?? null, p_after_id: pageParam?.id ?? null, p_limit: PAGE_SIZE }),
    getNextPageParam: nextCursor });
  const rows = list.data?.pages.flatMap(page => page.rows) ?? [];
  return <section className="admin-history-block" aria-labelledby={`${id}-meetings`}>
    <div className="admin-history-head">
      <h2 id={`${id}-meetings`}>{classId ? copy.meetingsOf(params.get('code') || copy.unknown) : copy.meetingsTitle}</h2>
      {classId && <Link className="admin-history-quiet" to={href(params, { class: null, code: null })}>{copy.allClasses}</Link>}
    </div>
    {list.isError && !rows.length ? <LoadError copy={copy} error={list.error} retry={() => void list.refetch()} />
      : !list.data ? <p role="status">{copy.loading}</p>
      : !rows.length ? <p className="ops-muted">{copy.noMeetings}</p>
      : <ul className="admin-history-list">{rows.map(row => <li key={row.id}>
          <span className="admin-history-main">
            <strong>{bangkokTime(row.starts_at, locale)} · {row.class.code ?? copy.unknown}</strong>
            <small>{[row.room?.name ?? copy.noRoom, row.kind && (copy.kind[row.kind] ?? row.kind), copy.reportCount(shownCount(row.reports, copy.unknown, locale))].filter(Boolean).join(' · ')}</small>
          </span>
          <Counts meeting={row} ctx={ctx} />
          <Link to={href(params, { meeting: row.id })}>{copy.open}</Link>
        </li>)}</ul>}
    <More list={list} copy={copy} />
  </section>;
}

function More({ list, copy }: { list: { hasNextPage: boolean; isFetchingNextPage: boolean; isError: boolean; error: unknown; fetchNextPage: () => unknown; data?: unknown }; copy: Copy }) {
  if (!list.data) return null;
  return <>
    {list.isError && <LoadError copy={copy} error={list.error} retry={() => void list.fetchNextPage()} />}
    {list.hasNextPage && !list.isError && <button type="button" className="admin-history-quiet" disabled={list.isFetchingNextPage} onClick={() => void list.fetchNextPage()}>
      {list.isFetchingNextPage ? copy.loading : copy.more}</button>}
  </>;
}

/** Recorded totals (what the sheet said) and matched pupils (who we found) stay apart: they need not agree. */
function Counts({ meeting, ctx }: { meeting: { reported_present: number | null; reported_total: number | null; people?: HistoryMeeting['people'] }; ctx: Ctx }) {
  const { copy, locale } = ctx, n = (value: number | null) => shownCount(value, copy.unknown, locale);
  return <dl className="admin-history-sums">
    <div><dt>{copy.recorded}</dt><dd>{copy.ofTotal(n(meeting.reported_present), n(meeting.reported_total))}</dd></div>
    {meeting.people && <div><dt>{copy.matched}</dt><dd>{copy.matchedLine(n(meeting.people.present), n(meeting.people.absent), n(meeting.people.unknown))}</dd></div>}
  </dl>;
}

function MeetingDetail({ id, ctx }: { id: string; ctx: Ctx }) {
  const { copy, locale, params, uid } = ctx;
  const meeting = useQuery({ queryKey: ['history-meeting', uid, id], ...onRequest, queryFn: () => read<HistoryMeetingDetail>('history_meeting', { p_meeting: id }) });
  const back = <Link className="admin-history-quiet" to={href(params, { meeting: null })}>{copy.back}</Link>;
  if (meeting.isError) return <>{back}<LoadError copy={copy} error={meeting.error} retry={() => void meeting.refetch()} /></>;
  if (!meeting.data) return <>{back}<p role="status">{copy.loading}</p></>;
  const m = meeting.data, n = (value: number) => shownCount(value, copy.unknown, locale);
  return <>
    {back}
    <section className="admin-history-block" aria-labelledby={`${id}-head`}>
      <h2 id={`${id}-head`}>{bangkokTime(m.starts_at, locale)} · {m.class.code ?? copy.unknown}</h2>
      <p className="ops-muted">{[m.room?.name ?? copy.noRoom, m.kind && (copy.kind[m.kind] ?? m.kind), `${copy.sourceRows} ${n(m.source_rows)}`].filter(Boolean).join(' · ')}</p>
      <Counts meeting={m} ctx={ctx} />
    </section>
    {!m.reports.length ? <p className="admin-history-note">{copy.noReports}</p>
      : m.reports.map((report, index) => <section key={report.id} className="admin-history-block" aria-labelledby={`${id}-r${index}`}>
        <h3 id={`${id}-r${index}`}>{copy.reportTitle(index + 1)}</h3>
        <dl className="admin-history-sums">
          <div><dt>{copy.submitted}</dt><dd>{report.submitted_at ? bangkokTime(report.submitted_at, locale) : copy.notSubmitted}</dd></div>
          <div><dt>{copy.author}</dt><dd>{report.author.name ?? copy.noName} <span className="admin-history-chip">{copy.authorKind[report.author.kind]}</span></dd></div>
          <div><dt>{copy.lessons}</dt><dd>{report.lessons.length ? report.lessons.join(', ') : copy.noLessons}</dd></div>
        </dl>
        <Counts meeting={report} ctx={ctx} />
        {report.class_note && <div className="admin-history-quote"><strong>{copy.classNote}</strong><Note note={report.class_note} ctx={ctx} /></div>}
        <h4>{copy.attendance}</h4>
        {!report.attendance.length ? <p className="ops-muted">{copy.noAttendance}</p>
          : <ul className="admin-history-list">{report.attendance.map(row => <li key={row.person_id}>
              <span className="admin-history-main"><strong>{row.name ?? copy.noName}</strong>{row.comment && <Note note={row.comment} ctx={ctx} />}</span>
              <span className="admin-history-chip" data-status={row.status}>{copy.status[row.status]}</span>
            </li>)}</ul>}
      </section>)}
  </>;
}

/** A preview is the first 160 characters; the full body is one more read, made only when asked. */
function Note({ note, ctx }: { note: Preview; ctx: Ctx }) {
  const { copy, uid } = ctx, [open, setOpen] = useState(false);
  const full = useQuery({ queryKey: ['history-note', uid, note.id], enabled: open, ...onRequest, queryFn: () => read<{ body: string }>('history_note', { p_note: note.id }) });
  const cut = note.length > note.preview.length;
  return <span className="admin-history-text">
    <span>{open && full.data ? full.data.body : cut ? `${note.preview}…` : note.preview}</span>
    {open && full.isError && <LoadError copy={copy} error={full.error} retry={() => void full.refetch()} />}
    {cut && <button type="button" className="admin-history-quiet" aria-expanded={open && !!full.data} disabled={open && full.isFetching}
      onClick={() => setOpen(!open)}>{open && full.isFetching ? copy.loading : open ? copy.hideFull : copy.showFull}</button>}
  </span>;
}
