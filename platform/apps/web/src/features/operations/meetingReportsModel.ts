import type { getSupabaseClient } from '../../lib/backend-client';

export type ReportStatus = 'draft' | 'submitted' | 'approved' | 'rejected' | 'imported';
export type ReportSummary = { id: string; status: ReportStatus; present: number | null; absent: number | null; unrecorded: number | null; guests: number | null };
export type MeetingReports = { session_id: string; reports: ReportSummary[] };
export const reportUuid = (value: unknown): value is string => typeof value === 'string' && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value);
const count = (v: unknown, max: number): v is number => Number.isInteger(v) && Number(v) >= 0 && Number(v) <= max;

/** A missing meeting or malformed report is a failed read, never 'not reported'.
 * Project an exact allow-list, dropping any unexpected backend fields. */
export function parseMeetingReports(value: unknown, ids: string[]): MeetingReports[] {
  if (!Array.isArray(value) || value.length !== ids.length || !ids.length || ids.length > 100 || ids.some(id => !reportUuid(id)) || new Set(ids).size !== ids.length) throw new Error('reports_unavailable');
  const meetings = new Set<string>(), reports = new Set<string>();
  return value.map(m => {
    if (!m || !ids.includes(m.session_id) || meetings.has(m.session_id) || !Array.isArray(m.reports)) throw new Error('reports_unavailable');
    meetings.add(m.session_id);
    return { session_id: m.session_id, reports: m.reports.map((r: Record<string, unknown>) => {
      if (!r || !reportUuid(r.id) || reports.has(r.id) || !['draft','submitted','approved','rejected','imported'].includes(String(r.status))) throw new Error('reports_unavailable');
      reports.add(r.id); if (reports.size > 500) throw new Error('reports_unavailable');
      const values = [r.present,r.absent,r.unrecorded,r.guests], withheld = values.every(v => v === null);
      if (!withheld && (!values.slice(0,3).every(v => count(v,200)) || !count(r.guests,50) || Number(r.present)+Number(r.absent)+Number(r.unrecorded)+Number(r.guests)>200)) throw new Error('reports_unavailable');
      if (['draft','imported'].includes(String(r.status)) && !withheld) throw new Error('reports_unavailable');
      return { id: r.id, status: r.status as ReportStatus, present: r.present as number|null, absent: r.absent as number|null, unrecorded: r.unrecorded as number|null, guests: r.guests as number|null };
    }) };
  });
}
export async function loadMeetingReports(client: Awaited<ReturnType<typeof getSupabaseClient>>, ids: string[]) {
  if (!ids.length || ids.length > 100 || ids.some(id => !reportUuid(id))) throw new Error('reports_unavailable');
  const result = await client.rpc('meeting_report_summaries', { p_sessions: ids });
  if (result.error) throw new Error('reports_unavailable');
  return parseMeetingReports(result.data, ids);
}
export const reportHref = (id: string) => `/admin/logs?report=${encodeURIComponent(id)}`;
