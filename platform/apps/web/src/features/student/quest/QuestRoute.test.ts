// S1 Quest List Picker route (Owner #8674/#8735; QUEST-PLAN gap table): inside one course, /learn/courses?course= opens
// the quest picker (module cards → banner → numbered quests → quest card). The 3D module chart stays one tap away behind
// &view=3d, and an HKICO course keeps Pong's expedition. One h1 per page.
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router';
import { afterEach, expect, it, vi } from 'vitest';
import * as auth from '../../auth/AuthProvider';
import * as courseMap from '../courseMap';
import * as highlights from '../highlights';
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
  courses: [
    { id: 'knight', slug: 'coding-knight', title: { en: 'Coding Knight' } },
    { id: 'hk', slug: 'hkico-python', title: { en: 'HKICO Python' } },
  ],
  modules: [
    { id: 'camp', courseId: 'knight', title: { en: 'Camp' }, sortOrder: 1 },
    { id: 'desert', courseId: 'hk', title: { en: 'Desert' }, sortOrder: 1 },
  ],
  lessons,
  byClass: new Map([['A', lessons]]),
};

afterEach(() => vi.restoreAllMocks());

function page(query: string, data = map) {
  vi.spyOn(auth, 'useAuth').mockReturnValue({
    locale: 'en', session: { user: { id: 'synthetic-quest-route' } }, profile: null, student: null,
    roles: ['student'], status: 'ready',
  } as unknown as ReturnType<typeof auth.useAuth>);
  vi.spyOn(courseMap, 'useCourseMap').mockReturnValue({ data, isPending: false, isError: false } as ReturnType<typeof courseMap.useCourseMap>);
  vi.spyOn(highlights, 'useHighlights').mockReturnValue({ data: undefined } as ReturnType<typeof highlights.useHighlights>);
  return renderToStaticMarkup(createElement(MemoryRouter, { initialEntries: ['/learn/courses' + query] }, createElement(StudentHome, { courseList: true })));
}
const hrefs = (query: string, data = map) => [...page(query, data).matchAll(/<a\b[^>]*href="([^"]*)"/g)].map(([, href]) => href!.replaceAll('&amp;', '&'));
const h1s = (html: string) => html.match(/<h1[\s>]/g)?.length ?? 0;

it('opens the quest picker inside a course, with one h1 and no second back bar', () => {
  const html = page('?course=knight&class=A');
  expect(html).toContain('class="quest"');
  expect(html).toContain('class="quest-start"');
  expect(html).not.toContain('class="course-selection-bar"');
  expect(h1s(html)).toBe(1);
});

it('opens the same picker on a module (?unit=) in place of the old unit page', () => {
  const html = page('?course=knight&unit=camp&class=A');
  expect(html).toContain('class="quest"');
  expect(html).not.toContain('id="unit-heading"');
});

it('the Quest map destination opens the approved Atlas for the selected unit and class', () => {
  const query = '?course=knight&unit=camp&class=A';
  // A sole class is implicit in courseSelection. With several classes the link must carry the explicit choice.
  expect(hrefs(query)).toContain('/learn/courses?course=knight&unit=camp&view=atlas');
  const twoClasses = { ...map, classes: [...map.classes, { id: 'B', name: 'Class B', courseIds: ['knight'] }] };
  expect(hrefs(query, twoClasses)).toContain('/learn/courses' + query + '&view=atlas');
  const html = page(query + '&view=atlas', twoClasses);
  expect(html).toContain('class="lesson-atlas"');
  expect(html).not.toContain('class="quest"');
});

it('still honors the legacy view=3d link to a lesson journey', () => {
  expect(page('?course=knight&unit=camp&view=3d')).toContain('class="lesson-journey"');
});

it('keeps the 3D module chart behind &view=3d, with the page heading', () => {
  const html = page('?course=knight&class=A&view=3d');
  expect(html).not.toContain('class="quest"');
  expect(html).toContain('class="course-selection-bar"');
  expect(h1s(html)).toBe(1);
});

it('keeps the picked class in every link and uses only that class\'s unlocks', () => {
  const twoClasses: CourseMap = { ...map, classes: [...map.classes, { id: 'B', name: 'Class B', courseIds: ['knight'] }],
    byClass: new Map([['A', lessons], ['B', [{ ...lessons[0]!, state: 'ready' }, { ...lessons[1]!, state: 'locked' }]]]) };
  const inB = hrefs('?course=knight&class=B', twoClasses);
  expect(inB).toContain('/learn?class=B');
  expect(inB.some(href => href.startsWith('/learn/lesson/'))).toBe(false);
  for (const group of ['A','B']) {
    expect(hrefs('?course=knight&class=' + group, twoClasses)).toContain('/learn/courses?course=knight&unit=camp&class=' + group + '&view=atlas');
  }
});

it('opens Quest Picker on the default course for bare /learn/courses and keeps CourseDestinations on ?view=3d', () => {
  expect(page('?course=hk&class=A')).not.toContain('class="quest"');
  const bare = page('');
  expect(bare).toContain('class="quest"');
  expect(bare).toContain('class="quest-start"');
  expect(bare).not.toContain('class="course-destinations');
  expect(h1s(bare)).toBe(1);
  const explicit3d = page('?view=3d');
  expect(explicit3d).not.toContain('class="quest"');
  expect(explicit3d).toContain('class="course-destinations');
  expect(h1s(explicit3d)).toBe(1);
});

it('preserves ?class= when opening bare /learn/courses directly into Quest Picker', () => {
  const mars: MapLesson = lesson('m', 'mars-m1l1', 'mars', 'mars-m1', 1, 'ready');
  const twoClasses: CourseMap = {
    ...map,
    classes: [
      { id: 'A', name: 'Class A', courseIds: ['knight'] },
      { id: 'B', name: 'Class B', courseIds: ['mars'] },
    ],
    courses: [...map.courses, { id: 'mars', slug: 'mars', title: { en: 'Mars Academy' } }],
    modules: [...map.modules, { id: 'mars-m1', courseId: 'mars', title: { en: 'Basecamp' }, sortOrder: 1 }],
    lessons: [...lessons, mars],
    byClass: new Map([['A', lessons.filter(l => l.courseId === 'knight')], ['B', [mars]]]),
  };
  const html = page('?class=B', twoClasses);
  expect(html).toContain('class="quest"');
  expect(html).toContain('Mars Academy / Class B');
  expect(html).toContain('<option value="B" selected="">Class B</option>');
});

it('with two classes, the class choice sits in the quest header beside the course, not in a block above it', () => {
  const twoClasses: CourseMap = { ...map, classes: [...map.classes, { id: 'B', name: 'Class B', courseIds: ['knight'] }],
    byClass: new Map([['A', lessons], ['B', lessons]]) };
  const html = page('?course=knight&class=A', twoClasses);
  expect(html).not.toContain('class="course-map-side"');
  const head = html.slice(html.indexOf('<header class="quest-head"'), html.indexOf('</header>', html.indexOf('<header class="quest-head"')));
  expect(head).toContain('class="quest-class-select"');
  expect(head).toContain('<option value="A" selected="">Class A</option>');
});
