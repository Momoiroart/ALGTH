import { describe, expect, it } from 'vitest';
import type { OperationalCourse } from '../operationalCourses';
import { courseAttention } from './courseAttention';

const course = (id: string, extra: Partial<OperationalCourse> = {}) => ({ id, org_id: 'o', name: id, kind: 'custom', status: 'active', restrict_teachers: false, revision: 1, ...extra }) as OperationalCourse;
const rate = { id: 'r1', pay_kind: 'IL', course_level: '', valid_from: '2026-01-01', confirmed_at: '2026-01-01T00:00:00Z', amount: 500, per_minutes: 60 };

describe('courseAttention', () => {
  it('flags restricted courses without teachers and mapped pay without a confirmed rate', () => {
    const courses = [
      course('open'),
      course('locked', { restrict_teachers: true }),
      course('linked', { restrict_teachers: true }),
      course('unpaid', { default_pay_kind: 'CUD', default_course_levels: [] }),
      course('paid', { default_pay_kind: 'IL', default_course_levels: [] }),
      course('unmapped', { default_pay_kind: null, default_course_levels: [] }),
      course('old', { status: 'archived', restrict_teachers: true }),
    ];
    const found = courseAttention(courses, [{ course_id: 'linked', teacher_id: 't' }], [rate], '2026-10-25');
    expect(found.map(item => [item.course.id, item.problems])).toEqual([['locked', ['teachers']], ['unpaid', ['pay']]]);
  });
  it('treats a rate that starts later as missing', () => {
    expect(courseAttention([course('paid', { default_pay_kind: 'IL', default_course_levels: [] })], [], [rate], '2025-12-31')).toHaveLength(1);
  });
});
