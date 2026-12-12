// @vitest-environment jsdom
import { act, createElement as h } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { MemoryRouter, Route, Routes, useLocation, useNavigate } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import * as records from './hallRecords';
import { hallEntries, personalBest, scratchLanterns } from './hallRecords';
import { HKICO_PAPERS_VERSION, restrictedPapers, SUPPLIED_SCRATCH_COURSE, SUPPLIED_SCRATCH_VERSION } from '@algorithmics/posn/catalog';
import { MARS_M1_VERSION } from '@algorithmics/posn/mars';
import * as auth from '../../auth/AuthProvider';
import * as prefs from '../../../lib/devicePrefs';
import * as courseMap from '../courseMap';
import * as highlights from '../highlights';
import { intros } from '../intro/introMemory';
import { HkicoAtlasRedirect, hkicoAtlasLink } from './HkicoAtlasRedirect';
import { StudentHome } from '../StudentHome';
import type { CourseMap, MapLesson } from '../courseMapModel';
import { findRestrictedTest } from '../players/restrictedTests';
import { expansionFor, MARS_COURSE, MARS_MODULE, marsPlaces, marsStops, openStop, PAPERS_COURSE, paperStops, paperTracks } from './expansion';

const papers = restrictedPapers.filter(p => p.contentVersion === HKICO_PAPERS_VERSION);
const v2 = papers.every(p => {
  const test = findRestrictedTest(p.slug);
  return test && 'set' in test && test.set === p.set;
});
const mars: MapLesson[] = marsPlaces.map((p, i) => ({
  id: p.lessonId ?? 'runtime-exhibition', slug: p.slug, moduleId: MARS_MODULE, courseId: MARS_COURSE,
  title: p.name, state: i === 0 ? 'completed' : i === 3 ? 'locked' : 'ready', sortOrder: i+1, contentVersion: MARS_M1_VERSION,
}));
const exam: MapLesson[] = papers.map(p => ({
  id: p.lessonId, slug: p.slug, courseId: PAPERS_COURSE, moduleId: paperTracks.find(t => t.language === p.language)!.moduleId,
  sortOrder: p.set, contentVersion: p.contentVersion, title: { en: p.slug }, state: 'ready',
}));
const marsCourse = { id: MARS_COURSE, slug: 'mars', title: { en: 'Mars Academy' } };
const examCourse = { id: PAPERS_COURSE, slug: 'hkico-papers', title: { en: 'HKICO papers' } };
const map: CourseMap = {
  classes: ['A','B'].map(id => ({ id, name: id, courseIds: [MARS_COURSE, PAPERS_COURSE] })), elsewhere: [],
  courses: [marsCourse, examCourse],
  modules: [{ id: MARS_MODULE, courseId: MARS_COURSE, title: { en: 'Mars' }, sortOrder: 1 },
    ...paperTracks.map((t,i) => ({ id: t.moduleId, courseId: PAPERS_COURSE, title: { en: t.title }, sortOrder: i+1 }))],
  lessons: [...mars, ...exam],
  byClass: new Map([['A', [...mars.slice(0,4), ...exam]], ['B', [...mars, ...exam]]]),
};

let host: HTMLDivElement, root: Root;
const el = (s: string) => host.querySelector<HTMLElement>(s);
const all = (s: string) => [...host.querySelectorAll<HTMLElement>(s)];
const click = async (s: string) => { await act(async () => { el(s)!.click(); }); };
function Where() {
  const location = useLocation();
  const navigate = useNavigate();
  return h('output', { onClick: () => navigate(-1) }, location.pathname + location.search);
}
beforeEach(() => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  Element.prototype.scrollIntoView ??= () => {};
  for (const f of ['quest.scroll', 'quest.talk', 'quest.course-switcher']) intros.mark('guest', f);
  vi.spyOn(courseMap, 'useCourseMap').mockReturnValue({ data: map, isPending: false, isError: false } as ReturnType<typeof courseMap.useCourseMap>);
  vi.spyOn(highlights, 'useHighlights').mockReturnValue({ data: undefined } as ReturnType<typeof highlights.useHighlights>);
  host = document.body.appendChild(document.createElement('div'));
  root = createRoot(host);
});
afterEach(() => {
  act(() => root.unmount());
  host.remove();
  document.documentElement.removeAttribute('data-lite');
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

function open(search: string, locale = 'en', lite = false, width = 1440) {
  vi.stubGlobal('innerWidth', width);
  vi.stubGlobal('innerHeight', width === 1440 ? 900 : width === 390 ? 844 : 640);
  vi.spyOn(auth, 'useAuth').mockReturnValue({ locale, session: { user: { id: 'atlas-fixture' } }, profile: null, student: null,
    roles: ['student'], status: 'ready' } as unknown as ReturnType<typeof auth.useAuth>);
  vi.spyOn(prefs, 'useDevicePrefs').mockReturnValue({ ...prefs.getDevicePrefs(), lite, reducedMotion: false });
  document.documentElement.toggleAttribute('data-lite', lite);
  act(() => root.render(h(MemoryRouter, { initialEntries: ['/learn/courses?' + search] },
    h(StudentHome, { courseList: true }), h(Where))));
}

it('returns earned seals to their pins, keeping the special class and never launching a paper', async () => {
  // jsdom lacks the native dialog methods. Focus restoration by the browser is a Preview check.
  const dialog = HTMLDialogElement.prototype;
  dialog.showModal ??= function () { this.open = true; };
  dialog.close ??= function () { this.open = false; };
  const course = { id: 'extra', slug: SUPPLIED_SCRATCH_COURSE, title: {} };
  const special = restrictedPapers.find(p => p.language === 'scratch' && p.set === 7)!;
  const row = { ...exam[0]!, courseId: course.id, id: special.lessonId, slug: special.slug, contentVersion: special.contentVersion };
  const data = { ...map, courses: [...map.courses, course],
    classes: [...map.classes, { id: 'C', name: 'Class C', courseIds: [course.id] }],
    byClass: new Map(map.byClass).set('C', [row]) };
  vi.mocked(courseMap.useCourseMap).mockReturnValue({ data, isPending: false, isError: false } as ReturnType<typeof courseMap.useCourseMap>);
  vi.spyOn(records, 'readRecord').mockImplementation(async ({ paper }) => ({
    paper, sealed: !paper.marked || paper === special,
    best: paper === special ? { score: 0, total: 14 } : undefined,
  }));
  open('course=' + PAPERS_COURSE + '&view=atlas', 'en', true, 320);
  await click('.hall-gate');
  expect(all('.hall-seal')).toHaveLength(3);
  await click('.hall-seal[aria-label*="Indigo seal · Blockly"]');
  expect(el('dialog')).toBeNull();
  expect(document.activeElement).toBe(el('[data-stop="hkico-blockly-set6-final"] .exp-pin'));
  expect(el('output')?.textContent).toContain('view=atlas&stop=hkico-blockly-set6-final');
  await click('.hall-gate');
  await click('.hall-seal[aria-label*="Vermilion seal · Scratch · Set 7"]');
  expect(el('dialog, a.atlas-start, .exp-pin[aria-pressed=true]')).toBeNull();
  expect(document.activeElement).toBe(el('.hall-lantern[data-set="7"][aria-current]'));
  expect(el('output')?.textContent).toContain('view=atlas&stop=' + special.slug + '&scratchClass=C');
  expect(el('.exp-card h2')?.textContent).toBe('Scratch · Set 7');
  await click('button.atlas-start');
  expect(el('.hall-enter')?.textContent).toBe('Class C');
  expect(el('output')?.textContent).toContain('/learn/courses?');
});

it('resolves class-only Scratch stages without changing official scopes or filtering the return map', () => {
  const supplied = restrictedPapers.filter(p => p.contentVersion === SUPPLIED_SCRATCH_VERSION);
  const courseId = 'd1000000-0000-4000-8000-000000000008';
  const special = supplied.map(p => ({ ...exam[0]!, courseId, id: p.lessonId, slug: p.slug, contentVersion: p.contentVersion }));
  const scoped: CourseMap = {
    ...map, courses: [...map.courses, { id: courseId, slug: SUPPLIED_SCRATCH_COURSE, title: {} }],
    classes: map.classes.map(group => ({ ...group, courseIds: [courseId] })),
    byClass: new Map([['A', special], ['B', [{ ...special[0], state: 'locked' }, { ...special[1], contentVersion: 'wrong' }]]]),
  };
  expect(scratchLanterns(scoped, 'B').every(item => !item.classes.length)).toBe(true);
  const entries = hallEntries(paperStops(exam), scratchLanterns(scoped, ''));
  expect(entries.filter(e => e.classId === '').map(e => e.paper)).toEqual(papers);
  expect(entries.filter(e => e.classId === 'A').map(e => e.paper)).toEqual(supplied);
  for (const paper of supplied) {
    const params = new URL(hkicoAtlasLink('A', paper.slug), 'https://example.test').searchParams;
    expect(params.get('class')).toBeNull();
    expect(params.get('scratchClass')).toBe('A');
    expect(params.get('course')).toBe(PAPERS_COURSE);
    expect(params.get('stop')).toBe(paper.slug);
  }
  scoped.byClass.set('B', special);
  expect(hallEntries([], scratchLanterns(scoped, ''))).toEqual([]);
  expect(hallEntries([], scratchLanterns(scoped, 'B')).map(e => e.classId)).toEqual(['B','B']);
});

it('keeps a genuine zero and compares whole-paper bests with different marked totals', () => {
  const zero = { paper: papers[0], best: { score: 0, total: 20 }, sealed: true };
  const saved = { paper: papers.find(p => !p.marked)!, sealed: true };
  expect(personalBest([saved])).toBeUndefined();
  expect(personalBest([saved, zero])).toBe(zero);
  const special = { paper: restrictedPapers.find(p => p.language === 'scratch' && p.set === 7)!,
    best: { score: 13, total: 14 }, sealed: true };
  expect(personalBest([{ ...zero, best: { score: 18, total: 20 } }, special])).toBe(special);
});

it('uses only the nine exact V2 destinations or fails closed with the old adapter', () => {
  if (process.env.ATLAS_VERIFY_V2 === '1') expect(v2).toBe(true);
  expect(paperStops(exam)).toHaveLength(9);
  for (const stop of paperStops(exam)) {
    const href = openStop(stop, 'B');
    if (v2) expect(href).toBe('/learn/lesson/' + stop.paper!.lessonId);
    else expect(href).toBeUndefined();
  }
});

it('keeps the five Mars slots stable and does not invent a missing exhibition ID', () => {
  expect(marsPlaces[4]!.lessonId).toBeUndefined();
  expect(marsStops(mars.slice(0,4))).toHaveLength(4);
  const fifth = marsStops([{ ...mars[4]!, id: 'another-server-id', sortOrder: 17 }])[0]!;
  expect(fifth.index).toBe(4);
  expect(openStop(fifth, 'B')).toBe('/learn/lesson/another-server-id?class=B&course=' + MARS_COURSE + '&unit=' + MARS_MODULE);
  expect(marsStops([...mars].reverse()).map(s => s.index)).toEqual([0,1,2,3,4]);
  for (const invalid of [{id:''}, {moduleId:'next'}, {courseId:'wrong'}, {contentVersion:'other'}]) {
    expect(marsStops([{ ...mars[4]!, ...invalid }])).toHaveLength(0);
  }
  expect(marsStops([{ ...mars[0]!, id:'not-the-seeded-id' }])).toHaveLength(0);
  expect(marsStops([mars[4]!, mars[4]!])).toHaveLength(0);
  expect(marsStops([{ ...mars[4]!, id: exam[0]!.id }])).toEqual([]);
  expect(marsStops([{ ...mars[4]!, id: mars[0]!.id }])).toEqual([]);
  expect(expansionFor(marsCourse,'other')).toBeUndefined();
  expect(expansionFor({slug:'hkico-python',id:'legacy'},'')).toBeUndefined();
});

it('only allows official, open, version-matched rows, independently of order or selected class', () => {
  expect(papers).toHaveLength(9);
  expect(paperStops([...exam].reverse()).map(s => s.lesson.id)).toEqual(papers.map(p => p.lessonId));
  expect(paperStops(exam).filter(s => !s.paper!.marked).map(s => s.lesson.slug))
    .toEqual(['hkico-blockly-set6-final','hkico-python-set7-final']);
  const supplied = restrictedPapers.filter(p => p.contentVersion === SUPPLIED_SCRATCH_VERSION);
  expect(paperStops(supplied.map(p => ({ ...exam[0]!, slug: p.slug, id: p.lessonId, contentVersion: p.contentVersion })))).toEqual([]);
  for (const invalid of [{id:'wrong'}, {moduleId:'other'}, {courseId:'unrelated'}, {contentVersion:'old'}, {state:'locked' as const}]) {
    expect(paperStops([{ ...exam[0]!, ...invalid }])).toEqual([]);
  }
  expect(paperStops([exam[0]!,exam[0]!])).toEqual([]);
});

it('takes the real quest selection to Mars and returns without changing the class or lesson', async () => {
  open('course=' + MARS_COURSE + '&class=B');
  await click('.quest-map');
  expect(all('.exp-pin')).toHaveLength(5);
  await click('[data-stop="mars-m1l5"] button');
  expect(el('.atlas-start')?.getAttribute('href')).toContain('/learn/lesson/runtime-exhibition?class=B');
  await click('.exp-back');
  expect(el('.quest-start')?.getAttribute('href')).toContain('runtime-exhibition');
  await click('.quest-map');
  expect(el('[aria-pressed=true].exp-pin')?.parentElement?.dataset.stop).toBe('mars-m1l5');
  expect(el('output')?.textContent).toContain('class=B');
});

it('never draws a bridge across an unavailable lesson or across two different language tracks', () => {
  const lessons = exam.filter(row => row.slug !== 'hkico-blockly-set5-final');
  vi.mocked(courseMap.useCourseMap).mockReturnValue({ data: { ...map, lessons }, isPending: false, isError: false } as ReturnType<typeof courseMap.useCourseMap>);
  open('course=' + PAPERS_COURSE + '&view=atlas&stop=hkico-blockly-set5-final');
  expect(all('.exp-pin')).toHaveLength(8);
  expect(all('.atlas-trails g')).toHaveLength(4);
  expect(el('[data-stop="hkico-blockly-set5-final"]')).toBeNull();
  expect(el('[data-stop="hkico-blockly-set6-final"]')?.style.left).toBe('806px');
});

it('does not expose a lesson from another class, including by stop URL', () => {
  open('course=' + MARS_COURSE + '&unit=' + MARS_MODULE + '&class=A&view=atlas&stop=mars-m1l5');
  expect(all('.exp-pin')).toHaveLength(4);
  expect(el('[data-stop="mars-m1l5"]')).toBeNull();
  expect(el('.atlas-start')?.getAttribute('href')).not.toContain('runtime-exhibition');
});

it('switches to the official picker, then opens its map and restores the selected paper', async () => {
  open('course=' + MARS_COURSE + '&class=B');
  await click('[data-course="hkico-papers"]');
  expect(el('.quest-head .quest-courses')).not.toBeNull();
  expect(all('.scholar-sets button')).toHaveLength(9);
  expect(el('.exp')).toBeNull();
  expect(el('.expanded-atlas')).toBeNull();
  await click('.quest-map');
  expect(all('.exp-pin')).toHaveLength(9);
  await click('[data-stop="hkico-python-set7-final"] button');
  expect(el('output')?.textContent).toContain('stop=hkico-python-set7-final');
  expect(el('.exp-back')?.getAttribute('href')).toBe('/learn/courses?course=' + PAPERS_COURSE + '&class=B');
  await click('.exp-back');
  expect(el('.quest-card h2')?.textContent).toBe('Python · Set 7');
  expect(el('.quest-map')?.getAttribute('href')).toContain('stop=hkico-python-set7-final');
});

it('restores the selected paper on history return and never appends a class to an exam URL', async () => {
  open('course=' + PAPERS_COURSE + '&view=atlas&class=B');
  await click('[data-stop="hkico-blockly-set6-final"] button');
  expect(el('.exp-goal')?.textContent).toBe('This set is not scored.');
  if (!v2) {
    expect(el('.atlas-start')).toBeNull();
    return;
  }
  await click('.atlas-start');
  expect(el('output')?.textContent).toBe('/learn/lesson/' + papers[5]!.lessonId);
  await click('output');
  expect(el('.exp-pin[aria-pressed=true]')?.parentElement?.dataset.stop).toBe('hkico-blockly-set6-final');
  expect(el('output')?.textContent).toContain('class=B');
});

describe.each(['en', 'th'])('real course entry %s', lang => {
  it.each([true, false])('keeps the official paper picker and map independent of the HKICO scene trigger, Lite %s', async lite => {
    vi.stubGlobal('matchMedia', (media: string) => ({
      matches: lite && media.includes('max-width'), addEventListener() {}, removeEventListener() {},
    }));
    open('course=' + PAPERS_COURSE + '&class=B', lang, lite, lite ? 320 : 1440);
    expect(el('.exp')).toBeNull();
    expect(all('.quest-banner')).toHaveLength(1);
    expect(all('.scholar-sets button')).toHaveLength(9);
    expect(el('.quest-banner')?.dataset.wallpaper).toBe('hkico');
    expect(el('a[href^="/learn/hkico-road"]')).toBeNull();
    expect(el('.quest-map')?.getAttribute('href')).toBe(hkicoAtlasLink('B', papers[0]!.slug));
    await click('.quest-motion-hit');
    expect(el('.quest-motion')?.dataset.phase).toBe(lite ? 'still' : 'click');
    expect(el('.quest-motion ' + (lite ? 'img' : '[data-layer="char"] img'))?.getAttribute('src'))
      .toContain(lite ? 'hkico-peek.webp' : 'hkico-click-char.webp');
    await click('.quest-map');
    expect(all('.exp-pin')).toHaveLength(9);
    expect(el('output')?.textContent).toContain('class=B');
  });
  it('opens the painted Mars map from its own rover banner', async () => {
    open('course=' + MARS_COURSE + '&unit=' + MARS_MODULE + '&class=B', lang);
    expect(el('.quest-banner')?.dataset.wallpaper).toBe('mars-m1');
    await click('.quest-list-item');
    expect(el('.mars-quest-site img')?.getAttribute('src')).toContain('mars-m1l1.webp');
    await click('.quest-motion-hit');
    expect(el('[data-layer="char"] img')?.getAttribute('src')).toContain('mars-m1-click-char.webp');
    await act(async () => all('.quest-list-item')[1]!.click());
    expect(el('.quest-banner')?.dataset.beat).toBe('place');
    expect(el('.quest-motion')?.dataset.phase).toBe('idle');
    expect(el('.mars-quest-site img')?.getAttribute('src')).toContain('mars-m1l2.webp');
    expect(el('.quest-banner-line')?.textContent).toBe(lang === 'th' ? 'แผงโซลาร์รอพลังงาน' : 'Power the solar panels');
    await click('.quest-map');
    expect(all('.exp-pin')).toHaveLength(5);
  });
});

for (const lang of ['en','th']) for (const lite of [true,false]) {
  describe(lang + (lite ? ' Lite' : ' Full'), () => {
    it.each([1440,390,320])('handles Mars at %i, including locked and completed stops', async width => {
      open('course=' + MARS_COURSE + '&unit=' + MARS_MODULE + '&class=B&view=atlas', lang, lite, width);
      expect(el('.hk-rank')).toBeNull();
      expect(el('.atlas-plate')?.getAttribute('src')).toContain('mars-plate-' + width + '.webp');
      expect(all('.atlas-trails g')).toHaveLength(4);
      expect(el('.expanded-atlas')!.hasAttribute('data-calm')).toBe(lite);
      expect(el('.atlas-start')?.textContent).toContain(lang === 'th' ? 'เริ่มภารกิจ' : 'Start quest');
      for (const row of mars) {
        expect(el('[data-stop="' + row.slug + '"] .exp-site img')?.getAttribute('src')).toContain(row.slug + '.webp');
        await click('[data-stop="' + row.slug + '"] button');
        expect(el('.exp-pin[aria-pressed=true]')?.parentElement?.dataset.stop).toBe(row.slug);
        if (row.state === 'locked') expect(el('.atlas-start')).toBeNull();
        else expect(el('.atlas-start')?.getAttribute('href')).toContain('/learn/lesson/' + row.id + '?class=B');
      }
    });
    it.each([1440,390,320])('maps all nine official sets at %i and never opens the legacy player', async width => {
      open('course=' + PAPERS_COURSE + '&view=atlas&class=B', lang, lite, width);
      expect(all('.exp-key .hk-rank')).toHaveLength(1);
      expect(all('.hall-lantern').map(el => el.dataset.set)).toEqual(['6', '7']);
      expect(el('.hall-gate')?.getAttribute('aria-label')).toContain(lang === 'th' ? 'หอสอบหลวง' : 'Imperial Hall');
      expect(all('.hk-lamps i')).toHaveLength(9);
      expect(el('.atlas-plate')?.getAttribute('src')).toContain('hkico-plate-' + width + '.webp');
      expect(all('.atlas-trails g')).toHaveLength(6);
      expect(all('.exp-pin')).toHaveLength(9);
      expect(all('[data-paused=true]')).toHaveLength(2);
      expect(el('.expanded-atlas')!.hasAttribute('data-calm')).toBe(lite);
      for (const row of exam) {
        expect(el('[data-stop="' + row.slug + '"] .exp-site img')?.getAttribute('src')).toContain(row.slug + '.webp');
        await click('[data-stop="' + row.slug + '"] button');
        expect(el('.exp-pin[aria-pressed=true]')?.parentElement?.dataset.stop).toBe(row.slug);
        if (v2) {
          expect(el('.atlas-start')?.getAttribute('href')).toBe('/learn/lesson/' + row.id);
          expect(el('.atlas-start')?.textContent).toContain(lang === 'th' ? 'เปิดชุดสอบ' : 'Open paper');
          await click('.atlas-start');
          expect(el('output')?.textContent).toBe('/learn/lesson/' + row.id);
          await click('output');
          expect(el('.exp-pin[aria-pressed=true]')?.parentElement?.dataset.stop).toBe(row.slug);
        } else {
          expect(el('.atlas-start')).toBeNull();
          expect(el('.atlas-locked')?.textContent).toContain(lang === 'th' ? 'ห้องสอบยังไม่พร้อม' : 'Exam room unavailable');
        }
      }
    });
  });
}

it.each(['', '?class=B&view=3d&course=ignored&stop=hkico-python-set7-final'])('replaces the retired route with the official Atlas %s', async search => {
  const params = new URLSearchParams(search);
  const expected = '/learn/courses?course=' + PAPERS_COURSE + (search ? '&class=B' : '') + '&view=atlas'
    + (search ? '&stop=hkico-python-set7-final' : '');
  act(() => root.render(h(MemoryRouter, { initialEntries: ['/learn', '/learn/hkico-road' + search] },
    h(Routes, null,
      h(Route, { path: '/learn/hkico-road', element: h(HkicoAtlasRedirect) }),
      h(Route, { path: '*', element: h(Where) })))));
  expect(el('output')?.textContent).toBe(expected);
  expect(hkicoAtlasLink(params.get('class') ?? '', params.get('stop') ?? '')).toBe(expected);
  await click('output');
  expect(el('output')?.textContent).toBe('/learn');
});

const emblems = import.meta.glob<string>('../scholarsRoad/cultivation/hkico-rank-*.svg', {
  eager: true, query: '?url', import: 'default',
});
const ranks = [
  ['novice', 'ฝึกหัด', 'Novice'], ['disciple', 'ศิษย์สำนัก', 'Disciple'],
  ['scholar', 'บัณฑิต', 'Scholar'], ['grand-scholar', 'ปราชญ์หลวง', 'Grand Scholar'],
  ['algorithm-sage', 'เซียนอัลกอริทึม', 'Algorithm Sage'],
] as const;

describe.each(['th','en'])('official Atlas rank (%s)', lang => {
  it.each([0,1,2,3,4,5,6,7,8,9])('counts %i completed official sets from the signed-in map', count => {
    const markedFirst = [...exam.filter((_, i) => papers[i]!.marked), ...exam.filter((_, i) => !papers[i]!.marked)];
    const rows = markedFirst.map((row,i): MapLesson => ({
      ...row, state: i >= count ? 'ready' : i % 2 ? 'mastered' : 'completed',
    }));
    vi.mocked(courseMap.useCourseMap).mockReturnValue({
      data: { ...map, lessons: [...mars, ...rows] }, isPending: false, isError: false,
    } as ReturnType<typeof courseMap.useCourseMap>);
    open('course=' + PAPERS_COURSE + '&view=atlas&class=B', lang, count % 2 === 0, 320);
    const [tier, th, en] = ranks[[0,1,1,2,2,3,3,4,4,4][count]!]!;
    const badge = el('.exp-key .hk-rank')!;
    expect(badge.dataset.tier).toBe(tier);
    expect(badge.getAttribute('aria-label')).toBe(lang === 'th' ? th + ', โคม ' + count + '/9' : en + ', ' + count + '/9 lanterns');
    const emblem = emblems['../scholarsRoad/cultivation/hkico-rank-' + tier + '.svg'];
    expect(emblem).toBeTruthy();
    expect(badge.querySelector('img')?.getAttribute('src')).toBe(emblem);
    expect(all('.hk-lamps i')).toHaveLength(9);
    expect(all('.hk-lamps i[data-lit]')).toHaveLength(count);
    expect(all('.exp-pin')).toHaveLength(9);
    expect(el('canvas')).toBeNull();
  });
});

describe.each(['th', 'en'])('Quest Picker additions %s', lang => {
  it.each([1440, 390, 320])('offers only the nine official V2 papers in three labeled groups at %i', async width => {
    vi.stubGlobal('matchMedia', (media: string) => ({
      matches: media.includes('max-width') && width < 720, addEventListener() {}, removeEventListener() {},
    }));
    open('course=' + PAPERS_COURSE + '&class=B&unit=' + paperTracks[2]!.moduleId, lang, width === 320, width);
    expect(el('.course-map[data-view=quest] .quest-head .quest-course-card[aria-current=page]')).not.toBeNull();
    expect(el('.exp, .course-selection-bar, .quest-modules, canvas')).toBeNull();
    expect(all('.scholar-sets h3').map(h => h.textContent)).toEqual(['Scratch', 'Blockly', 'Python']);
    expect(all('.scholar-sets ol').map(o => o.querySelectorAll('button').length)).toEqual([3, 3, 3]);
    expect(el('.quest-stage .quest-list') !== null).toBe(width === 1440);
    const stops = paperStops(exam);
    for (const [i, stop] of stops.entries()) {
      await act(async () => all('.scholar-sets button')[i]!.click());
      expect(all('.scholar-sets [aria-pressed=true]')).toHaveLength(1);
      expect(el('.quest-card h2')?.textContent).toBe(stop.title[lang as 'en' | 'th']);
      expect(el('.quest-card-body > p:last-child')?.textContent).toBe(stop.goal[lang as 'en' | 'th']);
      expect(el('.quest-map')?.getAttribute('href')).toBe(hkicoAtlasLink('B', stop.lesson.slug));
      expect(el('.quest-start')?.getAttribute('href') ?? undefined).toBe(openStop(stop, 'B'));
      if (v2) {
        await click('.quest-start');
        expect(el('output')?.textContent).toBe('/learn/lesson/' + stop.lesson.id);
        await click('output');
        expect(el('.quest-card h2')?.textContent).toBe(stop.title[lang as 'en' | 'th']);
      }
    }
  });

  it('does not resurrect a missing, locked or wrong-version set through the picker URL', () => {
    const rows = exam.slice(1).map((row,i) => i === 0 ? { ...row, state: 'locked' as const }
      : i === 1 ? { ...row, contentVersion: 'wrong' } : row);
    vi.mocked(courseMap.useCourseMap).mockReturnValue({
      data: { ...map, lessons: [...mars,...rows] }, isPending: false, isError: false,
    } as ReturnType<typeof courseMap.useCourseMap>);
    open('course=' + PAPERS_COURSE + '&view=3d&stop=' + exam[1]!.slug, lang);
    expect(all('.scholar-sets button')).toHaveLength(6);
    expect(el('.quest-start')?.getAttribute('href')).not.toContain(exam[1]!.id);
    expect(el('.exp')).toBeNull();
  });

  it('gives all five Mars missions distinct objectives, actions and previews', async () => {
    const seeded = mars.map((row, i) => i === 4 ? { ...row, id: 'f3000000-0000-4000-8000-000000000005' } : row);
    vi.mocked(courseMap.useCourseMap).mockReturnValue({
      data: { ...map, lessons: seeded, byClass: new Map([['B', seeded]]) }, isPending: false, isError: false,
    } as ReturnType<typeof courseMap.useCourseMap>);
    open('course=' + MARS_COURSE + '&class=B&unit=' + MARS_MODULE, lang, true, 390);
    const copy = new Set<string>();
    for (const [index, button] of all('.quest-list-item').entries()) {
      await act(async () => button.click());
      expect(el('.mars-quest-site img')?.getAttribute('src')).toContain(seeded[index]!.slug + '.webp');
      expect(el('.quest-motion')?.dataset.phase).toBe('still');
      for (const selector of ['.quest-goal', '.quest-card-body h3 + p', '.quest-prop-full']) {
        const line = el(selector)?.textContent ?? '';
        expect(line.length).toBeGreaterThan(10);
        expect(line).not.toMatch(/สำรวจบทเรียนที่ครูเตรียมไว้ให้|explore the lessons/i);
        copy.add(line);
      }
    }
    expect(copy.size).toBe(15);
  });
});
