import { useQuery } from '@tanstack/react-query';
import { CalendarDays } from 'lucide-react';
import { getSupabaseClient } from '../../lib/backend-client';
import { useAuth } from '../auth/AuthProvider';
import { FamilyCalendar } from '../family/FamilyCalendar';
import { useStudentCopy } from '../student/copy';
import { courseMapClasses } from '../student/courseMap';
import { DataState } from '../student/StudentHome';

/** The learner's own classes, wherever they learn: the course map's source, so nothing else is asked for or assumed. */
export async function scheduleClasses(client: Parameters<typeof courseMapClasses>[0]) {
  const result = await courseMapClasses(client);
  if (result.error) throw result.error;
  return [...result.here, ...result.elsewhere];
}

/**
 * My schedule (Owner 5-6 Oct): the learner's own classes as a week or a month, read-only. The classes are the ones the
 * course map reads (the learner's own, active or paused, by row-level security), with the classes that learn on
 * learn.algonova.id too: they have no lessons here, but they still meet. Their meetings and rooms are read exactly as
 * the family calendar reads them, so a learner sees nothing a member of the class could not already read, except the
 * staff's free-text cancel reason, which is not read here at all (it may concern one family). The calendar shows class
 * names only, never the learner's name (data rule 27).
 */
export function StudentSchedule() {
  const auth = useAuth(); const t = useStudentCopy();
  const classes = useQuery({ queryKey: ['student-schedule-classes', auth.session?.user.id], enabled: !!auth.profile, queryFn: async () => scheduleClasses(await getSupabaseClient()) });
  if (classes.isPending) return <DataState loading/>;
  if (classes.isError) return <DataState error retry={() => void classes.refetch()}/>;
  const names = new Map(classes.data.map(item => [item.id, item.name])); const branches = new Map(classes.data.map(item => [item.id, 'branch' in item ? item.branch : undefined]));
  // The wrapper takes the family page's control styles, which the calendar's own rules are written against.
  return <div className="family-page student-schedule">
    <header className="sched-heading"><h1><CalendarDays size={24} aria-hidden="true"/> {t.schedule.title}</h1><p>{t.schedule.intro}</p></header>
    <FamilyCalendar classIds={classes.data.map(item => item.id)} className={id => names.get(id) ?? t.className} classBranch={id => branches.get(id)} copy={t.schedule} defaultView="week" scope="student-schedule" showReason={false}/>
  </div>;
}
