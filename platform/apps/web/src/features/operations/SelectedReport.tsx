import { useEffect, useRef, type ReactNode } from 'react';
import { Link } from 'react-router';
import { useAuth } from '../auth/AuthProvider';
import { meetingReportsEn } from '../../i18n/meeting-reports.en';
import { meetingReportsTh } from '../../i18n/meeting-reports.th';
import { reportUuid, type ReportStatus } from './meetingReportsModel';
import { formatBangkok } from './domain';
import type { OpsData, Row } from './useOps';
import './meeting-reports.css';

/** Uses the existing operations report read, under its existing RLS. Identity
 * and comments never go through the counts-only calendar RPC. No new writer. */
export function SelectedReport({ reportId, data, review }: { reportId: string; data: OpsData; review: (log: Row) => ReactNode }) {
  const auth = useAuth(), t = auth.locale === 'en' ? meetingReportsEn : meetingReportsTh;
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => { heading.current?.focus(); }, [reportId]);
  if (!auth.roles.includes('admin')) return null;
  const log = reportUuid(reportId) ? data.teaching_logs.find(l => l.id === reportId && l.org_id === auth.profile?.org_id) : undefined;
  const status = log?.status as ReportStatus | undefined;
  const s = log && data.sessions.find(s => s.id === log.session_id && s.org_id === auth.profile?.org_id);
  const rows = log ? data.attendance.filter(a => a.log_id === log.id && a.org_id === auth.profile?.org_id) : [];
  const name = (id: string) => data.profiles.find(p => p.id === id && p.org_id === auth.profile?.org_id)?.display_name ?? t.unknown;
  const reviewable = log && log.status === 'submitted' && log.author_id !== auth.session?.user.id && s?.status === 'scheduled';
  return <section className="selected-report" aria-label={t.selected}>
    <h2 ref={heading} tabIndex={-1}>{t.selected}</h2>
    <Link to="/admin/logs">{t.back}</Link>
    {!log || !status || !(status in t.statuses) ? <p role="alert">{t.missing}</p> : <>
      <p><strong>{t.statuses[status]}</strong>{s && <> · {formatBangkok(s.starts_at,auth.locale)}</>}</p>
      {s && s.status !== 'scheduled' && <p>{t.history}</p>}
      {status === 'draft' && <p>{t.draft}</p>}{status === 'rejected' && <p>{t.returned}</p>}
      <p className="ops-muted">{t.private}</p>
      {!reviewable && <><p>{t.author}: {name(log.author_id)}</p><p>{(log.lessons ?? []).join(', ')}</p>{log.note && <p>{t.note}: {log.note}</p>}{log.parent_feedback && <p>{t.parentFeedback}: {log.parent_feedback}</p>}{log.review_reason && <p>{log.review_reason}</p>}</>}
      {rows.length ? <table><thead><tr><th scope="col">{t.pupil}</th><th scope="col">{t.title}</th></tr></thead><tbody>
        {rows.map(a => <tr key={a.student_id}><th scope="row">{name(a.student_id)}</th><td>{status === 'draft' || status === 'imported' ? t.unknown : a.present === true ? t.present : a.present === false ? t.absent : t.unknown}{!reviewable && a.comment && <p>{a.comment}</p>}</td></tr>)}
      </tbody></table> : <p>{t.unknown}</p>}
      <p>{t.guests}: {status === 'draft' || status === 'imported' ? t.unknown : log.guests}</p>
      {reviewable && review(log)}
    </>}
  </section>;
}
