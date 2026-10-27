import { useState } from 'react';
import { BellRing } from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import { useAuth } from '../../auth/AuthProvider';
import { rpc } from '../useOps';
import { logPageEn, logPageTh } from './log-audit.i18n';
import { askFacts } from './reportReminderModel';

/** Card 13: the admin asks this teacher, in the app, for the reports missing now; the server records it in the audit log. */
export function RemindInApp({ teacherId, describedBy }: { teacherId: string; describedBy?: string }) {
  const auth = useAuth(), lp = auth.locale === 'en' ? logPageEn : logPageTh;
  const [busy, setBusy] = useState(false), [message, setMessage] = useState(''), [error, setError] = useState(false);
  const ask = async () => {
    if (busy) return;
    setBusy(true); setMessage(''); setError(false);
    try {
      const r = await rpc('remind_reports', { p_teacher: teacherId });
      if (r.error) throw r.error;
      const total = (r.data as { total?: unknown } | null)?.total;
      if (!Number.isInteger(total)) throw new Error('remind_failed');
      setMessage(total ? lp.remindDone(total as number) : lp.remindNone);
    } catch (reason) {
      const code = (reason as { code?: unknown } | null)?.code;
      setError(true); setMessage(code === '55000' ? lp.remindOff : code === '42501' ? lp.remindDenied : lp.remindFailed);
    } finally { setBusy(false); }
  };
  return <div className="report-reminder">
    <button type="button" aria-disabled={busy} aria-busy={busy || undefined} aria-describedby={describedBy} onClick={() => void ask()}><BellRing size={16} aria-hidden="true" />{busy ? lp.remindBusy : lp.remindInApp}</button>
    {message && <p role={error ? 'alert' : 'status'} className={error ? 'ops-flag' : undefined}>{message}</p>}
  </div>;
}

/** The signed-in teacher's own ask; any failure or a bad answer shows nothing rather than a wrong list. */
export function useReportAsk(enabled: boolean) {
  const uid = useAuth().session?.user.id;
  return useQuery({ queryKey: ['my-report-ask', uid], enabled: enabled && !!uid, retry: false, queryFn: async () => {
    const r = await rpc('my_report_ask', {});
    if (r.error) throw r.error;
    return askFacts(r.data);
  } }).data;
}
