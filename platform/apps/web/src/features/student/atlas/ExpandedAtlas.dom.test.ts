// @vitest-environment jsdom
import { act, createElement as h } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { MemoryRouter, useLocation, useNavigate } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { HKICO_PAPERS_VERSION, restrictedPapers, SUPPLIED_SCRATCH_VERSION } from '@algorithmics/posn/catalog';
import { MARS_M1_VERSION } from '@algorithmics/posn/mars';
import * as auth from '../../auth/AuthProvider';
import * as prefs from '../../../lib/devicePrefs';
import * as courseMap from '../courseMap';
import * as highlights from '../highlights';
import { intros } from '../intro/introMemory';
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

it('offers the Atlas on the official course card and preserves the three paths on return', async () => {
  open('course=' + MARS_COURSE + '&class=B');
  await click('[data-course="hkico-papers"]');
  expect(all('.exp-pin')).toHaveLength(9);
  await click('[data-stop="hkico-python-set7-final"] button');
  expect(el('output')?.textContent).toContain('stop=hkico-python-set7-final');
  expect(el('.exp-back')?.getAttribute('href')).toBe('/learn/courses?course=' + PAPERS_COURSE + '&class=B');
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
  it.each([true, false])('keeps the official expedition and its map independent of the HKICO banner, Lite %s', async lite => {
    vi.stubGlobal('matchMedia', (media: string) => ({
      matches: lite && media.includes('max-width'), addEventListener() {}, removeEventListener() {},
    }));
    open('course=' + PAPERS_COURSE + '&class=B', lang, lite, lite ? 320 : 1440);
    expect(el('.exp')).not.toBeNull();
    expect(el('.quest-banner')?.dataset.wallpaper).toBe('hkico');
    expect(el('a[href="/learn/hkico-road?class=B"]')).not.toBeNull();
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
    await click('.quest-motion-hit');
    expect(el('[data-layer="char"] img')?.getAttribute('src')).toContain('mars-m1-click-char.webp');
    await click('.quest-map');
    expect(all('.exp-pin')).toHaveLength(5);
  });
});

for (const lang of ['en','th']) for (const lite of [true,false]) {
  describe(lang + (lite ? ' Lite' : ' Full'), () => {
    it.each([1440,390,320])('handles Mars at %i, including locked and completed stops', async width => {
      open('course=' + MARS_COURSE + '&unit=' + MARS_MODULE + '&class=B&view=atlas', lang, lite, width);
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
