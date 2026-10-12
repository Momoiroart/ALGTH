import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router';
import { afterEach, expect, it, vi } from 'vitest';
import * as auth from '../../auth/AuthProvider';
import * as courseMap from '../courseMap';
import * as highlights from '../highlights';
import { StudentHome } from '../StudentHome';
import type { CourseMap, MapLesson } from '../courseMapModel';

afterEach(() => vi.restoreAllMocks());
const open: MapLesson = { id: 'same-lesson', slug: 'synthetic', title: { en: 'Shared lesson' }, moduleId: 'unit', courseId: 'course', state: 'ready', sortOrder: 1 };
const map: CourseMap = { classes: [{ id: 'A', name: 'Synthetic A', courseIds: ['course'] }, { id: 'B', name: 'Synthetic B', courseIds: ['course'] }],
  elsewhere: [], courses: [{ id: 'course', slug: 'luau', title: { en: 'Synthetic course' } }], modules: [{ id: 'unit', title: { en: 'Unit' }, courseId: 'course', sortOrder: 1 }],
  lessons: [open], byClass: new Map([['A', [open]], ['B', [{ ...open, state: 'locked' }]]]) };
function page(query: string, data = map) {
  vi.spyOn(auth, 'useAuth').mockReturnValue({ locale: 'en', session: { user: { id: 'synthetic-chart-scope' } }, profile: null, student: null, roles: ['student'], status: 'ready' } as unknown as ReturnType<typeof auth.useAuth>);
  vi.spyOn(courseMap, 'useCourseMap').mockReturnValue({ data, isPending: false, isError: false } as ReturnType<typeof courseMap.useCourseMap>);
  vi.spyOn(highlights, 'useHighlights').mockReturnValue({ data: undefined } as ReturnType<typeof highlights.useHighlights>);
  return renderToStaticMarkup(createElement(MemoryRouter, { initialEntries: ['/learn/courses' + query] }, createElement(StudentHome, { courseList: true })));
}
it('a class with locked access never inherits another class’s lesson action or current marker', () => {
  const html = page('?class=B&unit=unit');
  expect(html).toContain('/learn/courses?unit=unit&amp;class=B');
  expect(html).not.toContain('href="/learn/lesson/same-lesson');
  expect(html).toContain('aria-describedby="lesson-lock-same-lesson"'); expect(html).not.toContain('class="island-current"');
});
it('a known open class keeps context on unit/lesson links; unknown class/unit query values are dropped', () => {
  expect(page('?class=A&unit=unit')).toContain('href="/learn/lesson/same-lesson?class=A"');
  const html = page('?class=unknown&unit=unknown');
  expect(html).not.toContain('href="/learn/lesson/'); expect(html).not.toContain('class=unknown'); expect(html).not.toContain('unit=unknown');
});
it('shows module choices first and only renders lessons belonging to the selected module', () => {
  const data = { ...map, modules: [...map.modules, { ...map.modules[0]!, id: 'next-unit', title: { en: 'Next unit' } }],
    lessons: [open, { ...open, id: 'next-lesson', moduleId: 'next-unit' }] };
  const overview = page('', data);
  expect(overview).toContain('href="/learn/courses?unit=unit"');
  expect(overview).toContain('href="/learn/courses?unit=next-unit"');
  expect(overview).toContain('<select');
  expect(overview).not.toContain('class="lesson-grid lesson-path"');
  expect(overview).not.toContain('id="unit-heading"');
  const selected = page('?unit=next-unit', data);
  expect(selected).toContain('href="/learn/lesson/next-lesson"');
  expect(selected).not.toContain('href="/learn/lesson/same-lesson"');
  expect(selected).toContain('id="unit-heading">Next unit');
  expect(selected).toContain('class="island-all" href="/learn/courses"');
});
it('keeps class-wide practice available in a closed native disclosure', () => {
  const data = { ...map, courses: [{ ...map.courses[0]!, slug: 'posn' }] };
  const html = page('', data);
  expect(html).toContain('<details class="course-map-practice"><summary>');
  expect(html).not.toContain('<details open');
  expect(html).not.toContain('class="lesson-grid lesson-path"');
  expect(page('')).not.toContain('class="course-map-practice"');
});
