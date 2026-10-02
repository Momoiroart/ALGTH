import { payPeriodFor } from './domain';
import type { OpsData, Row } from './useOps';

/** Match the recovery RPC across every report on the meeting, not only this card. */
export function canSetSessionPayCourses(data: OpsData, session: Row | undefined, actor: string | undefined): boolean {
  if (!actor || !session || session.pay_kind !== 'regular' || session.status !== 'scheduled' || session.teacher_id === actor) return false;
  const reports = data.teaching_logs.filter(log => log.session_id === session.id);
  if (reports.some(log => log.author_id === actor || log.status === 'imported')) return false;
  const approved = reports.filter(log => log.status === 'approved');
  // A missing-rate-only report must need recovery, and no approved snapshot
  // may already be priced. An unpaid assistant must not trap the lead's pay.
  if (approved.length && (!approved.some(log => Array.isArray(log.pay_detail?.reasons)
    && log.pay_detail.reasons.length === 1 && log.pay_detail.reasons[0] === 'no-rate')
    || approved.some(log => !Array.isArray(log.pay_detail?.reasons) || !log.pay_detail.reasons.includes('no-rate')))) return false;
  const start = Date.parse(session.starts_at);
  if (!Number.isFinite(start)) return false;
  const day = new Date(start + 7 * 3600_000).toISOString().slice(0, 10);
  if (!data.pay_periods || data.pay_periods.some(period => period.locked_at != null
    && period.start_date <= day && day <= period.end_date)) return false;
  const period = payPeriodFor(day);
  return !data.payouts.some(payout => payout.period_start === period.start
    && (payout.teacher_id === session.teacher_id || reports.some(log => log.author_id === payout.teacher_id)));
}

export const payReportId = (logId: string) => `pay-report-${logId}`;

/** Opens the exact report and its Bangkok teaching period, not today's period. */
export function payReportHref(log: Row, session: Row): string {
  const params = new URLSearchParams();
  const start = typeof session.starts_at === 'string' && /(?:Z|[+-]\d{2}:\d{2})$/.test(session.starts_at)
    ? Date.parse(session.starts_at) : NaN;
  if (Number.isFinite(start)) {
    const period = payPeriodFor(new Date(start + 7 * 3600_000).toISOString().slice(0, 10));
    params.set('from', period.start); params.set('to', period.end);
  }
  if (session.class_id) params.set('class', String(session.class_id));
  params.set('report', String(log.id));
  return `/admin/pay?${params}#${encodeURIComponent(payReportId(String(log.id)))}`;
}
