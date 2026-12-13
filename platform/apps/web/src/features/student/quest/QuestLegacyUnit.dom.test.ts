// @vitest-environment jsdom
// Owner #11777 / QA 10 Dec ("old menu"): an old link with only ?unit= (home unit cards, bookmarks) inferred its course and
// drew the Quest Picker without ?course=, so PlatformApp kept the old learner sidebar instead of the Harbor masthead.
// The page now names the course in the URL (replace, so Back skips the old URL). HKICO and &view=3d keep their pages.
import { act, createElement as h } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { MemoryRouter, useLocation, useNavigationType } from 'react-router';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import * as auth from '../../auth/AuthProvider';
import * as courseMap from '../courseMap';
import * as highlights from '../highlights';
import { intros } from '../intro/introMemory';
import { StudentHome } from '../StudentHome';
import type { CourseMap, MapLesson } from '../courseMapModel';

const lesson = (id: string, slug: string, courseId: string, moduleId: string, sortOrder: number, state: MapLesson['state']): MapLesson =>
  ({ id, slug, title: { en: `Quest ${id}` }, courseId, moduleId, sortOrder, state });
const lessons = [
  lesson('a', 'ck-l1', 'knight', 'camp', 1, 'completed'), lesson('b', 'ck-l2', 'knight', 'camp', 2, 'current'),
  lesson('h', 'hkico-py1-l1', 'hk', 'desert', 1, 'ready'),
];
const map: CourseMap = {
  classes: [{ id: 'A', name: 'Class A', courseIds: ['knight', 'hk'] }],
  elsewhere: [],
  courses: [{ id: 'knight', slug: 'coding-knight', title: { en: 'Coding Knight' } }, { id: 'hk', slug: 'hkico-python', title: { en: 'HKICO Python' } }],
  modules: [{ id: 'camp', courseId: 'knight', title: { en: 'Camp' }, sortOrder: 1 }, { id: 'desert', courseId: 'hk', title: { en: 'Desert' }, sortOrder: 1 }],
  lessons,
  byClass: new Map([['A', lessons]]),
};

let host: HTMLDivElement; let root: Root; let seen: { search: string; type: string }[] = [];
beforeEach(() => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  // jsdom has no scrollIntoView; the 3D chart scrolls to its unit heading.
  Element.prototype.scrollIntoView ??= () => {};
  for (const feature of ['quest.scroll', 'quest.talk', 'quest.course-switcher']) intros.mark('guest', feature);
  vi.spyOn(auth, 'useAuth').mockReturnValue({ locale: 'en', session: { user: { id: 'synthetic-legacy-unit' } }, profile: null, student: null,
    roles: ['student'], status: 'ready' } as unknown as ReturnType<typeof auth.useAuth>);
  vi.spyOn(courseMap, 'useCourseMap').mockReturnValue({ data: map, isPending: false, isError: false } as ReturnType<typeof courseMap.useCourseMap>);
  vi.spyOn(highlights, 'useHighlights').mockReturnValue({ data: undefined } as ReturnType<typeof highlights.useHighlights>);
  host = document.body.appendChild(document.createElement('div')); root = createRoot(host); seen = [];
});
afterEach(() => { act(() => root.unmount()); host.remove(); vi.restoreAllMocks(); vi.unstubAllGlobals(); });

function Where() { const location = useLocation(); const type = useNavigationType(); seen.push({ search: location.search, type }); return null; }
function open(query: string) {
  act(() => root.unmount()); root = createRoot(host);
  act(() => root.render(h(MemoryRouter, { initialEntries: ['/learn/courses' + query] }, h(StudentHome, { courseList: true }), h(Where))));
  return seen.at(-1)!.search;
}

it('an old ?unit= link gains its course (class and unit kept), so the Quest Picker gets the Harbor masthead', () => {
  expect(open('?unit=camp&class=A')).toBe('?course=knight&unit=camp&class=A');
  expect(host.querySelector('.quest')).not.toBeNull();
  expect(host.querySelector<HTMLElement>('.quest-banner')?.dataset.wallpaper).toBe('ck-m1');
});

it('replaces the old URL rather than adding a history entry', () => {
  open('?unit=camp');
  expect(seen.at(-1)!.search).toBe('?course=knight&unit=camp');
  expect(seen.at(-1)!.type).toBe('REPLACE');
});

it('leaves links that already name a course, the 3D chart, HKICO and unknown units alone', () => {
  expect(open('?course=knight&unit=camp&class=A')).toBe('?course=knight&unit=camp&class=A');
  expect(open('?unit=camp&view=3d')).toBe('?unit=camp&view=3d');
  expect(open('?unit=desert&class=A')).toBe('?unit=desert&class=A');
  expect(open('?unit=nowhere')).toBe('?unit=nowhere');
});

it('returns from Atlas to the same Quest card and carries an explicit choice back to the map', async () => {
  open('?course=knight&unit=camp');
  const click = async (selector: string) => {
    await act(async () => { host.querySelector<HTMLElement>(selector)!.click(); });
  };
  await click('.quest-start');
  expect(host.querySelector('[data-stop="ck-l2"] button')?.getAttribute('aria-pressed')).toBe('true');
  await click('[data-stop="ck-l1"] button');
  await click('.atlas-key a');
  expect(host.querySelector('.quest-start')?.getAttribute('href')).toContain('stop=ck-l1');
  await click('.quest-start');
  expect(host.querySelector('[data-stop="ck-l1"] button')?.getAttribute('aria-pressed')).toBe('true');
  expect(host.querySelector('.atlas-start')?.getAttribute('href')).toBe('/learn/lesson/a?course=knight&unit=camp');
});
