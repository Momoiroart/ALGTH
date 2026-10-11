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
function page(query: string) {
  vi.spyOn(auth, 'useAuth').mockReturnValue({ locale: 'en', session: { user: { id: 'synthetic-chart-scope' } }, profile: null, student: null, roles: ['student'], status: 'ready' } as unknown as ReturnType<typeof auth.useAuth>);
  vi.spyOn(courseMap, 'useCourseMap').mockReturnValue({ data: map, isPending: false, isError: false } as ReturnType<typeof courseMap.useCourseMap>);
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
  expect(html).toContain('href="/learn/lesson/same-lesson"'); expect(html).not.toContain('class=unknown'); expect(html).not.toContain('unit=unknown');
});
