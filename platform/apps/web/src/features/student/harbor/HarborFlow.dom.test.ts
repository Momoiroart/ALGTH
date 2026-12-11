// @vitest-environment jsdom
// Checkpoint 01 Harbor Lobby — learner-flow lock before the Harbor map becomes a 3D scene. These cases protect the
// routes the Lobby hands out (Start/Continue, "Choose a module and lesson", "Explore the islands in 3D") and the island buttons,
// so swapping the drawn sea for a canvas cannot break where a learner goes. Synthetic data only. Cases already in
// HarborLobby.dom.test.ts (first island, single all-done course, basic sail/skip/calm on the home course) are not repeated.
import { act, createElement as h } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { MemoryRouter, useLocation } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { studentEn } from '../../../i18n/student.en';
import { studentTh } from '../../../i18n/student.th';
import type { CourseMap, MapLesson } from '../courseMap';
import { lessonLink, mapLink } from '../courseMapModel';
import { HarborLobby } from './HarborLobby';

const auth = vi.hoisted(() => ({ locale: 'en' as 'en' | 'th', student: null, profile: null }));
vi.mock('../../auth/AuthProvider', () => ({ useAuth: () => auth }));

const course = (id: string, slug: string, en: string, th: string) => ({ id, slug, title: { en, th } });
const lesson = (id: string, courseId: string, sortOrder: number, state: MapLesson['state']): MapLesson =>
  ({ id, slug: `${courseId}-${id}`, title: { en: `L ${id}`, th: `บท ${id}` }, courseId, moduleId: `m-${courseId}`, sortOrder, state });

/** Owner #10624 Lobby courses: Coding Knight in progress (home), HKICO papers ready, Mars all locked; Luau (all done)
 * stays in the map data but never on the Lobby sea. */
function flowMap(classes: CourseMap['classes'] = [{ id: 'cls', name: 'Class A', courseIds: ['hk', 'ck', 'ma', 'lu'] }]): CourseMap {
  const courses = [course('hk', 'hkico-papers', 'HKICO papers', 'ข้อสอบ HKICO'), course('ck', 'coding-knight', 'Coding Knight', 'อัศวินโค้ด'),
    course('ma', 'mars', 'Mars Base', 'ฐานบนดาวอังคาร'), course('lu', 'luau', 'Luau Lab', 'ห้องทดลองลูอาว')];
  const modules = courses.map((item, index) => ({ id: `m-${item.id}`, courseId: item.id, title: { en: `World ${index + 1}`, th: `โลก ${index + 1}` }, sortOrder: 1 }));
  const lessons = [
    lesson('hk1', 'hk', 1, 'ready'), lesson('hk2', 'hk', 2, 'locked'),
    lesson('ck1', 'ck', 1, 'completed'), lesson('ck2', 'ck', 2, 'current'), lesson('ck3', 'ck', 3, 'locked'),
    lesson('ma1', 'ma', 1, 'locked'), lesson('ma2', 'ma', 2, 'locked'),
    lesson('lu1', 'lu', 1, 'completed'), lesson('lu2', 'lu', 2, 'mastered'), lesson('lu3', 'lu', 3, 'completed'),
  ];
  return { classes, elsewhere: [], courses, modules, lessons, byClass: new Map(classes.map(item => [item.id, lessons])) };
}

let host: HTMLDivElement;
let root: Root;
beforeEach(() => { vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true); host = document.body.appendChild(document.createElement('div')); root = createRoot(host); });
afterEach(() => { act(() => root.unmount()); host.remove(); vi.unstubAllGlobals(); vi.restoreAllMocks(); });

function Where() { const at = useLocation(); return h('output', null, `${at.pathname}${at.search}`); }
function show({ map = flowMap(), classId = 'cls', locale = 'en', calm = true }: { map?: CourseMap; classId?: string; locale?: 'en' | 'th'; calm?: boolean } = {}) {
  auth.locale = locale;
  const t = locale === 'th' ? studentTh : studentEn;
  act(() => root.render(h(MemoryRouter, { initialEntries: ['/learn'] }, h(HarborLobby, { map, classId, t, calm, sideQuests: null }), h(Where))));
  return t;
}
const where = () => host.querySelector('output')?.textContent;
const islands = () => [...host.querySelectorAll<HTMLButtonElement>('.harbor-island')];
const island = (slug: string) => islands().find(item => item.dataset.course === slug)!;
const card = () => host.querySelector<HTMLElement>('.harbor-dispatch')!;
const start = () => card().querySelector<HTMLAnchorElement>('a.harbor-start')!;
const modulesLink = () => card().querySelector<HTMLAnchorElement>('a.harbor-modules')!;
const sailLink = () => host.querySelector<HTMLAnchorElement>('a.harbor-sail')!;
const viewButtons = () => [...host.querySelectorAll<HTMLButtonElement>('.harbor-view-switch button')];
const hrefs = () => ({ start: start().getAttribute('href'), modules: modulesLink().getAttribute('href'), sail: sailLink().getAttribute('href') });

describe.each(['en', 'th'] as const)('Harbor flow: choosing another island keeps the class (%s)', locale => {
  it('moves the story card to the chosen course; Start keeps class=<id> and targets that course\'s next lesson', () => {
    const t = show({ locale });
    act(() => island('hkico-papers').click());
    expect(island('hkico-papers').getAttribute('aria-pressed')).toBe('true');
    expect(card().dataset.course).toBe('hkico-papers');
    expect(card().querySelector('.harbor-course-line')?.textContent).toContain(locale === 'th' ? 'ข้อสอบ HKICO' : 'HKICO papers');
    expect(card().querySelector('h2')?.textContent).toBe(locale === 'th' ? 'บท hk1' : 'L hk1');
    const href = start().getAttribute('href')!;
    expect(href).toBe(lessonLink('hk1', 'cls', { courseId: 'hk', moduleId: 'm-hk' }));
    expect(new URLSearchParams(href.split('?')[1]).get('class')).toBe('cls');
    expect(start().textContent).toContain(t.startQuest);
    // "Choose a module and lesson" opens this course's module list, still in the same class.
    expect(modulesLink().textContent).toContain(t.harborModules);
    expect(modulesLink().getAttribute('href')).toBe(mapLink('cls', '', 'hk'));
    expect(modulesLink().getAttribute('href')).toBe('/learn/courses?course=hk&class=cls');
  });
});

describe('Harbor flow: switching courses and back', () => {
  it('restores the first course\'s card (title, progress, Start) after visiting two others', () => {
    const t = show();
    const first = { line: card().querySelector('.harbor-course-line')?.textContent, title: card().querySelector('h2')?.textContent,
      progress: card().querySelector('.harbor-progress strong')?.textContent, ...hrefs() };
    expect(first.title).toBe('L ck2');
    expect(first.progress).toBe(t.lessonsDoneOf(1, 3));
    act(() => island('hkico-papers').click());
    expect(card().querySelector('.harbor-progress strong')?.textContent).toBe(t.lessonsDoneOf(0, 2));
    act(() => island('mars').click());
    expect(card().querySelector('.harbor-progress strong')?.textContent).toBe(t.lessonsDoneOf(0, 2));
    act(() => island('coding-knight').click());
    expect(island('coding-knight').getAttribute('aria-pressed')).toBe('true');
    expect(islands().filter(item => item.getAttribute('aria-pressed') === 'true')).toHaveLength(1);
    expect({ line: card().querySelector('.harbor-course-line')?.textContent, title: card().querySelector('h2')?.textContent,
      progress: card().querySelector('.harbor-progress strong')?.textContent, ...hrefs() }).toEqual(first);
    expect(start().textContent).toContain(t.continueQuest);
  });
});

describe.each(['en', 'th'] as const)('Harbor flow: nothing open to start (%s)', locale => {
  // Director #10786 item 2: every lesson still locked reads "not open yet" (never "you finished"), and the button's place
  // holds a quiet status that invites no lesson; "Choose a module and lesson" stays as the way to look around.
  it.each([['mars', 'ma', 'all locked']] as const)('%s (%s, %s) says nothing is open yet and offers no lesson', (slug, id, _why) => {
    const t = show({ locale });
    act(() => island(slug).click());
    expect(card().querySelector('h2')?.textContent).toBe(t.harborNoneOpen);
    expect(card().querySelector('h2')?.textContent).not.toBe(t.allDone);
    expect(card().querySelector('.harbor-guide')?.textContent).toBe(t.harborNoneOpenLine);
    expect(card().querySelector('a.harbor-start')).toBeNull();
    const status = card().querySelector('.harbor-start[data-locked]')!;
    expect(status.tagName).toBe('P');
    expect(status.getAttribute('role')).toBe('status');
    expect(status.textContent).toBe(t.harborLocked);
    expect(modulesLink().getAttribute('href')).toBe(mapLink('cls', '', id));
    // No lesson link anywhere on the card, and no locked lesson anywhere on the page.
    expect(card().querySelector('a[href^="/learn/lesson/"]')).toBeNull();
    const all = [...host.querySelectorAll('a')].map(link => link.getAttribute('href') ?? '');
    for (const locked of ['hk2', 'ck3', 'ma1', 'ma2']) expect(all.some(link => link.includes(`/learn/lesson/${locked}`))).toBe(false);
  });

  it('an island whose every lesson is locked stands faded (HSR-style), still a real button', () => {
    show({ locale });
    expect(island('mars').closest('li')?.hasAttribute('data-locked')).toBe(true);
    expect(island('coding-knight').closest('li')?.hasAttribute('data-locked')).toBe(false);
    expect(island('mars').tagName).toBe('BUTTON');
  });

  it('a course outside the three (Luau, all done) is not on the Lobby sea at all', () => {
    show({ locale });
    expect(host.querySelector('.harbor-island[data-course="luau"]')).toBeNull();
    expect(islands().map(item => item.dataset.course)).toEqual(['coding-knight', 'mars', 'hkico-papers']);
  });

  it('a tap on "Choose a module and lesson" opens the course modules, not a lesson', () => {
    show({ locale });
    act(() => island('mars').click());
    act(() => modulesLink().click());
    expect(where()).toBe('/learn/courses?course=ma&class=cls');
  });

  it('a course with every lesson done still says so (the locked wording is only for nothing done yet)', () => {
    const map = flowMap();
    map.lessons = map.lessons.map(item => item.courseId === 'ma' ? { ...item, state: 'completed' as const } : item);
    const t = show({ locale, map });
    act(() => island('mars').click());
    expect(card().querySelector('h2')?.textContent).toBe(t.allDone);
    expect(start().getAttribute('href')).toBe(mapLink('cls', '', 'ma'));
  });
});

describe('Harbor flow: Map/List switch', () => {
  it('keeps the chosen course and the same hrefs both ways', () => {
    const t = show();
    act(() => island('hkico-papers').click());
    const before = hrefs();
    const [mapButton, listButton] = viewButtons();
    act(() => listButton!.click());
    expect(host.querySelector('.harbor-sea')?.getAttribute('data-view')).toBe('list');
    expect(island('hkico-papers').getAttribute('aria-pressed')).toBe('true');
    expect(card().dataset.course).toBe('hkico-papers');
    expect(hrefs()).toEqual(before);
    expect(island('hkico-papers').querySelector('.harbor-island-count')?.textContent).toBe(t.lessonsDoneOf(0, 2));
    act(() => mapButton!.click());
    expect(host.querySelector('.harbor-sea')?.getAttribute('data-view')).toBe('map');
    expect(island('hkico-papers').getAttribute('aria-pressed')).toBe('true');
    expect(hrefs()).toEqual(before);
  });
});

describe('Harbor flow: Start on a chosen island', () => {
  it('calm: opens the chosen course\'s lesson at once, class kept, no sail', () => {
    show({ calm: true });
    act(() => island('hkico-papers').click());
    act(() => start().click());
    expect(where()).toBe('/learn/lesson/hk1?class=cls&course=hk&unit=m-hk');
    expect(host.querySelector('.harbor-sea')?.hasAttribute('data-sailing')).toBe(false);
  });

  it('not calm: the first tap sails and opens the lesson after ~800 ms; islands stay put while sailing', () => {
    vi.useFakeTimers();
    try {
      show({ calm: false });
      act(() => island('hkico-papers').click());
      act(() => start().click());
      expect(host.querySelector('.harbor-sea')?.getAttribute('data-sailing')).toBe('true');
      expect(where()).toBe('/learn');
      // Choosing another island mid-voyage does not redirect the boat.
      act(() => island('mars').click());
      expect(island('hkico-papers').getAttribute('aria-pressed')).toBe('true');
      act(() => { vi.advanceTimersByTime(799); });
      expect(where()).toBe('/learn');
      act(() => { vi.advanceTimersByTime(1); });
      expect(where()).toBe('/learn/lesson/hk1?class=cls&course=hk&unit=m-hk');
    } finally { vi.useRealTimers(); }
  });

  it('not calm: a second tap opens the lesson immediately with the class', () => {
    vi.useFakeTimers();
    try {
      show({ calm: false, locale: 'th' });
      act(() => island('hkico-papers').click());
      act(() => start().click());
      expect(where()).toBe('/learn');
      act(() => start().click());
      expect(where()).toBe('/learn/lesson/hk1?class=cls&course=hk&unit=m-hk');
      // The pending voyage timer must not navigate a second time.
      act(() => { vi.advanceTimersByTime(2000); });
      expect(where()).toBe('/learn/lesson/hk1?class=cls&course=hk&unit=m-hk');
    } finally { vi.useRealTimers(); }
  });
});

describe('Harbor flow: "Explore the islands in 3D" keeps the class', () => {
  const twoClasses = () => flowMap([{ id: 'cls', name: 'Class A', courseIds: ['hk', 'ck', 'ma', 'lu'] }, { id: 'cls-b', name: 'Class B', courseIds: ['hk', 'ck', 'ma', 'lu'] }]);
  it('links to the selector with this class whatever island or view is chosen, and opens it', () => {
    const t = show({ map: twoClasses(), classId: 'cls-b' });
    expect(sailLink().textContent).toContain(t.harborSail);
    expect(sailLink().getAttribute('href')).toBe(mapLink('cls-b'));
    expect(card().querySelector('.harbor-course-line')?.textContent).toContain('Class B');
    act(() => island('mars').click());
    act(() => viewButtons()[1]!.click());
    expect(sailLink().getAttribute('href')).toBe('/learn/courses?class=cls-b');
    expect(modulesLink().getAttribute('href')).toBe('/learn/courses?course=ma&class=cls-b');
    act(() => sailLink().click());
    expect(where()).toBe('/learn/courses?class=cls-b');
  });
});

describe.each(['en', 'th'] as const)('Harbor flow without WebGL (%s)', locale => {
  it('every island stays a real pressed/unpressed button with its name, never inside a canvas', () => {
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
    show({ locale });
    expect(islands()).toHaveLength(3);
    for (const item of islands()) {
      expect(item.tagName).toBe('BUTTON');
      expect(item.type).toBe('button');
      expect(['true', 'false']).toContain(item.getAttribute('aria-pressed'));
      expect(item.querySelector('.harbor-island-name')?.textContent?.trim().length).toBeGreaterThan(0);
      expect(item.closest('canvas')).toBeNull();
    }
    expect(islands().map(item => item.querySelector('.harbor-island-name')?.textContent)).toEqual(locale === 'th'
      ? ['อัศวินโค้ด', 'ฐานบนดาวอังคาร', 'ข้อสอบ HKICO']
      : ['Coding Knight', 'Mars Base', 'HKICO papers']);
    // Still usable: choosing works and the Start route follows.
    act(() => island('hkico-papers').click());
    expect(island('hkico-papers').getAttribute('aria-pressed')).toBe('true');
    expect(start().getAttribute('href')).toBe('/learn/lesson/hk1?class=cls&course=hk&unit=m-hk');
  });
});
