import { describe, expect, it } from 'vitest';
import { accessCourses, accessSnapshot, selectLessons, selectionChanged, selectedScheduledCount } from './bulkLessonAccess';
import type { OpsData } from './useOps';

const data = {
  classes: [{ id: 'class1', org_id: 'school1', learning_platform: 'ours' }],
  class_courses: [{ class_id: 'class1', org_id: 'school1', course_id: 'course1', version_id: 'v2' },
    { class_id: 'other', org_id: 'school1', course_id: 'course2', version_id: 'v2' }],
  courses: [{ id: 'course1', org_id: 'school1', title: { en: 'Synthetic course' } }],
  course_versions: [{ id: 'v2', org_id: 'school1', course_id: 'course1', version: 'second' }],
  modules: [{ id: 'module1', sort_order: 1 }],
  lessons: [{ id: 'a', org_id: 'school1', course_id: 'course1', content_version: 'second', module_id: 'module1', sort_order: 1 },
    { id: 'old', org_id: 'school1', course_id: 'course1', content_version: 'first', sort_order: 0 },
    { id: 'foreign', org_id: 'school2', course_id: 'course1', content_version: 'second', sort_order: 0 },
    { id: 'b', org_id: 'school1', course_id: 'course1', content_version: 'second', module_id: 'module1', sort_order: 2 }],
} as unknown as OpsData;
const lessons = accessCourses(data, 'class1')[0].lessons;
const access = [{ class_id: 'class1', lesson_id: 'a', state: 'locked', open_at: '2026-10-06T10:00:00+07:00' }];

describe('bulk access selection boundaries', () => {
  it('includes all same-course lessons pupils can see, while pinning the class link version and school', () => {
    expect(accessCourses(data, 'class1').map(c => [c.courseId, c.versionId, c.lessons.map(l => l.id)])).toEqual([['course1', 'v2', ['old', 'a', 'b']]]);
    expect(accessCourses({ ...data, lessons: [...data.lessons, { ...data.lessons[0], id: 'other-course', course_id: 'course2' }] }, 'class1')[0].lessons.map(l => l.id)).not.toContain('other-course');
    expect(accessCourses(data, 'missing')).toEqual([]);
    expect(accessCourses({ ...data, class_courses: [{ ...data.class_courses[0], version_id: 'missing' }] }, 'class1')).toEqual([]);
    expect(accessCourses({ ...data, classes: [{ ...data.classes[0], learning_platform: 'algonova' }] }, 'class1')).toEqual([]);
    expect(accessCourses({ ...data, classes: [{ ...data.classes[0], declined_at: '2026-10-05' }] }, 'class1')).toEqual([]);
  });
  it('module/all selection cannot inject a lesson outside the explicit course; absent matches locked', () => {
    const picked = selectLessons(new Map(), lessons, ['a', 'b', 'old', 'foreign', 'a'], true, access, 'class1');
    expect([...picked.keys()]).toEqual(['a', 'b', 'old']);
    expect(picked.get('b')).toEqual({ lessonId: 'b', state: 'locked', openAt: null });
    expect(picked.get('a')).toEqual({ lessonId: 'a', state: 'locked', openAt: '2026-10-06T10:00:00+07:00' });
    expect(selectedScheduledCount(picked)).toBe(1);
    expect(selectLessons(picked, lessons, ['a'], false, access, 'class1').has('a')).toBe(false);
    expect(picked.size).toBe(3);
  });
  it('keeps the displayed predecessor across reselect and rejects state/timer/removal drift', () => {
    const picked = selectLessons(new Map(), lessons, ['a', 'b'], true, access, 'class1');
    const changed = [{ ...access[0], state: 'hidden' }];
    expect(selectLessons(picked, lessons, ['a'], true, changed, 'class1').get('a')?.state).toBe('locked');
    expect(selectionChanged(picked, lessons, changed, 'class1')).toBe(true);
    expect(selectionChanged(picked, lessons, [{ ...access[0], open_at: null }], 'class1')).toBe(true);
    expect(selectionChanged(picked, lessons.filter(l => l.id !== 'a'), access, 'class1')).toBe(true);
    expect(selectionChanged(picked, lessons, [...access, { class_id: 'class1', lesson_id: 'b', state: 'locked', open_at: null }], 'class1')).toBe(false);
  });
  it('preserves raw timestamps without dropping microseconds; unrelated class changes have no effect', () => {
    const picked = selectLessons(new Map(), lessons, ['a'], true, access, 'class1');
    expect(selectionChanged(picked, lessons, [access[0],
      { class_id: 'other', lesson_id: 'a', state: 'hidden', open_at: null }], 'class1')).toBe(false);
    expect(accessSnapshot(access, 'other', 'a').state).toBe('locked');
    const precise = '2026-10-06T03:00:00.123456+00:00';
    expect(accessSnapshot([{ ...access[0], open_at: precise }], 'class1', 'a').openAt).toBe(precise);
    expect(selectionChanged(picked, lessons, [{ ...access[0], open_at: precise }], 'class1')).toBe(true);
  });
});
