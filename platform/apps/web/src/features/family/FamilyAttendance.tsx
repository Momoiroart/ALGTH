import { useQuery } from '@tanstack/react-query';
import { Check, ClipboardCheck, X } from 'lucide-react';
import { getSupabaseClient } from '../../lib/backend-client';
import { useAuth } from '../auth/AuthProvider';
import { useFamilyCopy } from './copy';
import { attendanceSummary, missingFunction, type AttendanceRow } from './familyModel';

// Card 3's two read-only reads for the school report. Each is one database function that checks the parent's verified
// link itself and returns only what the parent may see: never staff-only remarks, the teacher or a cancel reason.

export type Attendance = ReturnType<typeof attendanceSummary>;

/** Present or absent at the child's last 12 held classes (child_attendance). null when this backend has no such function
 * yet: then the attendance tab, tile and section are left out instead of showing an error. */
export function useChildAttendance(childId: string | undefined) {
  const auth = useAuth();
  return useQuery({ queryKey: ['family-attendance', auth.session?.user.id, childId], enabled: !!childId, queryFn: async (): Promise<Attendance | null> => {
    const client = await getSupabaseClient();
    const { data, error } = await client.rpc('child_attendance', { p_student: childId });
    if (missingFunction(error)) return null;
    if (error) throw error;
    return attendanceSummary((data ?? []) as AttendanceRow[]);
  } });
}

export type Feedback = { session_id: string; class_id: string; starts_at: string; parent_feedback: string };
/** What the teacher wrote for parents after a class, approved logs only (family_report_feedback). Optional: on any
 * failure, or where the function is not deployed yet, the list is simply not shown. */
export function useReportFeedback(childId: string | undefined) {
  const auth = useAuth();
  return useQuery({ queryKey: ['family-report-feedback', auth.session?.user.id, childId], enabled: !!childId, retry: false, queryFn: async () => {
    const client = await getSupabaseClient();
    const { data, error } = await client.rpc('family_report_feedback', { p_student: childId });
    if (error) throw error;
    return ((data ?? []) as Feedback[]).filter(item => item.parent_feedback?.trim());
  } });
}

/** The attendance section: one plain sentence, then the classes newest first, each with its date, a tick or a cross and
 * the word, so the colour is never the only sign. */
export function FamilyAttendance({ query, day }: { query: ReturnType<typeof useChildAttendance>; day: (value: string) => string }) {
  const t = useFamilyCopy(); const data = query.data;
  if (query.isSuccess && !data) return null;
  return <section className="family-panel family-card family-attendance" id="family-attendance" tabIndex={-1} aria-labelledby="family-attendance-title">
    <h2 id="family-attendance-title"><ClipboardCheck size={20} aria-hidden="true"/>{t.attendance}</h2>
    {query.isPending ? <p className="family-attend-key">{t.attendLoading}</p>
      : query.isError ? <div className="family-attend-error" role="alert"><p>{t.attendUnavailable}</p><button type="button" onClick={() => void query.refetch()}>{t.tryAgain}</button></div>
      : !data!.total ? <p>{t.attendNone}</p> : <>
        <p className="family-attend-line"><strong>{t.attendedOf(data!.attended, data!.total)}</strong>{data!.streak > 0 && <span>{t.classStreak(data!.streak)}</span>}</p>
        <ol className="family-attend-list" aria-label={t.attendList}>{data!.classes.map(item => <li key={item.session_id} data-present={item.present}>
          <time dateTime={item.starts_at}>{day(item.starts_at)}</time>
          <span className="family-attend-mark">{item.present ? <Check size={16} aria-hidden="true"/> : <X size={16} aria-hidden="true"/>}{item.present ? t.attendPresent : t.attendAbsent}</span>
        </li>)}</ol>
        <p className="family-attend-key">{t.attendKey}</p>
      </>}
  </section>;
}
