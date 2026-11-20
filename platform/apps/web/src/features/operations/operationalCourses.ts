import type { getSupabaseClient } from '../../lib/backend-client';
import { readAllRows, uuidKeys } from './pagedRead';
import type { Row } from './useOps';

export type CourseKind = 'algonova' | 'local' | 'custom';
export interface OperationalCourse extends Record<string, unknown> {
  id: string; org_id: string; name: string; kind: CourseKind; status: 'active' | 'archived';
  restrict_teachers: boolean; revision: number;
  /** The published lesson course (public.courses.id) this sold course teaches (20261120090000); absent on older backends,
   *  null on catalog rows made before it. The class setup wizard (P4·C) offers this lesson course, not the sold name. */
  lesson_course_id?: string | null;
}
export interface OperationalLabels {
  // null = this older backend has no catalog migration. Other failures throw.
  operational_courses?: OperationalCourse[] | null;
  class_operational_courses?: Row[];
}
type Client = Awaited<ReturnType<typeof getSupabaseClient>>;
export async function loadOperationalLabels(client: Client): Promise<OperationalLabels> {
    const results = await Promise.allSettled([
      readAllRows<OperationalCourse>(() => client.from('operational_courses').select('*'), uuidKeys('id')),
      readAllRows<Row>(() => client.from('class_operational_courses').select('*'), uuidKeys('org_id', 'class_id')),
    ]);
    // Missing-migration compatibility must never swallow a simultaneous denied
    // or interrupted read from the other table.
    let missing = false;
    for (const result of results) if (result.status === 'rejected') {
      const code = (result.reason as { cause?: { code?: string } })?.cause?.code;
      if (code === '42P01' || code === 'PGRST205') missing = true;
      else throw result.reason;
    }
    if (missing) return { operational_courses: null, class_operational_courses: [] };
    const [courses, links] = results;
    return { operational_courses: courses.status === 'fulfilled' ? courses.value : [], class_operational_courses: links.status === 'fulfilled' ? links.value : [] };
}
export const operationalCourseFor = (data: OperationalLabels, classId: string) => {
  const id = data.class_operational_courses?.find(link => link.class_id === classId)?.course_id;
  return data.operational_courses?.find(course => course.id === id);
};
export function courseNameFor(data: OperationalLabels & { courses: Row[]; class_courses: Row[] }, classId: string, locale: 'en' | 'th') {
  const course = operationalCourseFor(data, classId);
  return course?.name ?? data.class_courses.filter(link => link.class_id === classId)
    .map(link => data.courses.find(row => row.id === link.course_id))
    .filter(Boolean).map(row => row!.title?.[locale] ?? row!.title?.en ?? row!.slug).join(' · ');
}
/** Namespaced operational ids keep existing published-course filters intact. */
export function calendarCourseCatalog(data: OperationalLabels & { courses: Row[]; class_courses: Row[] }): { courses: Row[]; links: Row[] } {
  const courses = [...data.courses, ...(data.operational_courses ?? []).map(c => ({ ...c, id: `ops:${c.id}`, title: { en: c.name, th: c.name } }))];
  const links = [...data.class_courses, ...(data.class_operational_courses ?? []).map(c => ({ ...c, course_id: `ops:${c.course_id}` }))];
  return { courses, links };
}
// Owner-supplied names only. Suggestions create nothing until the admin saves;
// category, eligibility and (in W2) confirmed rates must be chosen explicitly.
export const COURSE_NAME_SUGGESTIONS = ['Visual Programming, IECC', 'Game Design Roblox, IECC', 'Python Start Year1-2',
  'Python Pro Year1-2', 'Coding Knight', 'Digital Literacy', 'CUD after school (CK, Mars)', 'Frontend', 'Unity',
  'HKICO-Group', 'POSN com', 'Swift', 'AIThaiGen', 'Mobile App'];
export interface CourseDraft { id: string; revision: number; name: string; kind: CourseKind; status: 'active' | 'archived'; restricted: boolean; teachers: string[] }
export const courseDraft = (course: OperationalCourse | undefined, links: Row[], id: string): CourseDraft => ({
  id: course?.id ?? id, revision: course?.revision ?? 0, name: course?.name ?? '', kind: course?.kind ?? 'custom',
  status: course?.status ?? 'active', restricted: course?.restrict_teachers ?? false,
  teachers: links.filter(link => link.course_id === course?.id).map(link => link.teacher_id),
});
export function courseDraftError(draft: CourseDraft): 'name' | 'teachers' | null {
  if (!draft.name.trim() || [...draft.name.trim()].length > 120 || /[\x00-\x1f\x7f-\x9f]/.test(draft.name)) return 'name';
  if (draft.restricted && (!draft.teachers.length || draft.teachers.length > 200)) return 'teachers';
  return null;
}
export const courseSaveArgs = (draft: CourseDraft) => ({ p_id: draft.id, p_revision: draft.revision, p_name: draft.name.trim(),
  p_kind: draft.kind, p_status: draft.status, p_restrict: draft.restricted, p_teachers: draft.restricted ? [...new Set(draft.teachers)].sort() : [] });
