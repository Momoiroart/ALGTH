import { expect, it } from 'vitest';
import { courseSelection, defaultQuestCourse, mapLink, questEntryCourse, withClass, type CourseMap, type MapLesson } from './courseMapModel';

const a: MapLesson = { id: 'a', slug: 'a', title: { en: 'A lesson' }, courseId: 'A', moduleId: 'a1', sortOrder: 1, state: 'ready' };
const b: MapLesson = { ...a, id: 'b', courseId: 'B', moduleId: 'b1', state: 'locked' };
const map: CourseMap = {
  classes: [{ id: 'class-a', name: 'A', courseIds: ['A'] }, { id: 'class-b', name: 'B', courseIds: ['B'] }], elsewhere: [],
  courses: ['A', 'B'].map(id => ({ id, slug: id, title: { en: id } })),
  modules: [a, b].map(lesson => ({ id: lesson.moduleId, courseId: lesson.courseId, title: { en: lesson.moduleId }, sortOrder: 1 })),
  lessons: [a, b], byClass: new Map([['class-a', [a]], ['class-b', [b]]]),
};
const select = (search = '') => courseSelection(map, new URLSearchParams(search));

it('starts with course choices even when a class has only one course', () => {
  expect(select().courses.map(course => course.id)).toEqual(['A', 'B']);
  expect(select().modules).toEqual([]); expect(select().source).toEqual([]);
  const scoped = select('class=class-a');
  expect(scoped.courses.map(course => course.id)).toEqual(['A']); expect(scoped.course).toBeUndefined();
});
it('preserves locked rows and infers a valid legacy unit link within its class', () => {
  const scoped = select('class=class-b&unit=b1');
  expect(scoped.course?.id).toBe('B'); expect(scoped.activeModule).toBe('b1'); expect(scoped.source).toEqual([b]);
  expect(select('class=class-a&unit=b1').course).toBeUndefined();
  expect(select('class=class-a&course=B').source).toEqual([]);
});
it('explicit course wins over unit inference, including an empty or invalid course', () => {
  expect(select('course=A&unit=b1').activeModule).toBe('');
  expect(select('course=A&unit=b1').source).toEqual([a]);
  for (const search of ['course=missing&unit=a1', 'course=&unit=a1', 'unit=missing']) {
    expect(select(search).course).toBeUndefined(); expect(select(search).source).toEqual([]);
  }
});
it('switching course clears the unit and class changes cannot retain an unavailable course', () => {
  expect(mapLink('class-b', '', 'B')).toBe('/learn/courses?course=B&class=class-b');
  expect(mapLink('class-b', 'b1', 'B')).toBe('/learn/courses?course=B&unit=b1&class=class-b');
  const changed = withClass(new URLSearchParams('course=A&unit=a1&class=class-a'), 'class-b');
  const scoped = courseSelection(map, changed);
  expect(scoped.classId).toBe('class-b'); expect(scoped.course).toBeUndefined(); expect(scoped.modules).toEqual([]);
  expect(mapLink(scoped.classId)).toBe('/learn/courses?class=class-b');
});

it('questEntryCourse picks the Harbor default course for /learn/courses, respects ?class=, and skips explicit ?course= or ?view=3d', () => {
  const ck: MapLesson = { id: 'ck1', slug: 'ck-l1', title: { en: 'CK 1' }, courseId: 'ck', moduleId: 'ck-m1', sortOrder: 1, state: 'completed' };
  const mars: MapLesson = { id: 'm1', slug: 'mars-m1l1', title: { en: 'Mars 1' }, courseId: 'mars', moduleId: 'mars-m1', sortOrder: 1, state: 'current' };
  const hk: MapLesson = { id: 'h1', slug: 'hkico-py-set4', title: { en: 'HK 1' }, courseId: 'hk', moduleId: 'hk-m1', sortOrder: 1, state: 'ready' };
  const multi: CourseMap = {
    classes: [
      { id: 'cls-1', name: 'Class 1', courseIds: ['ck', 'mars', 'hk'] },
      { id: 'cls-2', name: 'Class 2', courseIds: ['hk'] },
    ],
    elsewhere: [],
    courses: [
      { id: 'ck', slug: 'coding-knight', title: { en: 'Coding Knight' } },
      { id: 'mars', slug: 'mars', title: { en: 'Mars Academy' } },
      { id: 'hk', slug: 'hkico-papers', title: { en: 'HKICO Papers' } },
    ],
    modules: [
      { id: 'ck-m1', courseId: 'ck', title: { en: 'CK M1' }, sortOrder: 1 },
      { id: 'mars-m1', courseId: 'mars', title: { en: 'Mars M1' }, sortOrder: 1 },
      { id: 'hk-m1', courseId: 'hk', title: { en: 'HK M1' }, sortOrder: 1 },
    ],
    lessons: [ck, mars, hk],
    byClass: new Map([['cls-1', [ck, mars, hk]], ['cls-2', [hk]]]),
  };
  expect(defaultQuestCourse(multi.courses, [ck, mars, hk])?.id).toBe('mars');
  expect(questEntryCourse(multi, new URLSearchParams())?.id).toBe('mars');
  expect(questEntryCourse(multi, new URLSearchParams('class=cls-2'))?.id).toBe('hk');
  expect(questEntryCourse(multi, new URLSearchParams('course=ck'))).toBeUndefined();
  expect(questEntryCourse(multi, new URLSearchParams('view=3d'))).toBeUndefined();
  expect(questEntryCourse(multi, new URLSearchParams('unit=ck-m1'))?.id).toBe('ck');
});
