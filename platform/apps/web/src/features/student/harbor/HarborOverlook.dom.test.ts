// @vitest-environment jsdom
// Owner #11127 (concept A "The Overlook"): in the Lobby the Coding Knight card shows Kit on the cliff over the eight
// worlds (Full: the 3D scene; Lite, reduced motion, no WebGL: its still pictures). Talk to Kit names the next world from
// the learner's progress and tells the scene to light the trail to it. Start keeps the lesson and class link.
import { act, createElement as h } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { MemoryRouter } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { studentEn } from '../../../i18n/student.en';
import { studentTh } from '../../../i18n/student.th';
import { lessonLink, type MapLesson, type MapModule } from '../courseMapModel';
import { HarborDispatch } from './HarborDispatch';
import { CK_WORLDS, ckNextWorld } from './ckWorlds';
import { CK_COURSE_ID, CK_LANTERN_LESSON } from './lessonScenes';

const paper = vi.hoisted(() => ({ mounts: [] as { still: boolean }[], talk: vi.fn(), dispose: vi.fn(), cb: undefined as undefined | { onState(s: string): void } }));
vi.mock('./ckOverlook', () => ({
  mountCkOverlook: (_host: HTMLElement, init: { still: boolean }, cb: { onState(s: string): void }) => {
    paper.mounts.push(init); paper.cb = cb;
    return { talk: paper.talk, setPaused() {}, dispose: paper.dispose };
  },
}));
const banner = vi.hoisted(() => ({ mounts: 0 }));
vi.mock('./bannerScene', () => ({ mountBanner: () => { banner.mounts++; return { setBeat() {}, setPaused() {}, lightTo() {}, dispose() {} }; } }));

const course = { id: CK_COURSE_ID, slug: 'coding-knight', title: { en: 'Coding Knight', th: 'Coding Knight' } };
const modules: MapModule[] = [1, 2, 3].map(n => ({ id: `m${n}`, courseId: CK_COURSE_ID, title: { en: `World ${n}`, th: `โลก ${n}` }, sortOrder: n }));
const lesson = (id: string, moduleId: string, state: MapLesson['state'], sortOrder = 1): MapLesson => ({
  id, slug: id, title: { en: `Lesson ${id}`, th: `บท ${id}` }, courseId: CK_COURSE_ID, moduleId, sortOrder, state,
  ...(id === CK_LANTERN_LESSON.lessonId ? { contentVersion: CK_LANTERN_LESSON.contentVersion } : {}) });

let host: HTMLDivElement; let root: Root;
beforeEach(() => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  paper.mounts = []; paper.talk.mockClear(); paper.dispose.mockClear(); paper.cb = undefined; banner.mounts = 0;
  host = document.body.appendChild(document.createElement('div')); root = createRoot(host);
});
afterEach(() => { act(() => root.unmount()); host.remove(); vi.unstubAllGlobals(); });

async function show({ lessons = [lesson(CK_LANTERN_LESSON.lessonId, 'm1', 'ready')], scene = true, still = false, lobbyStory = true, locale = 'en' as 'en' | 'th' } = {}) {
  await act(async () => root.render(h(MemoryRouter, null, h(HarborDispatch, {
    id: 'card', course, lessons, modules, classId: 'cls-7', t: locale === 'th' ? studentTh : studentEn, locale, scene, still, lobbyStory }))));
  await act(async () => { await Promise.resolve(); await Promise.resolve(); });
}
const card = () => host.querySelector<HTMLElement>('.harbor-dispatch')!;
const talk = () => host.querySelector<HTMLButtonElement>('.harbor-story-dialogue .harbor-talk')!;
const guide = () => host.querySelector<HTMLElement>('.harbor-guide')!;
const cover = () => host.querySelector<HTMLImageElement>('.harbor-cover')!;

describe('Coding Knight Overlook in the Lobby (Full)', () => {
  it('mounts the Overlook scene, not the lantern camp, with its still underneath', async () => {
    await show();
    expect(paper.mounts).toEqual([{ still: false }]);
    expect(banner.mounts).toBe(0);
    expect(card().dataset.wallpaper).toBe('ck-overlook');
    expect(card().dataset.story).toBeUndefined();
    expect(cover().getAttribute('src')).toContain('course-ck-overlook-wide');
    expect(guide().textContent).toBe(studentEn.harborOverlookLine);
  });

  it('Talk to Kit names the next world and lights the trail to it; Start keeps the lesson and class', async () => {
    await show();
    const href = host.querySelector('a.harbor-start')!.getAttribute('href');
    expect(href).toBe(lessonLink(CK_LANTERN_LESSON.lessonId, 'cls-7', lesson(CK_LANTERN_LESSON.lessonId, 'm1', 'ready')));
    expect(talk().getAttribute('aria-label')).toBe('Talk to Kit');
    await act(async () => talk().click());
    expect(paper.talk).toHaveBeenLastCalledWith(1);
    expect(guide().textContent).toBe(studentEn.harborOverlookTalk('Meadow Pond'));
    expect(guide().getAttribute('aria-live')).toBe('polite');
    expect(host.querySelector<HTMLElement>('.harbor-dispatch-art')!.dataset.talk).toBe('1');
    expect(host.querySelector('a.harbor-start')!.getAttribute('href')).toBe(href);
  });

  it('a learner in world 2 is pointed to world 3 (Spider Cave)', async () => {
    await show({ lessons: [lesson('a', 'm1', 'completed'), lesson('b', 'm2', 'current', 2)] });
    await act(async () => talk().click());
    expect(paper.talk).toHaveBeenLastCalledWith(2);
    expect(guide().textContent).toBe(studentEn.harborOverlookTalk('Spider Cave'));
  });

  it('ready hides the still stand-in; a failed scene shows the still', async () => {
    await show();
    await act(async () => paper.cb!.onState('ready'));
    expect(host.querySelector<HTMLElement>('.harbor-dispatch-art')!.dataset.scene).toBe('ready');
    await act(async () => paper.cb!.onState('fallback'));
    expect(host.querySelector<HTMLElement>('.harbor-dispatch-art')!.dataset.scene).toBe('fallback');
    expect(cover().getAttribute('src')).toContain('course-ck-overlook-wide');
  });
});

describe('Coding Knight Overlook (Lite, no WebGL, reduced motion)', () => {
  it.each([{ scene: false }, { scene: true, still: true }])('shows the still of the same scene and keeps Talk in %o', async options => {
    await show({ ...options, locale: 'th' });
    expect(paper.mounts).toHaveLength(0);
    expect(cover().getAttribute('src')).toContain('course-ck-overlook-wide');
    expect(host.querySelector('source')!.getAttribute('srcset')).toContain('course-ck-overlook-mobile');
    expect(guide().textContent).toBe(studentTh.harborOverlookLine);
    await act(async () => talk().click());
    expect(guide().textContent).toBe(studentTh.harborOverlookTalk('บึงทุ่งหญ้า'));
  });

  it('every lesson locked: the "not open yet" line, the same picture', async () => {
    await show({ lessons: [lesson('x', 'm1', 'locked')], scene: false });
    expect(guide().textContent).toBe(studentEn.harborNoneOpenLine);
    expect(cover().getAttribute('src')).toContain('course-ck-overlook-wide');
  });
});

describe('outside the Lobby', () => {
  it('the course map card keeps the lantern camp', async () => {
    await show({ lobbyStory: false });
    expect(paper.mounts).toHaveLength(0);
    expect(banner.mounts).toBe(1);
    expect(card().dataset.wallpaper).toBeUndefined();
  });
});

describe('ckNextWorld (the CK8 world order)', () => {
  it('names the eight worlds camp first, Dragon Tower last', () => {
    expect(CK_WORLDS).toEqual(['camp', 'meadow', 'cave', 'bridge', 'volcano', 'frost', 'castle', 'tower']);
    expect([0, 1, 2, 3, 4, 5, 6, 7].map(studentEn.harborOverlookWorld)).toEqual(['the camp', 'Meadow Pond', 'Spider Cave', 'Autumn Bridge', 'the Volcano', 'Frost Peaks', 'the Castle', 'the Dragon Tower']);
    expect([0, 1, 2, 3, 4, 5, 6, 7].map(studentTh.harborOverlookWorld)).toHaveLength(8);
  });
  it('points one world ahead of the next lesson\'s module, never past the Dragon Tower', () => {
    expect(ckNextWorld(undefined, modules, CK_COURSE_ID)).toBe(1);
    expect(ckNextWorld({ moduleId: 'm1' }, modules, CK_COURSE_ID)).toBe(1);
    expect(ckNextWorld({ moduleId: 'm3' }, modules, CK_COURSE_ID)).toBe(3);
    expect(ckNextWorld({ moduleId: 'unknown' }, modules, CK_COURSE_ID)).toBe(1);
    const many = Array.from({ length: 10 }, (_, i) => ({ id: `w${i}`, courseId: CK_COURSE_ID, title: { en: '', th: '' }, sortOrder: i }));
    expect(ckNextWorld({ moduleId: 'w9' }, many, CK_COURSE_ID)).toBe(7);
    expect(ckNextWorld(undefined, modules, CK_COURSE_ID, true)).toBe(7);
  });
  it('Thai lines do not address the learner as คุณ, เธอ or นักเรียน', () => {
    for (const line of [studentTh.harborOverlookLine, studentTh.harborOverlookTalk(studentTh.harborOverlookWorld(3))]) expect(line).not.toMatch(/คุณ|เธอ|นักเรียน/);
  });
});
