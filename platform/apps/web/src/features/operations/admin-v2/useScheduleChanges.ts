import { useQuery } from '@tanstack/react-query';
import { useAuth } from '../../auth/AuthProvider';
import { rpc } from '../useOps';
import { lookedUpChanges } from './scheduleChangesModel';

/** Card o28-changes: the signed-in teacher's meetings someone else changed. A failure is reported, not hidden, so the
 *  card can say to check the calendar. */
export function useScheduleChanges(enabled: boolean) {
  const uid = useAuth().session?.user.id;
  const query = useQuery({ queryKey: ['my-schedule-changes', uid], enabled: enabled && !!uid, retry: false, queryFn: async () => {
    const r = await rpc('my_schedule_changes', {});
    if (r.error) throw r.error;
    return lookedUpChanges(r.data);
  } });
  return { changes: query.data ?? [], failed: query.isError };
}
