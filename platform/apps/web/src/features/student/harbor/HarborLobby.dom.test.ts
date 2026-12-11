// @vitest-environment jsdom
// S1 Harbor (Owner #8674/#8735; target: Harbor round 2 #7055/#7064 + #7242 pictures 1/5/6). The Lobby is a harbour:
// a sea of the learner's own course islands with a Map/List switch, a story card for the chosen island, and a gift row.
import { act, createElement as h } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { MemoryRouter, useLocation } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { studentEn } from '../../../i18n/student.en';
import { studentTh } from '../../../i18n/student.th';
import type { CourseMap, MapLesson } from '../courseMap';
import { HarborLobby } from './HarborLobby';

const auth = vi.hoisted(() => ({ locale: 'en' as 'en' | 'th', student: null, profile: null }));
vi.mock('../../auth/AuthProvider', () => ({ useAuth: () => auth }));

const course = (id: string, slug: string, en: string) => ({ id, slug, title: { en, th: en } });
const lesson = (id: string, slug: string, courseId: string, moduleId: string, sortOrder: number, state: MapLesson['state']): MapLesson =>
  ({ id, slug, title: { en: `L ${id}`, th: `บท ${id}` }, courseId, moduleId, sortOrder, state });

function harbourMap(count = 4): CourseMap {
  // Owner #10624: the Lobby sea shows Coding Knight, Mars and the HKICO real-exam papers only; Luau and the others stay
  // in the map data (and on /learn/courses) but never on this sea.
  const all = [course('hk', 'hkico-papers', 'HKICO papers'), course('ck', 'coding-knight', 'Coding Knight'), course('ma', 'mars', 'Mars Base'), course('lu', 'luau', 'Luau Lab'),
    course('c5', 'hkico-blockly', 'HKICO Blockly'), course('c6', 'hkico-scratch', 'HKICO Scratch'), course('c7', 'posn-python', 'POSN Python'), course('c8', 'luau-2', 'Luau Two')].slice(0, count);
  const modules = all.map((item, index) => ({ id: `m-${item.id}`, courseId: item.id, title: { en: `World ${index + 1}`, th: `โลก ${index + 1}` }, sortOrder: 1 }));
  const lessons = all.flatMap(item => item.id === 'ck'
    ? [lesson('ck1', 'ck-l1', 'ck', 'm-ck', 1, 'completed'), lesson('ck2', 'ck-l2', 'ck', 'm-ck', 2, 'current'), lesson('ck3', 'ck-l3', 'ck', 'm-ck', 3, 'locked')]
    : [lesson(`${item.id}1`, `${item.slug}-1`, item.id, `m-${item.id}`, 1, 'ready'), lesson(`${item.id}2`, `${item.slug}-2`, item.id, `m-${item.id}`, 2, 'locked')]);
  return { classes: [{ id: 'cls', name: 'Class A', courseIds: all.map(item => item.id) }], elsewhere: [], courses: all, modules, lessons, byClass: new Map([['cls', lessons]]) };
}

let host: HTMLDivElement;
let root: Root;
beforeEach(() => { vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true); host = document.body.appendChild(document.createElement('div')); root = createRoot(host); });
afterEach(() => { act(() => root.unmount()); host.remove(); vi.unstubAllGlobals(); });

function show(map = harbourMap(), locale: 'en' | 'th' = 'en', calm = true) {
  auth.locale = locale;
  const t = locale === 'th' ? studentTh : studentEn;
  act(() => root.render(h(MemoryRouter, null, h(HarborLobby, { map, classId: 'cls', t, calm, sideQuests: h('button', { type: 'button', className: 'probe-side-quests' }, 'side') }))));
  return t;
}
const islands = () => [...host.querySelectorAll<HTMLButtonElement>('.harbor-island')];
const island = (slug: string) => islands().find(item => item.dataset.course === slug)!;
const card = () => host.querySelector<HTMLElement>('.harbor-dispatch')!;

describe.each(['en', 'th'] as const)('Harbor Lobby (%s)', locale => {
  it('titles the page as the harbour and keeps the side quests and My World one tap away', () => {
    const t = show(harbourMap(), locale);
    expect(host.querySelector('h1')?.textContent).toBe(t.harborTitle);
    // Round-2 title exactly (Director S1-LOBBY-MOCK-89023 b).
    expect(t.harborTitle).toBe(locale === 'th' ? 'ท่าเรือนักเรียน' : 'Student Harbor');
    expect(host.querySelector('.harbor-intro')?.textContent).toContain(t.harborSubtitle);
    expect(host.querySelector('.harbor-intro .probe-side-quests')).not.toBeNull();
    expect(host.querySelector('.harbor-intro a[href="/learn/world"]')?.textContent).toContain(t.myWorld);
  });

  it('draws one island per Lobby course (Coding Knight, Mars, HKICO papers) and starts on the course of the lesson the learner is in', () => {
    const t = show(harbourMap(), locale);
    expect(islands().map(island => island.dataset.course)).toEqual(['coding-knight', 'mars', 'hkico-papers']);
    // Owner #10624: a course outside the three never gets an island here, in Map or List.
    expect(host.querySelector('.harbor-island[data-course="luau"]')).toBeNull();
    expect(islands().filter(island => island.getAttribute('aria-pressed') === 'true').map(island => island.dataset.course)).toEqual(['coding-knight']);
    expect(card().querySelector('h2')?.textContent).toBe(locale === 'th' ? 'บท ck2' : 'L ck2');
    expect(card().querySelector<HTMLAnchorElement>('a.harbor-start')?.getAttribute('href')).toBe('/learn/lesson/ck2?class=cls&course=ck&unit=m-ck');
    expect(card().querySelector('a.harbor-start')?.textContent).toContain(t.continueQuest);
    expect(card().querySelector('.harbor-progress')?.textContent).toContain(t.lessonsDoneOf(1, 3));
    expect([...card().querySelectorAll('.harbor-steps > li')].map(step => step.getAttribute('data-state'))).toEqual(['done', 'next', 'ahead']);
    expect(card().querySelector<HTMLAnchorElement>('a.harbor-modules')?.getAttribute('href')).toBe('/learn/courses?course=ck&class=cls');
  });
});

describe('Harbor Lobby choosing a course', () => {
  it('choosing an island moves the story card, the route and the progress to that course without leaving the page', () => {
    const t = show();
    act(() => island('hkico-papers').click());
    expect(island('hkico-papers').getAttribute('aria-pressed')).toBe('true');
    expect(island('coding-knight').getAttribute('aria-pressed')).toBe('false');
    expect(card().querySelector('.harbor-course-line')?.textContent).toContain('HKICO papers');
    expect(card().querySelector('.harbor-course-line')?.textContent).toContain('Class A');
    expect(card().querySelector('h2')?.textContent).toBe('L hk1');
    expect(card().querySelector('a.harbor-start')?.getAttribute('href')).toBe('/learn/lesson/hk1?class=cls&course=hk&unit=m-hk');
    expect(card().querySelector('a.harbor-start')?.textContent).toContain(t.startQuest);
    expect(card().querySelector('.harbor-progress')?.textContent).toContain(t.lessonsDoneOf(0, 2));
    expect(host.querySelector('.harbor-sea')?.getAttribute('data-selected')).toBe('hkico-papers');
    expect(host.querySelector('.harbor-route path')?.getAttribute('d')).toMatch(/^M /);
  });

  it('lists the same courses in List view and keeps the choice when switching back', () => {
    const t = show();
    const [mapButton, listButton] = [...host.querySelectorAll<HTMLButtonElement>('.harbor-view-switch button')];
    expect(mapButton?.textContent).toBe(t.harborMap); expect(listButton?.textContent).toBe(t.harborList);
    expect(mapButton?.getAttribute('aria-pressed')).toBe('true');
    act(() => listButton!.click());
    expect(listButton?.getAttribute('aria-pressed')).toBe('true');
    expect(host.querySelector('.harbor-sea')?.getAttribute('data-view')).toBe('list');
    // The list holds the same three courses as the map.
    expect(islands().map(item => item.dataset.course)).toEqual(['coding-knight', 'mars', 'hkico-papers']);
    act(() => island('mars').click());
    act(() => mapButton!.click());
    expect(island('mars').getAttribute('aria-pressed')).toBe('true');
    expect(card().querySelector('.harbor-course-line')?.textContent).toContain('Mars Base');
  });

  // Owner #11127: the Coding Knight card is the Overlook; Talk names the next of the eight worlds.
  it('the talk button has Kit point to the next world', () => {
    const t = show();
    act(() => island('coding-knight').click());
    const talk = card().querySelector<HTMLButtonElement>('.harbor-talk')!;
    expect(talk.getAttribute('aria-label')).toBe(t.harborTalk('Kit'));
    expect(card().dataset.wallpaper).toBe('ck-overlook');
    // Self-score: the first line sets the scene; it never repeats the page subtitle.
    expect(card().querySelector('.harbor-guide')?.textContent).toBe(t.harborOverlookLine);
    expect(card().querySelector('.harbor-guide')?.textContent).not.toBe(t.harborSubtitle);
    act(() => talk.click());
    expect(card().querySelector('.harbor-guide')?.textContent).toMatch(/^"Next stop: /);
    expect(card().querySelector('.harbor-dispatch-art')?.getAttribute('data-talk')).toMatch(/^[1-7]$/);
  });
});

describe('Harbor Lobby setting sail (Director 02:16: the boat follows the route on Start, skippable)', () => {
  function Where() { return h('output', null, useLocation().pathname); }
  function sail(calm: boolean) {
    auth.locale = 'en';
    act(() => root.render(h(MemoryRouter, { initialEntries: ['/learn'] }, h(HarborLobby, { map: harbourMap(), classId: 'cls', t: studentEn, calm, sideQuests: null }), h(Where))));
  }
  const where = () => host.querySelector('output')?.textContent;
  const start = () => host.querySelector<HTMLAnchorElement>('a.harbor-start')!;

  it('sails the boat along the chosen route, then opens the lesson', () => {
    vi.useFakeTimers();
    try {
      sail(false);
      act(() => start().click());
      expect(host.querySelector('.harbor-sea')?.getAttribute('data-sailing')).toBe('true');
      expect(where()).toBe('/learn');
      act(() => { vi.advanceTimersByTime(900); });
      expect(where()).toBe('/learn/lesson/ck2');
    } finally { vi.useRealTimers(); }
  });

  it('a second tap skips the voyage', () => {
    vi.useFakeTimers();
    try {
      sail(false);
      act(() => start().click());
      act(() => start().click());
      expect(where()).toBe('/learn/lesson/ck2');
    } finally { vi.useRealTimers(); }
  });

  it('calm motion opens the lesson at once', () => {
    sail(true);
    act(() => start().click());
    expect(where()).toBe('/learn/lesson/ck2');
    expect(host.querySelector('.harbor-sea')?.hasAttribute('data-sailing')).toBe(false);
  });
});

describe('Harbor Lobby sizes of the fleet', () => {
  it.each([[1, 1], [4, 3], [8, 3]])('with %i courses draws %i islands (never more than the three Lobby courses), each a real button with the course name', (count, drawn) => {
    show(harbourMap(count));
    expect(islands()).toHaveLength(drawn);
    expect(islands().every(island => island.type === 'button' && island.textContent!.length > 0)).toBe(true);
  });

  it('with no course says so instead of an empty sea', () => {
    const t = show({ ...harbourMap(0) });
    expect(islands()).toHaveLength(0);
    expect(host.textContent).toContain(t.noLessons);
  });

  it('shows the gift row only for real new rewards, opening My World (Director 01:15: no shop in this release)', () => {
    show();
    expect(host.querySelector('.harbor-gift')).toBeNull();
    expect(host.textContent).not.toMatch(/shop|ร้าน/i);
    auth.locale = 'en';
    act(() => root.render(h(MemoryRouter, null, h(HarborLobby, { map: harbourMap(), classId: 'cls', t: studentEn, calm: true, newRewards: 2, sideQuests: null }))));
    const gift = host.querySelector<HTMLElement>('.harbor-gift')!;
    expect(gift.querySelector('h2')?.textContent).toBe(studentEn.harborGiftTitle);
    expect(gift.textContent).toContain(studentEn.harborGiftLine(2));
    expect(gift.querySelector('a')?.getAttribute('href')).toBe('/learn/world');
  });

  it('offers a clear way from the harbour overview into the 3D course selector', () => {
    const t = show();
    const sail = host.querySelector<HTMLAnchorElement>('a.harbor-sail')!;
    expect(sail.textContent).toContain(t.harborSail);
    // AppSheet 70a315a0 (Director 7274b626): the 3D link and subtitle use explore wording, never sail.
    expect(`${t.harborSail} ${t.harborSubtitle}`).not.toMatch(/sail|ล่อง/i);
    expect(sail.getAttribute('href')).toBe('/learn/courses?class=cls');
  });

  it('when everything open is done, the card says so and opens the course map', () => {
    const map = harbourMap(1);
    const done = { ...map, lessons: map.lessons.map(item => ({ ...item, state: 'completed' as const })) };
    const t = show(done);
    expect(card().textContent).toContain(t.allDone);
    expect(card().querySelector('a.harbor-start')?.getAttribute('href')).toBe('/learn/courses?course=hk&class=cls');
  });
});

// QA #9217 / PLAN_NOW 16 checks #1: at 375×812 the main Start/Continue is in the first screen. On phones the compact
// story card leads and the islands follow; choosing an island brings the card back into view.
describe('Harbor Lobby first screen on a phone', () => {
  // The card's lead on a phone comes from document order (QA 9233 below), never from a CSS order that keyboard users
  // would not follow.
  it('never re-orders the voyage with CSS order', async () => {
    const { readFileSync } = await import('node:fs');
    const { join } = await import('node:path');
    for (const file of ['harbor-lobby.css', '../chart/course-destinations.css'])
      expect(readFileSync(join(__dirname, file), 'utf8')).not.toMatch(/order:\s*-?\d/);
  });

  it('choosing an island on a phone scrolls the story card into view', () => {
    const scroll = vi.fn();
    vi.stubGlobal('matchMedia', (query: string) => ({ matches: /max-width/.test(query), addEventListener() {}, removeEventListener() {} }));
    Element.prototype.scrollIntoView = scroll;
    show();
    vi.stubGlobal('requestAnimationFrame', (run: FrameRequestCallback) => { run(0); return 0; });
    act(() => islands()[2]!.click());
    expect(scroll).toHaveBeenCalled();
  });
});

// QA #9233 / PLAN_NOW §12 check 6: keyboard order follows the visual order. On a phone the card is drawn first, so it is
// first in the document there (not only re-ordered by CSS); on wider screens the sea comes first, as drawn.
describe('Harbor Lobby keyboard order matches what is drawn', () => {
  const order = () => [...host.querySelectorAll('.harbor-voyage > *')].map(node => node.classList[0]);
  it('phone: story card first, then the sea', () => {
    vi.stubGlobal('matchMedia', (query: string) => ({ matches: /max-width/.test(query), addEventListener() {}, removeEventListener() {} }));
    show();
    expect(order()).toEqual(['harbor-dispatch', 'harbor-atlas']);
  });
  it('wide: the sea, then the story card', () => {
    vi.stubGlobal('matchMedia', () => ({ matches: false, addEventListener() {}, removeEventListener() {} }));
    show();
    expect(order()).toEqual(['harbor-atlas', 'harbor-dispatch']);
  });
});

// QA #9246: crossing 720 ↔ 721 px must not remount the story card (focus and the Talk beat stay).
describe('Harbor Lobby across the phone breakpoint', () => {
  it('keeps the focused Talk button and its story beat when the layout switches', () => {
    let phone = false; const listeners: (() => void)[] = [];
    vi.stubGlobal('matchMedia', (query: string) => ({ get matches() { return /max-width/.test(query) && phone; }, addEventListener: (_: string, run: () => void) => listeners.push(run), removeEventListener() {} }));
    show();
    const talk = card().querySelector<HTMLButtonElement>('.harbor-talk')!;
    talk.focus(); act(() => talk.click());
    const said = card().querySelector('.harbor-guide')?.textContent;
    expect(said).toMatch(/^"Next stop: /);
    act(() => { phone = true; listeners.forEach(run => run()); });
    expect(document.activeElement).toBe(talk);
    expect(card().querySelector('.harbor-guide')?.textContent).toBe(said);
    act(() => { phone = false; listeners.forEach(run => run()); });
    expect(document.activeElement).toBe(talk);
    expect(card().querySelector('.harbor-guide')?.textContent).toBe(said);
  });
});

// QA #9307: Start must be in the first screen wherever the layout is stacked (harbour ≤1180 px, so 768 too), and at
// 320×700 the compact card leaves room above the bottom bar.
describe('Harbor Lobby first screen when stacked (QA 9307)', () => {
  it('puts the card first at every stacked width, not only on phones', () => {
    const asked: string[] = [];
    vi.stubGlobal('matchMedia', (query: string) => { asked.push(query); return { matches: /max-width/.test(query), addEventListener() {}, removeEventListener() {} }; });
    show();
    expect(asked).toContain('(max-width: 1180px)');
    expect([...host.querySelectorAll('.harbor-voyage > *')].map(node => node.classList[0])).toEqual(['harbor-dispatch', 'harbor-atlas']);
  });
  it('keeps the card cover short on the narrowest phones', async () => {
    const { readFileSync } = await import('node:fs');
    const { join } = await import('node:path');
    const css = readFileSync(join(__dirname, 'harbor-lobby.css'), 'utf8');
    expect(css).toMatch(/@media \(max-width: 360px\) \{[^@]*\.harbor-dispatch-art \{ height: 76px; \}/);
  });
});

// Hallmark floor 2 (S1-QA-9339 skill evidence): motion uses transform/opacity only — never transition left/top/width/height.
it('never animates layout properties in the harbour or selector stylesheets', async () => {
  const { readFileSync } = await import('node:fs');
  const { join } = await import('node:path');
  for (const file of ['harbor-lobby.css', '../chart/course-destinations.css'])
    expect(readFileSync(join(__dirname, file), 'utf8')).not.toMatch(/transition:[^;]*\b(left|top|width|height)\b|transition:\s*all/);
});

// QA #9397: at 320×700 the first screen showed Start but no way to the islands. When stacked, the title row carries an
// "Island map" jump beside Side quests that brings the Map/List bar into view and focuses it; Start stays first.
describe('Harbor Lobby way to the islands in the first screen (QA 9397)', () => {
  const stacked = () => vi.stubGlobal('matchMedia', (query: string) => ({ matches: /max-width/.test(query), addEventListener() {}, removeEventListener() {} }));
  it.each(['en', 'th'] as const)('stacked (%s): the title row links to the My courses bar and focuses it', locale => {
    stacked();
    const scrolled: Element[] = [];
    Element.prototype.scrollIntoView = function (this: Element) { scrolled.push(this); };
    const t = show(harbourMap(), locale);
    const jump = host.querySelector<HTMLAnchorElement>('.harbor-intro-actions a.harbor-jump')!;
    expect(jump.textContent).toContain(t.harborJump);
    // Short visible word, fuller name; the visible word is inside the name (WCAG 2.5.3).
    expect(jump.getAttribute('aria-label')).toBe(t.harborJumpLabel);
    expect(t.harborJumpLabel.toLowerCase()).toContain(t.harborJump.toLowerCase());
    const atlas = host.querySelector('.harbor-atlas')!;
    expect(jump.getAttribute('href')).toBe(`#${atlas.id}`);
    act(() => jump.click());
    const bar = atlas.querySelector<HTMLElement>('.harbor-atlas-bar h2')!;
    expect(document.activeElement).toBe(bar);
    expect(scrolled).toContain(atlas);
    // Start keeps its place: the story card still leads the voyage.
    expect(host.querySelector('.harbor-voyage > *')?.classList.contains('harbor-dispatch')).toBe(true);
  });
  it('wide: no jump, the sea is already beside the card', () => {
    vi.stubGlobal('matchMedia', () => ({ matches: false, addEventListener() {}, removeEventListener() {} }));
    show();
    expect(host.querySelector('a.harbor-jump')).toBeNull();
  });
});

it('short wide screens (school laptop 1366x657) keep the card banner short so Start fits the first screen', async () => {
  const { readFileSync } = await import('node:fs');
  const { join } = await import('node:path');
  const css = readFileSync(join(__dirname, 'harbor-lobby.css'), 'utf8');
  const block = /@media \(min-width: 1181px\) and \(max-height: 720px\) \{([\s\S]*?)\n\}/.exec(css)?.[1] ?? '';
  expect(block).toMatch(/\.harbor-dispatch-art \{[^}]*height: clamp\(120px, 24vh, 160px\)/);
  // The card's banner row had a 180 px minimum, so shrinking the banner alone moved nothing (matrix 09d94318).
  expect(block).toMatch(/\.harbor-dispatch \{[^}]*grid-template-rows: auto auto/);
});
