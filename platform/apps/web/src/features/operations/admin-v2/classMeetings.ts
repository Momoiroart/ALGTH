import { useQuery } from '@tanstack/react-query';
import { useAuth } from '../../auth/AuthProvider';
import { rpc } from '../useOps';
import type { MeetingDates } from './classAttention';

/** Each class's first, last and next scheduled meeting (class_meeting_dates, admin only). Undefined until loaded or on
 * an error, so the lists show no dates and the band never claims "no weekly time" from missing data. */
export function useClassMeetings(enabled: boolean): ReadonlyMap<string, MeetingDates> | undefined {
  const auth = useAuth();
  const query = useQuery({
    queryKey: ['class-meetings', auth.session?.user.id, auth.profile?.org_id],
    enabled,
    queryFn: async () => {
      const { data, error } = await rpc('class_meeting_dates', {});
      if (error) throw error;
      return new Map(((data ?? []) as (MeetingDates & { class_id: string })[]).map(({ class_id, ...dates }) => [class_id, dates]));
    },
  });
  return query.data;
}
