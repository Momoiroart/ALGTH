// @vitest-environment jsdom
import { act, createElement } from 'react';
import { createRoot } from 'react-dom/client';
import { MemoryRouter } from 'react-router';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { studentEn } from '../../../i18n/student.en';
import type { CourseMap, MapLesson } from '../courseMapModel';
import { CourseDestinations } from './CourseDestinations';

vi.mock('../../../lib/devicePrefs', async importOriginal => ({
  ...(await importOriginal<typeof import('../../../lib/devicePrefs')>()),
  useDevicePrefs: () => ({ lite: true, reducedMotion: true }),
}));

const courses: CourseMap['courses'] = [
  { id: 'knight', slug: 'coding-knight', title: { en: 'Coding Knight' } },
  { id: 'python', slug: 'posn-python', title: { en: 'POSN Python' } },
];
const lessons: MapLesson[] = [
  { id: 'lantern', courseId: 'knight', moduleId: 'ck', slug: 'ck-l1', title: { en: 'Light the lantern' }, sortOrder: 1, state: 'current' },
  { id: 'orchard', courseId: 'python', moduleId: 'posn', slug: 'posn-2560-q1', title: { en: 'Loops in the orchard' }, sortOrder: 1, state: 'ready' },
];

let host: HTMLDivElement;
let root: ReturnType<typeof createRoot>;

beforeEach(() => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  host = document.createElement('div');
  document.body.append(host);
  root = createRoot(host);
});

afterEach(async () => {
  await act(async () => root.unmount());
  host.remove();
  vi.unstubAllGlobals();
});

async function render(width: number) {
  vi.stubGlobal('innerWidth', width);
  await act(async () => {
    root.render(createElement(MemoryRouter, {}, createElement(CourseDestinations, { courses, modules: [], lessons, classId: 'test-class', locale: 'en', t: studentEn })));
  });
}
const card = () => host.querySelector<HTMLElement>('.harbor-dispatch')!;

// S1 Harbor (Director 87524): /learn/courses opens on the course selector itself (3D in Full, its drawn chart in Lite),
// with the story card of the chosen course beside it; choosing a course moves the card, its route and its next lesson.
it('opens on the course selector with the chosen course story card, no fold to open first', async () => {
  await render(1440);
  expect(host.querySelector('details.course-map-fold')).toBeNull();
  expect(host.querySelector('.course-sea-stage')?.getAttribute('data-mode')).toBe('flat');
  expect(host.querySelector('[data-stop="knight"]')?.getAttribute('aria-pressed')).toBe('true');
  expect(card().querySelector('.harbor-course-line')?.textContent).toContain('Coding Knight');
  expect(card().querySelector('a.harbor-start')?.getAttribute('href')).toBe('/learn/lesson/lantern?class=test-class&course=knight&unit=ck');
  expect(card().querySelector('a.harbor-modules')?.getAttribute('href')).toBe('/learn/courses?course=knight&class=test-class');
});

it('choosing another island moves the story card and its next lesson, keeping the class', async () => {
  await render(1440);
  const stop = host.querySelector<HTMLButtonElement>('[data-stop="python"]')!;
  await act(async () => { stop.focus(); stop.click(); });
  expect(stop.getAttribute('aria-pressed')).toBe('true');
  expect(card().querySelector('.harbor-course-line')?.textContent).toContain('POSN Python');
  expect(card().querySelector('h2')?.textContent).toBe('Loops in the orchard');
  expect(card().querySelector('a.harbor-start')?.getAttribute('href')).toBe('/learn/lesson/orchard?class=test-class&course=python&unit=posn');
  // Checkpoint 01: the story card owns Start/Continue; the chart's bar no longer repeats it (one primary action).
  expect(host.querySelector('.course-sea-next')).toBeNull();
});

it('names the selector once (the chart head carries the title), never a second heading above it', async () => {
  await render(1440);
  expect([...host.querySelectorAll('h1, h2')].filter(node => node.textContent === studentEn.chooseCourse)).toHaveLength(1);
});

it('keeps one direct link per course for keyboard and screen readers', async () => {
  await render(1440);
  expect(host.querySelector('a.course-sea-open[href*="course=python"]')?.getAttribute('href')).toContain('class=test-class');
  expect(host.querySelector('a.course-sea-open[href*="course=knight"]')?.getAttribute('href')).toContain('class=test-class');
});

it('uses readable destination rows with the actual next chapters on a phone', async () => {
  await render(390);
  const list = host.querySelector('.course-sea-list')!;
  expect(list.textContent).toContain('Light the lantern');
  expect(list.textContent).toContain('Loops in the orchard');
  expect(list.querySelectorAll('a')).toHaveLength(2);
  expect(list.querySelector('.desert-map-canvas')).toBeNull();
  expect(card()).not.toBeNull();
});

// QA #9099: in the selector the 3D chart must not shrink to the fit-room minimum (178 px) under the heading and class
// picker, where the course signs met each other and slid under the chart head. It keeps a readable stage of its own.
it('gives the selector chart a stage tall enough for four separate course signs', async () => {
  // QA 9122: read the stylesheet beside this test, whatever folder the run starts in.
  const { readFileSync } = await import('node:fs');
  const { join } = await import('node:path');
  const css = readFileSync(join(__dirname, 'course-destinations.css'), 'utf8');
  expect(css).toMatch(/\.course-selector-voyage \.kit-map\[data-size=fit\] > \.kit-map-stage \{ height: clamp\(360px, [^)]+\) \}/);
});

// Director S1-COURSE-SEA-0303 (option A): the selector sails the Harbor round 2 dark sea, not the parchment chart.
it('draws the selector on the Harbor sea look', async () => {
  await render(1440);
  expect(host.querySelector('.course-sea')?.getAttribute('data-look')).toBe('harbour');
});

// QA #9180: the selector's instruction matches what is on screen (choose on the map or in the list, then the card's
// Start/Continue), never "press Open course" beside a card that says Start quest.
it.each([[1440, 'selectorHint'], [390, 'selectorListHint']] as const)('tells the learner what this view offers (%i px)', async (width, key) => {
  await render(width);
  expect(host.textContent).toContain(studentEn[key]);
  expect(host.textContent).not.toContain(studentEn.seaMapHint);
});

// QA 9198 (1): the story card stays the Talk button's anchor at every width; "static" let the button float over the
// class picker and sign-out on a phone.
it('never un-anchors the story card in the selector stylesheet', async () => {
  const { readFileSync } = await import('node:fs');
  const { join } = await import('node:path');
  const css = readFileSync(join(__dirname, 'course-destinations.css'), 'utf8');
  expect(css).not.toMatch(/harbor-dispatch\s*\{[^}]*position:\s*static/);
});

// QA 9198 (2): the phone list hint fits both a new lesson (Start quest) and one in progress (Continue).
it('the phone list hint fits start and continue alike', () => {
  expect(studentEn.selectorListHint).toMatch(/start or continue/i);
  // QA 9217: on a phone the card leads, so the hint never points 'below'.
  expect(studentEn.selectorListHint).not.toMatch(/below/i);
});

// QA #9233: on a phone the selector's story card is first in the document, as it is drawn.
it('keyboard order follows the drawn order on a phone (card, then courses)', async () => {
  vi.stubGlobal('matchMedia', (query: string) => ({ matches: /max-width/.test(query), addEventListener() {}, removeEventListener() {} }));
  await render(390);
  expect([...host.querySelectorAll('.course-selector-voyage > *')].map(node => node.classList[0])).toEqual(['harbor-dispatch', 'harbor-atlas']); // a phone draws the harbour sea (S1-COURSE-SELECTOR-A-89015)
});

// QA #9246: crossing 720 ↔ 721 px keeps the selector card (focus and Talk beat) instead of remounting it.
it('keeps the focused Talk button and its beat across the phone breakpoint', async () => {
  let phone = false; const listeners: (() => void)[] = [];
  vi.stubGlobal('matchMedia', (query: string) => ({ get matches() { return /max-width/.test(query) && phone; }, addEventListener: (_: string, run: () => void) => listeners.push(run), removeEventListener() {} }));
  await render(1440);
  const talk = card().querySelector<HTMLButtonElement>('.harbor-talk')!;
  talk.focus(); await act(async () => talk.click());
  await act(async () => { phone = true; listeners.forEach(run => run()); });
  expect(document.activeElement).toBe(talk);
  expect(card().dataset.beat).toBe('problem');
});

// QA 9288 (measured on the build page): the phone course rows' small lines were the browser's default <small> (13.3 px);
// learner text on these screens is never under the design ramp's small step (--type-small, 14 px).
it('the phone course rows use the small type step, never the browser small default', async () => {
  const { readFileSync } = await import('node:fs');
  const { join } = await import('node:path');
  const css = readFileSync(join(__dirname, 'course-sea.css'), 'utf8');
  expect(css).toMatch(/\.course-sea-list small \{[^}]*font-size: var\(--type-small\)/);
});

// QA #9307: the selector stacks at ≤1010 px; the card leads there too so Start is in the first screen at 768.
it('puts the selector card first wherever the selector is stacked', async () => {
  const asked: string[] = [];
  vi.stubGlobal('matchMedia', (query: string) => { asked.push(query); return { matches: /max-width/.test(query), addEventListener() {}, removeEventListener() {} }; });
  await render(768);
  expect(asked).toContain('(max-width: 1010px)');
});
