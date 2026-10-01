import { payPeriodFor, type PayPeriod } from '../../../../../packages/pay/src/index';
import { toCSV } from './csv';
import type { OpsData } from './useOps';

export const payrollHeaders = ['period_start', 'period_end', 'payday', 'teaching_date', 'starts_at', 'ends_at', 'duration_minutes',
  'report_id', 'session_id', 'teacher_id', 'teacher', 'class_id', 'class_code', 'class', 'branch', 'kind', 'pay_kind', 'course',
  'present', 'total', 'english', 'ta', 'session_status', 'payable', 'amount_thb', 'reasons', 'approved_at'] as const;
type Cell = string | number | boolean | null;
type ExportData = Pick<OpsData, 'teaching_logs' | 'sessions' | 'classes' | 'profiles'>;
export type PayrollExportResult = {
  start: string; end: string; period: PayPeriod | null; invalidRange: boolean; issueCount: number;
  rows: Cell[][]; payableCount: number; notPayableCount: number; unpricedCount: number; payableAmount: number;
};

/** Bangkok teaching dates, not submission/approval dates. UTC+7 has no daylight-saving change. */
const teachingDay = (instant: number) => new Date(instant + 7 * 3600_000).toISOString().slice(0, 10);
const timestamp = (value: unknown) => typeof value === 'string' && /(?:Z|[+-]\d{2}:\d{2})$/.test(value) ? Date.parse(value) : NaN;

/** Read-only projection of approval snapshots. Never looks up rates or recomputes pay. */
export function buildPayrollExport(data: ExportData, start: string, end: string): PayrollExportResult {
  const result: PayrollExportResult = { start, end, period: null, invalidRange: false, issueCount: 0,
    rows: [], payableCount: 0, notPayableCount: 0, unpricedCount: 0, payableAmount: 0 };
  try {
    result.period = payPeriodFor(start);
    payPeriodFor(end); // Validate the actual calendar date, including leap years.
    if (start > end || end > result.period.end) result.invalidRange = true;
  } catch { result.invalidRange = true; }
  if (result.invalidRange) return result;
  const period = result.period!;
  const sessions = new Map(data.sessions.map(row => [row.id, row]));
  const classes = new Map(data.classes.map(row => [row.id, row]));
  const profiles = new Map(data.profiles.map(row => [row.id, row]));
  let payableCents = 0;
  const approved = data.teaching_logs.filter(log => log.status === 'approved')
    .sort((a, b) => String(sessions.get(a.session_id)?.starts_at ?? '').localeCompare(String(sessions.get(b.session_id)?.starts_at ?? '')) || String(a.id).localeCompare(String(b.id)));
  for (const log of approved) {
    const session = sessions.get(log.session_id);
    // Imported history never enters payroll, even if a malformed record says approved.
    if (session?.status === 'imported') continue;
    const begins = timestamp(session?.starts_at);
    if (!Number.isFinite(begins)) { result.issueCount++; continue; }
    const day = teachingDay(begins);
    if (day < start || day > end) continue;
    const ends = timestamp(session?.ends_at), minutes = Math.round((ends - begins) / 60000);
    const hasAmount = log.pay_amount !== null && log.pay_amount !== undefined;
    const amount = hasAmount ? Number(log.pay_amount) : null;
    const amountValid = !hasAmount || ((typeof log.pay_amount === 'number' || (typeof log.pay_amount === 'string' && /^\d+(?:\.\d{1,2})?$/.test(log.pay_amount)))
      && Number.isFinite(amount) && amount! >= 0 && Number.isSafeInteger(Math.round(amount! * 100)));
    if (!Number.isFinite(ends) || ends <= begins || minutes < 1 || !amountValid || (log.payable === true && amount === null)) {
      result.issueCount++; continue;
    }
    const cls = classes.get(session!.class_id);
    const reasons: string[] = Array.isArray(log.pay_detail?.reasons) ? log.pay_detail.reasons.map(String) : [];
    // Metadata names the full canonical pay period; the filename names the selected teaching-date subset.
    result.rows.push([period.start, period.end, period.payday, day, session!.starts_at, session!.ends_at, minutes,
      String(log.id), String(session!.id), String(log.author_id), String(profiles.get(log.author_id)?.display_name ?? ''),
      String(session!.class_id), String(cls?.code ?? ''), String(cls?.name ?? ''), String(cls?.branch ?? ''),
      String(session!.kind ?? ''), String(session!.pay_kind ?? ''), (session!.course_levels ?? []).join(' '),
      log.present, log.total, log.english === true, log.is_ta === true, String(session!.status ?? ''),
      log.payable === true, hasAmount ? log.pay_amount : null, reasons.join(' '), String(log.reviewed_at ?? '')]);
    if (log.payable === true) { result.payableCount++; payableCents += Math.round(amount! * 100); }
    else result.notPayableCount++;
    if (reasons.includes('no-rate')) result.unpricedCount++;
  }
  result.payableAmount = payableCents / 100;
  return result;
}

export const canDownloadPayroll = (result: PayrollExportResult) => !result.invalidRange && result.issueCount === 0 && result.rows.length > 0;
export const payrollFilename = (result: PayrollExportResult) => `payroll-${result.start}_to_${result.end}.csv`;
export function payrollCSV(result: PayrollExportResult): string {
  if (!canDownloadPayroll(result)) throw new Error('payroll-export-unavailable');
  return toCSV([[...payrollHeaders], ...result.rows]);
}
