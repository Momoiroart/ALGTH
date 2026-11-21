import { describe, expect, it } from 'vitest';
import type { OperationalCourse } from '../operationalCourses';
import { lessonCourseChoices } from './lessonCourseChoices';

const sold = (id: string, lesson: string | null, extra: Partial<OperationalCourse> = {}): OperationalCourse => ({
  id, org_id: 'org', name: `Sold ${id}`, kind: 'local', status: 'active', restrict_teachers: false, revision: 1,
  lesson_course_id: lesson, ...extra });
const course = (id: string, slug: string, published = true, title: Record<string, string> = { en: `EN ${slug}`, th: `TH ${slug}` }) =>
  ({ id, slug, published, title });
const lessons = (courseId: string, n: number) => Array.from({ length: n }, (_, i) => ({ id: `${courseId}-${i}`, course_id: courseId }));

describe('wizard step 1: one course = the lesson course', () => {
  const courses = [course('l', 'luau'), course('r', 'robotics'), course('p', 'posn'), course('hb', 'hkico-blockly'),
    course('hp', 'hkico-python'), course('fx', 'posn-python'), course('draft', 'hkico-scratch', false), course('empty', 'other')];
  const all = [...lessons('l', 2), ...lessons('r', 1), ...lessons('p', 3), ...lessons('hb', 4), ...lessons('hp', 12), ...lessons('fx', 5),
    ...lessons('draft', 3)];

  it('lists published lesson courses with lessons, in the Owner\'s order (HKICO, fastx POSN, POSN, Luau, robotics last)', () => {
    expect(lessonCourseChoices(courses, all, [], 'en').map(c => c.slug))
      .toEqual(['hkico-python', 'hkico-blockly', 'posn-python', 'posn', 'luau', 'robotics']);
  });

  it('counts lessons and names the course in the page language, never the slug', () => {
    const [first] = lessonCourseChoices(courses, all, [], 'th');
    expect(first).toMatchObject({ id: 'hp', title: 'TH hkico-python', lessonCount: 12 });
    const onlyEn = lessonCourseChoices([course('x', 'x', true, { en: 'Only English' })], lessons('x', 1), [], 'th');
    expect(onlyEn[0].title).toBe('Only English');
    expect(lessonCourseChoices([course('y', 'y', true, {})], lessons('y', 1), [], 'en')).toEqual([]);
  });

  it('joins each lesson course to its active sold course (pay and teachers); none = not set up yet', () => {
    const choices = lessonCourseChoices(courses, all, [sold('s1', 'hp'), sold('s2', 'p', { status: 'archived' }), sold('s3', null)], 'en');
    expect(choices.find(c => c.id === 'hp')?.sold?.id).toBe('s1');
    expect(choices.find(c => c.id === 'p')?.sold).toBeUndefined();
    expect(choices.find(c => c.id === 'hb')?.sold).toBeUndefined();
  });

  it('two sold courses on one lesson course: a stable pick by name', () => {
    const choices = lessonCourseChoices(courses, all, [sold('b', 'hp', { name: 'B course' }), sold('a', 'hp', { name: 'A course' })], 'en');
    expect(choices.find(c => c.id === 'hp')?.sold?.name).toBe('A course');
  });

  it('an older backend with no catalog (null) still lists the lesson courses, none set up', () => {
    expect(lessonCourseChoices(courses, all, null, 'en').every(c => c.sold === undefined)).toBe(true);
  });
});
