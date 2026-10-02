import { useEffect, useState } from 'react';
import type { ReportsCopy } from '../../i18n/reports.en';

/** Device-time hint only. Never use ended to veto an action; the RPC checks the real time. */
export function reportEndState(endsAt: unknown, now = Date.now()): { ended: boolean; endsAt: number | null } {
  const end = typeof endsAt === 'string' ? Date.parse(endsAt) : NaN;
  return { ended: Number.isFinite(end) && Number.isFinite(now) && end <= now, endsAt: Number.isFinite(end) ? end : null };
}

export function reportEndError(error: unknown, action: 'submit' | 'approve', copy: ReportsCopy): string | null {
  const known = error as { code?: unknown; message?: unknown } | null;
  return known?.code === 'P0001' && known.message === 'Session has not ended'
    ? action === 'submit' ? copy.submitBeforeEnd : copy.approveBeforeEnd : null;
}

/** Refresh at the boundary and when returning to a suspended tab. The server remains authoritative. */
export function useReportEnd(endsAt: unknown) {
  const [now, setNow] = useState(Date.now);
  const state = reportEndState(endsAt, now);
  useEffect(() => {
    const refresh = () => setNow(Date.now());
    window.addEventListener('focus', refresh);
    document.addEventListener('visibilitychange', refresh);
    return () => { window.removeEventListener('focus', refresh); document.removeEventListener('visibilitychange', refresh); };
  }, []);
  useEffect(() => {
    if (state.endsAt === null || state.ended) return;
    const timer = setTimeout(() => setNow(Date.now()), Math.min(60_000, Math.max(0, state.endsAt - Date.now())));
    return () => clearTimeout(timer);
  }, [state.endsAt, state.ended, now]);
  return state;
}
