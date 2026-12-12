// @vitest-environment jsdom
// Director 97db32fc (review of c361bfa1): the module banner's last Talk beat (result) must tell each module's own story on
// every way in. M2 (ck-l6..l8) ends on snow / castle / dragon tower, M1 keeps its lanterns, through the normal route and an
// old ?unit= link, in Full, Lite and no-WebGL. A Coding Knight module that matches no world (no wallpaper key) falls back to
// the chosen quest's own goal line, never M1's lantern line unless that quest is the camp (ck-l1).
import { act, createElement as h } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { MemoryRouter } from 'react-router';
import { STORY_BURST_MS } from './QuestBannerLayers';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import * as auth from '../../auth/AuthProvider';
import * as devicePrefs from '../../../lib/devicePrefs';
import { studentEn } from '../../../i18n/student.en';
import { studentTh } from '../../../i18n/student.th';
import * as courseMap from '../courseMap';
import * as harborScene from '../harbor/useHarborScene';
import * as highlights from '../highlights';
import { intros } from '../intro/introMemory';
import { StudentHome } from '../StudentHome';
import type { CourseMap, MapLesson } from '../courseMapModel';

// Full with WebGL mounts the living banner; jsdom has no WebGL, so a stub scene stands in (the line is page copy).
vi.mock('./moduleWallpaper', () => ({ mountModuleWallpaper: () => ({ talk() {}, dispose() {} }) }));

const lesson = (id: string, slug: string, moduleId: string, sortOrder: number, state: MapLesson['state']): MapLesson =>
  ({ id, slug, title: { en: `Quest ${id}`, th: `ภารกิจ ${id}` }, courseId: 'knight', moduleId, sortOrder, state });
const lessons = [
  lesson('a', 'ck-l1', 'camp', 1, 'completed'), lesson('b', 'ck-l2', 'camp', 2, 'current'),
  lesson('f6', 'ck-l6', 'frost', 1, 'current'), lesson('f7', 'ck-l7', 'frost', 2, 'locked'), lesson('f8', 'ck-l8', 'frost', 3, 'locked'),
  // A teacher-made module that matches no Coding Knight world: no wallpaper key.
  lesson('m5', 'ck-l5', 'mixed', 1, 'completed'), lesson('m6', 'ck-l6', 'mixed', 2, 'current'),
  lesson('c1', 'ck-l1', 'mixcamp', 1, 'current'), lesson('c7', 'ck-l7', 'mixcamp', 2, 'locked'),
];
const map: CourseMap = {
  classes: [{ id: 'A', name: 'Class A', courseIds: ['knight'] }],
  elsewhere: [],
  courses: [{ id: 'knight', slug: 'coding-knight', title: { en: 'Coding Knight', th: 'Coding Knight' } }],
  modules: ['camp', 'frost', 'mixed', 'mixcamp'].map((id, index) => ({ id, courseId: 'knight', title: { en: id, th: id }, sortOrder: index + 1 })),
  lessons,
  byClass: new Map([['A', lessons]]),
};

type Mode = 'full' | 'lite' | 'no-webgl';
let host: HTMLDivElement; let root: Root;
beforeEach(() => {
  vi.useFakeTimers();
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  Element.prototype.scrollIntoView ??= () => {};
  for (const feature of ['quest.scroll', 'quest.talk', 'quest.course-switcher']) intros.mark('guest', feature);
  vi.spyOn(courseMap, 'useCourseMap').mockReturnValue({ data: map, isPending: false, isError: false } as ReturnType<typeof courseMap.useCourseMap>);
  vi.spyOn(highlights, 'useHighlights').mockReturnValue({ data: undefined } as ReturnType<typeof highlights.useHighlights>);
  host = document.body.appendChild(document.createElement('div')); root = createRoot(host);
});
afterEach(() => { act(() => root.unmount()); host.remove(); vi.restoreAllMocks(); vi.unstubAllGlobals(); vi.useRealTimers(); });

function open(query: string, locale: 'en' | 'th', mode: Mode) {
  vi.spyOn(auth, 'useAuth').mockReturnValue({ locale, session: { user: { id: 'synthetic-result-beat' } }, profile: null, student: null,
    roles: ['student'], status: 'ready' } as unknown as ReturnType<typeof auth.useAuth>);
  const prefs = devicePrefs.getDevicePrefs();
  vi.spyOn(devicePrefs, 'useDevicePrefs').mockReturnValue({ ...prefs, lite: mode === 'lite', reducedMotion: false });
  vi.spyOn(harborScene, 'webglAvailable').mockReturnValue(mode !== 'no-webgl');
  act(() => root.unmount()); root = createRoot(host);
  act(() => root.render(h(MemoryRouter, { initialEntries: ['/learn/courses' + query] }, h(StudentHome, { courseList: true }))));
}
/** Talk to the end of the banner story (place -> problem -> result) and read the line. */
function resultLine() {
  const hit = host.querySelector<HTMLButtonElement>('.quest-banner-hit')!;
  act(() => hit.click());
  // The approved M1 pack ignores repeated input while the first trail is still sweeping.
  act(() => { vi.advanceTimersByTime(STORY_BURST_MS); });
  act(() => hit.click());
  expect(host.querySelector<HTMLElement>('.quest-banner')?.dataset.beat).toBe('result');
  return host.querySelector('.quest-banner-line')?.textContent ?? '';
}
const LANTERN = /lantern|ตะเกียง|โคม/i;

describe.each(['en', 'th'] as const)('result beat (%s)', locale => {
  const t = locale === 'th' ? studentTh : studentEn;
  describe.each(['full', 'lite', 'no-webgl'] as const)('%s', mode => {
    it.each([['normal route', '?course=knight&unit=frost&class=A'], ['old ?unit= link', '?unit=frost&class=A']])('M2 via %s ends on snow, castle and tower', (_, query) => {
      open(query, locale, mode);
      expect(host.querySelector<HTMLElement>('.quest-banner')?.dataset.wallpaper).toBe('ck-m2');
      const line = resultLine();
      expect(line).toBe(t.questModuleResult['ck-m2']);
      expect(line).not.toMatch(LANTERN);
    });
    it.each([['normal route', '?course=knight&unit=camp&class=A'], ['old ?unit= link', '?unit=camp&class=A']])('M1 via %s keeps its lantern result', (_, query) => {
      open(query, locale, mode);
      expect(host.querySelector<HTMLElement>('.quest-banner')?.dataset.wallpaper).toBe('ck-m1');
      expect(resultLine()).toBe(t.questWorlds['ck-m1'].cave);
    });
  });

  it('a Coding Knight module with no wallpaper key ends on the chosen quest\'s own goal, not the lantern line', () => {
    open('?course=knight&unit=mixed&class=A', locale, 'lite');
    expect(host.querySelector<HTMLElement>('.quest-banner')?.dataset.wallpaper).toBeUndefined();
    const line = resultLine();
    expect(line).toBe(t.questGoalLines['ck-l6']);
    expect(line).not.toMatch(LANTERN);
  });

  it('with no wallpaper key, the camp quest (ck-l1) keeps the lantern result', () => {
    open('?course=knight&unit=mixcamp&class=A', locale, 'no-webgl');
    expect(host.querySelector<HTMLElement>('.quest-banner')?.dataset.wallpaper).toBeUndefined();
    expect(resultLine()).toBe(t.harborResult('coding-knight'));
  });
});
