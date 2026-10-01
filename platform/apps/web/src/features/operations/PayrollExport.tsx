import { useMemo, useState } from 'react';
import type { OpsData } from './useOps';
import { bangkokToday, payPeriodFor, downloadText } from './domain';
import { buildPayrollExport, canDownloadPayroll, payrollCSV, payrollFilename } from './payrollExportModel';
import { payrollEn } from '../../i18n/payroll.en';
import { payrollTh } from '../../i18n/payroll.th';
import './payroll-export.css';

/** Admin-only caller; data remains the signed-in administrator's RLS-scoped operations read. */
export function PayrollExport({ data, locale }: { data: OpsData; locale: 'en' | 'th' }) {
  const copy = locale === 'en' ? payrollEn : payrollTh;
  const [dates, setDates] = useState(() => { const period = payPeriodFor(bangkokToday()); return { start: period.start, end: period.end }; });
  const result = useMemo(() => buildPayrollExport(data, dates.start, dates.end), [data, dates.start, dates.end]);
  const money = new Intl.NumberFormat(locale === 'en' ? 'en-US' : 'th-TH', { style: 'currency', currency: 'THB' });
  const formatDay = (date: string) => new Intl.DateTimeFormat(locale === 'en' ? 'en-GB' : 'th-TH',
    { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' }).format(new Date(`${date}T12:00:00Z`));
  const error = result.invalidRange ? copy.invalid : result.issueCount ? copy.issues.replace('{count}', String(result.issueCount))
    : result.unpricedCount ? copy.unpricedBlocked.replace('{count}', String(result.unpricedCount)) : '';
  return <section className="payroll-export" aria-labelledby="payroll-title">
    <header><div><h2 id="payroll-title">{copy.title}</h2><p>{copy.scope}</p></div>
      <button type="button" className="payroll-download" disabled={!canDownloadPayroll(result)} aria-describedby={error ? 'payroll-error' : undefined}
        onClick={() => downloadText(payrollFilename(result), payrollCSV(result), 'text/csv;charset=utf-8')}>{copy.download}</button></header>
    <p id="payroll-error" className={error ? 'ops-flag' : undefined} role={error ? 'alert' : undefined}>{error}</p>
    <div className="payroll-export-dates">
      <label htmlFor="payroll-start">{copy.from}<input id="payroll-start" type="date" value={dates.start}
        aria-describedby="payroll-date-help payroll-error" aria-invalid={result.invalidRange || undefined}
        onChange={e => setDates(previous => ({ ...previous, start: e.target.value }))} /></label>
      <label htmlFor="payroll-end">{copy.to}<input id="payroll-end" type="date" value={dates.end}
        aria-describedby="payroll-date-help payroll-error" aria-invalid={result.invalidRange || undefined}
        onChange={e => setDates(previous => ({ ...previous, end: e.target.value }))} /></label>
      {!result.invalidRange && result.period && <p className="payroll-period"><span>{copy.period}: {formatDay(result.period.start)} – {formatDay(result.period.end)}</span>
        <strong>{copy.payday}: {formatDay(result.period.payday)}</strong></p>}
    </div>
    <p id="payroll-date-help" className="ops-muted">{copy.datesHelp}</p>
    {!error && <>
      <dl className="payroll-export-summary" aria-live="polite">
        <div><dt>{copy.reports}</dt><dd>{result.rows.length}</dd></div>
        <div><dt>{copy.notPayable}</dt><dd>{result.notPayableCount}</dd>{result.unpricedCount > 0 && <small>{copy.unpriced}: {result.unpricedCount}</small>}</div>
        <div><dt>{copy.amount}</dt><dd>{money.format(result.payableAmount)}</dd></div>
      </dl>
      {result.rows.length === 0 && <p role="status">{copy.empty}</p>}
    </>}
    <p className="ops-muted">{copy.snapshot}</p><p className="ops-muted">{copy.shadow} {copy.handling}</p>
  </section>;
}
