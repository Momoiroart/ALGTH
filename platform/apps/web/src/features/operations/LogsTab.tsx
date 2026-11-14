import { hasClassTeacherAccess } from './classTeacherAccess';
import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { AlertTriangle, BellRing, CheckCircle2, ClipboardList, Plus, RotateCcw, X } from 'lucide-react';
import { Link, useSearchParams } from 'react-router';
import { useQueries, useQuery, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '../auth/AuthProvider';
import { getSupabaseClient } from '../../lib/backend-client';
import { ClassMonitor } from './ClassMonitor';
import { reviewChanges } from './classMonitorModel';
import { formatBangkok } from './domain';
import { friendlyError, invalidateCalendarQueries, rpc, useOpsCopy, type OpsData, type Row } from './useOps';
import { reportsEn } from '../../i18n/reports.en';
import { reportsTh } from '../../i18n/reports.th';
import { attendanceRows, reportableSessions, reportComments, hasNoPayTemplate, urgentClassError, reportDisplayStatus } from './reportModel';
import { addReportSelection, reportSelection } from './reportSelectionModel';
import { chipWindow, lessonChips, lessonTokens, MAX_LESSONS, reachedLesson, splitSavedLessons, suggestedLessons } from './lessonChipsModel';
import { isAlgonova } from './classFacts';
import { SessionCalendar } from './SessionCalendar';
import { calendarDaySummaries } from './CalendarAppearance';
import { reportEndError, reportEndState, useReportEnd } from './reportEnd';
import { ExtraWithdrawal } from './ExtraWithdrawal';
import { canWithdrawExtra } from './extraWithdrawalModel';
import { payReportHref } from './payRecoveryModel';
import { urgentStart, urgentRpc, nextExtraTime, type UrgentPurpose } from './urgentScheduling';
import { operationalCourseFor, type OperationalLabels } from './operationalCourses';
import { inheritedCoursePay } from './coursePayDefaults';
import { useCoursePayCopy } from './CoursePayEditor';
import { bangkokDay, isValidCalendarMonth, MAX_CALENDAR_MONTH, MIN_CALENDAR_MONTH } from './calendarModel';
import './reports.css';
import { SelectedReport } from './SelectedReport';
import { logPageEn, logPageTh } from './admin-v2/log-audit.i18n';
import './admin-v2/school-today.css';
import './admin-v2/log-audit.css';
import { teacherTodayEn, teacherTodayTh } from './admin-v2/teacher-today.i18n';
import { ReportFilterButtons } from './admin-v2/ReportFilterButtons';
import { adminReportGroups, daysSince, fixDaysLeft, inReportFilter, missingByTeacher, teacherRowCounts, type ReportFilter } from './admin-v2/reportGroupsModel';
import { MeetingTeacher } from './CalendarTab';
import { CopyReminder } from './admin-v2/CopyReminder';
import { openAsked, reminderShown } from './admin-v2/reportReminderModel';
import { RemindInApp, useReportAsk } from './admin-v2/RemindInApp';
import { TeacherStudioAttendance } from './admin-v2/TeacherStudioAttendance';
import './admin-v2/catalog-pages.css';
import './admin-v2/class-page.css';
import './admin-v2/teacher-today.css';

type Run = (fn: () => PromiseLike<{ error: { code?: string; message?: string } | null }>, success?: string, options?: { showFailureMessage?: boolean }) => Promise<boolean>;

/** Keep the server's end-time refusal beside the action, in the acting role's language. */
function useReportAction(run: Run, action: 'submit' | 'approve') {
  const auth = useAuth();
  const copy = useOpsCopy();
  const reportCopy = auth.locale === 'en' ? reportsEn : reportsTh;
  const [error, setError] = useState('');
  const errorElement = useRef<HTMLParagraphElement>(null);
  useEffect(() => { if (error) errorElement.current?.focus(); }, [error]);
  async function perform(fn: Parameters<Run>[0]) {
    setError('');
    let failure = copy.saveError;
    const ok = await run(async () => {
      const result = await fn();
      if (result.error) failure = reportEndError(result.error, action, reportCopy) ?? friendlyError(result.error, copy);
      return result;
    }, undefined, { showFailureMessage: false });
    if (!ok) setError(failure);
    return ok;
  }
  return { perform, error, errorElement };
}

/** Shared by each review card and the clean bulk approval, so both read one cached check. */
const evidenceQuery = (log: Row) => ({
  queryKey: ['evidence', log.id, log.updated_at],
  queryFn: async () => {
    const r = await rpc('teaching_log_evidence', { p_log: log.id });
    if (r.error) throw r.error;
    return r.data as { matches: boolean; flags: string[] };
  },
});

/** Send-back rounds of one report (admin, or its own teacher under RLS). */
function useLogReviews(log: Row | undefined) {
  return useQuery({
    queryKey: ['log-reviews', log?.id, log?.updated_at],
    enabled: !!log,
    queryFn: async () => {
      const r = await (await getSupabaseClient()).from('teaching_log_reviews').select('round,reason,seen,reply').eq('log_id', log!.id).order('round');
      if (r.error) throw r.error;
      return r.data as Row[];
    },
  });
}

export function LogsTab({ data, run, admin, preview = false }: { data: OpsData; run: Run; admin: boolean; preview?: boolean }) {
  const auth = useAuth();
  const queryClient = useQueryClient();
  const copy = useOpsCopy();
  const me = auth.session?.user.id;
  const teacher = auth.roles.includes('teacher');
  const className = (id: string) => data.classes.find((c) => c.id === id)?.name ?? '';
  const sessionOf = (id: string) => data.sessions.find((s) => s.id === id);
  const myLogs = data.teaching_logs.filter((l) => l.author_id === me).sort((a, b) => b.created_at.localeCompare(a.created_at));
  const toLog = reportableSessions(data.sessions, myLogs, me);
  const ask = useReportAsk(teacher && !admin);
  const reportCopy = auth.locale === 'en' ? reportsEn : reportsTh;
  const statusLabels: Record<string, string> = { ...copy.logStatus, 'cancelled-history': reportCopy.cancelledHistory };
  const myClasses = data.classes.filter(c => data.sessions.some(s => s.class_id === c.id && s.teacher_id === me));
  const currentClasses = data.classes.filter(c => c.status !== 'archived' && hasClassTeacherAccess(c, me));
  const [searchParams] = useSearchParams();
  const initialClass = myClasses.some(c => c.id === searchParams.get('class')) ? searchParams.get('class')! : '';
  const initialSession = toLog.find(s => s.class_id === initialClass);
  const [selectedClass, setSelectedClass] = useState(initialClass);
  const initialMonth = (initialSession ? bangkokDay(initialSession.starts_at) : '').slice(0, 7);
  const currentMonth = bangkokDay(Date.now()).slice(0, 7);
  const fallbackMonth = currentMonth < MIN_CALENDAR_MONTH ? MIN_CALENDAR_MONTH : currentMonth > MAX_CALENDAR_MONTH ? MAX_CALENDAR_MONTH : currentMonth;
  const [month, setMonth] = useState(isValidCalendarMonth(initialMonth) ? initialMonth : fallbackMonth);
  const [selectedDate, setSelectedDate] = useState(initialSession ? bangkokDay(initialSession.starts_at) : '');
  const [pickedIds, setPickedIds] = useState<string[]>(initialSession ? [initialSession.id] : []);
  const [visitedIds, setVisitedIds] = useState(pickedIds);
  const selectionStatus = useRef<HTMLParagraphElement>(null);
  const [dayChoice, setDayChoice] = useState('');
  const [customOpen, setCustomOpen] = useState(searchParams.get('extra') === 'today');
  const [customPurpose, setCustomPurpose] = useState<UrgentPurpose>(searchParams.get('extra') === 'today' ? 'schedule' : 'report');
  const [extraCreated, setExtraCreated] = useState<Row | null>(null);
  const [createdSessionId, setCreatedSessionId] = useState('');
  const reportArea = useRef<HTMLElement>(null);
  useEffect(() => {
    if (!createdSessionId || !data.sessions.some(s => s.id === createdSessionId)) return;
    const frame = requestAnimationFrame(() => {
      const heading = reportArea.current?.querySelector<HTMLElement>(`[data-session-id="${createdSessionId}"] summary`);
      if (heading) { heading.focus(); setCreatedSessionId(''); }
    });
    return () => cancelAnimationFrame(frame);
  }, [createdSessionId, data.sessions, pickedIds]);
  const calendarSessions = toLog.filter(s => !selectedClass || s.class_id === selectedClass);
  const picked = toLog.filter(s => pickedIds.includes(s.id)).sort((a, b) => a.starts_at.localeCompare(b.starts_at));
  const { sessionsByDay, monthSessions, markedDays } = reportSelection(calendarSessions, month, pickedIds);
  const addPicked = (ids: string[]) => {
    setPickedIds(prev => addReportSelection(prev, ids));
    setVisitedIds(prev => addReportSelection(prev, ids));
  };
  const removePicked = (id?: string) => {
    setPickedIds(prev => id ? prev.filter(value => value !== id) : []);
    requestAnimationFrame(() => selectionStatus.current?.focus());
  };
  // Removing a selection hides its form without discarding in-page edits. A
  // submitted, cancelled or no-longer-authorized meeting still leaves toLog.
  const retainedForms = toLog.filter(s => visitedIds.includes(s.id)).sort((a, b) => a.starts_at.localeCompare(b.starts_at) || a.id.localeCompare(b.id));
  const openReport = (sessionId: string) => {
    const form = reportArea.current?.querySelector<HTMLDetailsElement>(`[data-session-id="${sessionId}"]`);
    if (form) { form.open = true; form.querySelector<HTMLElement>('summary')?.focus(); form.scrollIntoView({ block: 'nearest' }); }
  };
  const [status, setStatus] = useState('');
  const linkedReviewClass = admin && data.classes.some(c => c.id === searchParams.get('class')) ? searchParams.get('class') : null;
  const reviewHeading = useRef<HTMLHeadingElement>(null);
  const previousReviewClass = useRef(linkedReviewClass);
  useEffect(() => {
    if (previousReviewClass.current && !linkedReviewClass) reviewHeading.current?.focus();
    previousReviewClass.current = linkedReviewClass;
  }, [linkedReviewClass]);
  const queue = data.teaching_logs.filter((l) => l.status === 'submitted' && l.author_id !== me
    && (!linkedReviewClass || sessionOf(l.session_id)?.class_id === linkedReviewClass));
  const evidence = useQueries({ queries: queue.map(evidenceQuery) });
  // Review fix F1: text for families is read one report at a time, never approved in bulk (the server flags it too).
  const clean = queue.filter((l, i) => evidence[i]?.data?.matches && !String(l.parent_feedback ?? '').trim()
    && reportEndState(sessionOf(l.session_id)?.ends_at).ended);
  const [bulkBusy, setBulkBusy] = useState(false);
  const [bulkResult, setBulkResult] = useState('');
  // Owner 32a: the bulk button approves only the clean reports on screen (filter and group applied).
  async function approveClean(reports: Row[]) {
    setBulkBusy(true); setBulkResult('');
    let ok = 0; let skip = 0;
    await run(async () => {
      for (const l of reports) {
        // The server checks every report again; a report that changed since the list loaded is left for the admin.
        const check = await rpc('teaching_log_evidence', { p_log: l.id });
        const done = !check.error && (check.data as { matches: boolean }).matches
          && !(await rpc('review_teaching_log', { p_log: l.id, p_approve: true })).error;
        if (done) ok++; else skip++;
      }
      return { error: null };
    });
    setBulkResult(reportCopy.approveCleanDone.replace('{ok}', String(ok)).replace('{skip}', String(skip)));
    setBulkBusy(false);
  }
  const lp = auth.locale === 'en' ? logPageEn : logPageTh;
  const [reviewGroup, setReviewGroup] = useState<keyof typeof lp.groups>('all');
  const reviewId = useId();
  const cleanIds = new Set(clean.map(l => l.id));
  // Step 1 (Owner deck a1): one period and teacher filter over the three admin groups.
  const [reportFilter, setReportFilter] = useState<ReportFilter>({});
  const now = Date.now();
  const inClass = (s: Row | undefined) => !linkedReviewClass || s?.class_id === linkedReviewClass;
  const groups = adminReportGroups(data, now);
  const backAll = groups.back.filter(l => inClass(sessionOf(l.session_id)));
  const missingAll = groups.missing.filter(inClass);
  const logIn = (filter: ReportFilter) => (l: Row) => inReportFilter(filter, l.author_id, sessionOf(l.session_id)?.starts_at);
  const sessionIn = (filter: ReportFilter) => (s: Row) => inReportFilter(filter, s.teacher_id, s.starts_at);
  const queueShown = queue.filter(logIn(reportFilter));
  const backShown = backAll.filter(logIn(reportFilter));
  const missingRows = missingByTeacher(missingAll.filter(sessionIn(reportFilter)));
  const shortDay = (at: string) => new Intl.DateTimeFormat(auth.locale === 'th' ? 'th-TH' : 'en-GB', { timeZone: 'Asia/Bangkok', weekday: 'short', day: 'numeric', month: 'short' }).format(new Date(at));
  const inGroup = (l: Row) => reviewGroup === 'all' || (reviewGroup === 'clean') === cleanIds.has(l.id);
  const listed = (l: Row) => l.id !== searchParams.get('report') && inGroup(l);
  const reviewShown = queueShown.filter(listed);
  // G9 minor 3 (Relief): a teacher's number is the rows the list shows once that teacher is chosen, under the dates and group in force.
  const periodOnly = { period: reportFilter.period };
  const teacherCounts = teacherRowCounts(queue.filter(logIn(periodOnly)), listed, missingAll.filter(sessionIn(periodOnly)), backAll.filter(logIn(periodOnly)));
  const teacherName = (id: string) => String(data.profiles.find(p => p.id === id)?.display_name || id);
  const filterTeachers = [...teacherCounts].map(([id, count]) => ({ id, name: teacherName(id), count })).sort((a, b) => a.name.localeCompare(b.name));
  const shownIds = new Set(queueShown.filter(inGroup).map(l => l.id));
  const cleanShown = clean.filter(l => shownIds.has(l.id));
  const title = (s: Row) => `${className(s.class_id)} · ${formatBangkok(s.starts_at, auth.locale)}`;
  const showMonthForDay = (day: string) => { if (isValidCalendarMonth(day.slice(0, 7))) setMonth(day.slice(0, 7)); };
  const pickFromMonitor = (s: Row) => {
    if (!toLog.some(x => x.id === s.id)) return;
    addPicked([s.id]); const day = bangkokDay(s.starts_at); setSelectedDate(day); showMonthForDay(day);
    requestAnimationFrame(() => openReport(s.id));
  };
  // Teacher school look: sent-back reports lead, and status filters become counted segments.
  const tt = auth.locale === 'en' ? teacherTodayEn : teacherTodayTh;
  const shownStatus = (l: Row) => reportDisplayStatus(l, sessionOf(l.session_id));
  const sentBack = myLogs.filter(l => !!l.review_reason && (shownStatus(l) === 'rejected' || shownStatus(l) === 'draft'));
  const myFixLeft = fixDaysLeft(data.profiles.find(p => p.id === me)?.last_day, now);
  // Step 1 (Owner deck a1): sent back first, then meetings with no report, oldest first.
  const missing = toLog.filter(s => !sentBack.some(l => l.session_id === s.id)).sort((a, b) => a.starts_at.localeCompare(b.starts_at));
  // Card 13: the office's ask leads; its meetings are not listed twice.
  const asked = openAsked(ask, missing), rest = missing.filter(s => !asked.includes(s));
  const statusCounts: Record<string, number> = {};
  for (const l of myLogs) statusCounts[shownStatus(l)] = (statusCounts[shownStatus(l)] ?? 0) + 1;
  const activeStatus = !admin && !statusCounts[status] ? '' : status;

  function chooseDay(day: string) {
    setSelectedDate(day);
    const onDay = sessionsByDay.get(day) ?? [];
    if (onDay.length === 1) addPicked([onDay[0].id]);
    else if (onDay.length > 1) setDayChoice(day);
  }

  // New admin view: the review queue is the work, so it comes first; the month monitor follows.
  const reviewV2 = <section className="admin-log-review school-today" aria-labelledby={reviewId}>
    {searchParams.has('report') && <SelectedReport key={searchParams.get('report')} reportId={searchParams.get('report') ?? ''} data={data}
      review={log => <ReviewCard log={log} data={data} run={run} preview />} />}
    <header className="admin-log-head">
      <div><h2 id={reviewId} ref={reviewHeading} tabIndex={-1}>{copy.reviewQueue}</h2><p>{lp.line(queue.length, clean.length)}</p></div>
      {cleanShown.length > 0 && <button type="button" className="primary admin-classes-primary" disabled={bulkBusy} aria-describedby={`${reviewId}-clean`}
        onClick={() => void approveClean(cleanShown)}><CheckCircle2 size={18} aria-hidden="true" />{reportCopy.approveClean.replace('{n}', String(cleanShown.length))}</button>}
    </header>
    {cleanShown.length > 0 && <p id={`${reviewId}-clean`} className="ops-muted admin-log-clean-help">{reportCopy.approveCleanHelp}</p>}
    {bulkResult && <p role="status" className="report-notice">{bulkResult}</p>}
    {linkedReviewClass && <p className="ops-muted report-review-context">{reportCopy.reviewingClass}: <strong>{className(linkedReviewClass)}</strong>{' '}
      <Link to="/admin/logs">{reportCopy.showAllSubmitted}</Link></p>}
    <ReportFilterButtons filter={reportFilter} onChange={setReportFilter} teachers={filterTeachers} today={bangkokDay(now)} locale={auth.locale} />
    <h3 className="admin-log-group">{lp.waiting(queueShown.length)}</h3>
    {queue.length === 0 ? <section className="school-today-band" data-state="clear" aria-label={copy.noReview}>
      <h3><CheckCircle2 size={22} aria-hidden="true" />{copy.noReview}</h3><p>{lp.clearHint}</p>
    </section> : <>
      <div className="admin-segments" role="group" aria-label={lp.filter}>
        {(['all', 'clean', 'check'] as const).map(group => <button key={group} type="button" aria-pressed={reviewGroup === group} onClick={() => setReviewGroup(group)}>
          {lp.groups[group]}<span>{queueShown.filter(l => group === 'all' || (group === 'clean') === cleanIds.has(l.id)).length}</span></button>)}
      </div>
      {reviewShown.length === 0 ? <p className="ops-muted">{lp.noneInGroup}</p>
        : <div className="admin-log-cards">{reviewShown.map(l => <ReviewCard key={l.id} log={l} data={data} run={run} preview />)}</div>}
    </>}
    <h3 className="admin-log-group">{lp.notWritten(missingRows.length)}</h3>
    {missingRows.length === 0 ? <p className="ops-muted">{lp.noneHere}</p> : <>
      <p className="ops-muted">{lp.notWrittenHint}</p>
      <ul className="school-today-issues admin-log-rows">{missingRows.map(({ teacherId, sessions }) => <li key={teacherId} className="school-today-issue" data-kind="write">
        <strong><ClipboardList size={18} aria-hidden="true" /><span id={`${reviewId}-who-${teacherId}`}><MeetingTeacher profiles={data.profiles} teacherId={teacherId} paused={copy.frozen} /></span></strong>
        <span>{lp.missingLine(sessions.length, shortDay(sessions[0].starts_at))}</span>
        <Link to={`/admin/classes?class=${encodeURIComponent(sessions[0].class_id)}`}>{lp.openClass}</Link>
        {reminderShown(data.ops_settings) && <><CopyReminder teacherId={teacherId} /><RemindInApp teacherId={teacherId} describedBy={`${reviewId}-who-${teacherId}`} /></>}
      </li>)}</ul>
    </>}
    <h3 className="admin-log-group">{lp.sentBack(backShown.length)}</h3>
    {backShown.length === 0 ? <p className="ops-muted">{lp.noneHere}</p> : <>
      <p className="ops-muted">{lp.sentBackHint}</p>
      <ul className="school-today-issues admin-log-rows">{backShown.map(l => {
        const s = sessionOf(l.session_id), days = daysSince(l.reviewed_at, now);
        const left = fixDaysLeft(data.profiles.find(p => p.id === l.author_id)?.last_day, now);
        return <li key={l.id} className="school-today-issue" data-kind="sent-back">
          <strong><AlertTriangle size={18} aria-hidden="true" /><span><MeetingTeacher profiles={data.profiles} teacherId={l.author_id} paused={copy.frozen} /></span></strong>
          <span>{s ? title(s) : ''}</span>
          <span>{copy.reason}: {String(l.review_reason)}</span>
          {days !== null && <span>{lp.sentAgo(days)}</span>}
          {left !== null && <span className="admin-log-fix-left" data-over={left < 0 || undefined}>{left < 0 ? lp.fixOverAdmin : lp.fixLeft(left)}</span>}
        </li>;
      })}</ul>
    </>}
  </section>;

  return (
    <>
      {admin ? preview ? <>{reviewV2}<ClassMonitor data={data} /></> : <ClassMonitor data={data} /> : teacher && (sentBack.length > 0 || missing.length > 0) && <div className="admin-v2 school-today">
        <section className="school-today-band" data-state="issues" aria-labelledby={`${reviewId}-back`}>
          <h2 id={`${reviewId}-back`}>{tt.listLine(missing.length, sentBack.length)}</h2>
          {asked.length > 0 && <h3>{tt.officeAsked(asked.length)}</h3>}
          {asked.length > 0 && <ul className="school-today-issues">{asked.map(s => <li key={s.id} className="school-today-issue" data-kind="asked">
            <strong><BellRing size={18} aria-hidden="true" />{title(s)}</strong>
            <button type="button" aria-label={`${tt.open}: ${title(s)}`} onClick={() => pickFromMonitor(s)}>{tt.open}</button>
          </li>)}</ul>}
          {sentBack.length > 0 && <h3>{tt.sentBack(sentBack.length)}</h3>}
          {sentBack.length > 0 && <ul className="school-today-issues">{sentBack.map(l => {
            const s = sessionOf(l.session_id);
            return <li key={l.id} className="school-today-issue" data-kind="sent-back">
              <strong><AlertTriangle size={18} aria-hidden="true" />{s ? title(s) : ''}</strong>
              <span>{tt.reason(String(l.review_reason))}</span>
              {myFixLeft !== null && <span className="admin-log-fix-left" data-over={myFixLeft < 0 || undefined}>{lp.fixLeft(myFixLeft)}</span>}
              {s && toLog.some(x => x.id === s.id) && <button type="button" aria-label={`${tt.fixReports}: ${title(s)}`} onClick={() => pickFromMonitor(s)}>{tt.fixReports}</button>}
            </li>;
          })}</ul>}
          {rest.length > 0 && <h3>{tt.toWriteKpi}</h3>}
          {rest.length > 0 && <ul className="school-today-issues">{rest.map(s => <li key={s.id} className="school-today-issue" data-kind="write">
            <strong><ClipboardList size={18} aria-hidden="true" />{title(s)}</strong>
            <button type="button" aria-label={`${tt.open}: ${title(s)}`} onClick={() => pickFromMonitor(s)}>{tt.open}</button>
          </li>)}</ul>}
        </section>
      </div>}
      {teacher && (
        <OwnReports behindButton={admin && preview} label={lp.ownReport} startOpen={searchParams.get('extra') === 'today'}>
          <p className="ops-muted">{reportCopy.pastHelp}</p>
          <div className="report-toolbar">
            <label className="ops-field report-picker">{reportCopy.selectClass}
              <select value={selectedClass} onChange={e => {
                const id = e.target.value; setSelectedClass(id);
                const latest = toLog.find(s => !id || s.class_id === id);
                if (latest) showMonthForDay(bangkokDay(latest.starts_at));
              }}>
                <option value="">{reportCopy.allMyClasses}</option>
                {myClasses.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </label>
            <div className="report-extra-actions">
              <button type="button" className="report-custom-open" onClick={() => { setCustomPurpose('schedule'); setCustomOpen(true); }}><Plus size={18} aria-hidden="true" />{reportCopy.extraOpen}</button>
              <button type="button" className="report-custom-open" onClick={() => { setCustomPurpose('report'); setCustomOpen(true); }}>{reportCopy.customOpen}</button>
            </div>
          </div>
          {extraCreated && <div className="report-notice">
            <p role="status">{reportCopy.extraScheduled} <strong>{extraCreated.class_name || className(extraCreated.class_id)}</strong> · {formatBangkok(extraCreated.starts_at, auth.locale)}{' '}
              <Link to={admin ? '/admin/calendar' : '/teach/calendar'}>{reportCopy.extraViewCalendar}</Link></p>
            <ExtraWithdrawal key={extraCreated.id} sessionId={extraCreated.id} copy={reportCopy} run={run}
              available={canWithdrawExtra(data.sessions.find(s => s.id === extraCreated.id) ?? extraCreated, me, teacher,
                data.teaching_logs.find(l => l.session_id === extraCreated.id && ['submitted', 'approved'].includes(l.status))?.status ?? null)}
              onWithdrawn={() => setExtraCreated(null)} onRefresh={() => {
                invalidateCalendarQueries(queryClient);
              }} />
          </div>}
          <div className="report-workspace">
            <section aria-label={reportCopy.selectDays} className="report-days">
              <h2>{reportCopy.selectDays}</h2>
              <p className="ops-muted">{reportCopy.dayHint}</p>
              <p className="report-selection-legend"><span aria-hidden="true">✓</span> {reportCopy.selectedDayLegend}</p>
              <SessionCalendar summaryOnly sessions={calendarSessions} daySummaries={calendarDaySummaries({sessions:calendarSessions,rooms:data.rooms,classes:data.classes,month,locale:auth.locale})} month={month} onMonthChange={setMonth} selectedDate={selectedDate} onSelectDate={chooseDay} markedDays={markedDays} markedDayLabel={reportCopy.selectedDayLegend} locale={auth.locale} titleForSession={s => className(s.class_id)} />
              {selectedDate.startsWith(month) && !(sessionsByDay.get(selectedDate)?.length) && <p role="status" className="ops-muted">{reportCopy.noDay}</p>}
              <div className="report-days-actions">
                <span className="report-count"><strong>{toLog.length}</strong> {reportCopy.toReport}</span>
                {monthSessions.length > 0 && <button type="button" onClick={() => addPicked(monthSessions.map(s => s.id))}>{reportCopy.pickMonth} ({monthSessions.length})</button>}
              </div>
            </section>
            <section ref={reportArea} aria-label={reportCopy.selectSession} className="report-picked">
              <header className="report-picked-head">
                <h2>{reportCopy.selectSession}</h2>
                {picked.length > 0 && <button type="button" onClick={() => removePicked()}>{reportCopy.clearPicked}</button>}
              </header>
              <p ref={selectionStatus} role="status" tabIndex={-1} className="report-picked-count">{picked.length === 0 ? reportCopy.pickedNone : `${reportCopy.picked}: ${picked.length}`}</p>
              <p className="ops-muted report-selection-help">{reportCopy.selectionHelp}</p>
              {picked.length > 0 && <ul className="report-selection-list" aria-label={reportCopy.picked}>
                {picked.map(s => <li key={s.id}>
                  <button type="button" className="report-selection-jump" aria-label={`${copy.writeLog}: ${title(s)}`} onClick={() => openReport(s.id)}>
                    <strong>{className(s.class_id)}</strong><span>{formatBangkok(s.starts_at, auth.locale)}</span>
                    <small>{data.classes.find(c => c.id === s.class_id)?.code || ''}{data.rooms.find(r => r.id === s.room_id)?.name ? ` · ${data.rooms.find(r => r.id === s.room_id)!.name}` : ''}</small>
                  </button>
                  <button type="button" className="report-selection-remove" aria-label={`${reportCopy.removePicked}: ${title(s)}`} onClick={() => removePicked(s.id)}><X size={18} aria-hidden="true" /></button>
                </li>)}
              </ul>}
              {retainedForms.map(s => (
                <div key={s.id} hidden={!pickedIds.includes(s.id)}>
                <LogForm key={s.id} initiallyOpen session={s} data={data} run={run} existing={myLogs.find(l => l.session_id === s.id)} title={title(s)}
                  onRemove={() => removePicked(s.id)} removeLabel={reportCopy.removePicked} preview={preview} />
                </div>
              ))}
            </section>
          </div>
          <DayChoiceDialog day={dayChoice} sessions={sessionsByDay.get(dayChoice) ?? []} pickedIds={pickedIds} title={title}
            locale={auth.locale} copy={reportCopy} unscheduledLabel={reportCopy.plannedExtra} onClose={() => setDayChoice('')} onAdd={ids => { addPicked(ids); setDayChoice(''); }} />
          <CustomClassDialog key={customPurpose} purpose={customPurpose} open={customOpen} classes={customPurpose === 'schedule' ? currentClasses.filter(c => c.status === 'active') : currentClasses} sessions={admin ? data.sessions : data.sessions.filter(s => s.teacher_id === me)} payTemplates={data.sessions} rooms={data.rooms.filter(r => r.active)} defaultClass={selectedClass} defaultDay={selectedDate} copy={reportCopy} run={run} courseLabels={data}
            onClose={() => setCustomOpen(false)} onCreated={session => {
              if (customPurpose === 'schedule') {
                setCustomOpen(false); setExtraCreated(session);
                invalidateCalendarQueries(queryClient);
                return;
              }
              setCustomOpen(false); addPicked([session.id]); setSelectedClass(session.class_id);
              const day = bangkokDay(session.starts_at); setSelectedDate(day); showMonthForDay(day);
              setCreatedSessionId(session.id);
            }} />
          <h2>{copy.myLogs}</h2>
          {admin ? <label className="ops-field report-picker">{reportCopy.reportStatus}<select value={status} onChange={e => setStatus(e.target.value)}><option value="">{reportCopy.allStatuses}</option>{Object.entries(statusLabels).map(([key, value]) => <option key={key} value={key}>{value}</option>)}</select></label>
            : myLogs.length > 0 && <div className="admin-v2"><div className="admin-segments teacher-log-status" role="group" aria-label={reportCopy.reportStatus}>
              {['', ...Object.keys(statusLabels).filter(key => statusCounts[key])].map(key => <button type="button" key={key || 'all'} aria-pressed={activeStatus === key} onClick={() => setStatus(key)}>
                {key ? statusLabels[key] : reportCopy.allStatuses}<span>{key ? statusCounts[key] : myLogs.length}</span></button>)}
            </div></div>}
          {myLogs.length === 0 && <p className="ops-muted">{reportCopy.noReports}</p>}
          <ul className="ops-sessions">
            {myLogs.filter(l => !activeStatus || shownStatus(l) === activeStatus).map((l) => {
              const s = sessionOf(l.session_id);
              return (
                <li key={l.id} data-status={reportDisplayStatus(l, s)}>
                  <div>
                    <strong>{s ? className(s.class_id) : ''}{s?.unscheduled && <span className="report-unscheduled">{reportCopy.plannedExtra}</span>}</strong>
                    <span>{s && formatBangkok(s.starts_at, auth.locale)} · {copy.present}: {l.present}/{l.total}</span>
                    {l.review_reason && <span className="ops-flag">{copy.reason}: {l.review_reason}</span>}
                    {reportDisplayStatus(l, s) === 'cancelled-history' && <span className="ops-muted">{reportCopy.cancelledReportHelp}</span>}
                  </div>
                  <span className="ops-badge" data-status={reportDisplayStatus(l, s)}>{statusLabels[reportDisplayStatus(l, s)]}</span>
                  {s && (l.status === 'draft' || l.status === 'rejected') && toLog.some(x => x.id === s.id) && !pickedIds.includes(s.id) &&
                    <button type="button" className="report-edit" onClick={() => { addPicked([s.id]); const day = bangkokDay(s.starts_at); setSelectedDate(day); showMonthForDay(day); }}>{copy.writeLog}</button>}
                </li>
              );
            })}
          </ul>
        </OwnReports>
      )}
      {!admin && teacher && <div className="admin-v2"><ClassMonitor data={data} teacherId={me} onPick={pickFromMonitor} /></div>}
      {admin && !preview && (
        <>
          {searchParams.has('report') && <SelectedReport key={searchParams.get('report')} reportId={searchParams.get('report') ?? ''} data={data}
            review={log => <ReviewCard log={log} data={data} run={run}/>} />}
          <h2 ref={reviewHeading} tabIndex={-1}>{copy.reviewQueue}</h2>
          {linkedReviewClass && <p className="ops-muted report-review-context">{reportCopy.reviewingClass}: <strong>{className(linkedReviewClass)}</strong>{' '}
            <Link to="/admin/logs">{reportCopy.showAllSubmitted}</Link></p>}
          {clean.length > 0 && <div className="report-bulk">
            <button type="button" className="primary" disabled={bulkBusy} onClick={() => void approveClean(clean)}>{reportCopy.approveClean.replace('{n}', String(clean.length))}</button>
            <p className="ops-muted">{reportCopy.approveCleanHelp}</p>
          </div>}
          {bulkResult && <p role="status" className="report-notice">{bulkResult}</p>}
          {queue.length === 0 ? <p className="ops-muted">{copy.noReview}</p> : queue.filter(l => l.id !== searchParams.get('report')).map((l) => <ReviewCard key={l.id} log={l} data={data} run={run} />)}
        </>
      )}
    </>
  );
}

/** Step 1 (Owner deck a1): the admin's own report form waits behind one button; a teacher sees it as before. */
function OwnReports({ behindButton, label, startOpen, children }: { behindButton: boolean; label: string; startOpen: boolean; children: ReactNode }) {
  // Read once: closing a dialog must not fold the form away again.
  const [open] = useState(startOpen);
  return behindButton ? <details className="admin-log-own" open={open || undefined}><summary>{label}</summary>{children}</details> : <>{children}</>;
}

/** The teacher's answer to the latest send-back; the hidden copy lets save() skip an unchanged reply. */
function ReplyField({ log, helpId }: { log: Row; helpId: string }) {
  const auth = useAuth();
  const reportCopy = auth.locale === 'en' ? reportsEn : reportsTh;
  const history = useLogReviews(log);
  const storedReply = String(history.data?.at(-1)?.reply ?? '');
  return (
    <label className="ops-field">{reportCopy.replyLabel}
      <textarea key={storedReply} name="reply" rows={2} maxLength={1000} defaultValue={storedReply} aria-describedby={helpId} />
      <input type="hidden" name="reply-saved" value={storedReply} />
      <span id={helpId} className="ops-muted">{reportCopy.replyHelp}</span>
    </label>
  );
}

export function LogForm({ session, data, run, existing, title, initiallyOpen = false, onRemove, removeLabel, preview = false }: { session: Row; data: OpsData; run: Run; existing?: Row; title: string; initiallyOpen?: boolean; onRemove?: () => void; removeLabel?: string; preview?: boolean }) {
  const copy = useOpsCopy();
  const auth = useAuth();
  const reportCopy = auth.locale === 'en' ? reportsEn : reportsTh;
  const classPending = data.classes.some(c => c.id === session.class_id && c.needs_admin_review === true && !c.declined_at);
  const canWithdraw = canWithdrawExtra(session, auth.session?.user.id, auth.roles.includes('teacher'), existing?.status ?? null);
  const ownTeacherForm = auth.roles.includes('teacher') && session.teacher_id === auth.session?.user.id
    && (!existing || existing.author_id === auth.session?.user.id);
  const attendanceDisabled = !ownTeacherForm || !!session.locked_at || !!session.is_locked
    || (!!existing && !['draft', 'rejected'].includes(existing.status));
  const roster = data.class_members.filter((m) => m.org_id === session.org_id && m.class_id === session.class_id && new Date(m.joined_at).getTime() <= new Date(session.ends_at).getTime());
  const name = (id: string) => data.profiles.find((p) => p.id === id)?.display_name ?? '';
  const [open, setOpen] = useState(initiallyOpen);
  const ids = useId();
  const end = useReportEnd(session.ends_at);
  const action = useReportAction(run, 'submit');
  const endHelp = end.endsAt === null ? reportCopy.reportEndUnknown : reportCopy.reportEndWait.replace('{time}', formatBangkok(session.ends_at, auth.locale));
  // R10: each pupil's comment, staff-only; the saved one is the starting text.
  const commentOf = (studentId: string) => String(data.attendance.find(a => a.log_id === existing?.id && a.student_id === studentId)?.comment ?? '');
  // Sent back (or saved again after a send-back): the teacher may answer the admin's latest reason.
  const sentBack = !!existing?.review_reason && (existing.status === 'rejected' || existing.status === 'draft');
  // Step 1: nobody is ticked for the teacher; the saved report's boxes are the start. Pay needs someone present (ticked or guest).
  const savedTicked = existing ? roster.filter(m => data.attendance.some(a => a.log_id === existing.id && a.student_id === m.student_id && a.present)).length : 0;
  const [counts, setCounts] = useState({ ticked: savedTicked, guests: Number(existing?.guests ?? 0) });
  const recount = (form: HTMLFormElement) => { const f = new FormData(form); setCounts({ ticked: f.getAll('present').length, guests: Number(f.get('guests') || 0) }); };
  // Card 1 (plan a1): the class's lessons as chips. A saved report keeps its own; a new one starts on the next lesson.
  // An Algonova class's lessons live on learn.algonova.id (K1), so it keeps the plain field.
  const chips = isAlgonova(data.classes.find((c) => c.id === session.class_id)) ? [] : lessonChips(data, session.class_id, auth.locale);
  const saved = existing ? splitSavedLessons(existing.lessons ?? [], chips) : { ticked: suggestedLessons(data, session, chips), other: [] };
  const shown = chipWindow(chips, saved.ticked, reachedLesson(data, session, chips));
  const [showAll, setShowAll] = useState(false);
  const [tooMany, setTooMany] = useState(false);
  // An untouched new report follows the suggestion when the data refetches (e.g. last week's report saved in the same batch); once the teacher ticks, their choice is kept.
  const [heldKey, setHeldKey] = useState<string | null>(null);
  const chipsKey = heldKey ?? saved.ticked.join(',');
  const suggested = !existing && saved.ticked.length > 0;
  const chipsRef = useRef<HTMLFieldSetElement>(null);
  const courseIds = [...new Set(chips.map((c) => c.courseId))];
  function tickAll(form: HTMLFormElement | null) {
    if (!form) return;
    form.querySelectorAll<HTMLInputElement>('input[name="present"]').forEach(box => { box.checked = true; });
    recount(form);
  }

  async function save(form: HTMLFormElement, submit: boolean) {
    if (submit && reportEndState(session.ends_at).endsAt === null) return;
    const f = new FormData(form);
    const replyField = f.get('reply');
    const storedReply = String(f.get('reply-saved') ?? '');
    const reply = replyField === null || replyField === undefined ? storedReply : String(replyField).trim();
    const parentFeedback = String(f.get('parent_feedback') ?? '');
    const storedParentFeedback = String(f.get('parent-feedback-saved') ?? '');
    const attendance = attendanceRows(roster, f);
    const lessons = lessonTokens(f.getAll('lessons'), f.get('lessons-other'));
    setTooMany(lessons.length > MAX_LESSONS);
    if (lessons.length > MAX_LESSONS) return;
    await action.perform(async () => {
      const saved = await rpc('save_teaching_log', {
        p_session: session.id, p_lessons: lessons, p_attendance: attendance, p_guests: Number(f.get('guests') || 0),
        p_note: String(f.get('note') || ''), p_english: f.get('english') === 'on', p_is_ta: f.get('ta') === 'on',
      });
      if (saved.error) return saved;
      // The parent box has its own save (save_teaching_log's signature is pinned); only when it changed.
      if (parentFeedback !== storedParentFeedback) {
        const kept = await rpc('save_teaching_log_parent_feedback', { p_log: (saved.data as Row).id, p_parent_feedback: parentFeedback });
        if (kept.error) return kept;
      }
      if (reply !== storedReply) {
        const answered = await rpc('reply_teaching_log', { p_log: (saved.data as Row).id, p_reply: reply });
        if (answered.error) return answered;
      }
      if (!submit) return saved;
      return rpc('submit_teaching_log', { p_log: (saved.data as Row).id });
    });
  }

  return (
    <details className="ops-panel" data-session-id={session.id} open={open} onToggle={(e) => setOpen(e.currentTarget.open)}>
      <summary>{copy.writeLog}: {title}{existing ? ` · ${copy.logStatus[existing.status as keyof typeof copy.logStatus]}` : ''}{session.unscheduled && <span className="report-unscheduled">{reportCopy.plannedExtra}</span>}</summary>
      {classPending && <p className="report-notice report-class-pending"><strong>{reportCopy.classPending}</strong> · {reportCopy.classPendingHelp}</p>}
      {existing?.review_reason && <p className="ops-flag">{copy.reason}: {existing.review_reason}</p>}
      <form key={existing?.updated_at ?? 'new'} onChange={(e) => recount(e.currentTarget)} onSubmit={(e) => { e.preventDefault(); void save(e.currentTarget, (e.nativeEvent as SubmitEvent).submitter?.getAttribute('value') === 'submit'); }}>
        {chips.length > 0 ? <fieldset key={chipsKey} ref={chipsRef} className="report-lesson-chips" aria-describedby={suggested ? `${ids}-lessons-help` : undefined}
          onChange={() => { if (heldKey === null) setHeldKey(chipsKey); }}>
          <legend>{reportCopy.lessonsLegend}</legend>
          {suggested && <p id={`${ids}-lessons-help`} className="ops-muted">{reportCopy.lessonsHelp}</p>}
          {courseIds.map((courseId, i) => {
            const many = courseIds.length > 1;
            return <div key={courseId} className="report-lesson-group" role={many ? 'group' : undefined} aria-labelledby={many ? `${ids}-course-${i}` : undefined}>
              {many && <p id={`${ids}-course-${i}`} className="report-lesson-course">{chips.find((c) => c.courseId === courseId)?.courseTitle}</p>}
              {chips.filter((c) => c.courseId === courseId && (showAll || shown.has(c.token))).map((c) => (
                <label key={c.token}><input type="checkbox" name="lessons" value={c.token} defaultChecked={saved.ticked.includes(c.token)} />
                  <span><strong>{reportCopy.lessonNumber.replace('{n}', String(c.number))}</strong> {c.title || c.token}</span></label>
              ))}
            </div>;
          })}
          {!showAll && shown.size < chips.length && <button type="button" className="report-lesson-more" onClick={() => {
            // The button goes away; move focus to the first lesson it reveals.
            const first = chips.find((c) => !shown.has(c.token))?.token;
            setShowAll(true);
            requestAnimationFrame(() => [...(chipsRef.current?.querySelectorAll<HTMLInputElement>('input[name="lessons"]') ?? [])].find((box) => box.value === first)?.focus());
          }}>{reportCopy.showAllLessons.replace('{n}', String(chips.length))}</button>}
          <label className="ops-field">{reportCopy.otherLessons}<input name="lessons-other" maxLength={400} defaultValue={saved.other.join(', ')} aria-describedby={`${ids}-other-help`} />
            <span id={`${ids}-other-help`} className="ops-muted">{reportCopy.otherLessonsHelp}</span></label>
          {tooMany && <p className="ops-flag" role="alert">{reportCopy.tooManyLessons.replace('{n}', String(MAX_LESSONS))}</p>}
        </fieldset>
          : <label className="ops-field">{copy.lessonsCovered}<input name="lessons-other" maxLength={400} defaultValue={saved.other.join(', ')} />
            {tooMany && <span className="ops-flag" role="alert">{reportCopy.tooManyLessons.replace('{n}', String(MAX_LESSONS))}</span>}</label>}
        {preview || ownTeacherForm ? (
          <TeacherStudioAttendance
            classMembers={roster}
            profiles={data.profiles}
            sessionEndsAt={session.ends_at}
            existingAttendance={roster.map(member => data.attendance.find(a => a.log_id === existing?.id && a.student_id === member.student_id)
              ?? { student_id: member.student_id, present: false, comment: '' })}
            guests={counts.guests}
            disabled={attendanceDisabled}
            onChange={(students) => {
              const presentCount = students.filter(s => s.status === 'present' || s.status === 'late').length;
              setCounts(c => ({ ...c, ticked: presentCount }));
            }}
          />
        ) : (
          <>
            {roster.length === 0 ? <p className="ops-muted report-no-roster">{reportCopy.noRosterHelp}</p> : <fieldset className="ops-attendance">
              <legend>{copy.present} · {reportCopy.presentCount.replace('{n}', String(counts.ticked)).replace('{total}', String(roster.length))}</legend>
              <div className="report-present-tools"><button type="button" onClick={(e) => tickAll(e.currentTarget.form)}>{reportCopy.allPresent}</button></div>
              {roster.map((m) => (
                <label key={m.student_id}><input type="checkbox" name="present" value={m.student_id} defaultChecked={!!existing && data.attendance.some(a => a.log_id === existing.id && a.student_id === m.student_id && a.present)} />{name(m.student_id)}</label>
              ))}
            </fieldset>}
            {counts.ticked + counts.guests === 0 && <p className="report-notice report-nobody" role="status">{reportCopy.nobodyPresent}</p>}
            {roster.length > 0 && <details className="ops-panel report-comments" open={roster.some((m) => commentOf(m.student_id) !== '')}>
              <summary>{copy.pupilComments}</summary>
              <p className="ops-muted" id={`${ids}-comment-help`}>{copy.pupilCommentsHelp}</p>
              {roster.map((m) => (
                <label key={m.student_id} className="ops-field">{copy.commentOn(name(m.student_id))}
                  <textarea name={`comment-${m.student_id}`} rows={2} maxLength={1000} defaultValue={commentOf(m.student_id)} aria-describedby={`${ids}-comment-help`} />
                </label>
              ))}
            </details>}
          </>
        )}
        <label className="ops-field">{copy.guests}<input type="number" name="guests" min={0} max={50} defaultValue={existing?.guests ?? 0} /></label>
        <label className="ops-check"><input type="checkbox" name="english" defaultChecked={existing?.english} />{copy.english}</label>
        <label className="ops-check"><input type="checkbox" name="ta" defaultChecked={existing?.is_ta} />{copy.ta}</label>
        <label className="ops-field">{copy.note}<textarea name="note" rows={3} maxLength={4000} defaultValue={existing?.note} aria-describedby={`${ids}-note-help`} />
          <span id={`${ids}-note-help`} className="ops-muted">{reportCopy.noteHelp}</span></label>
        <label className="ops-field">{reportCopy.parentFeedback}<textarea name="parent_feedback" rows={3} maxLength={4000} defaultValue={existing?.parent_feedback ?? ''} aria-describedby={`${ids}-parent-help`} />
          <input type="hidden" name="parent-feedback-saved" value={existing?.parent_feedback ?? ''} />
          <span id={`${ids}-parent-help`} className="ops-muted">{reportCopy.parentFeedbackHelp}</span></label>
        {sentBack && existing && <ReplyField log={existing} helpId={`${ids}-reply-help`} />}
        <div className="ops-toolbar">
          <button name="action" value="draft">{copy.saveDraft}</button>
          {/* Step 1: Submit appears once the class has ended; until then the end time says why it is not there. */}
          {end.ended ? <button name="action" value="submit" className="primary">{copy.submit}</button>
            : <p id={`${ids}-end-help`} className="report-notice report-end-wait" role="status">{endHelp}</p>}
          {onRemove && <button type="button" className="report-remove" onClick={onRemove}>{removeLabel}</button>}
        </div>
        {action.error && <p ref={action.errorElement} className="ops-flag" role="alert" tabIndex={-1}>{action.error}</p>}
      </form>
      <ExtraWithdrawal sessionId={session.id} available={canWithdraw} copy={reportCopy} run={run} />
    </details>
  );
}

export function ReviewCard({ log, data, run, preview = false }: { log: Row; data: OpsData; run: Run; preview?: boolean }) {
  const auth = useAuth();
  const copy = useOpsCopy();
  const s = data.sessions.find((x) => x.id === log.session_id);
  const end = useReportEnd(s?.ends_at);
  const action = useReportAction(run, 'approve');
  const endId = useId();
  const reportCopy = auth.locale === 'en' ? reportsEn : reportsTh;
  const evidence = useQuery(evidenceQuery(log));
  const history = useLogReviews(log);
  const last = history.data?.at(-1);
  const changes = last ? reviewChanges(last.seen, log) : [];
  const [sendBack, setSendBack] = useState(false);
  const [reason, setReason] = useState('');
  const [reasonError, setReasonError] = useState('');
  const [sending, setSending] = useState(false);
  const formId = useId();
  async function confirmSendBack() {
    const text = reason.trim();
    if (!text) { setReasonError(reportCopy.reasonRequired); return; }
    setSending(true);
    const ok = await run(() => rpc('review_teaching_log', { p_log: log.id, p_approve: false, p_reason: text }));
    setSending(false);
    if (ok) { setSendBack(false); setReason(''); }
  }
  return (
    <article className="ops-review">
      <header>
        <strong>{s ? data.classes.find((c) => c.id === s.class_id)?.name : ''}{s?.unscheduled && <span className="report-unscheduled">{reportCopy.plannedExtra}</span>}</strong>
        <span>{s && formatBangkok(s.starts_at, auth.locale)} · {data.profiles.find((p) => p.id === log.author_id)?.display_name}</span>
      </header>
      {last && <div className="report-resent">
        <p className="report-resent-round"><RotateCcw size={16} aria-hidden="true" />{reportCopy.resentRound.replace('{n}', String(Number(last.round) + 1))}</p>
        <p><b>{reportCopy.previousReason}:</b> {last.reason}</p>
        <p><b>{reportCopy.teacherReply}:</b> {last.reply || reportCopy.noReply}</p>
        <p><b>{reportCopy.changed}:</b>{changes.length === 0 && ` ${reportCopy.noChange}`}</p>
        {changes.length > 0 && <ul>{changes.map(c => <li key={c.field}>{reportCopy.changeFields[c.field]}: {c.before || '—'} → {c.after || '—'}</li>)}</ul>}
      </div>}
      {history.isError && <p className="ops-muted">{reportCopy.historyError}</p>}
      {s && data.classes.some(c => c.id === s.class_id && c.needs_admin_review === true && !c.declined_at) && <p className="report-notice report-class-pending">{reportCopy.classPending}{' '}<Link to={`/admin/classes?class=${s.class_id}`}>{reportCopy.confirmOrDeclineClass}</Link></p>}
      <p>{copy.present}: {log.present}/{log.total} · {log.lessons.join(', ')}{log.english ? ` · ${copy.english}` : ''}{log.is_ta ? ` · ${copy.ta}` : ''}</p>
      {log.note && <p className="ops-muted"><b>{reportCopy.changeFields.note}:</b> {log.note}</p>}
      {log.parent_feedback && <p className="ops-muted"><b>{reportCopy.changeFields.parent_feedback}:</b> {log.parent_feedback}</p>}
      {reportComments(log, data.attendance, data.profiles).length > 0 && <details className="report-comments-review">
        <summary>{copy.pupilCommentsReview} ({reportComments(log, data.attendance, data.profiles).length})</summary>
        <ul>{reportComments(log, data.attendance, data.profiles).map((row, i) => <li key={i}><strong>{row.name}</strong>: {row.comment}</li>)}</ul>
      </details>}
      <div className="ops-evidence" role="status" data-evidence={preview && evidence.data ? evidence.data.matches ? 'ok' : 'flag' : undefined}>
        <b>{copy.evidence}:</b>{' '}
        {evidence.data ? (evidence.data.matches ? copy.evidenceOk : evidence.data.flags.map((f) => copy.flags[f] ?? f).join(' · ')) : evidence.isError ? reportCopy.reviewError : copy.loading}
        {evidence.isError && <button type="button" onClick={() => void evidence.refetch()}>{reportCopy.retryEvidence}</button>}
      </div>
      <div className="ops-toolbar">
        {s && hasNoPayTemplate(s) && <p className="report-notice report-no-pay">{reportCopy.reviewNoPayCourse}{' '}
          <Link to={payReportHref(log, s)}>{reportCopy.setPayCourse}</Link></p>}
        {!end.ended && <p id={endId} className="report-notice report-end-wait" role="status">{end.endsAt === null ? reportCopy.reviewEndUnknown : reportCopy.reviewEndWait.replace('{time}', formatBangkok(s!.ends_at, auth.locale))}</p>}
        <button className="primary" type="button" disabled={end.endsAt === null} aria-describedby={!end.ended ? endId : undefined}
          onClick={() => { if (reportEndState(s?.ends_at).endsAt !== null) void action.perform(() => rpc('review_teaching_log', { p_log: log.id, p_approve: true })); }}>{copy.approve}</button>
        <button type="button" aria-expanded={sendBack} aria-controls={formId} onClick={() => setSendBack(v => !v)}>{copy.reject}</button>
      </div>
      {action.error && <p ref={action.errorElement} className="ops-flag" role="alert" tabIndex={-1}>{action.error}</p>}
      {sendBack && <form id={formId} className="report-send-back" aria-label={reportCopy.sendBackTitle} onSubmit={e => { e.preventDefault(); void confirmSendBack(); }}>
        <label className="ops-field">{copy.rejectReason}
          <textarea autoFocus rows={3} maxLength={1000} value={reason} aria-invalid={!!reasonError || undefined} aria-describedby={reasonError ? `${formId}-error` : undefined}
            onChange={e => { setReason(e.target.value); setReasonError(''); }} />
        </label>
        {reasonError && <p id={`${formId}-error`} className="ops-flag" role="alert">{reasonError}</p>}
        <div className="report-quick-reasons" role="group" aria-label={reportCopy.quickReasons}>
          {reportCopy.quickReasonList.map(text => <button key={text} type="button" onClick={() => { setReason(text); setReasonError(''); }}>{text}</button>)}
        </div>
        <div className="ops-toolbar">
          <button type="submit" className="primary" disabled={sending}>{reportCopy.sendBackConfirm}</button>
          <button type="button" onClick={() => setSendBack(false)}>{reportCopy.sendBackCancel}</button>
        </div>
      </form>}
    </article>
  );
}

type ReportText = typeof reportsEn | typeof reportsTh;

/** Pop-up for a day with several classes: pick one or more to report. */
function DayChoiceDialog({ day, sessions, pickedIds, title, locale, copy, unscheduledLabel, onClose, onAdd }: { day: string; sessions: Row[]; pickedIds: string[]; title: (s: Row) => string; locale: 'en' | 'th'; copy: ReportText; unscheduledLabel: string; onClose: () => void; onAdd: (ids: string[]) => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [chosen, setChosen] = useState<string[]>([]);
  useEffect(() => {
    const element = dialog.current; if (!element) return;
    if (day && !element.open) { setChosen(sessions.filter(s => !pickedIds.includes(s.id)).map(s => s.id).slice(0, 1)); element.showModal(); }
    if (!day && element.open) element.close();
  }, [day]); // eslint-disable-line react-hooks/exhaustive-deps
  const heading = day ? new Intl.DateTimeFormat(locale, { dateStyle: 'full', timeZone: 'Asia/Bangkok' }).format(new Date(`${day}T12:00:00+07:00`)) : '';
  return (
    <dialog ref={dialog} className="calendar-dialog report-dialog" aria-labelledby="report-day-title" onClose={onClose}>
      <header><div><h2 id="report-day-title">{copy.pickTitle}</h2><p className="ops-muted">{heading} · {copy.pickHelp}</p></div>
        <button type="button" className="report-dialog-close" aria-label={copy.close} onClick={onClose}><X size={20} aria-hidden="true" /></button></header>
      <ul className="report-day-list">
        {sessions.map(s => <li key={s.id}><label>
          <input type="checkbox" checked={chosen.includes(s.id) || pickedIds.includes(s.id)} disabled={pickedIds.includes(s.id)} onChange={e => setChosen(prev => e.target.checked ? [...prev, s.id] : prev.filter(x => x !== s.id))} />
          <span>{title(s)}{s.unscheduled && <span className="report-unscheduled">{unscheduledLabel}</span>}</span>
        </label></li>)}
      </ul>
      <div className="ops-toolbar"><button type="button" className="primary" disabled={chosen.length === 0} onClick={() => onAdd(chosen)}>{copy.addPicked}</button><button type="button" onClick={onClose}>{copy.cancel}</button></div>
    </dialog>
  );
}

/** Urgent class that is not on the calendar yet: create the session, then report it like any other. */
export function CustomClassDialog({ open, purpose = 'report', classes, sessions, payTemplates, rooms, defaultClass, defaultDay, copy, run, onClose, onCreated, courseLabels = {} }: { open: boolean; purpose?: UrgentPurpose; classes: Row[]; sessions: Row[]; payTemplates?: Row[]; rooms: Row[]; defaultClass: string; defaultDay: string; copy: ReportText; run: Run; onClose: () => void; onCreated: (session: Row) => void; courseLabels?: OperationalLabels }) {
  const { locale } = useAuth();
  const payCopy = useCoursePayCopy();
  const dialog = useRef<HTMLDialogElement>(null);
  const errorMessage = useRef<HTMLParagraphElement>(null);
  const initialized = useRef(false);
  const submitting = useRef(false);
  const [busy, setBusy] = useState(false);
  const [mode, setMode] = useState<'existing' | 'new'>(classes.length ? 'existing' : 'new');
  const [classId, setClassId] = useState('');
  const [name, setName] = useState('');
  const [date, setDate] = useState('');
  const [dateMonth, setDateMonth] = useState(() => bangkokDay(Date.now()).slice(0,7));
  useEffect(() => { if (isValidCalendarMonth(date.slice(0,7))) setDateMonth(date.slice(0,7)); }, [date]);
  const [time, setTime] = useState('10:00');
  const [minutes, setMinutes] = useState('90');
  const [roomId, setRoomId] = useState('');
  const [error, setError] = useState('');
  const [errorField, setErrorField] = useState('');
  // The server copies pay from the class's latest meeting whoever taught it, so the notice reads every readable
  // meeting of the class, not only the teacher's own (Relief 23:33 P3 5).
  const payTemplate = (payTemplates ?? sessions).filter(s => s.class_id === classId && !s.unscheduled).sort((a, b) => b.starts_at.localeCompare(a.starts_at))[0];
  const course = mode === 'existing' ? operationalCourseFor(courseLabels, classId) : undefined;
  const inherited = inheritedCoursePay(course);
  const noPayTemplate = inherited ? inherited.pending : mode === 'new' || (!!classId && hasNoPayTemplate(payTemplate));
  const today = bangkokDay(Date.now());
  const defaultUnavailable = purpose === 'schedule' && !!defaultClass && !classes.some(c => c.id === defaultClass);
  const showClassNotice = defaultUnavailable && mode === 'existing' && !classes.some(c => c.id === classId);
  const minDate = purpose === 'schedule' ? today : `${MIN_CALENDAR_MONTH}-01`;
  const maxDate = today < `${MAX_CALENDAR_MONTH}-31` ? today : `${MAX_CALENDAR_MONTH}-31`;
  const dateSessions = mode === 'existing' ? sessions.filter(s => s.class_id === classId) : [];
  useEffect(() => {
    const element = dialog.current; if (!element) return;
    if (open && !element.open) {
      setError(''); setErrorField('');
      if (!initialized.current) {
        setMode(classes.length ? 'existing' : 'new');
        setClassId(classes.some(c => c.id === defaultClass) ? defaultClass : purpose === 'schedule' ? '' : classes[0]?.id ?? '');
        setName(''); setDate(purpose === 'schedule' ? today : isValidCalendarMonth(defaultDay.slice(0, 7)) && defaultDay <= maxDate ? defaultDay : maxDate);
        setTime(purpose === 'schedule' ? nextExtraTime() : '10:00'); setMinutes('90'); setRoomId('');
        setError(''); setErrorField(''); initialized.current = true;
      }
      element.showModal();
    }
    if (!open && element.open) element.close();
  }, [open, classes, defaultClass, defaultDay, maxDate, purpose]);
  useEffect(() => {
    if (classes.length === 0 && !busy) setMode('new');
  }, [classes.length, busy]);
  useEffect(() => {
    if (!error) return;
    if (errorField) {
      const control = dialog.current?.querySelector<HTMLElement>('[aria-invalid="true"]');
      control?.focus(); control?.scrollIntoView({ block: 'center', behavior: 'instant' });
      return;
    }
    errorMessage.current?.focus();
    errorMessage.current?.scrollIntoView({ block: 'center', behavior: 'instant' });
  }, [error, errorField]);
  function changeMode(value: 'existing' | 'new') { setMode(value); setError(''); setErrorField(''); }
  function clearFieldError(field: string) {
    if (errorField === field || (['date', 'time'].includes(field) && ['date', 'time'].includes(errorField))) { setError(''); setErrorField(''); }
  }
  function invalid(form: HTMLFormElement, field: string, message: string) {
    setError(message); setErrorField(field);
    const control = form.elements.namedItem(field);
    if (control instanceof HTMLElement) control.focus();
  }
  async function create(form: HTMLFormElement) {
    if (submitting.current) return;
    const trimmed = name.trim();
    if (mode === 'new' && (!trimmed || trimmed.length > 120)) { invalid(form, 'class-name', copy.customNameError); return; }
    if (mode === 'existing' && !classes.some(c => c.id === classId)) { invalid(form, 'class', copy.customClassError); return; }
    if (!isValidCalendarMonth(date.slice(0, 7))) { invalid(form, 'date', copy.customDateRange); return; }
    if (!time) { invalid(form, 'time', copy.customTimeRequired); return; }
    const start = urgentStart(date, time, purpose);
    if (start.error) {
      const message = start.error === 'today' ? copy.extraTimeError : start.error === 'date' ? copy.customDateRange : start.error === 'time' ? copy.customTimeRequired : copy.customFuture;
      const dateError = start.error === 'date' || (start.error === 'today' && date !== today) || (start.error === 'future' && date > today);
      invalid(form, dateError ? 'date' : 'time', message); return;
    }
    const duration = Number(minutes);
    if (!Number.isInteger(duration) || duration < 15 || duration > 480) { invalid(form, 'minutes', copy.customMinutesError); return; }
    if (roomId && !rooms.some(r => r.id === roomId)) { invalid(form, 'room', copy.customRoomError); return; }
    submitting.current = true; setBusy(true); setError(''); setErrorField('');
    try {
      let created: Row | undefined;
      let serverError: { code?: string; message?: string } | undefined;
      await run(async () => {
        const args = { p_starts_at: start.startsAt, p_minutes: duration, p_room: roomId || null };
        const r = await rpc(urgentRpc(purpose, mode === 'new'), { ...args, ...(mode === 'new' ? { p_name: trimmed } : { p_class: classId }) });
        if (!r.error) created = r.data as Row | undefined;
        else serverError = r.error;
        return r;
      }, undefined, { showFailureMessage: false });
      // A committed create must not be repeated if its follow-up read fails.
      // Keep the returned ID selected until the operations data recovers.
      if (created?.id) { initialized.current = false; onCreated({ ...created, class_name: mode === 'new' ? trimmed : classes.find(c => c.id === classId)?.name }); }
      else {
        const message = serverError?.message === 'IL meeting must be 60 minutes' ? payCopy.il : urgentClassError(serverError, copy);
        const field = serverError?.message === 'IL meeting must be 60 minutes' ? 'minutes' : serverError?.message === 'Invalid class name' ? 'class-name' : serverError?.message === 'Class access denied' ? 'class' : serverError?.message === 'Room unavailable' ? 'room' : '';
        if (field) invalid(form, field, message); else setError(message);
      }
    } finally { submitting.current = false; setBusy(false); }
  }
  const errorProps = (field: string) => ({ 'aria-invalid': errorField === field || undefined,
    'aria-describedby': [errorField === field && 'report-custom-error', field === 'class' && showClassNotice && 'report-class-unavailable'].filter(Boolean).join(' ') || undefined });
  const fieldError = (field: string) => error && errorField === field ? <span id="report-custom-error" className="report-field-error">{error}</span> : null;
  return (
    <dialog ref={dialog} className="calendar-dialog report-dialog" aria-labelledby="report-custom-title" aria-describedby="report-custom-help" onClose={onClose} onCancel={e => { if (submitting.current) e.preventDefault(); }}>
      <header><div><h2 id="report-custom-title">{purpose === 'schedule' ? copy.extraOpen : copy.customTitle}</h2><p className="ops-muted">{purpose === 'schedule' ? copy.extraHelp : copy.customHelp}</p></div>
        <button type="button" className="report-dialog-close" aria-label={copy.close} disabled={busy} onClick={onClose}><X size={20} aria-hidden="true" /></button></header>
      {open && <form className="report-custom-form" noValidate aria-busy={busy} onSubmit={e => { e.preventDefault(); void create(e.currentTarget); }}>
        <fieldset className="report-class-mode" disabled={busy}>
          <legend>{copy.customClassMode}</legend>
          <label data-selected={mode === 'existing' || undefined}><input type="radio" name="class-mode" value="existing" checked={mode === 'existing'} disabled={classes.length === 0} aria-describedby={classes.length === 0 ? 'report-no-current-classes' : undefined} onChange={() => changeMode('existing')} />{copy.customExisting}</label>
          <label data-selected={mode === 'new' || undefined}><input type="radio" name="class-mode" value="new" checked={mode === 'new'} onChange={() => changeMode('new')} />{copy.customNew}</label>
        </fieldset>
        {classes.length === 0 && <p id="report-no-current-classes" className="ops-muted report-custom-help">{copy.customNoClasses}</p>}
        {showClassNotice && <p id="report-class-unavailable" className="report-notice report-custom-help">{copy.extraChooseActive}</p>}
        {mode === 'existing'
          ? <div className="ops-field report-class-field"><label htmlFor="report-custom-class">{copy.customClass}</label><select id="report-custom-class" name="class" required disabled={busy} value={classes.some(c => c.id === classId) ? classId : ''} onChange={e => { setClassId(e.target.value); clearFieldError('class'); }} {...errorProps('class')}><option value="" disabled>{copy.classPrompt}</option>{classes.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}</select>{fieldError('class')}</div>
          : <div className="ops-field report-class-field"><label htmlFor="report-custom-class-name">{copy.customName}</label><input id="report-custom-class-name" name="class-name" required maxLength={120} value={name} disabled={busy} onChange={e => { setName(e.target.value); clearFieldError('class-name'); }} {...errorProps('class-name')} />{fieldError('class-name')}</div>}
        <p id="report-custom-help" className="ops-muted report-custom-help">{mode === 'new' ? (purpose === 'schedule' ? copy.extraNewHelp : copy.customNewHelp) : copy.customExistingHelp}</p>
        {noPayTemplate && <p className="report-notice report-custom-help report-no-pay">{copy.customNoPay}</p>}
        {inherited && <p className="report-notice report-custom-help">{payCopy.inherited}: <strong>{course?.name}</strong>{inherited.kind === 'IL' ? ` · ${payCopy.il}` : ''}</p>}
        <div className="ops-field"><label htmlFor="report-custom-date">{copy.customDate}</label><input id="report-custom-date" type="date" name="date" required min={minDate} max={maxDate} value={date} disabled={busy} onChange={e => { setDate(e.target.value); clearFieldError('date'); }} {...errorProps('date')} />{fieldError('date')}</div>
        <details className="report-date-picker"><summary>{copy.customDate}</summary><fieldset disabled={busy}>
          <SessionCalendar summaryOnly sessions={dateSessions} daySummaries={calendarDaySummaries({sessions:dateSessions,rooms,classes,month:dateMonth,locale})}
            month={dateMonth} onMonthChange={setDateMonth} selectedDate={date} minDate={minDate} maxDate={maxDate} locale={locale} titleForSession={()=>''}
            onSelectDate={day=>{if (!busy) {setDate(day); clearFieldError('date');}}}/>
        </fieldset></details>
        <div className="ops-field"><label htmlFor="report-custom-time">{copy.customTime}</label><input id="report-custom-time" type="time" name="time" required step={60} value={time} disabled={busy} onChange={e => { setTime(e.target.value); clearFieldError('time'); }} {...errorProps('time')} />{fieldError('time')}</div>
        <div className="ops-field"><label htmlFor="report-custom-minutes">{copy.customMinutes}</label><input id="report-custom-minutes" type="number" name="minutes" required min={15} max={480} step={1} value={minutes} disabled={busy} onChange={e => { setMinutes(e.target.value); clearFieldError('minutes'); }} {...errorProps('minutes')} />{fieldError('minutes')}</div>
        <div className="ops-field"><label htmlFor="report-custom-room">{copy.customRoom}</label><select id="report-custom-room" name="room" value={rooms.some(r => r.id === roomId) ? roomId : ''} disabled={busy} onChange={e => { setRoomId(e.target.value); clearFieldError('room'); }} {...errorProps('room')}><option value="">{copy.noRoom}</option>{rooms.map(r => <option key={r.id} value={r.id}>{r.name}{r.branch ? ` · ${r.branch}` : ''}</option>)}</select>{fieldError('room')}</div>
        {error && !errorField && <p ref={errorMessage} id="report-custom-error" className="ops-flag" role="alert" tabIndex={-1}>{error}</p>}
        <div className="ops-toolbar report-custom-actions"><button className="primary" disabled={busy}>{busy ? copy.customCreating : purpose === 'schedule' ? copy.extraCreate : copy.customCreate}</button><button type="button" disabled={busy} onClick={onClose}>{copy.cancel}</button></div>
      </form>}
    </dialog>
  );
}
