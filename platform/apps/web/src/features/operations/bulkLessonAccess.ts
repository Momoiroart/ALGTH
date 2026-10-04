import type { OpsData, Row } from './useOps';

export type AccessState = 'hidden' | 'locked' | 'open';
export type BulkTarget = 'hidden' | 'open';
export type AccessSnapshot = { lessonId: string; state: AccessState; openAt: string | null };
export type LessonSelection = ReadonlyMap<string, AccessSnapshot>;
export type AccessCourse = { courseId: string; versionId: string; version: string; title: Row; lessons: Row[] };

/** Match the single-lesson path and pupil map: all lessons of the linked course.
 * versionId pins the class-course assignment for the RPC, not lesson.content_version. */
export function accessCourses(data: OpsData, classId: string): AccessCourse[] {
  const row = data.classes.find(c => c.id === classId);
  if (!row || row.learning_platform === 'algonova' || row.declined_at) return [];
  return data.class_courses.filter(c => c.class_id === classId && c.org_id === row.org_id).flatMap(link => {
    const course = data.courses.find(c => c.id === link.course_id && c.org_id === row.org_id);
    const version = data.course_versions.find(v => v.id === link.version_id && v.course_id === link.course_id && v.org_id === row.org_id);
    if (!course || !version) return [];
    const lessons = data.lessons.filter(l => l.course_id === link.course_id && l.org_id === row.org_id)
      .slice().sort((a, b) => {
        const moduleOrder = (l: Row) => data.modules.find(m => m.id === l.module_id)?.sort_order ?? 0;
        return moduleOrder(a) - moduleOrder(b) || a.sort_order - b.sort_order || String(a.id).localeCompare(String(b.id));
      });
    return [{ courseId: course.id, versionId: version.id, version: version.version, title: course.title, lessons }];
  });
}

export function accessSnapshot(rows: readonly Row[], classId: string, lessonId: string): AccessSnapshot {
  const row = rows.find(r => r.class_id === classId && r.lesson_id === lessonId);
  // Keep PostgREST's exact microseconds for compare-and-set. Date is display-only.
  return { lessonId, state: row?.state ?? 'locked', openAt: row?.open_at ?? null };
}

/** Keep the predecessor the user selected; do not silently adopt later server changes. */
export function selectLessons(selection: LessonSelection, lessons: readonly Row[], ids: readonly string[], checked: boolean,
  access: readonly Row[], classId: string): Map<string, AccessSnapshot> {
  const allowed = new Set(lessons.map(l => l.id));
  const next = new Map([...selection].filter(([id]) => allowed.has(id)));
  for (const id of ids) {
    if (!allowed.has(id)) continue;
    if (!checked) next.delete(id);
    else if (!next.has(id)) next.set(id, accessSnapshot(access, classId, id));
  }
  return next;
}

export function selectionChanged(selection: LessonSelection, lessons: readonly Row[], access: readonly Row[], classId: string): boolean {
  return changedSelectionIds(selection, lessons, access, classId).length > 0;
}

export function changedSelectionIds(selection: LessonSelection, lessons: readonly Row[], access: readonly Row[], classId: string): string[] {
  const allowed = new Set(lessons.map(l => l.id));
  return [...selection].filter(([id, before]) => {
    const current = accessSnapshot(access, classId, id);
    return !allowed.has(id) || current.state !== before.state || current.openAt !== before.openAt;
  }).map(([id]) => id);
}

/** Only call after the user reviews the refreshed values and explicitly accepts them. */
export function acceptLatestSelection(selection: LessonSelection, lessons: readonly Row[], access: readonly Row[], classId: string) {
  return selectLessons(new Map(), lessons, [...selection.keys()], true, access, classId);
}

export function selectedScheduledCount(selection: LessonSelection): number {
  return [...selection.values()].filter(s => s.openAt !== null).length;
}
