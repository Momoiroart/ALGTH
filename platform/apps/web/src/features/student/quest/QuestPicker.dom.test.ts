// @vitest-environment jsdom
// Drop 2.1 · choose a module here, choose a lesson only on its map.
import { act, createElement as h } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { MemoryRouter, useLocation } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { studentEn } from '../../../i18n/student.en';
import { studentTh } from '../../../i18n/student.th';
import { courseSelection, withQuestClass, type CourseMap, type MapLesson } from '../courseMapModel';
import { CourseCards } from './CourseCards';
import { QuestPicker } from './QuestPicker';
import { intros } from '../intro/introMemory';

const knight = { id: 'ck', slug: 'coding-knight', title: { en: 'Coding Knight', th: 'อัศวินนักโค้ด' } };
const m1 = { id: 'm1', courseId: 'ck', title: { en: 'Coding Knight Island', th: 'เกาะ Coding Knight' }, sortOrder: 1 };
const m2 = { id: 'm2', courseId: 'ck', title: { en: 'Guardian Path', th: 'เส้นทางผู้พิทักษ์' }, sortOrder: 2 };
const lesson = (id: string, slug: string, moduleId: string, sortOrder: number, state: MapLesson['state']): MapLesson =>
  ({ id, slug, title: { en: `Quest ${id}`, th: `ภารกิจ ${id}` }, courseId: 'ck', moduleId, sortOrder, state });
const lessons: MapLesson[] = [
  lesson('a', 'ck-l1', 'm1', 1, 'completed'), lesson('b', 'ck-l2', 'm1', 2, 'current'), lesson('c', 'ck-l3', 'm1', 3, 'locked'),
  lesson('d', 'ck-l6', 'm2', 1, 'locked'), lesson('e', 'ck-l7', 'm2', 2, 'locked'),
];
const map: CourseMap = { classes: [{ id: 'B', name: 'Class B', courseIds: ['ck'] }], elsewhere: [], courses: [knight], modules: [m1, m2], lessons, byClass: new Map([['B', lessons]]) };

let host: HTMLDivElement; let root: Root;
// The first-time intros have their own tests (QuestIntros.dom.test.ts); here they count as seen.
const seenAll = () => { for (const feature of ['quest.scroll', 'quest.talk', 'quest.course-switcher']) intros.mark('guest', feature); };
beforeEach(() => { vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true); seenAll(); host = document.body.appendChild(document.createElement('div')); root = createRoot(host); });
afterEach(() => { act(() => root.unmount()); host.remove(); vi.unstubAllGlobals(); });

function Where() { return h('output', null, useLocation().pathname + useLocation().search); }
function show(locale: 'en' | 'th' = 'en', unit = '') {
  const t = locale === 'th' ? studentTh : studentEn;
  act(() => root.render(h(MemoryRouter, { initialEntries: ['/learn/courses?course=ck&class=B'] },
    h(QuestPicker, { map, course: knight, modules: [m1, m2], lessons, classId: 'B', locale, t, unit, calm: true }), h(Where))));
  return t;
}
const q = <T extends Element = HTMLElement>(selector: string) => host.querySelector<T>(selector);
const all = (selector: string) => [...host.querySelectorAll<HTMLElement>(selector)];

it.each([0, 1, 4, 8])('renders the appropriate course links for %i courses', count => {
  const courses = Array.from({ length: count }, (_, i) => ({ id: `c${i}`, slug: `fixture-${i}`, title: { en: `Course ${i}` } }));
  act(() => root.render(h(MemoryRouter, null, h(CourseCards, { courses, current: 'c0', unit: 'm1',
    lessons: [], classId: 'B', lang: 'en', t: studentEn, id: 'fixture' }))));
  const cards = all('a.quest-course-card');
  expect(cards).toHaveLength(count < 2 ? 0 : count);
  if (cards.length) {
    expect(cards[0]?.getAttribute('href')).toBe('/learn/courses?course=c0&unit=m1&class=B');
    expect(cards.at(-1)?.getAttribute('href')).toBe(`/learn/courses?course=c${count - 1}&class=B`);
    cards.at(-1)?.focus();
    expect(document.activeElement).toBe(cards.at(-1));
  }
});

it('keeps class scope on course cards and drops stale course/unit on a class switch', () => {
  const secondCourse = { id: 'other', slug: 'other', title: { en: 'Other' } };
  const inA = { ...lessons[0]!, id: 'a-only', courseId: 'other', moduleId: 'other-unit', state: 'completed' as const };
  const inB = { ...inA, id: 'b-only', state: 'locked' as const };
  const scopedMap: CourseMap = { ...map, courses: [knight, secondCourse], classes: [
    { id: 'A', name: 'A', courseIds: ['other'] }, { id: 'B', name: 'B', courseIds: ['ck', 'other'] },
  ], lessons: [...lessons, inA, inB], byClass: new Map([['A', [inA]], ['B', [...lessons, inB]]]) };
  const params = new URLSearchParams('course=ck&unit=m1&class=B');
  const scope = courseSelection(scopedMap, params);
  act(() => root.render(h(MemoryRouter, null, h(QuestPicker, { map: scopedMap, course: knight, modules: [m1],
    lessons: scope.source, scopedCourses: scope.courses, classId: 'B', locale: 'en', t: studentEn, unit: 'm1', calm: true }))));
  expect(q('a.quest-course-card[data-course="other"] small')?.textContent).toBe(studentEn.questCourseLessons(0, 1));
  expect(withQuestClass(scopedMap, params, 'B').toString()).toBe(params.toString());
  const next = withQuestClass(scopedMap, params, 'A');
  expect(next.toString()).toBe('class=A');
  expect(courseSelection(scopedMap, next).courses).toEqual([secondCourse]);
});

describe.each(['en', 'th'] as const)('Quest List Picker (%s)', locale => {
  it('heads the page like the mock: back to the harbour, course and class, the title', () => {
    const t = show(locale);
    expect(q('a.quest-back')?.getAttribute('href')).toBe('/learn?class=B');
    expect(q('a.quest-back')?.textContent).toContain(t.questBack);
    expect(q('.quest-course-line')?.textContent).toBe(`${knight.title[locale]} / Class B`);
    expect(q('h1')?.textContent).toBe(t.questTitle);
  });

  it('lists the modules as cards with their number, title and progress, the current one chosen', () => {
    const t = show(locale);
    const cards = all('.quest-list-item');
    // Coding Knight modules carry their world titles (knightWorldTitle), never the raw module record name.
    expect(cards.map(card => card.querySelector('.quest-list-title')?.lastChild?.textContent)).toEqual([t.knightWorldTitles.knight, t.knightWorldTitles.knightFrost]);
    expect(cards[0]!.getAttribute('aria-pressed')).toBe('true');
    expect(cards[0]!.textContent).toContain(t.questModuleNumber(1));
    expect(cards[0]!.textContent).toContain(t.questLessonsDone(1, 3));
    expect(cards[1]!.textContent).toContain(t.questLocked);
  });


  it('selects a module with one map action and no duplicate or direct lesson link', () => {
    const t = show(locale);
    expect(q('.quest-modules, .quest-banner a, a[href^="/learn/lesson/"]')).toBeNull();
    expect(all('.quest-list-item')).toHaveLength(2);
    expect(all('.quest-list-item').every(row => row.getAttribute('aria-controls') === q('.quest-card')?.id)).toBe(true);
    expect(q('.quest-card h2')?.textContent).toBe(t.knightWorldTitles.knight);
    expect(q('.quest-start')?.getAttribute('href')).toBe('/learn/courses?course=ck&unit=m1&class=B&view=atlas');
  });

  it('explains an entirely locked module and cannot launch it', () => {
    const t = show(locale, 'm2');
    expect(q('.quest-list-item[aria-pressed=true]')?.textContent).toContain(t.questLocked);
    expect(q('.quest-locked')?.textContent).toContain(t.questLockedWhy);
    expect(q('.quest-start')).toBeNull();
  });
});

describe('Module choice', () => {
  it('choosing another module switches the banner, the list and the URL, keeping the class', () => {
    show();
    act(() => all('.quest-list-item')[1]!.click());
    expect(q('output')?.textContent).toBe('/learn/courses?course=ck&unit=m2&class=B');
  });

  it('opens on the module in the URL', () => {
    show('en', 'm2');
    expect(all('.quest-list-item')[1]!.getAttribute('aria-pressed')).toBe('true');
    expect(q('.quest-card h2')?.textContent).toBe(studentEn.knightWorldTitles.knightFrost);
  });

  it('the banner tells the module story and walks place → problem → result with Talk', () => {
    const t = show();
    const banner = q('.quest-banner')!;
    expect(banner.querySelector('h2')?.textContent).toBe(t.questWorlds['ck-m1'].heading);
    expect(banner.querySelector('.quest-banner-line')?.textContent).toBe(t.questWorlds['ck-m1'].place);
    const talk = banner.querySelector<HTMLButtonElement>('.quest-banner-hit')!;
    expect(banner.dataset.beat).toBe('place');
    act(() => talk.click());
    expect(banner.dataset.beat).toBe('problem');
    expect(q('a.quest-start')?.getAttribute('href')).toBe('/learn/courses?course=ck&unit=m1&class=B&view=atlas');
    expect(q('a.quest-start')?.textContent).toContain(t.questMap);
  });

  // Quest 09-11 (plan 11): M2's last beat is its own outcome (snow, castle, tower), never M1's lantern line.
  it.each(['en', 'th'] as const)('M2 (%s): Talk ends on the frost outcome, M1 keeps the lantern result', locale => {
    const t = show(locale, 'm2');
    const hit = q<HTMLButtonElement>('.quest-banner-hit')!;
    act(() => hit.click()); act(() => hit.click());
    expect(q('.quest-banner')?.dataset.beat).toBe('result');
    const m2Line = q('.quest-banner-line')?.textContent ?? '';
    expect(m2Line).toBe(t.questModuleResult['ck-m2']);
    expect(m2Line).not.toMatch(/lantern|ตะเกียง/i);
    act(() => root.unmount()); root = createRoot(host);
    show(locale);
    const hit1 = q<HTMLButtonElement>('.quest-banner-hit')!;
    act(() => hit1.click()); act(() => hit1.click());
    expect(q('.quest-banner-line')?.textContent).toBe(t.questWorlds['ck-m1'].cave);
  });

  it.each(['en', 'th'] as const)('names Kit and the module guest in words (%s): M1 guardian + crab, M2 baby dragon', locale => {
    const t = show(locale);
    expect(q('.quest-banner .quest-sr')?.textContent).toBe(t.questBannerCast['ck-m1']);
    act(() => root.unmount()); root = createRoot(host);
    show(locale, 'm2');
    expect(q('.quest-banner .quest-sr')?.textContent).toBe(t.questBannerCast['ck-m2']);
  });
});

describe('Quest List Picker against the mock (self-score wip-1)', () => {
  it('names the class even when the URL carries none (one class here)', () => {
    act(() => root.render(h(MemoryRouter, { initialEntries: ['/learn/courses?course=ck'] },
      h(QuestPicker, { map, course: knight, modules: [m1, m2], lessons, classId: '', locale: 'en', t: studentEn, calm: true }))));
    expect(q('.quest-course-line')?.textContent).toBe('Coding Knight / Class B');
  });

  // Owner #7242 ("Course switcher is still drop down listed") and #11777 Q3 ก: every course as a picture card, no select.
  it('offers the learner\'s other courses as a row of picture cards, keeping the class', () => {
    const luau = { id: 'lu', slug: 'luau', title: { en: 'Luau', th: 'Luau' } };
    const mars = { id: 'ma', slug: 'mars', title: { en: 'Mars Academy', th: 'Mars Academy' } };
    const three: CourseMap = { ...map, courses: [knight, luau, mars] };
    act(() => root.render(h(MemoryRouter, { initialEntries: ['/learn/courses?course=ck&class=B'] },
      h(QuestPicker, { map: three, course: knight, modules: [m1, m2], lessons, classId: 'B', locale: 'en', t: studentEn, calm: true }), h(Where))));
    expect(q('select.quest-course-select')).toBeNull();
    const nav = q('nav.quest-courses')!;
    expect(nav.getAttribute('aria-labelledby') && document.getElementById(nav.getAttribute('aria-labelledby')!)?.textContent).toBe(studentEn.questCourseCards);
    const cards = all('a.quest-course-card');
    expect(cards.map(card => card.querySelector('strong')?.textContent)).toEqual(['Coding Knight', 'Luau', 'Mars Academy']);
    expect(cards.map(card => card.getAttribute('href'))).toEqual(['/learn/courses?course=ck&class=B', '/learn/courses?course=lu&class=B', '/learn/courses?course=ma&class=B']);
    expect(cards[0]!.getAttribute('aria-current')).toBe('page');
    expect(cards[0]!.textContent).toContain(studentEn.questCourseHere);
    // The Lobby banner stills dress Coding Knight and Mars; other courses wear their cover.
    expect(cards[0]!.querySelector('img')?.getAttribute('src')).toContain('course-ck-overlook-wide');
    expect(cards[2]!.querySelector('img')?.getAttribute('src')).toContain('course-mars-wide');
    act(() => cards[1]!.click());
    expect(q('output')?.textContent).toBe('/learn/courses?course=lu&class=B');
  });
  it('one course: no course row at all', () => {
    show();
    expect(q('nav.quest-courses')).toBeNull();
  });

  it('a module outside CK M1-M2 keeps the module\'s cut-out island, not a framed illustration', () => {
    const luau = { id: 'lu', slug: 'luau', title: { en: 'Luau', th: 'Luau' } };
    const lm = { id: 'lm', courseId: 'lu', title: { en: 'Luau 1', th: 'Luau 1' }, sortOrder: 1 };
    const one: MapLesson[] = [{ id: 'z', slug: 'find-the-platform', title: { en: 'Z', th: 'Z' }, courseId: 'lu', moduleId: 'lm', sortOrder: 1, state: 'ready' }];
    act(() => root.render(h(MemoryRouter, null, h(QuestPicker, { map: { ...map, courses: [luau], modules: [lm], lessons: one, byClass: new Map([['B', one]]) }, course: luau, modules: [lm], lessons: one, classId: 'B', locale: 'en', t: studentEn, calm: true }))));
    expect(q('.quest-banner')?.dataset.wallpaper).toBeUndefined();
    expect(q('.quest-banner-art')?.getAttribute('src')).toContain('island-train');
    expect(q('.quest-start')?.getAttribute('href')).toBe('/learn/courses?course=lu&unit=lm&class=B&view=3d');
  });
});

// Owner #11777 Q4 ก / Q5 ข: one living module banner for Coding Knight M1 and M2 (Wallpaper Engine scene), with its
// still picture for Lite / reduced motion / no WebGL. No second (course) banner, no framed island on top of it.
describe('Quest List Picker module banner (CK M1-M2)', () => {
  it('M1 and M2 carry their own wallpaper key; still mode shows the still, never a canvas', () => {
    show();
    const banner = q('.quest-banner')!;
    expect(banner.dataset.wallpaper).toBe('ck-m1');
    expect(banner.dataset.scene).toBe('layers');
    expect(q('.quest-motion')?.dataset.phase).toBe('still');
    expect(q('.quest-motion-still')?.getAttribute('src')).toContain('ck-m1-still.webp');
    expect(q('.quest-banner-scene')).toBeNull();
    expect(q('.quest-banner-art')).toBeNull();
    expect(all('.quest-banner')).toHaveLength(1);
    act(() => root.unmount()); root = createRoot(host);
    show('en', 'm2');
    expect(q('.quest-banner')?.dataset.wallpaper).toBe('ck-m2');
    expect(q('.quest-motion-still')?.getAttribute('src')).toContain('ck-m2-still.webp');
  });
  it('the accessible scene trigger advances the text without animating the still in Lite', () => {
    const t = show();
    expect(q('.quest-talk')).toBeNull();
    const talk = q<HTMLButtonElement>('.quest-banner-hit')!;
    expect(talk.getAttribute('aria-label')).toBe(t.harborTalk('Kit'));
    act(() => talk.click());
    expect(q('.quest-banner')!.dataset.bursting).toBeUndefined();
    expect(q('.quest-motion')?.dataset.phase).toBe('still');
    expect(q('.quest-banner')?.dataset.beat).toBe('problem');
    act(() => talk.click()); act(() => talk.click());
    expect(q('.quest-banner')?.dataset.beat).toBe('result');
  });
});
describe('Module scroll', () => {
  it('every CK M1-M2 quest has a goal line in both languages, as a verb phrase', () => {
    for (const slug of ['ck-l1', 'ck-l2', 'ck-l3', 'ck-l4', 'ck-l5', 'ck-l6', 'ck-l7', 'ck-l8']) {
      expect(studentEn.questGoalLines[slug], slug).toMatch(/^[A-Z][a-z]+ /);
      expect(studentTh.questGoalLines[slug], slug).toBeTruthy();
    }
  });
  it('choosing a different module unrolls the scroll again (an animation key, no new card)', () => {
    show();
    const before = q('.quest-card')!.dataset.unroll;
    act(() => all('.quest-list-item')[1]!.click());
    expect(q('.quest-card')!.dataset.unroll).not.toBe(before);
  });
});
describe('Quest List Picker first screen on a phone', () => {
  it.each(['en', 'th'] as const)('keeps frost captions short beside the map in %s', lang => {
    vi.stubGlobal('matchMedia', (media: string) => ({
      matches: media.includes('max-width'), addEventListener() {}, removeEventListener() {},
    }));
    const t = show(lang, 'm2');
    for (const caption of lang === 'th' ? ['คิตพบกุญแจ', 'ประตูปราสาทเปิดแล้ว'] : ['Kit finds a key.', 'The gate opens!']) {
      act(() => q<HTMLButtonElement>('.quest-motion-hit')!.click());
      expect(q('.quest-banner-line')?.textContent).toBe(caption);
      expect(q('.quest-locked')?.textContent).toContain(t.questLockedWhy);
      expect(q('.quest-motion-still')?.getAttribute('src')).toContain('ck-m2-peek.webp');
    }
  });

  it.each([true, false])('keeps source order on stacked=%s', stacked => {
    vi.stubGlobal('matchMedia', () => ({ matches: stacked, addEventListener() {}, removeEventListener() {} }));
    show();
    expect(all('.quest > *').map(node => node.classList[0])).toEqual(['quest-head', 'quest-stage']);
    expect(all('.quest-stage > *').map(node => node.classList[0])).toEqual(['quest-banner', 'quest-list', 'quest-card']);
    expect(all('.quest-start')).toHaveLength(1);
  });
  it('wide CSS: list left of the card under a full-width banner, only from 1011 px', async () => {
    const { readFileSync } = await import('node:fs');
    const { join } = await import('node:path');
    const css = readFileSync(join(__dirname, 'quest-picker.css'), 'utf8');
    expect(css).toMatch(/@media \(min-width: 1011px\) \{\s*\.quest-stage \{[^}]*grid-template-areas: "banner banner" "list card";/);
    expect(css).toMatch(/\.quest-stage > \.quest-list \{ grid-area: list;/);
    expect(css).toMatch(/\.quest-stage \{ display: grid; grid-template-columns: minmax\(0, 1fr\);/);
    // Short laptops (4dec4b9d run: Start 13-48 px under the fold at 1366/1011x768): spacing only, Start keeps 52 px.
    const short = css.slice(css.indexOf('@media (min-width: 1011px) and (max-height: 800px)'));
    expect(short).toMatch(/\.quest-stage > \.quest-banner\[data-wallpaper\] \{ min-height: 132px;/);
    expect(short.slice(0, short.indexOf('\n}'))).not.toMatch(/quest-start[^{]*\{[^}]*(min-height|height)/);
    expect(css).toMatch(/\.quest-start \{[^}]*min-height: 52px;/);
  });
  // Impeccable 24/40 (WCAG 1.4.11 / 1.4.3): the empty progress track and the row state word must stay visible.
  it('progress track has a lamp rim on the sea, and the row state word is darker than plain muted', async () => {
    const { readFileSync } = await import('node:fs');
    const { join } = await import('node:path');
    const css = readFileSync(join(__dirname, 'quest-picker.css'), 'utf8');
    // A border, not a box-shadow: Lite strips every box-shadow app-wide (lantern.css), which hid the bar in Edge (dced367f).
    expect(css).toMatch(/\.quest-bar \{[^}]*border: 1\.5px solid color-mix\(in oklab, var\(--map-lamp\) 70%, var\(--map-harbor-sea\)\);/);
    expect(css.slice(css.indexOf('.quest-bar {'), css.indexOf('}', css.indexOf('.quest-bar {')))).not.toMatch(/box-shadow/);
    expect(css).toMatch(/\.quest-list-state \{[^}]*color: color-mix\(in oklab, var\(--color-muted\) 75%, var\(--color-ink\)\);/);
  });
  it.each(['th', 'en'] as const)('one phone banner with a working Talk button, no floating cue or island link (%s)', locale => {
    vi.stubGlobal('matchMedia', (query: string) => ({ matches: query.includes('max-width') && !query.includes('max-height'), addEventListener() {}, removeEventListener() {} }));
    const t = show(locale);
    expect(all('.quest-banner')).toHaveLength(1);
    expect(q('.quest-peek, .quest-explore, .quest-banner-cue')).toBeNull();
    expect(q('.quest-start')?.textContent).toBe(t.questMap);
    const hit = q<HTMLButtonElement>('.quest-banner-hit')!;
    expect(hit.getAttribute('aria-label')).toBe(t.harborTalk(locale === 'th' ? 'คิต' : 'Kit'));
    for (const line of [t.questWorlds['ck-m1'].trail, t.questWorlds['ck-m1'].cave]) {
      act(() => hit.click());
      expect(q('.quest-banner-line')?.textContent).toBe(line);
      expect(q('.quest-banner-cue')).toBeNull();
    }
  });
  it.each(['th', 'en'] as const)('retitles the HKICO Python card only, retaining class and course (%s)', locale => {
    const t = locale === 'th' ? studentTh : studentEn;
    const courses = [knight, { id: 'exam', slug: 'hkico-python', title: { en: 'HKICO Python' } },
      { id: 'scratch', slug: 'hkico-scratch', title: { en: 'HKICO Scratch' } }];
    act(() => root.render(h(MemoryRouter, null, h(QuestPicker, { map: { ...map, courses }, course: knight,
      modules: [m1, m2], lessons, unit: 'm2', classId: 'B', locale, t, calm: true }))));
    expect(all('.quest-course-card strong').map(el => el.textContent).slice(1))
      .toEqual([locale === 'th' ? 'HKICO เส้นทางสอบหลวง' : "HKICO Scholar's Road", 'HKICO Scratch']);
    expect(q('[data-course="hkico-python"]')?.getAttribute('href')).toBe('/learn/courses?course=exam&class=B');
    expect(q('.quest-start')).toBeNull();
    expect(q('.quest-banner-cue, .quest-explore')).toBeNull();
  });
  it('never re-orders with CSS order', async () => {
    const { readFileSync } = await import('node:fs');
    const { join } = await import('node:path');
    expect(readFileSync(join(__dirname, 'quest-picker.css'), 'utf8')).not.toMatch(/\border\s*:/);
  });
});
