import { useRef } from 'react';
import { Link } from 'react-router';
import { useQuery } from '@tanstack/react-query';
import { useAuth } from '../auth/AuthProvider';
import { getSupabaseClient } from '../../lib/backend-client';
import { meetingReportsEn } from '../../i18n/meeting-reports.en';
import { meetingReportsTh } from '../../i18n/meeting-reports.th';
import { loadMeetingReports, reportHref, type MeetingReports, type ReportSummary } from './meetingReportsModel';
import { formatBangkok } from './domain';
import './meeting-reports.css';

export function useMeetingReports(ids: string[], enabled: boolean) {
  const auth = useAuth(), allowed = enabled && auth.roles.includes('admin') && !!auth.profile?.org_id && !!auth.session?.user.id;
  const stableIds = [...new Set(ids)].sort();
  const query = useQuery({ queryKey: ['meeting-reports',auth.profile?.org_id,auth.session?.user.id,allowed,stableIds],
    enabled: allowed && stableIds.length > 0, retry: false, staleTime: 0, gcTime: 0,
    refetchInterval: 30_000, refetchIntervalInBackground: false, refetchOnWindowFocus: true,
    queryFn: async () => loadMeetingReports(await getSupabaseClient(),stableIds) });
  return { query, allowed };
}
type ReadState = { data?: MeetingReports[]; isError: boolean; isPending: boolean; isFetching: boolean };
export function MeetingReportSummary({ sessionId, startsAt, state, retry }: { sessionId: string; startsAt?: string; state: ReadState; retry: () => unknown }) {
  const auth = useAuth(), t = auth.locale === 'en' ? meetingReportsEn : meetingReportsTh;
  const heading = useRef<HTMLHeadingElement>(null);
  if (!auth.roles.includes('admin')) return null;
  const rows = state.data?.find(m => m.session_id === sessionId)?.reports;
  const loading = state.isPending, failed = state.isError || (!loading && !rows);
  return <section className="meeting-reports" aria-label={t.title} aria-busy={state.isFetching}>
    <header><h4 tabIndex={-1} ref={heading}>{t.title}</h4><button type="button" disabled={loading} aria-disabled={state.isFetching} onClick={async () => { if (state.isFetching) return; await retry(); heading.current?.focus(); }}>{failed ? t.retry : t.refresh}</button></header>
    {loading ? <p role="status">{t.loading}</p> : failed || !rows ? <p role="alert">{t.unavailable}</p> : <>
      {rows.length === 0 && <p>{t.none}</p>}
      {rows.length > 1 && <p className="ops-muted">{t.separate}</p>}
      <div className="meeting-report-rows">{rows.map((r,index) => <article key={r.id}>
        <div className="meeting-report-label"><strong>{t.report} {index+1}</strong><span className="ops-badge" data-status={r.status}>{t.statuses[r.status]}</span></div>
        <ReportCounts report={r}/><Link to={reportHref(r.id)} aria-label={startsAt ? `${t.open} ${index+1} · ${formatBangkok(startsAt,auth.locale)}` : undefined}>{t.open} {index+1}</Link>
      </article>)}</div>
    </>}
  </section>;
}
export function ReportCounts({ report }: { report: ReportSummary }) {
  const auth = useAuth(), t = auth.locale === 'en' ? meetingReportsEn : meetingReportsTh;
  return report.present === null ? <p className="ops-muted">{report.status === 'draft' ? t.draft : t.unknown}</p> : <>
    {report.status === 'rejected' && <p className="ops-muted">{t.returned}</p>}
    <dl className="meeting-report-counts">{(['present','absent','unrecorded','guests'] as const).map(key => <div key={key}><dt>{t[key]}</dt><dd>{report[key]}</dd></div>)}</dl>
  </>;
}
