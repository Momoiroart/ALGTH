import type { ReactNode } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useAuth } from '../auth/AuthProvider';
import { getSupabaseClient } from '../../lib/backend-client';
import { loadMeetingReports, type MeetingReports } from './meetingReportsModel';
import { dayLanesEn } from '../../i18n/day-lanes.en';
import { dayLanesTh } from '../../i18n/day-lanes.th';
import { meetingReportsEn } from '../../i18n/meeting-reports.en';
import { meetingReportsTh } from '../../i18n/meeting-reports.th';
export async function loadDayReportSummaries(client:Awaited<ReturnType<typeof getSupabaseClient>>,keys:string[]) {
  if(!keys.length || keys.length>1000) throw new Error('reports_unavailable');
  const rows:MeetingReports[]=[];
  for(let n=0;n<keys.length;n+=100) rows.push(...await loadMeetingReports(client,keys.slice(n,n+100)));
  return rows;
}
export function DayReportIndicators({ ids,children }: { ids:string[]; children:(render:(id:string)=>ReactNode)=>ReactNode }) {
  const auth=useAuth(),allowed=auth.roles.includes('admin') && !!auth.profile?.org_id && !!auth.session?.user.id;
  const keys=[...new Set(ids)].sort(),t=auth.locale==='en'?dayLanesEn:dayLanesTh;
  const query=useQuery({ queryKey:['meeting-reports',auth.profile?.org_id,auth.session?.user.id,allowed,'day',keys],
    enabled:allowed && keys.length>0,retry:false,staleTime:0,gcTime:0,refetchInterval:30_000,refetchIntervalInBackground:false,refetchOnWindowFocus:true,
    queryFn:async()=>loadDayReportSummaries(await getSupabaseClient(),keys) });
  const rows=new Map(query.data?.map(r=>[r.session_id,r.reports]));
  return <>
    {allowed && query.isPending && <p className="day-lane-sr" role="status">{t.reportsLoading}</p>}
    {allowed && query.isError && <p role="status">{t.reportsFailed}</p>}
    {children(id=>allowed?<DayReportIndicator rows={query.isError ? undefined : rows.get(id)} locale={auth.locale}/>:null)}
  </>;
}
export function DayReportIndicator({ rows,locale }: { rows?:MeetingReports['reports'];locale:'en'|'th' }) {
  const t=locale==='en'?dayLanesEn:dayLanesTh,s=locale==='en'?meetingReportsEn:meetingReportsTh;
  const r=rows?.[0];
  return <span className="day-report-indicator">{!rows ? t.unknown : !rows.length ? t.none : rows.length>1 ? `${rows.length} ${t.reports}` : <>
    {s.statuses[r!.status]}{r!.absent!==null && <> · {t.absent}: {r!.absent}{!!r!.unrecorded && <> · {t.unrecorded}: {r!.unrecorded}</>}</>}
  </>}</span>;
}
