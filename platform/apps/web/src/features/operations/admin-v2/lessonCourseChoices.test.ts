import { describe, expect, it } from 'vitest';
import type { OperationalCourse } from '../operationalCourses';
import { lessonCourseChoices } from './lessonCourseChoices';

const sold = (id: string, lesson: string | number | null, extra: Partial<OperationalCourse> = {}): OperationalCourse => ({
  id, org_id: 'org', name: `Sold ${id}`, kind: 'local', status: 'active', restrict_teachers: false, revision: 1,
  // Numeric foreign keys simulate legacy/mixed payloads; Supabase currently declares a UUID.
  lesson_course_id: lesson as string | null, ...extra });
const rate = { id: 'rate-a', pay_kind: 'IL', course_level: '', valid_from: '2026-01-01', confirmed_at: '2026-01-01T00:00:00Z', amount: 500, per_minutes: 90 };
const setup = { day: '2026-10-25', rates: [rate], links: [{ course_id: 'priced', teacher_id: 't1' }, { course_id: 'priced', teacher_id: 't3' }],
  teachers: [{ id: 't1', available: true }, { id: 't2', available: true }, { id: 't3', available: false }] };
const course = (id: string | number, slug: string, published = true, title: Record<string, string> = { en: `EN ${slug}`, th: `TH ${slug}` }) =>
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

  it.each([[42, '42'], ['42', 42]] as const)('matches lesson ID %j with catalog ID %j and keeps confirmed rate and eligible teacher count', (id, linkedId) => {
    expect(lessonCourseChoices([course(id, 'hkico-python')], lessons('42', 2), [
      sold('priced', linkedId, { default_pay_kind: 'IL', restrict_teachers: true }),
    ], 'en', setup)[0]).toMatchObject({ id: '42', lessonCount: 2, sold: { id: 'priced' }, rate: { amount: 500, per_minutes: 90 }, teacherCount: 1 });
  });

  it('keeps the explicit link visible even when its rate is not confirmed', () => {
    const [choice] = lessonCourseChoices(courses, all, [sold('unpriced', 'hp', { default_pay_kind: 'CUD' })], 'en', setup);
    expect(choice).toMatchObject({ sold: { id: 'unpriced' }, teacherCount: 2 });
    expect(choice.rate).toBeUndefined();
  });

  it('never infers a link from the title or from a missing ID', () => {
    const choices = lessonCourseChoices([course('hp', 'hkico-python'), { ...course('x', 'robotics'), id: null }],
      [...lessons('hp', 1), { course_id: null }], [sold('priced', null, { name: 'EN hkico-python', default_pay_kind: 'IL' })], 'en', setup);
    expect(choices).toHaveLength(1);
    expect(choices[0].sold).toBeUndefined();
  });

  it('prefers a confirmed rate, then name and ID, irrespective of backend order', () => {
    const options = [sold('unpriced', 'hp', { name: 'A course' }), sold('archived', 'hp', { status: 'archived', default_pay_kind: 'IL' }),
      ...['z-priced', 'a-priced'].map(id => sold(id, 'hp', { name: 'B course', default_pay_kind: 'IL' }))];
    for (const order of [options, [...options].reverse()]) {
      expect(lessonCourseChoices(courses, all, order, 'en', setup)[0].sold?.id).toBe('a-priced');
    }
  });

  it('two sold courses on one lesson course: a stable pick by name', () => {
    const choices = lessonCourseChoices(courses, all, [sold('b', 'hp', { name: 'B course' }), sold('a', 'hp', { name: 'A course' })], 'en');
    expect(choices.find(c => c.id === 'hp')?.sold?.name).toBe('A course');
  });

  it('an older backend with no catalog (null) still lists the lesson courses, none set up', () => {
    expect(lessonCourseChoices(courses, all, null, 'en').every(c => c.sold === undefined)).toBe(true);
  });
});
