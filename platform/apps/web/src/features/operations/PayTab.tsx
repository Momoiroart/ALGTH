import { AuditHistory } from './AuditHistoryPanel';
import { adminRefinementEn } from '../../i18n/adminRefinement.en';
import { adminRefinementTh } from '../../i18n/adminRefinement.th';
import { useEffect, useRef, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link, useSearchParams } from 'react-router';
import { Circle, CircleAlert, CircleCheck } from 'lucide-react';
import { useAuth } from '../auth/AuthProvider';
import { formatBangkok, bangkokToday, COURSE_RATES, bahtFormatter } from './domain';
import { rpc, useOpsCopy, type OpsData, type Row, type ActionOptions } from './useOps';
import { reportsEn } from '../../i18n/reports.en';
import { reportsTh } from '../../i18n/reports.th';
import { groupReports, reportDisplayStatus } from './reportModel';
import { PayPeriodButtons, PeriodMeetingList, PeriodPayVisual, meetingLine, periodText, shortDate } from './PayVisuals';
import { isCalendarDate } from './weekCalendarModel';
import { payLocksShown } from './classFacts';
import { PayrollExport } from './PayrollExport';
import { PayRecalculationDialog, PayComparison } from './PayRecalculationDialog';
import { payCorrectionEn } from '../../i18n/payCorrection.en';
import { payCorrectionTh } from '../../i18n/payCorrection.th';
import { AdminPayScopeControls } from './AdminPayScopeControls';
import { scopeAdminPay, payScopeOptions, initialPayDates, UNASSIGNED_BRANCH, periodMeetings, countMeetings, teacherPeriodRows } from './adminPayScope';
import { adminPayEn } from '../../i18n/adminPay.en';
import { adminPayTh } from '../../i18n/adminPay.th';
import { payrollFilename } from './payrollExportModel';
import { canSetSessionPayCourses, payReportId } from './payRecoveryModel';
import { SessionPayCourseDialog } from './SessionPayCourseDialog';
import { payCourseEn } from '../../i18n/payCourse.en';
import { payCourseTh } from '../../i18n/payCourse.th';
import { PayrollPreview } from './admin-v2/PayrollPreview';
import './reports.css';
import { payPageEn, payPageTh } from './admin-v2/pay-imports.i18n';
import { useCoursePayCopy } from './CoursePayEditor';
import { operationalCourseFor } from './operationalCourses';
import './admin-v2/school-today.css';
import './admin-v2/catalog-pages.css';
import './admin-v2/pay-imports.css';

type Run = (fn: () => PromiseLike<{ error: { code?: string } | null }>, success?: string, options?: ActionOptions) => Promise<boolean>;
type Summary = { start: string; end: string; payday: string; estimated: number; confirmed: number; taught: number; scheduled: number };

// G9: the old look's pay links carry their own numbers ('2. Lock pay period'); the new look numbers its own steps, so it shows them bare.
const unnumbered = (label: string) => label.replace(/^\d+\.\s*/, '');

export function PayTab({ data, run, admin, preview = false }: { data: OpsData; run: Run; admin: boolean; preview?: boolean }) {
  const auth = useAuth();
  // The new admin view (M4) only; the teacher page and the switch-off view keep the legacy order.
  const v2 = admin && preview;
  const v = auth.locale === 'en' ? payPageEn : payPageTh;
  const copy = useOpsCopy();
  const rateCopy = useCoursePayCopy();
  const refinement = auth.locale === 'en' ? adminRefinementEn : adminRefinementTh;
  const [confirmLock, setConfirmLock] = useState(false);
  const [locking, setLocking] = useState(false);
  const lockGuard = useRef(false);
  const teacher = auth.roles.includes('teacher');
  const reportCopy = auth.locale === 'en' ? reportsEn : reportsTh;
  const [searchParams, setSearchParams] = useSearchParams();
  const classFilter = searchParams.get('class') ?? '';
  const focusedReport = searchParams.get('report') ?? '';
  const setClassFilter = (value: string) => setSearchParams(previous => {
    const next = new URLSearchParams(previous);
    if (value) next.set('class', value); else next.delete('class');
    return next;
  });
  const [statusFilter, setStatusFilter] = useState('');
  const [correcting, setCorrecting] = useState<{ log: Row; context: string } | null>(null);
  const [assigningCourse, setAssigningCourse] = useState<{ session: Row; context: string } | null>(null);
  const courseCopy = auth.locale === 'en' ? payCourseEn : payCourseTh;
  const correctionCopy = auth.locale === 'en' ? payCorrectionEn : payCorrectionTh;
  const adminCopy = auth.locale === 'en' ? adminPayEn : adminPayTh;
  const [defaultDates] = useState(() => initialPayDates(data, classFilter, bangkokToday()));
  const filters = { start: searchParams.get('from') ?? defaultDates.start, end: searchParams.get('to') ?? defaultDates.end,
    branch: searchParams.get('branch') ?? '', teacherId: searchParams.get('teacher') ?? '', classId: classFilter };
  const setScope = (patch: Partial<typeof filters>) => setSearchParams(previous => {
    const next = new URLSearchParams(previous);
    const keys = { start: 'from', end: 'to', branch: 'branch', teacherId: 'teacher', classId: 'class' } as const;
    for (const [key, value] of Object.entries(patch)) {
      const name = keys[key as keyof typeof keys];
      // An empty date stays invalid until fixed, never silently becomes today's period.
      if (value || key === 'start' || key === 'end') next.set(name, value ?? ''); else next.delete(name);
    }
    return next;
  }, { replace: true });
  const scope = admin ? scopeAdminPay(data, filters) : null;
  const scopeOptions = admin ? payScopeOptions(data) : { branches: [], teachers: [] };
  const invalidScope = !!scope && (scope.invalidFilter || scope.result.invalidRange || scope.result.issueCount > 0);
  const visibleLogs = admin ? (invalidScope ? [] : scope!.data.teaching_logs) : data.teaching_logs.filter(l => l.author_id === auth.session?.user.id);
  const displayStatus = (log: typeof visibleLogs[number]) => reportDisplayStatus(log, data.sessions.find(s => s.id === log.session_id));
  const statusLabels: Record<string, string> = { ...copy.logStatus, 'cancelled-history': reportCopy.cancelledHistory };
  const groups = groupReports(visibleLogs, data.sessions, data.classes);
  const statusCounts: Record<string, number> = {};
  // Teachers (M5) share the new admin view's counted status segments and amount-first report cards.
  const counted = v2 || !admin;
  if (counted) for (const log of visibleLogs) statusCounts[displayStatus(log)] = (statusCounts[displayStatus(log)] ?? 0) + 1;
  // A status that left the scope falls back to all, so the list never empties behind a hidden segment.
  const activeStatus = counted && !statusCounts[statusFilter] ? '' : statusFilter;
  const filteredGroups = groupReports(admin && !v2 ? visibleLogs : visibleLogs.filter(l => (!activeStatus || displayStatus(l) === activeStatus) && (!classFilter || data.sessions.find(s => s.id === l.session_id)?.class_id === classFilter)), data.sessions, data.classes);
  const money = bahtFormatter(auth.locale);
  const name = (id: string) => data.profiles.find((p) => p.id === id)?.display_name ?? '';
  const branchLabel = !filters.branch ? adminCopy.allBranches : filters.branch === UNASSIGNED_BRANCH ? adminCopy.unassigned : filters.branch;
  const scopeLabel = `${filters.start} – ${filters.end} · ${branchLabel} · ${filters.teacherId ? name(filters.teacherId) || filters.teacherId : adminCopy.allTeachers} · ${filters.classId ? data.classes.find(c => c.id === filters.classId)?.name ?? adminCopy.unavailable : adminCopy.allClasses}`;
  const period = scope?.result.period;
  const wholePeriod = !!period && !invalidScope && filters.start === period.start && filters.end === period.end;
  const canShowPayouts = wholePeriod && !filters.branch && !filters.classId && !filters.teacherId;
  const unpricedPeriod = !!scope && scope.result.unpricedCount > 0;
  const canLock = canShowPayouts && !unpricedPeriod;
  const periodLocked = !!data.pay_periods?.some(p => p.start_date === period?.start && p.locked_at);
  useEffect(() => { setConfirmLock(false); }, [filters.start, filters.end, filters.branch, filters.classId, filters.teacherId, scope?.result.payableAmount, scope?.awaitingCount, periodLocked]);
  useEffect(() => {
    if (!admin || !focusedReport || invalidScope) return;
    const report = document.getElementById(payReportId(focusedReport));
    report?.focus({ preventScroll: true }); report?.scrollIntoView({ block: 'nearest' });
  }, [admin, focusedReport, invalidScope]);
  const scopeSuffix = [filters.branch, filters.teacherId, filters.classId].filter(Boolean).join('_').replace(/[^\p{L}\p{N}_-]/gu, '-').slice(0, 130);
  const summary = useQuery({
    queryKey: ['pay-summary', auth.session?.user.id, filters.start, data.teaching_logs.length, data.teaching_logs.map((l) => `${l.id}:${l.status}:${l.updated_at}`).join()],
    enabled: teacher && !admin,
    queryFn: async () => {
      const r = await rpc('my_pay_summary', { p_date: filters.start });
      if (r.error) throw r.error;
      return r.data as Summary;
    },
  });

  const locksShown = payLocksShown(data.ops_settings);
  const awaiting = scope?.awaitingCount ?? 0;
  const amountText = (log: Row, session: Row | undefined) => reportDisplayStatus(log, session) === 'cancelled-history' ? reportCopy.cancelledAmount : log.status === 'draft' ? reportCopy.pendingAmount : log.status === 'submitted' ? reportCopy.waiting : log.status === 'rejected' ? reportCopy.changes : log.status === 'imported' ? reportCopy.historyAmount : log.payable ? money.format(Number(log.pay_amount || 0)) : `${copy.notPayable}: ${(log.pay_detail?.reasons ?? []).map((r: string) => copy.reasons[r] ?? r).join(', ')}`;

  // Step 5 (card a5-pay): the chosen period counted in meetings, for the admin's scope or the teacher's own.
  const today = bangkokToday();
  const pickPeriod = (p: { start: string; end: string }) => setScope({ start: p.start, end: p.end });
  const meetings = invalidScope ? [] : periodMeetings(data, filters.start, filters.end, Date.now(), admin
    ? { branch: filters.branch, teacherId: filters.teacherId, classId: filters.classId } : { teacherId: auth.session?.user.id });
  const counts = countMeetings(meetings);
  const ended = !!period && today > period.end;
  const periodLabel = isCalendarDate(filters.start) && isCalendarDate(filters.end) ? periodText(filters.start, filters.end, auth.locale) : `${filters.start} – ${filters.end}`;
  const periodButtons = <PayPeriodButtons start={filters.start} end={filters.end} today={today} locale={auth.locale} v={v} onPick={pickPeriod} />;

  const scopeControls = admin && scope && <AdminPayScopeControls filters={filters} branches={scopeOptions.branches} teachers={scopeOptions.teachers}
          classes={data.classes.map(c => ({ id: String(c.id), name: String(c.name) }))} locale={auth.locale} invalidFilter={scope.invalidFilter} invalidDates={scope.result.invalidRange && !scope.invalidFilter}
          onChange={setScope} onReset={() => { const dates = initialPayDates(data, '', bangkokToday()); setScope({ ...dates, branch: '', teacherId: '', classId: '' }); }} />;
  const adminControls = admin && scope && <>
        {!invalidScope && <><dl className="admin-pay-summary" aria-live="polite">
          <div><dt>{adminCopy.approvedPayable}</dt><dd>{money.format(scope.result.payableAmount)}</dd></div>
          <div><dt>{adminCopy.awaiting}</dt><dd>{scope.awaitingCount}</dd></div>
          <div><dt>{adminCopy.excluded}</dt><dd>{scope.excludedCount}</dd></div>
        </dl><p className="ops-muted">{adminCopy.excludedHelp}</p></>}
        {scope.undatedCount > 0 && <p className="ops-flag">{adminCopy.undatedHelp.replace('{count}', String(scope.undatedCount))}</p>}

      </>;

  type Step = { id: string; label: string; state: 'done' | 'blocked' | 'todo'; note: string };
  // Lock opens only once the period has ended (client side; the server's lock rules are unchanged).
  const lockOpen = canLock && ended && !awaiting && !periodLocked;
  const lockStep: Step = { id: 'pay-lock', label: refinement.lock, state: periodLocked ? 'done' : canLock && (!awaiting || !ended) ? 'todo' : 'blocked',
    note: periodLocked ? refinement.locked : unpricedPeriod ? v.lockUnpriced : !canShowPayouts ? v.lockScope : !ended ? v.lockOpens(shortDate(period!.payday, auth.locale)) : awaiting ? v.lockAwaiting : v.lockReady };
  const steps: Step[] = [
    { id: 'pay-reports', label: reportCopy.reports, state: invalidScope || awaiting || counts.unwritten ? 'blocked' : 'done', note: invalidScope ? adminCopy.unavailableTotal : v.reportCounts(counts.unwritten, counts.coming, awaiting) },
    { id: 'pay-rates', label: v.stepRates, state: unpricedPeriod ? 'blocked' : 'done', note: unpricedPeriod ? v.lockUnpriced : v.ratesDone },
    ...(locksShown ? [lockStep] : []),
    { id: 'pay-download', label: locksShown ? refinement.download : refinement.downloadUnlocked, state: 'todo', note: `${v.downloadFor(periodLabel)}${locksShown && !periodLocked ? ` ${v.finalOnceLocked}` : ''}` },
  ];
  const currentStep = steps.findIndex(step => step.state !== 'done');
  const StepIcon = { done: CircleCheck, blocked: CircleAlert, todo: Circle };
  const workflow = v2
    ? <ol className="admin-pay-steps school-today" aria-label={refinement.steps}>
        {steps.map((step, index) => { const Icon = StepIcon[step.state]; return <li key={step.id} data-state={step.state} aria-current={index === currentStep ? 'step' : undefined}>
          <Icon aria-hidden="true" size={22} />
          <div>
            <a href={`#${step.id}`}>{`${index + 1}. ${unnumbered(step.label)}`}</a>
            <p><span className="school-today-sr-only">{v.state[step.state]}: </span>{step.note}</p>
            {step.id === 'pay-reports' && (awaiting > 0 || counts.unwritten > 0) && <Link to="/admin/logs">{v.openReports}</Link>}
            {step.id === 'pay-lock' && !periodLocked && <button type="button" disabled={!lockOpen}
              onClick={() => { setConfirmLock(true); document.getElementById('pay-lock')?.scrollIntoView({ block: 'nearest' }); }}>{v.lockButton(periodLabel)}</button>}
          </div>
        </li>; })}
      </ol>
    : admin && <nav className="pay-workflow" aria-label={refinement.steps}><a href="#pay-reports">{refinement.review}</a>{payLocksShown(data.ops_settings) && <a href="#pay-lock">{refinement.lock}</a>}<a href="#pay-download">{payLocksShown(data.ops_settings) ? refinement.download : refinement.downloadUnlocked}</a></nav>;

  const reports = <>
      <h2 id="pay-reports">{reportCopy.reports}</h2>
      <p className="ops-muted">{admin ? adminCopy.scopedReports : reportCopy.payScope}</p>
      {!admin && <div className="report-tools">
        <label>{copy.classLabel}<select value={classFilter} onChange={e => setClassFilter(e.target.value)}><option value="">{reportCopy.allClasses}</option>{groups.filter(g => g.id).map(g => <option key={g.id} value={g.id}>{g.name}</option>)}</select></label>
      </div>}
      {counted && visibleLogs.length > 0 &&<div className="admin-segments" role="group" aria-label={reportCopy.reportStatus}>
        {['', ...Object.keys(statusLabels).filter(key => statusCounts[key])].map(key => <button type="button" key={key || 'all'} aria-pressed={activeStatus === key} onClick={() => setStatusFilter(key)}>
          {key ? statusLabels[key] : reportCopy.allStatuses}<span>{key ? statusCounts[key] : visibleLogs.length}</span></button>)}
      </div>}
      {filteredGroups.length === 0 && <p className="ops-muted">{invalidScope ? adminCopy.unavailableTotal : admin ? adminCopy.empty : reportCopy.noReports}</p>}
      <div className="report-groups">
        {filteredGroups.map(group => <details key={group.id} className="report-group" open={group.reports.some(({ log }) => log.id === focusedReport) || undefined}>
          <summary>{group.name || reportCopy.historyClass}<span>{group.reports.length} {reportCopy.reportsCount}</span></summary>
          {group.reports.map(({ log, session }) => <article className="report-item" id={payReportId(log.id)} tabIndex={-1} key={log.id}>
            <header><strong>{session ? formatBangkok(session.starts_at, auth.locale) : reportCopy.historyClass}</strong>{counted && <span className="admin-pay-amount"><span className="school-today-sr-only">{reportCopy.recordedAmount}: </span>{amountText(log, session)}</span>}<span className="ops-badge" data-status={reportDisplayStatus(log, session)}>{statusLabels[reportDisplayStatus(log, session)]}</span></header>
            <dl className="report-detail">
              {admin && <div><dt>{reportCopy.author}</dt><dd>{name(log.author_id)}</dd></div>}
              <div><dt>{copy.present}</dt><dd>{log.present}/{log.total} {log.guests > 0 && `(${log.guests === 1 ? reportCopy.includesOneGuest : reportCopy.includesGuests.replace('{count}', String(log.guests))})`}</dd></div>
              <div><dt>{copy.lessonsCovered}</dt><dd>{log.lessons?.join(', ') || reportCopy.noLessons}</dd></div>
              {session && <div><dt>{reportCopy.duration}</dt><dd>{Math.round((new Date(session.ends_at).getTime() - new Date(session.starts_at).getTime()) / 60000)}</dd></div>}
              <div><dt>{copy.payKind}</dt><dd>{session ? copy.payKinds[session.pay_kind as keyof typeof copy.payKinds] : reportCopy.historyClass}</dd></div>
              {session?.pay_kind === 'regular' && <div><dt>{courseCopy.current}</dt><dd>{session.course_levels?.join(', ') || courseCopy.none}</dd></div>}
              {session?.mixed_group_id && <div><dt>{copy.mixedPay}</dt><dd>{session.mixed_pay_mode === 'highest' ? copy.mixedHighest : copy.mixedSeparate}</dd></div>}
              {log.submitted_at && <div><dt>{reportCopy.submittedAt}</dt><dd>{formatBangkok(log.submitted_at, auth.locale)}</dd></div>}
              {log.status === 'approved' && log.reviewed_at && <div><dt>{correctionCopy.approvedAt}</dt><dd>{formatBangkok(log.reviewed_at, auth.locale)}</dd></div>}
              {!counted && <div><dt>{reportCopy.recordedAmount}</dt><dd>{amountText(log, session)}</dd></div>}
            </dl>
            {(log.english || log.is_ta) && <p>{[log.english && copy.english, log.is_ta && copy.ta].filter(Boolean).join(' / ')}</p>}
            <p className="ops-muted">{copy.note}: {log.note || reportCopy.noNote}</p>
            {log.review_reason && <p className="ops-flag">{copy.reason}: {log.review_reason}</p>}
            {admin && <div className="pay-report-actions">
            {session && canSetSessionPayCourses(data, session, auth.session?.user.id) && <button type="button" className="pay-course-open"
              onClick={event => { event.currentTarget.focus(); setAssigningCourse({ session, context: `${group.name} · ${name(log.author_id)} · ${formatBangkok(session.starts_at, auth.locale)}` }); }}>{courseCopy.action}</button>}
            {log.status === 'approved' && session && log.author_id !== auth.session?.user.id && <button type="button" className="pay-correction-open"
              onClick={event => { event.currentTarget.focus(); setCorrecting({ log, context: `${group.name} · ${name(log.author_id)} · ${formatBangkok(session.starts_at, auth.locale)}` }); }}>{correctionCopy.action}</button>}
            </div>}
            {admin && data.audit_log.some(a => a.action === 'teaching_log.pay_recalculated' && a.entity_id === log.id) && <details className="pay-correction-history">
              <summary>{correctionCopy.history}</summary><p className="ops-muted">{correctionCopy.auditNote}</p>
              <ol>{data.audit_log.filter(a => a.action === 'teaching_log.pay_recalculated' && a.entity_id === log.id).map(a => <li key={a.id}>
                <strong>{formatBangkok(a.created_at, auth.locale)} · {name(a.actor_id)}</strong>
                <p>{correctionCopy.recordedReason}: {a.detail?.reason}</p>
                {a.detail?.before && a.detail?.after && <PayComparison before={a.detail.before} after={a.detail.after} locale={auth.locale} copy={correctionCopy} />}
              </li>)}</ol>
            </details>}
            {reportDisplayStatus(log, session) === 'cancelled-history'
              ? <p className="ops-muted">{reportCopy.cancelledReportHelp}</p>
              : log.status === 'rejected' && <p className="ops-muted">{reportCopy.resubmitHelp}</p>}
          </article>)}
        </details>)}
      </div>

      {admin && correcting && <PayRecalculationDialog key={correcting.log.id} logId={correcting.log.id} context={correcting.context}
        locale={auth.locale} run={run} onClose={() => setCorrecting(null)} />}
      {admin && assigningCourse && <SessionPayCourseDialog key={assigningCourse.session.id} sessionId={assigningCourse.session.id}
        courseLevels={assigningCourse.session.course_levels ?? []} availableLevels={Object.keys(COURSE_RATES)} context={assigningCourse.context}
        locale={auth.locale} run={run} onClose={() => setAssigningCourse(null)} />}
    </>;

  // Rate relevance is a presentation scope, not a new pay calculation. Never
  // trust the loaded catalog alone: dual-role teachers can read the whole school.
  const rateKeys = new Set<string>();
  const addRateKeys = (kind: unknown, levels: unknown) => {
    if (kind === 'regular' && Array.isArray(levels)) {
      for (const level of levels) rateKeys.add(`regular:${level}`);
    } else if (kind === 'IL' || kind === 'CUD') rateKeys.add(`${kind}:`);
  };
  if (!admin && teacher && auth.session?.user.id) {
    for (const cls of data.classes.filter(c => c.teacher_id === auth.session!.user.id)) {
      const course = operationalCourseFor(data, cls.id);
      addRateKeys(course?.default_pay_kind, course?.default_course_levels);
    }
    // Booked meeting inputs survive a later course-default change, including
    // cover teaching in somebody else's class. Reuse the own-period scope above.
    for (const { session } of meetings) addRateKeys(session.pay_kind, session.course_levels);
  }
  const visibleRates = admin ? data.pay_rates : data.pay_rates.filter(r => rateKeys.has(`${r.pay_kind}:${r.course_level ?? ''}`));
  const rates = <>
      <h2 id="pay-rates">{admin ? copy.rates : v.myRates}</h2>
      {!admin && visibleRates.length === 0 && <p className="ops-muted">{v.noRates}</p>}
      <div className="ops-scroll" tabIndex={0} role="region" aria-label={copy.rates}>
        <table className="ops-grid">
          <thead><tr><th scope="col">{copy.payKind}</th><th scope="col">{copy.rateCourse}</th><th scope="col">{copy.rateAmount}</th><th scope="col">{copy.ratePer}</th><th scope="col">{copy.validFrom}</th><th scope="col">{copy.rateConfirmed}</th></tr></thead>
          <tbody>
            {[...visibleRates].sort((a, b) => (a.pay_kind + a.course_level).localeCompare(b.pay_kind + b.course_level)).map((r) => (
              <tr key={r.id}>
                <td>{copy.payKinds[r.pay_kind as keyof typeof copy.payKinds]}</td><td>{admin ? r.course_level || '—' : r.course_level ? rateCopy.keyNames[r.course_level as keyof typeof rateCopy.keyNames] ?? courseCopy.none : '—'}</td><td>{r.amount}</td><td>{r.per_minutes}</td><td>{r.valid_from}</td>
                <td>{r.confirmed_at ? '✓' : admin ? <button type="button" onClick={() => void run(() => rpc('confirm_pay_rate', { p_rate: r.id }))}>{copy.confirmRate}</button> : '—'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>;

  // 7.6: hidden while the school's pay-lock switch is off (shadow pay); the server refuses locks then anyway.
  const lockNote = payLocksShown(data.ops_settings) && !canLock && <p className={unpricedPeriod ? 'ops-flag' : 'ops-muted'}>{unpricedPeriod ? adminCopy.lockUnpriced : adminCopy.lockScope}</p>;
  const lock = payLocksShown(data.ops_settings) && <section id="pay-lock" className="ops-panel">
            <h2>{v2 ? unnumbered(refinement.lock) : refinement.lock}</h2><p>{refinement.reviewHelp}</p>
            {v2 && !periodLocked && lockNote}
            {periodLocked ? <p role="status">{refinement.locked}</p> : payLocksShown(data.ops_settings) && canLock && period && <>
              {!v2 && <label>{copy.lockDate}<input type="date" name="date" value={filters.start} readOnly /></label>}
              {!!scope?.awaitingCount && <p className="ops-flag">{refinement.awaiting}</p>}
              {!confirmLock ? <button type="button" disabled={!!scope?.awaitingCount || (v2 && !ended)} onClick={() => setConfirmLock(true)}>{copy.lockPeriod}</button> :
              <form className="pay-lock-confirm" aria-label={refinement.confirm} onSubmit={async e => {
                e.preventDefault();
                if (lockGuard.current || !canLock || periodLocked || scope?.awaitingCount) return;
                lockGuard.current = true; setLocking(true);
                try { if (await run(() => rpc('lock_pay_period', { p_date: period.start }), refinement.saved)) setConfirmLock(false); }
                finally { lockGuard.current = false; setLocking(false); }
              }}>
                <dl><div><dt>{copy.period}</dt><dd>{period.start} – {period.end}</dd></div><div><dt>{refinement.payday}</dt><dd>{period.payday}</dd></div><div><dt>{refinement.total}</dt><dd>{money.format(scope?.result.payableAmount ?? 0)}</dd></div></dl>
                <p className="ops-flag">{refinement.warning}</p>
                <button type="button" disabled={locking} onClick={() => setConfirmLock(false)}>{refinement.cancel}</button>
                <button type="submit" disabled={locking}>{locking ? refinement.pending : refinement.confirm}</button>
              </form>}
            </>}
          </section>;
  const download = scope && <section id="pay-download"><h2>{(h => v2 ? unnumbered(h) : h)(payLocksShown(data.ops_settings) ? refinement.download : refinement.downloadUnlocked)}</h2>
        <PayrollExport data={scope.data} locale={auth.locale} prepared={{ result: scope.result, label: scopeLabel,
          blocked: scope.invalidFilter ? adminCopy.invalidFilter : undefined,
          filename: payrollFilename(scope.result).replace('.csv', scopeSuffix ? `_${scopeSuffix}.csv` : '.csv') }} />
          </section>;
  const payouts = <>
          <h2>{copy.payouts}</h2>
          {!canShowPayouts && <p className="ops-muted">{adminCopy.payoutScope}</p>}
          <ul className="ops-sessions">
            {(canShowPayouts ? data.payouts.filter(p => p.period_start === period?.start && (!filters.teacherId || p.teacher_id === filters.teacherId)) : []).map((p) => <li key={p.id}><div><strong>{name(p.teacher_id)}</strong><span>{copy.period}: {p.period_start}</span></div><span>{money.format(p.amount)} · {p.log_count}</span></li>)}
          </ul>
        </>;

  if (v2) return (
    <>
      {periodButtons}
      <details className="pay-filters" open={invalidScope || !!(filters.branch || filters.teacherId || filters.classId) || undefined}>
        <summary>{v.filters}</summary>{scopeControls}
      </details>
      {!invalidScope && period && <>
        <PeriodPayVisual period={period} counts={counts} confirmed={scope!.result.payableAmount} waiting={null} locked={periodLocked} admin
          locale={auth.locale} copy={reportCopy} v={v} money={money} />
        <p className="ops-muted">{v.waitingUnknown}</p>
      </>}
      <PayrollPreview data={data} defaultStartDate={filters.start} defaultEndDate={filters.end} />
      {adminControls}
      {workflow}
      {!invalidScope && <section aria-labelledby="pay-teachers-title">
        <h2 id="pay-teachers-title">{v.teachersTitle(periodLabel)}</h2>
        <ul className="pay-teachers">
          {teacherPeriodRows(meetings, data.profiles).map(row => <li key={row.id}>
            <strong>{row.name}</strong>{row.frozen && <span className="pay-frozen">{v.frozen}</span>}
            <span>{meetingLine(row.counts, v)}</span><b>{money.format(row.counts.confirmedAmount)}</b>
          </li>)}
          <li data-total><strong>{v.allTeachers}</strong><span>{meetingLine(counts, v)}</span><b>{money.format(counts.confirmedAmount)}</b></li>
        </ul>
      </section>}
      {reports}
      <div className="admin-pay-close">{lock}{download}</div>
      {payouts}
      {rates}
    </>
  );

  if (!admin) return (
    <>
      {teacher && <>
        {periodButtons}
        {summary.data
          ? <PeriodPayVisual period={summary.data} counts={counts} confirmed={summary.data.confirmed} waiting={summary.data.estimated}
              locked={!!data.pay_periods?.some(p => p.start_date === summary.data.start && p.locked_at)} writeHref="/teach/logs"
              locale={auth.locale} copy={reportCopy} v={v} money={money} />
          : <p role="status">{summary.isError ? copy.loadError : copy.loading}</p>}
        <p className="ops-muted">{v.estimateNote}</p>
        <h2>{v.myMeetings(periodLabel)}</h2>
        <PeriodMeetingList meetings={meetings} classes={data.classes} locale={auth.locale} v={v} money={money} />
      </>}
      {rates}
    </>
  );

  return (
    <>
      {scopeControls}
      {adminControls}
      {workflow}
      {reports}
      {rates}

      {admin && (
        <>
          {lockNote}
          {lock}
          {download}
          {payouts}
        </>
      )}
    </>
  );
}

export function AuditTab({ data }: { data: OpsData }) {
  return <AuditHistory data={data} />;
}
