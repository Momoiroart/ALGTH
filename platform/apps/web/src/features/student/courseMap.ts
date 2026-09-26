import { useQuery } from '@tanstack/react-query';
import { getSupabaseClient } from '../../lib/backend-client';
import { useAuth } from '../auth/AuthProvider';

type Text = Record<string, string>;
export type LessonState = 'mastered' | 'completed' | 'current' | 'ready' | 'locked';
export type MapLesson = { id: string; slug: string; title: Text; courseId: string; moduleId: string; sortOrder: number; state: LessonState };
export type MapModule = { id: string; courseId: string; title: Text; sortOrder: number };
export type CourseMap = {
  classes: { id: string; name: string; courseIds: string[] }[];
  courses: { id: string; slug: string; title: Text }[];
  modules: MapModule[];
  lessons: MapLesson[];
};
type MapRow = { id: string; slug: string; title: Text; course_id: string; module_id: string; sort_order: number; access_state: 'open' | 'locked' };
type ProgressRow = { lesson_id: string; status: 'started' | 'completed'; answer_revealed: boolean };

/** Only the server's safe map decides what exists: locked lessons arrive as titles, never content. */
export function lessonState(access: 'open' | 'locked', progress?: ProgressRow): LessonState {
  if (progress?.status === 'completed') return progress.answer_revealed ? 'completed' : 'mastered';
  if (access === 'locked') return 'locked';
  return progress ? 'current' : 'ready';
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
        client.from('classes').select('id,name').eq('status', 'active'),
        client.from('class_courses').select('class_id,course_id'),
        client.from('lesson_progress').select('lesson_id,status,answer_revealed').eq('student_id', auth.session!.user.id),
      ]);
      if (map.error || courses.error || modules.error || classes.error || classCourses.error || progress.error) throw new Error('load');
      const done = new Map((progress.data as ProgressRow[]).map(row => [row.lesson_id, row]));
      const lessons = (map.data as MapRow[]).map(row => ({ id: row.id, slug: row.slug, title: row.title, courseId: row.course_id, moduleId: row.module_id, sortOrder: row.sort_order, state: lessonState(row.access_state, done.get(row.id)) }));
      const usedModules = new Set(lessons.map(lesson => lesson.moduleId));
      const moduleOrder = new Map(modules.data.map(module => [module.id, module.sort_order]));
      // The map is ordered per course; show units in order, then lessons within each unit.
      lessons.sort((a, b) => a.courseId.localeCompare(b.courseId) || (moduleOrder.get(a.moduleId) ?? 0) - (moduleOrder.get(b.moduleId) ?? 0) || a.sortOrder - b.sortOrder);
      return {
        classes: classes.data.map(item => ({ id: item.id, name: item.name, courseIds: classCourses.data.filter(link => link.class_id === item.id).map(link => link.course_id) })),
        courses: courses.data.filter(course => lessons.some(lesson => lesson.courseId === course.id)),
        modules: modules.data.filter(module => usedModules.has(module.id)).map(module => ({ id: module.id, courseId: module.course_id, title: module.title, sortOrder: module.sort_order })).sort((a, b) => a.sortOrder - b.sortOrder),
        lessons,
      };
    },
  });
}

/** The lesson "Keep building" opens: carry on a started lesson first, else the next one to start. */
export function nextLesson(lessons: MapLesson[]) {
  return lessons.find(lesson => lesson.state === 'current') ?? lessons.find(lesson => lesson.state === 'ready');
}

export function countLessons(lessons: MapLesson[]) {
  return {
    total: lessons.length,
    learning: lessons.filter(lesson => lesson.state === 'current').length,
    completed: lessons.filter(lesson => lesson.state === 'mastered' || lesson.state === 'completed').length,
    locked: lessons.filter(lesson => lesson.state === 'locked').length,
  };
}
