import type { ReportsCopy } from '../../i18n/reports.en';
import type { Row } from './useOps';

/** UI hint only: the RPC rechecks creator, role, current period and submitted reports. */
export function canWithdrawExtra(session: Row, userId: string | undefined, teacher: boolean, reportStatus: unknown): boolean {
  return teacher && !!userId && session.unscheduled === true && session.created_by === userId
    && session.status === 'scheduled' && (reportStatus === null || reportStatus === 'draft' || reportStatus === 'rejected');
}

export function withdrawalError(error: unknown, copy: ReportsCopy): string {
  const known = error as { code?: unknown; message?: unknown } | null;
  if (known?.code === '42501' && known.message === 'Session has a submitted log') return copy.withdrawReported;
  if (known?.code === '42501' && known.message === 'Pay period is locked') return copy.withdrawLocked;
  if (known?.code === '42501' && known.message === 'Session unavailable') return copy.withdrawUnavailable;
  return copy.withdrawError;
}
