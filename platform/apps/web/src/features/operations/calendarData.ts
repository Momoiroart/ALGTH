import { useQuery } from '@tanstack/react-query';
import { getSupabaseClient } from '../../lib/backend-client';
import { useAuth } from '../auth/AuthProvider';
import { readAllRows } from './pagedRead';
import { bangkokMonthBounds } from './calendarModel';
import type { OpsData, Row } from './useOps';

export function calendarMonthRange(month: string) {
  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(month)) throw new Error('Invalid calendar month');
  const bounds = bangkokMonthBounds(month);
  return { from: bounds.start, to: bounds.end };
}

/** Calendar reads omit learner data, payroll and history outside the visible month. */
export function useCalendarData(month: string) {
  const auth = useAuth();
  return useQuery({
    queryKey: ['calendar', auth.session?.user.id, auth.profile?.org_id, month], enabled: !!auth.profile,
    queryFn: async () => {
      const client = await getSupabaseClient();
      const range = calendarMonthRange(month);
      const data: OpsData = { classes: [], profiles: [], user_roles: [], class_members: [], student_profiles: [], courses: [], course_versions: [], lessons: [], modules: [], class_courses: [], class_lesson_access: [], lesson_progress: [], rooms: [], sessions: [], teaching_logs: [], attendance: [], pay_rates: [], payouts: [], audit_log: [] };
      const tables = ['classes','user_roles','courses','class_courses','rooms'] as const;
      await Promise.all(tables.map(async table => {
        data[table] = await readAllRows<Row>((from,to) => {
          let query = client.from(table).select('*');
          if (table === 'user_roles') query = query.eq('role', 'teacher');
          for (const key of table==='user_roles'?['user_id','role']:table==='class_courses'?['class_id','course_id']:['id']) query=query.order(key);
          return query.range(from,to);
        });
      }));
      data.sessions = await readAllRows<Row>((from,to) => client.rpc('get_calendar_sessions',{p_from:range.from,p_to:range.to}).order('starts_at').order('id').range(from,to));
      // Only teacher metadata is needed here. Do not download learner profiles.
      const teacherIds = [...new Set([...data.user_roles.map(row => row.user_id), ...data.sessions.map(row => row.teacher_id)])];
      for (let offset = 0; offset < teacherIds.length; offset += 100) {
        const ids = teacherIds.slice(offset, offset + 100);
        data.profiles.push(...await readAllRows<Row>((from, to) => client.from('profiles').select('id,display_name,status').in('id', ids).order('id').range(from, to)));
      }
      if (auth.roles.includes('teacher')) {
        const context = await client.rpc('get_teaching_calendar_context',{p_from:range.from,p_to:range.to});
        if (context.error) throw new Error('Calendar context unavailable');
        const existing = new Set(data.classes.map(row=>row.id));
        for (const row of context.data?.classes ?? []) if (!existing.has(row.id)) { data.classes.push(row); existing.add(row.id); }
      }
      return data;
    },
  });
}
