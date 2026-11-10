import { presentClassTeacher } from './classTeacherAccess';
import { useQuery } from '@tanstack/react-query';
import { useMemo } from 'react';
import { getSupabaseClient } from '../../lib/backend-client';
import { useAuth } from '../auth/AuthProvider';
import { readAllRows, uuidKeys, type CursorColumn } from './pagedRead';
import { bangkokMonthBounds, isValidCalendarMonth } from './calendarModel';
import { readOpsSettings, type OpsData, type Row } from './useOps';
import { loadOperationalLabels } from './operationalCourses';
import { calendarWeek } from './weekCalendarModel';
import { useLocation } from 'react-router';
import { areaOf } from './areaPairs';
import { needsTeachingScope, rolesForArea, teachingScope } from './teachingScope';

export function calendarMonthRange(month: string) {
  if (!isValidCalendarMonth(month)) throw new Error('Invalid calendar month');
  const bounds = bangkokMonthBounds(month);
  return { from: bounds.start, to: bounds.end };
}

/**
 * The calendar's metadata: classes, teacher roles, courses, rooms and the teachers' names. Admins also read the school's
 * switches, for the cutover line (Claude 30 Sep 05:07 P3; a failed read is null and sets no minimum). A plain function,
 * so a test can check the reads.
 */
export async function loadCalendarMetadata(client: Awaited<ReturnType<typeof getSupabaseClient>>, roles: readonly string[]): Promise<OpsData> {
  const [base, labels] = await Promise.allSettled([loadCalendarBase(client, roles), loadOperationalLabels(client)]);
  if (base.status === 'rejected') throw base.reason;
  if (labels.status === 'rejected') throw labels.reason;
  return { ...base.value, ...labels.value };
}

async function loadCalendarBase(client: Awaited<ReturnType<typeof getSupabaseClient>>, roles: readonly string[]): Promise<OpsData> {
  const data: OpsData = { classes: [], profiles: [], user_roles: [], class_members: [], student_profiles: [], courses: [], course_versions: [], lessons: [], modules: [], class_courses: [], class_lesson_access: [], lesson_progress: [], rooms: [], sessions: [], teaching_logs: [], attendance: [], pay_rates: [], payouts: [], audit_log: [] };
  const tables = ['classes','user_roles','courses','class_courses','rooms'] as const;
  await Promise.all(tables.map(async table => {
    const keys: CursorColumn[] = table === 'user_roles'
      ? [...uuidKeys('user_id'), { column: 'role', kind: 'text' }, ...uuidKeys('org_id')]
      : table === 'class_courses' ? uuidKeys('class_id', 'course_id', 'org_id') : uuidKeys('id');
    data[table] = await readAllRows<Row>(() => {
      let query = client.from(table).select('*');
      if (table === 'user_roles') query = query.eq('role', 'teacher');
      return query;
    }, keys);
  }));
  // Only teacher metadata is needed here. Do not download learner profiles.
  const teacherIds = [...new Set(data.user_roles.map(row => row.user_id))];
  for (let offset = 0; offset < teacherIds.length; offset += 100) {
    const ids = teacherIds.slice(offset, offset + 100);
    data.profiles.push(...await readAllRows<Row>(() => client.from('profiles').select('id,display_name,status').in('id', ids), uuidKeys('id')));
  }
  if (roles.includes('admin')) data.ops_settings = await readOpsSettings(client);
  data.classes = data.classes.map(row => presentClassTeacher(row));
  return data;
}

/** Calendar reads omit learner data, payroll and history outside the visible
 * month or week. One bounded week query includes both months at a boundary. */
export function useCalendarData(month: string, weekDate?: string) {
  const auth = useAuth();
  // Owner 14b: Teaching skips office-only reads, and an admin who teaches sees only their own teaching rows there.
  const area = areaOf(useLocation().pathname);
  const me = auth.session?.user.id;
  const identity = [me, auth.profile?.org_id, area];
  const range = weekDate ? calendarWeek(weekDate) : calendarMonthRange(month);
  const metadata = useQuery({
    queryKey: ['calendar-metadata', ...identity], enabled: !!auth.profile,
    queryFn: async () => loadCalendarMetadata(await getSupabaseClient(), rolesForArea(area, auth.roles)),
  });
  const meetings = useQuery({
    queryKey: ['calendar', ...identity, range.from, range.to], enabled: !!auth.profile,
    queryFn: async () => {
      const client = await getSupabaseClient();
      // Meeting times can move while pages are loading; only the immutable id is a safe cursor.
      const sessions = await readAllRows<Row>(() => client.rpc('get_calendar_sessions',{p_from:range.from,p_to:range.to}), uuidKeys('id'));
      let classes: Row[] = [];
      if (auth.roles.includes('teacher')) {
        const context = await client.rpc('get_teaching_calendar_context',{p_from:range.from,p_to:range.to});
        if (context.error) throw new Error('Calendar context unavailable');
        classes = context.data?.classes ?? [];
      }
      // Preserve names/status for assigned session teachers even if their teacher
      // role was removed later. The IDs come only from this window's RLS result.
      const profiles: Row[] = [];
      const teacherIds = [...new Set(sessions.map(row => row.teacher_id))];
      for (let offset = 0; offset < teacherIds.length; offset += 100) {
        profiles.push(...await readAllRows<Row>(() => client.from('profiles').select('id,display_name,status')
          .in('id', teacherIds.slice(offset, offset + 100)), uuidKeys('id')));
      }
      return { sessions, classes, profiles, coverage: { from: range.from, to: range.to } };
    },
  });
  const data = useMemo(() => {
    if (!metadata.data) return undefined;
    const classes = new Map(metadata.data.classes.map(row => [row.id, row]));
    for (const row of meetings.data?.classes ?? []) if (!classes.has(row.id)) classes.set(row.id, presentClassTeacher(row));
    const profiles = new Map(metadata.data.profiles.map(row => [row.id, row]));
    for (const row of meetings.data?.profiles ?? []) profiles.set(row.id, row);
    const merged = { ...metadata.data, classes: [...classes.values()], profiles: [...profiles.values()], sessions: meetings.isError ? [] : meetings.data?.sessions ?? [] };
    return needsTeachingScope(area, auth.roles) ? teachingScope(merged, me) : merged;
  }, [metadata.data, meetings.data, meetings.isError, area, auth.roles, me]);
  return {
    coverage: range,
    dataCurrent: !!metadata.data && !metadata.isPending && !metadata.isFetching && !metadata.isError
      && !meetings.isPending && !meetings.isFetching && !meetings.isError
      && meetings.data?.coverage?.from === range.from && meetings.data?.coverage?.to === range.to,
    data, isPending: metadata.isPending, isError: metadata.isError,
    monthPending: meetings.isPending, monthError: meetings.isError,
    refetch: () => Promise.all([metadata.refetch(), meetings.refetch()]),
    retryMonth: () => meetings.refetch(),
  };
}
