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
  expect(html).toContain('/learn/courses?course=course&amp;class=B');
  expect(html).not.toContain('href="/learn/lesson/same-lesson');
  expect(html).toContain('aria-expanded="false"'); expect(html).not.toContain('class="island-current"');
});
it('a known open class keeps context on unit/lesson links; unknown class/unit query values are dropped', () => {
  expect(page('?class=A&unit=unit')).toContain('href="/learn/lesson/same-lesson?class=A&amp;course=course&amp;unit=unit"');
  const html = page('?class=unknown&unit=unknown');
  expect(html).not.toContain('class=unknown'); expect(html).not.toContain('unit=unknown');
  // MAP part 2: the sea map's Set sail bar offers the one next lesson; with the unknown class dropped it carries no class.
  expect(html.match(/href="\/learn\/lesson\/[^"]*"/g)).toEqual(['href="/learn/lesson/same-lesson?course=course&amp;unit=unit"']);
});
it('shows courses, then module choices, then only the selected module lessons', () => {
  const next: MapLesson = { ...open, id: 'next-lesson', moduleId: 'next-unit' };
  const data = { ...map, modules: [...map.modules, { ...map.modules[0]!, id: 'next-unit', title: { en: 'Next unit' } }],
    lessons: [open, next], byClass: new Map([...map.byClass, ['A', [open, next]]]) };
  const courses = page('', data);
  // The approved cel look (the default since 13 Oct) chooses the course on the sea chart; each course is still one direct link.
  expect(courses).toContain('href="/learn/courses?course=course"');
  // MAP part 2: the sea map in the kit frame, on the sea ground.
  expect(courses).toContain('class="course-sea"');
  expect(courses).toContain('data-ground="sea"');
  expect(courses).not.toContain('data-module-id');
  // ?look=classic keeps the quest board, its picture and its counts.
  vi.stubGlobal('location', { search: '?look=classic' }); vi.stubGlobal('sessionStorage', { getItem: () => 'classic', setItem: () => {} });
  try {
    const board = page('', data);
    expect(board).toContain('class="course-destination-scene"'); expect(board).toContain('2 modules'); expect(board).not.toContain('class="island-chart"');
  } finally { vi.unstubAllGlobals(); }
  expect(courses).not.toContain('class="course-map-unit"');
  expect(courses).not.toContain('class="course-map-practice"');
  const overview = page('?course=course', data);
  // SSR has the picture/cards before the lazy 3D scene is ready; interactive signs are covered by desertSigns.test.
  expect(overview).toContain('class="kit-map-card-title">1 · Unit');
  expect(overview).toContain('class="kit-map-card-title">2 · Next unit');
  expect(overview).toContain('href="/learn/courses?course=course&amp;unit=unit"');
  expect(overview).toContain('href="/learn/courses?course=course&amp;unit=next-unit"');
  // The selected module offers its next lesson beside Set sail, not every module's lessons.
  expect(overview.match(/href="\/learn\/lesson\/[^\"]*"/g)).toEqual(['href="/learn/lesson/same-lesson?course=course&amp;unit=unit"']);
  const scoped = page('?class=A&course=course', data);
  expect(scoped).toContain('href="/learn/courses?course=course&amp;unit=unit&amp;class=A"');
  expect(scoped).toContain('href="/learn/courses?course=course&amp;unit=next-unit&amp;class=A"');
  // The global overview may have a second module that class B cannot see; never borrow class A's module link.
  const otherClass = page('?class=B&course=course', data);
  expect(otherClass).not.toContain('unit=next-unit');
  expect(otherClass).not.toContain('href="/learn/lesson/');
  expect(overview).toContain('<select');
  expect(overview).not.toContain('class="lesson-grid lesson-path"');
  expect(overview).not.toContain('id="unit-heading"');
  const selected = page('?unit=next-unit', data);
  expect(selected).toContain('href="/learn/lesson/next-lesson?course=course&amp;unit=next-unit"');
  expect(selected).not.toContain('href="/learn/lesson/same-lesson?');
  expect(selected).toContain('id="unit-heading">Next unit');
  expect(selected).not.toContain('class="island-chart"');
  expect(selected).toContain('class="lesson-journey"');
  // One back control, one level up: from a unit to its course's island map, from the map to the courses.
  expect(selected.match(/class="course-back"/g)).toHaveLength(1);
  expect(selected).toContain('class="course-back" href="/learn/courses?course=course"');
  expect(selected).toContain('Back to the island map');
  expect(overview.match(/class="course-back"/g)).toHaveLength(1);
  expect(overview).toContain('class="course-back" href="/learn/courses"');
  expect(overview).toContain('Back to courses');
});
it('keeps class-wide practice available in a closed native disclosure', () => {
  const data = { ...map, courses: [{ ...map.courses[0]!, slug: 'posn' }] };
  const html = page('?course=course', data);
  expect(html).toContain('<details class="course-map-practice"><summary>');
  expect(html).not.toContain('<details open');
  expect(html).not.toContain('class="lesson-grid lesson-path"');
  expect(page('')).not.toContain('class="course-map-practice"');
});
it('offers only the chosen course modules and ignores explicit conflicting or invalid selections', () => {
  const data = { ...map, courses: [...map.courses, { id: 'other', slug: 'posn', title: { en: 'Other course' } }],
    modules: [...map.modules, { ...map.modules[0]!, id: 'other-unit', courseId: 'other', title: { en: 'Other unit' } }],
    lessons: [...map.lessons, { ...open, id: 'other-lesson', moduleId: 'other-unit', courseId: 'other' }] };
  expect(page('', data)).toContain('href="/learn/courses?course=other"');
  const selected = page('?course=other', data);
  expect(selected).toContain('class="kit-map-card-title">1 · Other unit');
  expect(selected).not.toContain('class="kit-map-card-title">1 · Unit');
  expect(selected).toContain('href="/learn/courses?course=other&amp;unit=other-unit"');
  expect(selected).not.toContain('href="/learn/courses?course=course&amp;unit=unit"');
  const entered = page('?course=other&unit=other-unit', data);
  expect(entered).toContain('href="/learn/lesson/other-lesson?course=other&amp;unit=other-unit"');
  expect(entered).not.toContain('href="/learn/lesson/same-lesson?');
  expect(entered).toContain('href="/learn/courses?course=other"');
  expect(page('?course=other&unit=unit', data)).not.toContain('class="course-map-unit"');
  expect(page('?course=missing&unit=unit', data)).not.toContain('class="island-chart"');
  expect(page('?class=B', data)).not.toContain('course=other');
});
