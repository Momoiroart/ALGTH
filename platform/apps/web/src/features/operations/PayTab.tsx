import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useAuth } from '../auth/AuthProvider';
import { downloadText, formatBangkok, toCSV } from './domain';
import { rpc, useOpsCopy, type OpsData } from './useOps';
import { reportsEn } from '../../i18n/reports.en';
import { reportsTh } from '../../i18n/reports.th';
import { groupReports } from './reportModel';
import './reports.css';

type Run = (fn: () => PromiseLike<{ error: { code?: string } | null }>, success?: string) => Promise<boolean>;
type Summary = { start: string; end: string; payday: string; estimated: number; confirmed: number; taught: number; scheduled: number };

export function PayTab({ data, run, admin }: { data: OpsData; run: Run; admin: boolean }) {
  const auth = useAuth();
  const copy = useOpsCopy();
  const teacher = auth.roles.includes('teacher');
  const reportCopy = auth.locale === 'en' ? reportsEn : reportsTh;
  const [classFilter, setClassFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const visibleLogs = data.teaching_logs.filter(l => admin || l.author_id === auth.session?.user.id);
  const groups = groupReports(visibleLogs, data.sessions, data.classes);
  const filteredGroups = groupReports(visibleLogs.filter(l => (!statusFilter || l.status === statusFilter) && (!classFilter || data.sessions.find(s => s.id === l.session_id)?.class_id === classFilter)), data.sessions, data.classes);
  const money = new Intl.NumberFormat(auth.locale === 'en' ? 'en-US' : 'th-TH', { style: 'currency', currency: 'THB' });
  const name = (id: string) => data.profiles.find((p) => p.id === id)?.display_name ?? '';
  const summary = useQuery({
    queryKey: ['pay-summary', auth.session?.user.id, data.teaching_logs.length, data.teaching_logs.map((l) => `${l.id}:${l.status}:${l.updated_at}`).join()],
    enabled: teacher,
    queryFn: async () => {
      const r = await rpc('my_pay_summary', {});
      if (r.error) throw r.error;
      return r.data as Summary;
    },
  });

  const exportApproved = () => {
    const rows = data.teaching_logs.filter((l) => l.status === 'approved').map((l) => {
      const s = data.sessions.find((x) => x.id === l.session_id);
      return [s?.starts_at, name(l.author_id), data.classes.find((c) => c.id === s?.class_id)?.name, s?.pay_kind, (s?.course_levels ?? []).join(' '),
        l.present, l.english, l.is_ta, l.payable, l.pay_amount, (l.pay_detail?.reasons ?? []).join(' ')];
    });
    downloadText('approved-teaching-logs.csv', toCSV([['starts_at', 'teacher', 'class', 'pay_kind', 'course', 'present', 'english', 'ta', 'payable', 'amount_thb', 'reasons'], ...rows]), 'text/csv');
  };

  return (
    <>
      {teacher && (
        <section className="ops-metrics" aria-live="polite">
          {summary.data ? (
            <>
              <article><span>{copy.period}</span><strong>{summary.data.start} – {summary.data.end}</strong></article>
              <article><span>{copy.payday}</span><strong>{summary.data.payday}</strong></article>
              <article><span>{copy.estimated}</span><strong>{money.format(summary.data.estimated)}</strong></article>
              <article><span>{copy.confirmed}</span><strong>{money.format(summary.data.confirmed)}</strong></article>
              <article><span>{copy.taughtOf}</span><strong>{summary.data.taught} / {summary.data.scheduled}</strong></article>
            </>
          ) : <p role="status">{summary.isError ? copy.loadError : copy.loading}</p>}
        </section>
      )}
      {teacher && <p className="ops-muted">{copy.estimateNote}</p>}

      {admin && <section className="ops-metrics report-summary" aria-label={reportCopy.reports}>
        <article><span>{reportCopy.reportsCount}</span><strong>{visibleLogs.length}</strong></article>
        <article><span>{reportCopy.waiting}</span><strong>{visibleLogs.filter(l => l.status === 'submitted').length}</strong></article>
        <article><span>{reportCopy.changes}</span><strong>{visibleLogs.filter(l => l.status === 'rejected').length}</strong></article>
        <article><span>{reportCopy.approvedAmount}</span><strong>{money.format(visibleLogs.filter(l => l.status === 'approved' && l.payable).reduce((sum, l) => sum + Number(l.pay_amount || 0), 0))}</strong></article>
      </section>}
      <h2>{reportCopy.reports}</h2>
      <p className="ops-muted">{reportCopy.payScope}</p>
      <div className="report-tools">
        <label>{copy.classLabel}<select value={classFilter} onChange={e => setClassFilter(e.target.value)}><option value="">{reportCopy.allClasses}</option>{groups.filter(g => g.id).map(g => <option key={g.id} value={g.id}>{g.name}</option>)}</select></label>
        <label>{reportCopy.reportStatus}<select value={statusFilter} onChange={e => setStatusFilter(e.target.value)}><option value="">{reportCopy.allStatuses}</option>{Object.entries(copy.logStatus).map(([key, value]) => <option key={key} value={key}>{value}</option>)}</select></label>
      </div>
      {filteredGroups.length === 0 && <p className="ops-muted">{reportCopy.noReports}</p>}
      <div className="report-groups">
        {filteredGroups.map(group => <details key={group.id} className="report-group">
          <summary>{group.name || reportCopy.historyClass}<span>{group.reports.length} {reportCopy.reportsCount}</span></summary>
          {group.reports.map(({ log, session }) => <article className="report-item" key={log.id}>
            <header><strong>{session ? formatBangkok(session.starts_at, auth.locale) : reportCopy.historyClass}</strong><span className="ops-badge" data-status={log.status}>{copy.logStatus[log.status as keyof typeof copy.logStatus]}</span></header>
            <dl className="report-detail">
              {admin && <div><dt>{reportCopy.author}</dt><dd>{name(log.author_id)}</dd></div>}
              <div><dt>{copy.present}</dt><dd>{log.present}/{log.total} {log.guests > 0 && `(+${log.guests} ${reportCopy.guests})`}</dd></div>
              <div><dt>{copy.lessonsCovered}</dt><dd>{log.lessons?.join(', ') || reportCopy.noLessons}</dd></div>
              {session && <div><dt>{reportCopy.duration}</dt><dd>{Math.round((new Date(session.ends_at).getTime() - new Date(session.starts_at).getTime()) / 60000)}</dd></div>}
              <div><dt>{copy.payKind}</dt><dd>{session ? copy.payKinds[session.pay_kind as keyof typeof copy.payKinds] : reportCopy.historyClass}</dd></div>
              {log.submitted_at && <div><dt>{reportCopy.submittedAt}</dt><dd>{formatBangkok(log.submitted_at, auth.locale)}</dd></div>}
              <div><dt>{reportCopy.recordedAmount}</dt><dd>{log.status === 'draft' ? reportCopy.pendingAmount : log.status === 'submitted' ? reportCopy.waiting : log.status === 'rejected' ? reportCopy.changes : log.status === 'imported' ? reportCopy.historyAmount : log.payable ? money.format(Number(log.pay_amount || 0)) : `${copy.notPayable}: ${(log.pay_detail?.reasons ?? []).map((r: string) => copy.reasons[r] ?? r).join(', ')}`}</dd></div>
            </dl>
            {(log.english || log.is_ta) && <p>{[log.english && copy.english, log.is_ta && copy.ta].filter(Boolean).join(' / ')}</p>}
            <p className="ops-muted">{copy.note}: {log.note || reportCopy.noNote}</p>
            {log.review_reason && <p className="ops-flag">{copy.reason}: {log.review_reason}</p>}
            {log.status === 'rejected' && <p className="ops-muted">{reportCopy.resubmitHelp}</p>}
          </article>)}
        </details>)}
      </div>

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
          <div className="ops-toolbar"><button type="button" onClick={exportApproved}>{copy.exportCsv}</button></div>
          <details className="ops-panel">
            <summary>{copy.lockPeriod}</summary>
            <form className="ops-inline" onSubmit={(e) => {
              e.preventDefault();
              const date = String(new FormData(e.currentTarget).get('date'));
              void run(() => rpc('lock_pay_period', { p_date: date }));
            }}>
              <label>{copy.lockDate}<input type="date" name="date" required /></label>
              <button>{copy.lock}</button>
            </form>
          </details>
          <h2>{copy.payouts}</h2>
          <ul className="ops-sessions">
            {data.payouts.map((p) => <li key={p.id}><div><strong>{name(p.teacher_id)}</strong><span>{copy.period}: {p.period_start}</span></div><span>{money.format(p.amount)} · {p.log_count}</span></li>)}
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
