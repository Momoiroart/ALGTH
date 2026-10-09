import { payPeriodFor, type PayPeriod } from '../../../../../packages/pay/src/index';
import { toCSV } from './csv';
import type { OpsData } from './useOps';

export const payrollHeaders = ['period_start', 'period_end', 'payday', 'teaching_date', 'starts_at', 'ends_at', 'duration_minutes',
  'report_id', 'session_id', 'teacher_id', 'teacher', 'class_id', 'class_code', 'class', 'branch', 'kind', 'pay_kind', 'course',
  'present', 'total', 'english', 'ta', 'session_status', 'payable', 'amount_thb', 'reasons', 'approved_at'] as const;
type Cell = string | number | boolean | null;
type ExportData = Pick<OpsData, 'teaching_logs' | 'sessions' | 'classes' | 'profiles'>;
export type UnpricedReport = { reportId: string; sessionId: string; classId: string; className: string;
  startsAt: string; endsAt: string; missingCourse: boolean };
export type PayrollExportResult = {
  start: string; end: string; period: PayPeriod | null; invalidRange: boolean; issueCount: number;
  rows: Cell[][]; payableCount: number; notPayableCount: number; unpricedCount: number; payableAmount: number;
  unpricedReports: UnpricedReport[];
};

/** Bangkok teaching dates, not submission/approval dates. UTC+7 has no daylight-saving change. */
const teachingDay = (instant: number) => new Date(instant + 7 * 3600_000).toISOString().slice(0, 10);
const timestamp = (value: unknown) => typeof value === 'string' && /(?:Z|[+-]\d{2}:\d{2})$/.test(value) ? Date.parse(value) : NaN;

/** Read-only projection of approval snapshots. Never looks up rates or recomputes pay. */
export function buildPayrollExport(data: ExportData, start: string, end: string): PayrollExportResult {
  const result: PayrollExportResult = { start, end, period: null, invalidRange: false, issueCount: 0,
    rows: [], payableCount: 0, notPayableCount: 0, unpricedCount: 0, payableAmount: 0, unpricedReports: [] };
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
  // Paging can repeat an ID with the same or a different snapshot/status. Never choose a winner.
  const reportIds = new Set<string>(), duplicateIds = new Set<string>(), reportedDuplicates = new Set<string>();
  for (const log of data.teaching_logs) {
    if (reportIds.has(log.id)) duplicateIds.add(log.id);
    reportIds.add(log.id);
  }
  const sortTime = (sessionId: string) => {
    const instant = timestamp(sessions.get(sessionId)?.starts_at);
    return Number.isFinite(instant) ? instant : Infinity;
  };
  let payableCents = 0;
  // Imported is a teaching-log status, never a meeting status. Only actual
  // approval snapshots reach payroll, including when legacy imports are read.
  const approved = data.teaching_logs.filter(log => log.status === 'approved')
    .sort((a, b) => sortTime(a.session_id) - sortTime(b.session_id) || String(a.id).localeCompare(String(b.id)));
  for (const log of approved) {
    const session = sessions.get(log.session_id);
    const begins = timestamp(session?.starts_at);
    const day = Number.isFinite(begins) ? teachingDay(begins) : null;
    if (day !== null && (day < start || day > end)) continue;
    if (duplicateIds.has(log.id)) {
      if (!reportedDuplicates.has(log.id)) { result.issueCount++; reportedDuplicates.add(log.id); }
      continue;
    }
    // Unknown meeting data must block the CSV, not silently omit approved pay.
    if (day === null || (session?.status !== 'scheduled' && session?.status !== 'cancelled')) {
      result.issueCount++; continue;
    }
    const ends = timestamp(session?.ends_at), minutes = Math.round((ends - begins) / 60000);
    const hasAmount = log.pay_amount !== null && log.pay_amount !== undefined;
    const amount = hasAmount ? Number(log.pay_amount) : null;
    const amountValid = !hasAmount || ((typeof log.pay_amount === 'number' || typeof log.pay_amount === 'string')
      && /^\d+(?:\.\d{1,2})?$/.test(String(log.pay_amount))
      && Number.isFinite(amount) && amount! >= 0 && Number.isSafeInteger(Math.round(amount! * 100)));
    if (!Number.isFinite(ends) || ends <= begins || minutes < 1 || !amountValid || (log.payable === true && amount === null)) {
      result.issueCount++; continue;
    }
    const cls = classes.get(session!.class_id);
    const reasons: string[] = Array.isArray(log.pay_detail?.reasons) ? log.pay_detail.reasons.map(String) : [];
    // A mixed group's zero is provisional until all reports/rates are ready.
    if (reasons.includes('mixed-pending')) result.issueCount++;
    // Metadata names the full canonical pay period; the filename names the selected teaching-date subset.
    result.rows.push([period.start, period.end, period.payday, day, session!.starts_at, session!.ends_at, minutes,
      String(log.id), String(session!.id), String(log.author_id), String(profiles.get(log.author_id)?.display_name ?? ''),
      String(session!.class_id), String(cls?.code ?? ''), String(cls?.name ?? ''), String(cls?.branch ?? ''),
      String(session!.kind ?? ''), String(session!.pay_kind ?? ''), (session!.course_levels ?? []).join(' '),
      log.present, log.total, log.english === true, log.is_ta === true, String(session!.status ?? ''),
      log.payable === true, hasAmount ? log.pay_amount : null, reasons.join(' '), String(log.reviewed_at ?? '')]);
    if (log.payable === true) { result.payableCount++; payableCents += Math.round(amount! * 100); }
    else result.notPayableCount++;
    // A report already ineligible for another reason stays unpaid even when a rate exists.
    // Only missing-rate-only snapshots leave an otherwise payable amount unresolved.
    if (reasons.length === 1 && reasons[0] === 'no-rate') {
      result.unpricedCount++;
      result.unpricedReports.push({ reportId: String(log.id), sessionId: String(session!.id), classId: String(session!.class_id),
        className: String(cls?.name ?? ''), startsAt: session!.starts_at, endsAt: session!.ends_at,
        missingCourse: session!.pay_kind === 'regular' && (!Array.isArray(session!.course_levels) || session!.course_levels.length === 0) });
    }
  }
  result.payableAmount = payableCents / 100;
  return result;
}

export const canDownloadPayroll = (result: PayrollExportResult) => !result.invalidRange && result.issueCount === 0
  && result.unpricedCount === 0 && result.rows.length > 0;
export const payrollFilename = (result: PayrollExportResult) => `payroll-${result.start}_to_${result.end}.csv`;
export function payrollCSV(result: PayrollExportResult): string {
  if (!canDownloadPayroll(result)) throw new Error('payroll-export-unavailable');
  return toCSV([[...payrollHeaders], ...result.rows]);
}
