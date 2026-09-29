import { useQuery } from '@tanstack/react-query';
import type { SupabaseClient } from '@supabase/supabase-js';
import { getSupabaseClient } from '../../lib/backend-client';
import { useAuth } from '../auth/AuthProvider';
import { buildLessons, type CourseMap, type MapRow, type ProgressRow } from './courseMapModel';

export { countLessons, finishedLessons, nextLesson, upcomingPath, type CourseMap, type LessonState, type MapLesson } from './courseMapModel';

type Client = Pick<SupabaseClient, 'from'>;
/** The student's classes on the course map: only classes that learn here (never those on learn.algonova.id, which
 * have no courses in this app), active or paused (a paused class keeps its lessons). RLS limits rows to the student's own.
 * A backend without migration 20260930010000 has no learning_platform column (42703) and no class that learns
 * elsewhere, so the map then asks without that filter instead of failing to load. */
export async function courseMapClasses(client: Client) {
  const statuses = ['active', 'paused'];
  const result = await client.from('classes').select('id,name').eq('learning_platform', 'ours').in('status', statuses);
  if (result.error?.code !== '42703') return result;
  return await client.from('classes').select('id,name').in('status', statuses);
}

export function useCourseMap() {
  const auth = useAuth();
  return useQuery({ queryKey: ['student-lessons', auth.session?.user.id], enabled: !!auth.profile,
    queryFn: async (): Promise<CourseMap> => {
      const client = await getSupabaseClient();
      const [map, courses, modules, classes, classCourses, progress] = await Promise.all([
        client.rpc('get_my_course_map'),
        client.from('courses').select('id,slug,title').eq('published', true),
        client.from('modules').select('id,course_id,title,sort_order'),
        courseMapClasses(client),
        client.from('class_courses').select('class_id,course_id'),
        client.from('lesson_progress').select('lesson_id,status,answer_revealed').eq('student_id', auth.session!.user.id),
      ]);
      if (map.error || courses.error || modules.error || classes.error || classCourses.error || progress.error) throw new Error('load');
      const rows = map.data as MapRow[]; const done = progress.data as ProgressRow[];
      const moduleOrder = new Map(modules.data.map(module => [module.id, module.sort_order]));
      const lessons = buildLessons(rows, done, moduleOrder);
      const usedModules = new Set(lessons.map(lesson => lesson.moduleId));
      return {
        classes: classes.data.map(item => ({ id: item.id, name: item.name, courseIds: classCourses.data.filter(link => link.class_id === item.id).map(link => link.course_id) })),
        courses: courses.data.filter(course => lessons.some(lesson => lesson.courseId === course.id)),
        modules: modules.data.filter(module => usedModules.has(module.id)).map(module => ({ id: module.id, courseId: module.course_id, title: module.title, sortOrder: module.sort_order })).sort((a, b) => a.sortOrder - b.sortOrder),
        lessons,
        byClass: new Map(classes.data.map(item => [item.id, buildLessons(rows, done, moduleOrder, item.id)])),
      };
    },
  });
}
