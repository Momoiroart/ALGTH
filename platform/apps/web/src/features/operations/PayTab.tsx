import { adminRefinementEn } from '../../i18n/adminRefinement.en';
import { adminRefinementTh } from '../../i18n/adminRefinement.th';
import { useEffect, useRef, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useSearchParams } from 'react-router';
import { useAuth } from '../auth/AuthProvider';
import { formatBangkok, bangkokToday, COURSE_RATES, bahtFormatter } from './domain';
import { rpc, useOpsCopy, type OpsData, type Row, type ActionOptions } from './useOps';
import { reportsEn } from '../../i18n/reports.en';
import { reportsTh } from '../../i18n/reports.th';
import { groupReports, reportDisplayStatus } from './reportModel';
import { TeacherPayVisual } from './PayVisuals';
import { payLocksShown } from './classFacts';
import { PayrollExport } from './PayrollExport';
import { PayRecalculationDialog, PayComparison } from './PayRecalculationDialog';
import { payCorrectionEn } from '../../i18n/payCorrection.en';
import { payCorrectionTh } from '../../i18n/payCorrection.th';
import { AdminPayScopeControls } from './AdminPayScopeControls';
import { scopeAdminPay, payScopeOptions, initialPayDates, UNASSIGNED_BRANCH } from './adminPayScope';
import { adminPayEn } from '../../i18n/adminPay.en';
import { adminPayTh } from '../../i18n/adminPay.th';
import { payrollFilename } from './payrollExportModel';
import { canSetSessionPayCourses, payReportId } from './payRecoveryModel';
import { SessionPayCourseDialog } from './SessionPayCourseDialog';
import { payCourseEn } from '../../i18n/payCourse.en';
import { payCourseTh } from '../../i18n/payCourse.th';
import './reports.css';

type Run = (fn: () => PromiseLike<{ error: { code?: string } | null }>, success?: string, options?: ActionOptions) => Promise<boolean>;
type Summary = { start: string; end: string; payday: string; estimated: number; confirmed: number; taught: number; scheduled: number };

export function PayTab({ data, run, admin }: { data: OpsData; run: Run; admin: boolean }) {
  const auth = useAuth();
  const copy = useOpsCopy();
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
  const filteredGroups = groupReports(admin ? visibleLogs : visibleLogs.filter(l => (!statusFilter || displayStatus(l) === statusFilter) && (!classFilter || data.sessions.find(s => s.id === l.session_id)?.class_id === classFilter)), data.sessions, data.classes);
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
    queryKey: ['pay-summary', auth.session?.user.id, data.teaching_logs.length, data.teaching_logs.map((l) => `${l.id}:${l.status}:${l.updated_at}`).join()],
    enabled: teacher && !admin,
    queryFn: async () => {
      const r = await rpc('my_pay_summary', {});
      if (r.error) throw r.error;
      return r.data as Summary;
    },
  });

  return (
    <>
      {teacher && !admin && (summary.data
        ? <TeacherPayVisual summary={summary.data} locale={auth.locale} copy={reportCopy} money={money} />
        : <p role="status">{summary.isError ? copy.loadError : copy.loading}</p>)}
      {teacher && !admin && <p className="ops-muted">{copy.estimateNote}</p>}

      {admin && scope && <>
        <AdminPayScopeControls filters={filters} branches={scopeOptions.branches} teachers={scopeOptions.teachers}
          classes={data.classes.map(c => ({ id: String(c.id), name: String(c.name) }))} locale={auth.locale} invalidFilter={scope.invalidFilter} invalidDates={scope.result.invalidRange && !scope.invalidFilter}
          onChange={setScope} onReset={() => { const dates = initialPayDates(data, '', bangkokToday()); setScope({ ...dates, branch: '', teacherId: '', classId: '' }); }} />
        {!invalidScope && <><dl className="admin-pay-summary" aria-live="polite">
          <div><dt>{adminCopy.approvedPayable}</dt><dd>{money.format(scope.result.payableAmount)}</dd></div>
          <div><dt>{adminCopy.awaiting}</dt><dd>{scope.awaitingCount}</dd></div>
          <div><dt>{adminCopy.excluded}</dt><dd>{scope.excludedCount}</dd></div>
        </dl><p className="ops-muted">{adminCopy.excludedHelp}</p></>}
        {scope.undatedCount > 0 && <p className="ops-flag">{adminCopy.undatedHelp.replace('{count}', String(scope.undatedCount))}</p>}

      </>}
      {admin && <nav className="pay-workflow" aria-label={refinement.steps}><a href="#pay-reports">{refinement.review}</a>{payLocksShown(data.ops_settings) && <a href="#pay-lock">{refinement.lock}</a>}<a href="#pay-download">{payLocksShown(data.ops_settings) ? refinement.download : refinement.downloadUnlocked}</a></nav>}
      <h2 id="pay-reports">{reportCopy.reports}</h2>
      <p className="ops-muted">{admin ? adminCopy.scopedReports : reportCopy.payScope}</p>
      {!admin && <div className="report-tools">
        <label>{copy.classLabel}<select value={classFilter} onChange={e => setClassFilter(e.target.value)}><option value="">{reportCopy.allClasses}</option>{groups.filter(g => g.id).map(g => <option key={g.id} value={g.id}>{g.name}</option>)}</select></label>
        <label>{reportCopy.reportStatus}<select value={statusFilter} onChange={e => setStatusFilter(e.target.value)}><option value="">{reportCopy.allStatuses}</option>{Object.entries(statusLabels).map(([key, value]) => <option key={key} value={key}>{value}</option>)}</select></label>
      </div>}
      {filteredGroups.length === 0 && <p className="ops-muted">{invalidScope ? adminCopy.unavailableTotal : admin ? adminCopy.empty : reportCopy.noReports}</p>}
      <div className="report-groups">
        {filteredGroups.map(group => <details key={group.id} className="report-group" open={group.reports.some(({ log }) => log.id === focusedReport) || undefined}>
          <summary>{group.name || reportCopy.historyClass}<span>{group.reports.length} {reportCopy.reportsCount}</span></summary>
          {group.reports.map(({ log, session }) => <article className="report-item" id={payReportId(log.id)} tabIndex={-1} key={log.id}>
            <header><strong>{session ? formatBangkok(session.starts_at, auth.locale) : reportCopy.historyClass}</strong><span className="ops-badge" data-status={reportDisplayStatus(log, session)}>{statusLabels[reportDisplayStatus(log, session)]}</span></header>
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
              <div><dt>{reportCopy.recordedAmount}</dt><dd>{reportDisplayStatus(log, session) === 'cancelled-history' ? reportCopy.cancelledAmount : log.status === 'draft' ? reportCopy.pendingAmount : log.status === 'submitted' ? reportCopy.waiting : log.status === 'rejected' ? reportCopy.changes : log.status === 'imported' ? reportCopy.historyAmount : log.payable ? money.format(Number(log.pay_amount || 0)) : `${copy.notPayable}: ${(log.pay_detail?.reasons ?? []).map((r: string) => copy.reasons[r] ?? r).join(', ')}`}</dd></div>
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

      <h2>{copy.rates}</h2>
      <div className="ops-scroll" tabIndex={0} role="region" aria-label={copy.rates}>
        <table className="ops-grid">
          <thead><tr><th scope="col">{copy.payKind}</th><th scope="col">{copy.rateCourse}</th><th scope="col">{copy.rateAmount}</th><th scope="col">{copy.ratePer}</th><th scope="col">{copy.validFrom}</th><th scope="col">{copy.rateConfirmed}</th></tr></thead>
          <tbody>
            {[...data.pay_rates].sort((a, b) => (a.pay_kind + a.course_level).localeCompare(b.pay_kind + b.course_level)).map((r) => (
              <tr key={r.id}>
                <td>{copy.payKinds[r.pay_kind as keyof typeof copy.payKinds]}</td><td>{r.course_level || '—'}</td><td>{r.amount}</td><td>{r.per_minutes}</td><td>{r.valid_from}</td>
                <td>{r.confirmed_at ? '✓' : admin ? <button type="button" onClick={() => void run(() => rpc('confirm_pay_rate', { p_rate: r.id }))}>{copy.confirmRate}</button> : '—'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {admin && (
        <>
          {/* 7.6: hidden while the school's pay-lock switch is off (shadow pay); the server refuses locks then anyway. */}
          {payLocksShown(data.ops_settings) && !canLock && <p className={unpricedPeriod ? 'ops-flag' : 'ops-muted'}>{unpricedPeriod ? adminCopy.lockUnpriced : adminCopy.lockScope}</p>}
          {payLocksShown(data.ops_settings) && <section id="pay-lock" className="ops-panel">
            <h2>{refinement.lock}</h2><p>{refinement.reviewHelp}</p>
            {periodLocked ? <p role="status">{refinement.locked}</p> : payLocksShown(data.ops_settings) && canLock && period && <>
              <label>{copy.lockDate}<input type="date" name="date" value={filters.start} readOnly /></label>
              {!!scope?.awaitingCount && <p className="ops-flag">{refinement.awaiting}</p>}
              {!confirmLock ? <button type="button" disabled={!!scope?.awaitingCount} onClick={() => setConfirmLock(true)}>{copy.lockPeriod}</button> :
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
          </section>}
          {scope && <section id="pay-download"><h2>{payLocksShown(data.ops_settings) ? refinement.download : refinement.downloadUnlocked}</h2>
        <PayrollExport data={scope.data} locale={auth.locale} prepared={{ result: scope.result, label: scopeLabel,
          blocked: scope.invalidFilter ? adminCopy.invalidFilter : undefined,
          filename: payrollFilename(scope.result).replace('.csv', scopeSuffix ? `_${scopeSuffix}.csv` : '.csv') }} />
          </section>}
          <h2>{copy.payouts}</h2>
          {!canShowPayouts && <p className="ops-muted">{adminCopy.payoutScope}</p>}
          <ul className="ops-sessions">
            {(canShowPayouts ? data.payouts.filter(p => p.period_start === period?.start && (!filters.teacherId || p.teacher_id === filters.teacherId)) : []).map((p) => <li key={p.id}><div><strong>{name(p.teacher_id)}</strong><span>{copy.period}: {p.period_start}</span></div><span>{money.format(p.amount)} · {p.log_count}</span></li>)}
          </ul>
        </>
      )}
    </>
  );
}

export function AuditTab({ data }: { data: OpsData }) {
  const auth = useAuth();
  const copy = useOpsCopy();
  if (data.audit_log.length === 0) return <p className="ops-muted">{copy.auditEmpty}</p>;
  return (
    <div className="ops-scroll" tabIndex={0} role="region" aria-label={copy.tabs.audit}>
      <table className="ops-grid">
        <thead><tr><th scope="col">{copy.auditWhenCol}</th><th scope="col">{copy.auditWho}</th><th scope="col">{copy.auditWhat}</th></tr></thead>
        <tbody>
          {data.audit_log.map((a) => (
            <tr key={a.id}>
              <td>{formatBangkok(a.created_at, auth.locale)}</td>
              <td>{a.actor_id ? data.profiles.find((p) => p.id === a.actor_id)?.display_name ?? a.actor_id.slice(0, 8) : copy.system}</td>
              <td>{a.entity} · {a.action}{a.detail?.after != null ? ` → ${typeof a.detail.after === 'string' ? a.detail.after : JSON.stringify(a.detail.after)}` : ''}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
