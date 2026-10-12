import { expect, it } from 'vitest';
import { courseSelection, mapLink, withClass, type CourseMap, type MapLesson } from './courseMapModel';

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
