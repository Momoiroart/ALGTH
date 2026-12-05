// @vitest-environment jsdom
// HARBOR-10328 CK-02..CK-05 (Owner #10328/#10381, plan #10321 §6): the Coding Knight lantern pilot on the story card.
// Only ck-l1 @ ck-l1-2026-11-v2 gets the layered scene: Talk walks the four lanterns (Kit points, one lights per press),
// Lite / reduced motion show the same lit route as words and the lit picture, and Start/Continue keeps the class link.
import { act, createElement as h } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { MemoryRouter } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { studentEn } from '../../../i18n/student.en';
import { studentTh } from '../../../i18n/student.th';
import { lessonLink, type MapLesson } from '../courseMapModel';
import { HarborDispatch } from './HarborDispatch';
import { CK_COURSE_ID, CK_LANTERN_LESSON, lessonScene } from './lessonScenes';

const banner = vi.hoisted(() => ({
  mounts: [] as { beat: number; still: boolean; scene?: unknown }[],
  setBeat: vi.fn(), lightTo: vi.fn(), dispose: vi.fn(), cb: undefined as undefined | { onState(s: string): void },
}));
vi.mock('./bannerScene', () => ({
  mountBanner: (_host: HTMLElement, init: { beat: number; still: boolean; scene?: unknown }, cb: { onState(s: string): void }) => {
    banner.mounts.push(init); banner.cb = cb;
    return { setBeat: banner.setBeat, lightTo: banner.lightTo, setPaused() {}, dispose: banner.dispose };
  },
}));

const CK_MODULE = 'e1900000-0000-4000-8000-000000000001';
const pilot: MapLesson = { id: CK_LANTERN_LESSON.lessonId, slug: 'ck-l1', title: { en: 'Level 1 · Light the camp', th: 'ด่านที่ 1 · จุดไฟให้แคมป์' },
  courseId: CK_COURSE_ID, moduleId: CK_MODULE, sortOrder: 1, state: 'ready', contentVersion: CK_LANTERN_LESSON.contentVersion };
const course = { id: CK_COURSE_ID, slug: 'coding-knight', title: { en: 'Coding Knight', th: 'Coding Knight' } };

let host: HTMLDivElement; let root: Root;
beforeEach(() => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  banner.mounts = []; banner.setBeat.mockClear(); banner.lightTo.mockClear(); banner.dispose.mockClear(); banner.cb = undefined;
  host = document.body.appendChild(document.createElement('div')); root = createRoot(host);
});
afterEach(() => { act(() => root.unmount()); host.remove(); vi.unstubAllGlobals(); });

async function show({ lesson = pilot, scene = true, still = false, classId = 'cls-7', locale = 'en', lobbyStory = false, placeholder }: {
  lesson?: MapLesson; scene?: boolean; still?: boolean; classId?: string; locale?: 'en' | 'th'; lobbyStory?: boolean; placeholder?: string } = {}) {
  await act(async () => root.render(h(MemoryRouter, null, h(HarborDispatch, {
    id: 'card', course, lessons: [lesson], modules: [], classId, t: locale === 'th' ? studentTh : studentEn, locale, scene, still, lobbyStory, placeholder }))));
  await act(async () => { await Promise.resolve(); });
}
const talk = () => host.querySelector<HTMLButtonElement>('.harbor-talk')!;
const guide = () => host.querySelector<HTMLElement>('.harbor-guide')!;
const start = () => host.querySelector<HTMLAnchorElement>('a.harbor-start')!;
const cover = () => host.querySelector<HTMLImageElement>('.harbor-cover')!;
const text = () => host.querySelector('.harbor-dispatch-body')!.textContent ?? '';

describe('Coding Knight lantern pilot (Full)', () => {
  it('passes the matched scene to the banner', async () => {
    await show();
    expect(banner.mounts).toHaveLength(1);
    expect(banner.mounts[0]!.scene).toEqual(lessonScene(pilot));
    expect(banner.mounts[0]!.still).toBe(false);
  });

  it('shows the plan words under the title', async () => {
    await show();
    expect(text()).toContain('Follow the lanterns one by one.');
    await show({ locale: 'th' });
    expect(text()).toContain('มองตามแสงตะเกียงทีละดวง');
  });

  it('each Talk press lights the next lantern, 1 to 4, then the route line', async () => {
    await show();
    for (const step of [1, 2, 3]) {
      await act(async () => talk().click());
      expect(banner.lightTo).toHaveBeenLastCalledWith(step);
      expect(guide().textContent).toBe(studentEn.harborLanternStep(step, 4));
    }
    await act(async () => talk().click());
    expect(banner.lightTo).toHaveBeenLastCalledWith(4);
    expect(guide().textContent).toBe(studentEn.harborLanternRoute(4));
    await act(async () => talk().click());
    expect(banner.lightTo).toHaveBeenCalledTimes(4);
    expect(host.querySelector<HTMLElement>('.harbor-dispatch')!.dataset.lanterns).toBe('4');
  });

  it('Talk stays a focused button and progress goes to a polite live region', async () => {
    await show();
    expect(talk().tagName).toBe('BUTTON');
    talk().focus();
    await act(async () => talk().click());
    await act(async () => talk().click());
    expect(document.activeElement).toBe(talk());
    expect(guide().getAttribute('aria-live')).toBe('polite');
    expect(guide().textContent).toBe(studentEn.harborLanternStep(2, 4));
  });

  it('Start opens ck-l1 with the class, Talk never changes the link, and it stays the one primary action', async () => {
    await show({ classId: 'cls-7' });
    const expected = lessonLink(CK_LANTERN_LESSON.lessonId, 'cls-7', pilot);
    expect(start().getAttribute('href')).toBe(expected);
    for (let press = 0; press < 5; press++) await act(async () => talk().click());
    expect(start().getAttribute('href')).toBe(expected);
    expect(host.querySelectorAll('a.harbor-start')).toHaveLength(1);
  });

  it('Start opens ck-l1 without a class when none is chosen', async () => {
    await show({ classId: '' });
    expect(start().getAttribute('href')).toBe(lessonLink(CK_LANTERN_LESSON.lessonId, '', pilot));
  });

  it('a scene that fails to load shows the lit route as text', async () => {
    await show();
    await act(async () => banner.cb!.onState('fallback'));
    expect(guide().textContent).toBe(studentEn.harborLanternRoute(4));
    // The camp picture is the backdrop; the lit lanterns stand on it as small cut-outs (a full-bleed lantern read as a blur).
    expect(cover().getAttribute('src')).toContain('art-014-camp');
    expect(host.querySelectorAll('.harbor-lit-lantern')).toHaveLength(4);
  });
});

describe('switching islands (Director #10620)', () => {
  const standIn = () => host.querySelector<HTMLImageElement>('.harbor-cover-standin');

  it('shows the island picture until the banner picture has loaded', async () => {
    await show({ scene: false, lobbyStory: true, placeholder: '/island.webp' });
    expect(standIn()?.getAttribute('src')).toBe('/island.webp');
    await act(async () => cover().dispatchEvent(new Event('load')));
    expect(standIn()).toBeNull();
  });

  it('hides the island picture once the 3D camp is ready', async () => {
    await show({ lobbyStory: true, placeholder: '/island.webp' });
    expect(standIn()).not.toBeNull();
    await act(async () => banner.cb!.onState('ready'));
    expect(standIn()).toBeNull();
  });

  it('shows nothing extra without a placeholder', async () => {
    await show({ scene: false, lobbyStory: true });
    expect(standIn()).toBeNull();
  });
});

describe('Coding Knight lantern pilot (Lite, no WebGL, reduced motion)', () => {
  it.each([{ scene: false }, { scene: true, still: true }])('the Lobby keeps the same interactive story in %o', async options => {
    await show({ ...options, lobbyStory: true, locale: 'th' });
    const card = host.querySelector<HTMLElement>('.harbor-dispatch')!;
    expect(card.dataset.story).toBe('lanterns');
    expect(card.dataset.lanterns).toBe('0');
    expect(cover().getAttribute('src')).toContain('camp-wide-0');
    expect(talk().closest('.harbor-dispatch-art')).toBeNull();
    expect(banner.mounts).toHaveLength(0);
    const href = start().getAttribute('href');
    talk().focus();
    for (let count = 1; count <= 4; count++) {
      await act(async () => talk().click());
      expect(card.dataset.lanterns).toBe(String(count));
      expect(cover().getAttribute('src')).toContain(`camp-wide-${count}`);
    }
    expect(guide().textContent).toBe(studentTh.harborLanternRoute(4));
    expect(talk().getAttribute('aria-disabled')).toBe('true');
    expect(document.activeElement).toBe(talk());
    expect(start().getAttribute('href')).toBe(href);
  });

  it('Lite shows the final lit route words and the lit picture, no 3D', async () => {
    await show({ scene: false });
    expect(banner.mounts).toHaveLength(0);
    expect(text()).toContain('Follow the lanterns one by one.');
    expect(guide().textContent).toBe(studentEn.harborLanternRoute(4));
    // The camp picture is the backdrop; the lit lanterns stand on it as small cut-outs (a full-bleed lantern read as a blur).
    expect(cover().getAttribute('src')).toContain('art-014-camp');
    expect(host.querySelectorAll('.harbor-lit-lantern')).toHaveLength(4);
    expect(host.querySelector<HTMLElement>('.harbor-dispatch')!.dataset.lanterns).toBe('4');
    await act(async () => talk().click());
    expect(guide().textContent).toBe(studentEn.harborLanternRoute(4));
    expect(start().getAttribute('href')).toBe(lessonLink(CK_LANTERN_LESSON.lessonId, 'cls-7', pilot));
  });

  it('Thai Lite reads the Thai route line', async () => {
    await show({ scene: false, locale: 'th' });
    expect(guide().textContent).toBe(studentTh.harborLanternRoute(4));
  });

  it('reduced motion mounts the scene still, lights all four at once and shows the lit route', async () => {
    await show({ still: true });
    expect(banner.mounts[0]!.still).toBe(true);
    expect(banner.lightTo).toHaveBeenLastCalledWith(4);
    expect(guide().textContent).toBe(studentEn.harborLanternRoute(4));
    // The camp picture is the backdrop; the lit lanterns stand on it as small cut-outs (a full-bleed lantern read as a blur).
    expect(cover().getAttribute('src')).toContain('art-014-camp');
    expect(host.querySelectorAll('.harbor-lit-lantern')).toHaveLength(4);
  });
});

describe('lessons without a scene keep today\'s card', () => {
  it('another content version keeps the place → problem → result beats and no scene', async () => {
    await show({ lesson: { ...pilot, contentVersion: 'ck-l1-2026-10-v1' } });
    expect(banner.mounts[0]!.scene).toBeUndefined();
    expect(text()).not.toContain('Follow the lanterns one by one.');
    expect(guide().textContent).toBe(studentEn.harborPlace('coding-knight'));
    await act(async () => talk().click());
    expect(banner.setBeat).toHaveBeenLastCalledWith(1);
    expect(banner.lightTo).not.toHaveBeenCalled();
    expect(guide().textContent).toBe(studentEn.harborProblem('coding-knight'));
    expect(cover().getAttribute('src')).not.toContain('art-007-fallback-lit');
  });
});

describe('lantern copy', () => {
  it('Thai step and route lines are short and never address the learner as คุณ, เธอ or นักเรียน', () => {
    const lines = [studentTh.harborLanternIntro, studentTh.harborLanternStep(1, 4), studentTh.harborLanternStep(3, 4), studentTh.harborLanternRoute(4)];
    for (const line of lines) {
      expect(line).not.toMatch(/คุณ|เธอ|นักเรียน/);
      expect(line.length).toBeLessThan(60);
    }
  });
});
