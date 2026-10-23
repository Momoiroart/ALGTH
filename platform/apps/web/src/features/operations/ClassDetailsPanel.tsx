import { useEffect, useId, useRef, useState, type CSSProperties } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '../auth/AuthProvider';
import { getSupabaseClient } from '../../lib/backend-client';
import { classDetailsEn } from '../../i18n/class-details.en';
import { classDetailsTh } from '../../i18n/class-details.th';
import { calendarEn } from '../../i18n/calendar.en';
import { calendarTh } from '../../i18n/calendar.th';
import { classDetailsArgs, classDetailsDraft, classInfoLine, loadClassDetails, loadClassMeetings, loadRoundMeeting, validClassDetails, type ClassDetails } from './classDetails';
import { courseNameFor } from './operationalCourses';
import { dateRange } from './classFacts';
import { formatMeetingSpan } from './domain';
import { rpc, useOpsCopy, type OpsData, type Row } from './useOps';
import './class-details.css';
import './admin-v2/school-class.css';
import { useSharedAdminWorkspace } from './admin-v2/useAdminWorkspace';
import { schoolClassEn, schoolClassTh } from './admin-v2/school-class.i18n';
import { safeClassCode } from './dayLanesModel';
import { MeetingReportSummary, useMeetingReports } from './MeetingReports';
import { ScheduleCopyPanel } from './ScheduleCopyPanel';
import { classTeacherAt } from './classTeacherAccess';
import { bangkokDay } from './calendarModel';

export function ClassDetailsEditor({ details, classId, rooms, onSaved, onClose, onReload }: {
  details: ClassDetails | null; classId: string; rooms: Row[]; onSaved: (r: ClassDetails) => void; onClose: () => void; onReload: () => Promise<ClassDetails | null>;
}) {
  const { locale } = useAuth(), t = locale === 'en' ? classDetailsEn : classDetailsTh;
  const [draft, setDraft] = useState(() => classDetailsDraft(details));
  const [busy, setBusy] = useState(false), [error, setError] = useState(''), [conflict, setConflict] = useState(false);
  const guard = useRef(false), failure = useRef<HTMLParagraphElement>(null), reload = useRef<HTMLButtonElement>(null), first = useRef<HTMLSelectElement>(null), reloaded = useRef(false);
  const id = useId();
  useEffect(() => { first.current?.focus(); }, []);
  useEffect(() => { if (!busy && reloaded.current) { reloaded.current = false; first.current?.focus(); } else if (!busy && error) (conflict ? reload.current : failure.current)?.focus(); }, [busy, error, conflict]);
  return <form onSubmit={async e => {
    e.preventDefault(); if (guard.current || conflict) return; setError('');
    if (!validClassDetails(draft)) { setError(t.invalid); return; }
    guard.current = true; setBusy(true);
    try {
      const r = await rpc('set_class_operations_details', classDetailsArgs(classId, draft));
      if (r.error) throw r.error;
      if (!r.data?.class_id) throw new Error('No receipt');
      onSaved(r.data as ClassDetails);
    } catch (reason) {
      const code = (reason as { code?: string })?.code; setConflict(code === '40001');
      setError(code === '40001' ? t.changed : code === '22023' ? t.invalid : code === '42501' ? t.denied : t.failed);
    } finally { guard.current = false; setBusy(false); }
  }}>
    <fieldset disabled={busy || conflict} className="ops-form-grid">
      <label className="ops-field">{t.room}<select ref={first} value={draft.room} onChange={e => setDraft({ ...draft, room: e.target.value })}>
        <option value="">{t.unassigned}</option>{rooms.filter(r => r.active || r.id === details?.default_room_id).map(r => <option key={r.id} value={r.id}>{r.name} · {r.branch}</option>)}
      </select></label>
      <label className="ops-field">{t.round}<input type="number" min={1} max={9999} step={1} value={draft.round} onChange={e => setDraft({ ...draft, round: e.target.value })} aria-describedby={`${id}-round`} /><small id={`${id}-round`}>{t.roundHelp}</small></label>
      <label className="ops-field">{t.colour}<input type="color" value={draft.colour || '#6750a4'} onChange={e => setDraft({ ...draft, colour: e.target.value })} aria-describedby={`${id}-colour`} /><small id={`${id}-colour`}>{t.colourHelp}</small></label>
      <label className="ops-check"><input type="checkbox" checked={!draft.colour} onChange={e => setDraft({ ...draft, colour: e.target.checked ? '' : '#6750a4' })} />{t.noColour}</label>
    </fieldset>
    {error && <p ref={failure} role="alert" tabIndex={-1} className="ops-flag">{error}</p>}
    <footer><button type="button" disabled={busy} onClick={onClose}>{t.cancel}</button>
      {conflict && <button ref={reload} type="button" disabled={busy} onClick={async () => {
        if (guard.current) return; guard.current = true; setBusy(true);
        try { setDraft(classDetailsDraft(await onReload())); setConflict(false); setError(''); reloaded.current = true; }
        catch { setError(t.loadError); }
        finally { guard.current = false; setBusy(false); }
      }}>{t.reload}</button>}
      <button disabled={busy || conflict}>{busy ? t.saving : t.save}</button></footer>
  </form>;
}

export function SchoolClassSummary({ code, course, teacher, defaultTeacher, status, meeting, locale }: { code: string; course: string; teacher: string; defaultTeacher?: string; status: string; meeting?: Row; locale: 'th' | 'en' }) {
  const copy = locale === 'en' ? schoolClassEn : schoolClassTh;
  return <div className="school-class-summary">
    <h4>{code}</h4>
    <dl><div><dt>{copy.course}</dt><dd>{course || copy.missingCourse}</dd></div>
      <div><dt>{meeting ? copy.meetingTeacher : copy.teacher}</dt><dd>{teacher}</dd></div>
      {meeting && !meeting.teacher_id && defaultTeacher && <div><dt>{copy.teacher}</dt><dd>{defaultTeacher}</dd></div>}
      {status && <div><dt>{copy.status}</dt><dd>{status}</dd></div>}
    </dl>
    {meeting && <time aria-label={copy.booking} dateTime={meeting.starts_at}>{formatMeetingSpan(meeting.starts_at, meeting.ends_at, locale, true)}</time>}
  </div>;
}

export function ClassDetailsPanel({ row, data, admin, meeting, disabled = false }: { row: Row; data: OpsData; admin: boolean; meeting?: Row; disabled?: boolean }) {
  const auth = useAuth(), client = useQueryClient(), ops = useOpsCopy(), t = auth.locale === 'en' ? classDetailsEn : classDetailsTh;
  const preview = useSharedAdminWorkspace().enabled && admin && auth.roles.includes('admin');
  const schoolCopy = auth.locale === 'en' ? schoolClassEn : schoolClassTh;
  const statusCopy = auth.locale === 'en' ? calendarEn : calendarTh, id = useId();
  const key = ['class-details', auth.profile?.org_id, auth.session?.user.id, row.id];
  const query = useQuery({ queryKey: key, enabled: !!auth.session?.user.id, retry: false,
    queryFn: async () => loadClassDetails(await getSupabaseClient(), row.id) });
  const details = query.data?.details;
  const [editing, setEditing] = useState(false), [saved, setSaved] = useState(false), [expanded, setExpanded] = useState(false), [page, setPage] = useState(1);
  const heading = useRef<HTMLHeadingElement>(null), pageRef = useRef<HTMLSpanElement>(null), returned = useRef(false);
  const round: number | null = meeting ? meeting.round_number ?? null : details?.current_round ?? null;
  const roundKey = ['class-meetings', auth.profile?.org_id, auth.session?.user.id, admin, row.id, round];
  const meetings = useQuery({ queryKey: [...roundKey, 'list'],
    enabled: expanded && round !== null && query.isSuccess && query.data.available, retry: false,
    queryFn: async () => loadClassMeetings(await getSupabaseClient(), row.id, round, admin ? undefined : auth.session?.user.id) });
  const label = useQuery({ queryKey: [...roundKey, 'label', meeting?.id],
    enabled: !!meeting && round !== null && !!auth.session?.user.id, retry: false,
    queryFn: async () => loadRoundMeeting(await getSupabaseClient(), row.id, round!, meeting!.id) });
  useEffect(() => { setPage(1); }, [round]);
  useEffect(() => { if (!editing && returned.current) { returned.current = false; heading.current?.focus(); } }, [editing]);
  const close = () => { returned.current = true; setEditing(false); };
  const name = (teacher: string) => data.profiles.find(p => p.id === teacher)?.display_name || t.unassigned;
  const room = (roomId: string) => data.rooms.find(r => r.id === roomId)?.name || t.unassigned;
  const classTeacher = classTeacherAt(row, meeting ? bangkokDay(meeting.starts_at) : undefined);
  const line = classInfoLine(row, courseNameFor(data, row.id, auth.locale), classTeacher ? name(classTeacher) : '', details?.default_room_id ? room(details.default_room_id) : '');
  const pages = Math.max(1, Math.ceil((meetings.data?.length ?? 0) / 20)), currentPage = Math.min(page, pages);
  const visibleMeetings = meetings.data?.slice((currentPage - 1) * 20, currentPage * 20) ?? [];
  const reports = useMeetingReports([...(meeting ? [meeting.id] : []), ...(expanded && !meetings.isError ? visibleMeetings.map(m => m.id) : [])], admin);
  return <section className={`ops-panel class-detail-panel${preview ? ' school-class-detail' : ''}`} aria-labelledby={`${id}-title`}>
    <h3 id={`${id}-title`} ref={heading} tabIndex={-1}>{t.title}</h3>
    {preview && <SchoolClassSummary code={safeClassCode(row)} course={courseNameFor(data, row.id, auth.locale)} teacher={meeting ? (meeting.teacher_id ? name(meeting.teacher_id) : schoolCopy.noTeacher) : (classTeacher ? name(classTeacher) : schoolCopy.noTeacher)} defaultTeacher={classTeacher ? name(classTeacher) : undefined} status={statusCopy.classStatuses[row.status] ?? ''} meeting={meeting} locale={auth.locale === 'en' ? 'en' : 'th'}/>}
    {!preview && !meeting && <p className="class-info-line" aria-label={t.infoLine} style={{ '--class-colour': details?.colour ?? undefined } as CSSProperties}>{line}</p>}
    <dl className="class-detail-facts">
      {!meeting && (row.starts_on || row.ends_on) && <div><dt>{t.starts} / {t.ends}</dt><dd>{dateRange(row.starts_on, row.ends_on, auth.locale, ops.from)}</dd></div>}
      {query.isSuccess && query.data.available && <>
        <div><dt>{meeting ? t.meetingRound : t.round}</dt><dd>{round ?? t.unassigned}</dd></div>
        {meeting && <div><dt>{t.meeting}</dt><dd>{round === null ? t.notNumbered : label.isFetching || label.isPending ? t.numberLoading : label.isError ? t.numberUnavailable : label.data?.round_meeting_number ?? t.notNumbered}</dd></div>}
        <div><dt>{t.room}</dt><dd>{room(details?.default_room_id ?? '')}</dd></div>
        <div><dt>{t.colour}</dt><dd>{details?.colour ? <><span className="class-detail-colour" style={{ background: details.colour }} />{details.colour}</> : t.noColour}</dd></div>
      </>}
    </dl>
    {preview && <p className="school-class-defaults">{schoolCopy.defaults}</p>}
    {meeting && reports.allowed && <MeetingReportSummary sessionId={meeting.id} startsAt={meeting.starts_at} state={reports.query} retry={() => reports.query.refetch()}/>}
    {query.isPending && <p role="status">{t.loading}</p>}
    {query.isError && <div role="alert"><p>{t.loadError}</p><button disabled={query.isFetching} onClick={async () => { await query.refetch(); heading.current?.focus(); }}>{t.retry}</button></div>}
    {query.isSuccess && !query.data.available && <p>{t.unavailable}</p>}
    {query.data?.available && <>
      {meeting && round !== null && label.isError && <div role="alert"><p>{t.numberError}</p><button disabled={label.isFetching} onClick={() => void label.refetch()}>{t.retry}</button></div>}
      {admin && !row.declined_at && !editing && <button disabled={disabled || query.isError} onClick={() => { setSaved(false); setEditing(true); }}>{t.edit}</button>}
      {saved && <p role="status">{t.saved}</p>}
      {editing && <ClassDetailsEditor key={row.id} classId={row.id} details={details ?? null} rooms={data.rooms} onClose={close}
        onSaved={value => { client.setQueryData(key, { available: true, details: value }); setSaved(true); close(); }}
        onReload={async () => { const fresh = await query.refetch(); if (fresh.isError || !fresh.data?.available) throw new Error('reload'); return fresh.data.details; }} />}
      {round === null ? <p className="ops-muted">{t.noRound}</p> : <details className="class-round-disclosure" open={expanded} onToggle={event => setExpanded(event.currentTarget.open)}><summary>{t.meetings} · {t.roundNumber(round)}</summary>
        {expanded && <>
        {!admin && <p>{t.ownMeetings}</p>}
        {admin && <ScheduleCopyPanel key={`${auth.profile?.org_id}:${auth.session?.user.id}:${row.id}:${round}:${auth.locale}`} classId={row.id} round={round} disabled={disabled || !!row.declined_at} />}
        <p className="ops-muted">{t.older}</p>
        {(meetings.isPending || meetings.isFetching) && <p role="status">{t.loading}</p>}
        {meetings.isError ? <div role="alert"><p>{t.meetingError}</p><button disabled={meetings.isFetching} onClick={async () => { await meetings.refetch(); heading.current?.focus(); }}>{t.retry}</button></div>
          : meetings.isSuccess && <>
            {!meetings.data.length && <p>{t.noMeetings}</p>}
            <ol className="class-meeting-list">{visibleMeetings.map(m => <li key={m.id}>
              <strong>{m.round_meeting_number == null ? t.notNumbered : `${t.meeting} ${m.round_meeting_number}`}</strong>
              <time dateTime={m.starts_at} title={formatMeetingSpan(m.starts_at, m.ends_at, auth.locale, true)}>
                <span aria-hidden="true">{formatMeetingSpan(m.starts_at, m.ends_at, auth.locale)}</span>
                <span className="class-meeting-full-date">{formatMeetingSpan(m.starts_at, m.ends_at, auth.locale, true)}</span>
              </time>
              <span>{t.teacher}: {name(m.teacher_id)} · {ops.room}: {room(m.room_id)}</span><span>{statusCopy.statuses[m.status] ?? m.status}</span>
              {reports.allowed && <MeetingReportSummary sessionId={m.id} startsAt={m.starts_at} state={reports.query} retry={() => reports.query.refetch()}/>}
            </li>)}</ol>
            {pages > 1 && <nav className="class-detail-pagination" aria-label={t.allMeetings}><button disabled={currentPage === 1} onClick={() => { setPage(currentPage - 1); pageRef.current?.focus(); }}>{t.previous}</button><span ref={pageRef} tabIndex={-1} aria-live="polite">{t.page(currentPage, pages)}</span><button disabled={currentPage === pages} onClick={() => { setPage(currentPage + 1); pageRef.current?.focus(); }}>{t.next}</button></nav>}
          </>}
        </>}
      </details>}
    </>}
  </section>;
}
