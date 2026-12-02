import { describe, expect, it } from 'vitest';
import type { OperationalCourse } from '../operationalCourses';
import { courseAttention, courseUsage, pricedUnlinkedCourses } from './courseAttention';

const course = (id: string, extra: Partial<OperationalCourse> = {}) => ({ id, org_id: 'o', name: id, kind: 'custom', status: 'active', restrict_teachers: false, revision: 1, ...extra }) as OperationalCourse;
const rate = { id: 'r1', pay_kind: 'IL', course_level: '', valid_from: '2026-01-01', confirmed_at: '2026-01-01T00:00:00Z', amount: 500, per_minutes: 60 };
const attention = (courses: OperationalCourse[], links: unknown[], day = '2026-10-25', classLinks: unknown[] = [], classCourses: unknown[] = [], lessons: unknown[] = []) =>
  courseAttention(courses, links as never, [rate], day, courseUsage(courses, classLinks as never, classCourses as never, lessons as never, []), classLinks as never, classCourses as never, id => `Lessons ${id}`);

describe('courseAttention', () => {
  it('flags restricted courses without teachers, never pay on a course no class uses', () => {
    const courses = [
      course('open'),
      course('locked', { restrict_teachers: true }),
      course('linked', { restrict_teachers: true }),
      course('unpaid', { default_pay_kind: 'CUD', default_course_levels: [] }),
      course('paid', { default_pay_kind: 'IL', default_course_levels: [] }),
      course('unmapped', { default_pay_kind: null, default_course_levels: [] }),
      course('old', { status: 'archived', restrict_teachers: true }),
    ];
    const found = attention(courses, [{ course_id: 'linked', teacher_id: 't' }]);
    expect(found.map(item => [item.key, item.problems])).toEqual([['locked', ['teachers']]]);
  });
  it('finds only active confirmed-priced courses with an explicitly empty lesson link, without requiring class usage', () => {
    const priced = { default_pay_kind: 'IL' };
    const courses = [
      course('unlinked', { ...priced, lesson_course_id: null }),
      course('unlinked-locked', { ...priced, lesson_course_id: null, restrict_teachers: true }),
      course('linked', { ...priced, lesson_course_id: 'lesson-a' }),
      course('unpriced', { default_pay_kind: 'CUD', lesson_course_id: null }),
      course('archived', { ...priced, status: 'archived', lesson_course_id: null }),
      course('old-backend', priced),
    ];
    expect(pricedUnlinkedCourses(courses, [rate], '2026-10-25').map(c => c.id)).toEqual(['unlinked', 'unlinked-locked']);
    expect(pricedUnlinkedCourses(courses, [rate], '2025-12-31')).toEqual([]);
  });
  it('treats a rate that starts later as missing', () => {
    const paid = course('paid', { default_pay_kind: 'IL', default_course_levels: [] });
    expect(attention([paid], [], '2025-12-31', [{ class_id: 'c1', course_id: 'paid' }], [{ class_id: 'c1', course_id: 'luau' }], [{ id: 'l1', course_id: 'luau' }])
      .map(item => item.problems)).toEqual([['pay']]);
  });
  it('flags classes outside the catalog, missing pay type or rate on courses in use and courses whose classes reach no lessons', () => {
    const courses = [course('used', { default_pay_kind: null, default_course_levels: [] }), course('empty', { default_pay_kind: 'IL', default_course_levels: [] }),
      course('ready', { default_pay_kind: 'IL', default_course_levels: [] }), course('cud', { default_pay_kind: 'CUD', default_course_levels: [] })];
    const classLinks = [{ class_id: 'c1', course_id: 'used' }, { class_id: 'c2', course_id: 'empty' }, { class_id: 'c3', course_id: 'ready' }, { class_id: 'c6', course_id: 'cud' }];
    const classCourses = [{ class_id: 'c1', course_id: 'luau' }, { class_id: 'c3', course_id: 'luau' }, { class_id: 'c4', course_id: 'luau' }, { class_id: 'c5', course_id: 'luau' }, { class_id: 'c6', course_id: 'luau' }];
    const found = attention(courses, [], '2026-10-25', classLinks, classCourses, [{ id: 'l1', course_id: 'luau' }]);
    expect(found.map(item => [item.key, item.name, item.problems, item.classIds])).toEqual([
      ['catalog:luau', 'Lessons luau', ['catalog'], ['c4', 'c5']], ['used', 'used', ['payType'], ['c1']], ['empty', 'empty', ['lessons'], ['c2']], ['cud', 'cud', ['pay'], ['c6']]]);
  });
});

describe('courseUsage', () => {
  it('counts distinct reachable lessons and future meetings whose pay differs from the default', () => {
    const courses = [course('a', { default_pay_kind: 'regular', default_course_levels: ['game-design', 'python-start'] }), course('b', { default_pay_kind: null, default_course_levels: [] })];
    const usage = courseUsage(courses, [{ class_id: 'c1', course_id: 'a' }, { class_id: 'c2', course_id: 'b' }],
      [{ class_id: 'c1', course_id: 'luau' }, { class_id: 'c1', course_id: 'robot' }, { class_id: 'c2', course_id: 'luau' }],
      [{ id: 'l1', course_id: 'luau' }, { id: 'l2', course_id: 'luau' }, { id: 'l3', course_id: 'robot' }, { id: 'l4', course_id: 'other' }],
      [{ class_id: 'c1', pay_kind: 'regular', course_levels: ['python-start', 'game-design'] }, { class_id: 'c1', pay_kind: 'regular', course_levels: ['python-start'] },
        { class_id: 'c1', pay_kind: 'CUD', course_levels: [] }, { class_id: 'c2', pay_kind: 'IL', course_levels: [] }]);
    expect(usage.get('a')).toEqual({ classIds: ['c1'], lessons: 3, payDiffers: 2 });
    // No default pay: every booking chose its own, so nothing "differs".
    expect(usage.get('b')).toEqual({ classIds: ['c2'], lessons: 2, payDiffers: 0 });
  });
});
