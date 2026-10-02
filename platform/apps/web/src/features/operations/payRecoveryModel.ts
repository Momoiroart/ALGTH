import { payPeriodFor } from './domain';
import type { Row } from './useOps';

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
