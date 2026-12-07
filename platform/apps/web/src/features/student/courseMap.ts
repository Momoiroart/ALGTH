import { useQuery } from '@tanstack/react-query';
import type { SupabaseClient } from '@supabase/supabase-js';
import { getSupabaseClient } from '../../lib/backend-client';
import { useAuth } from '../auth/AuthProvider';
import { buildLessons, courseMapKey, splitClasses, type ClassRow, type CourseMap, type MapRow, type ProgressRow } from './courseMapModel';

export { backLink, countLessons, courseMapKey, finishNext, finishScope, finishStep, finishedLessons, freshMap, learnsElsewhere, lessonLink, mapLink, nextLesson, restrictedClass, upcomingPath, withClass, type CourseMap, type FinishNext, type LessonState, type MapLesson } from './courseMapModel';

type Client = Pick<SupabaseClient, 'from'>;
/** The student's classes, active or paused (a paused class keeps its lessons), split by where they learn: `here` feeds
 * the course map; `elsewhere` (learn.algonova.id, no courses in this app) only lets the page say where the lessons are
 * when no class learns here. RLS limits rows to the student's own. A backend without migration 20260930010000 has no
 * learning_platform or branch column (42703) and no class that learns elsewhere, so the map then asks without that column
 * instead of failing to load. */
export async function courseMapClasses(client: Client) {
  const statuses = ['active', 'paused'];
  const first = await client.from('classes').select('id,name,learning_platform,branch').in('status', statuses);
  const result = first.error?.code === '42703' ? await client.from('classes').select('id,name').in('status', statuses) : first;
  if (result.error) return { error: result.error, here: [], elsewhere: [] };
  return { error: null, ...splitClasses(result.data as ClassRow[]) };
}
/** The student's lesson progress for the map. A backend without migration 20261005140000 has no clean_retry_at column
 * (42703) and so no clean retry: the map then asks without it (isMastered reads the missing mark as none) instead of
 * failing to load every course map before that migration is installed (Relief's review of the clean retry, P2). */
export async function courseMapProgress(client: Client, studentId: string) {
  const first = await client.from('lesson_progress').select('lesson_id,status,answer_revealed,clean_retry_at').eq('student_id', studentId);
  return first.error?.code === '42703' ? await client.from('lesson_progress').select('lesson_id,status,answer_revealed').eq('student_id', studentId) : first;
}

/** enabled false holds the query until a page needs it (the lesson page asks only once a lesson is finished). */
export function useCourseMap({ enabled = true }: { enabled?: boolean } = {}) {
  const auth = useAuth();
  return useQuery({ queryKey: courseMapKey(auth.session?.user.id), enabled: !!auth.profile && enabled,
    queryFn: async (): Promise<CourseMap> => {
      const client = await getSupabaseClient();
      const [map, courses, modules, classes, classCourses, progress] = await Promise.all([
        client.rpc('get_my_course_map'),
        client.from('courses').select('id,slug,title').eq('published', true),
        client.from('modules').select('id,course_id,title,sort_order'),
        courseMapClasses(client),
        client.from('class_courses').select('class_id,course_id'),
        courseMapProgress(client, auth.session!.user.id),
      ]);
      if (map.error || courses.error || modules.error || classes.error || classCourses.error || progress.error) throw new Error('load');
      const rows = map.data as MapRow[]; const done = progress.data as ProgressRow[];
      const moduleOrder = new Map(modules.data.map(module => [module.id, module.sort_order]));
      const lessons = buildLessons(rows, done, moduleOrder);
      const usedModules = new Set(lessons.map(lesson => lesson.moduleId));
      return {
        classes: classes.here.map(item => ({ id: item.id, name: item.name, courseIds: classCourses.data.filter(link => link.class_id === item.id).map(link => link.course_id) })),
        elsewhere: classes.elsewhere,
        courses: courses.data.filter(course => lessons.some(lesson => lesson.courseId === course.id)).map(course => course.slug === 'hkico-papers' ? { ...course, title: { en: "The Scholar's Road", th: 'เส้นทางสอบหลวง' } } : course),
        modules: modules.data.filter(module => usedModules.has(module.id)).map(module => ({ id: module.id, courseId: module.course_id, title: module.title, sortOrder: module.sort_order })).sort((a, b) => a.sortOrder - b.sortOrder),
        lessons,
        byClass: new Map(classes.here.map(item => [item.id, buildLessons(rows, done, moduleOrder, item.id)])),
      };
    },
  });
}
