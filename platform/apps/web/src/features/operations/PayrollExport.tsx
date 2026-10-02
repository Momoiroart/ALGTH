import { useMemo, useState } from 'react';
import { Link } from 'react-router';
import type { OpsData } from './useOps';
import { bangkokToday, payPeriodFor, downloadText, formatBangkok } from './domain';
import { buildPayrollExport, canDownloadPayroll, payrollCSV, payrollFilename, type PayrollExportResult } from './payrollExportModel';
import { payrollEn } from '../../i18n/payroll.en';
import { payrollTh } from '../../i18n/payroll.th';
import './payroll-export.css';
import { payReportHref } from './payRecoveryModel';

/** Admin-only caller; data remains the signed-in administrator's RLS-scoped operations read. */
export function PayrollExport({ data, locale, prepared }: { data: OpsData; locale: 'en' | 'th';
  prepared?: { result: PayrollExportResult; label: string; blocked?: string; filename?: string } }) {
  const copy = locale === 'en' ? payrollEn : payrollTh;
  const [dates, setDates] = useState(() => { const period = payPeriodFor(bangkokToday()); return { start: period.start, end: period.end }; });
  const result = useMemo(() => prepared?.result ?? buildPayrollExport(data, dates.start, dates.end), [prepared?.result, data, dates.start, dates.end]);
  const money = new Intl.NumberFormat(locale === 'en' ? 'en-US' : 'th-TH', { style: 'currency', currency: 'THB' });
  const formatDay = (date: string) => new Intl.DateTimeFormat(locale === 'en' ? 'en-GB' : 'th-TH',
    { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' }).format(new Date(`${date}T12:00:00Z`));
  const error = prepared?.blocked || (result.invalidRange ? copy.invalid : result.issueCount ? copy.issues.replace('{count}', String(result.issueCount))
    : result.unpricedCount ? copy.unpricedBlocked.replace('{count}', String(result.unpricedCount)) : '');
  return <section className="payroll-export" aria-labelledby="payroll-title">
    <header><div><h2 id="payroll-title">{copy.title}</h2><p>{prepared?.label ?? copy.scope}</p></div>
      <button type="button" className="payroll-download" disabled={!!prepared?.blocked || !canDownloadPayroll(result)} aria-describedby={error ? 'payroll-error' : undefined}
        onClick={() => { if (!prepared?.blocked && canDownloadPayroll(result)) downloadText(prepared?.filename ?? payrollFilename(result), payrollCSV(result), 'text/csv;charset=utf-8'); }}>{copy.download}</button></header>
    <p id="payroll-error" className={error ? 'ops-flag' : undefined} role={error ? 'alert' : undefined}>{error}</p>
    {!prepared?.blocked && !result.invalidRange && !result.issueCount && result.unpricedReports.length > 0 &&
      <ul className="payroll-unpriced-meetings" aria-label={copy.unpricedMeetings}>{result.unpricedReports.map(report => <li key={report.reportId}>
        <Link to={payReportHref({ id: report.reportId }, { id: report.sessionId, class_id: report.classId, starts_at: report.startsAt })}>
          <strong>{report.className || report.classId}</strong><span>{formatBangkok(report.startsAt, locale)}</span>
        </Link><p>{report.missingCourse ? copy.missingCourseHelp : copy.rateHelp}</p>
      </li>)}</ul>}
    {!prepared && <div className="payroll-export-dates">
      <label htmlFor="payroll-start">{copy.from}<input id="payroll-start" type="date" value={dates.start}
        aria-describedby="payroll-date-help payroll-error" aria-invalid={result.invalidRange || undefined}
        onChange={e => setDates(previous => ({ ...previous, start: e.target.value }))} /></label>
      <label htmlFor="payroll-end">{copy.to}<input id="payroll-end" type="date" value={dates.end}
        aria-describedby="payroll-date-help payroll-error" aria-invalid={result.invalidRange || undefined}
        onChange={e => setDates(previous => ({ ...previous, end: e.target.value }))} /></label>
      {!result.invalidRange && result.period && <p className="payroll-period"><span>{copy.period}: {formatDay(result.period.start)} – {formatDay(result.period.end)}</span>
        <strong>{copy.payday}: {formatDay(result.period.payday)}</strong></p>}
    </div>}
    {!prepared && <p id="payroll-date-help" className="ops-muted">{copy.datesHelp}</p>}
    {!error && !prepared && <>
      <dl className="payroll-export-summary" aria-live="polite">
        <div><dt>{copy.reports}</dt><dd>{result.rows.length}</dd></div>
        <div><dt>{copy.notPayable}</dt><dd>{result.notPayableCount}</dd></div>
        <div><dt>{copy.amount}</dt><dd>{money.format(result.payableAmount)}</dd></div>
      </dl>
      {result.rows.length === 0 && <p role="status">{copy.empty}</p>}
    </>}
    <p className="ops-muted">{copy.snapshot}</p><p className="ops-muted">{copy.shadow} {copy.handling}</p>
  </section>;
}
