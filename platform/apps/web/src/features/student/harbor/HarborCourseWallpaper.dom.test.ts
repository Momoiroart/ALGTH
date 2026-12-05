// @vitest-environment jsdom
// Director r5: in the Lobby, Mars and HKICO cards show their living wallpaper (Full) or its still picture (Lite, reduced
// motion, no WebGL), with Talk to Rover / Talk to Pong in the same dialogue row as Talk to Kit. Outside the Lobby they
// keep their old cover.
import { act, createElement as h } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { MemoryRouter } from 'react-router';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { studentEn } from '../../../i18n/student.en';
import { studentTh } from '../../../i18n/student.th';
import type { MapLesson } from '../courseMap';
import { HarborDispatch } from './HarborDispatch';

const paper = vi.hoisted(() => ({ mounts: [] as { key: string; still: boolean }[], talk: vi.fn(), dispose: vi.fn(), cb: undefined as undefined | { onState(s: string): void } }));
vi.mock('./courseWallpaper', () => ({
  mountCourseWallpaper: (_host: HTMLElement, key: string, init: { still: boolean }, cb: { onState(s: string): void }) => {
    paper.mounts.push({ key, still: init.still }); paper.cb = cb;
    return { talk: paper.talk, setPaused() {}, dispose: paper.dispose };
  },
}));
vi.mock('./bannerScene', () => ({ mountBanner: () => ({ setBeat() {}, setPaused() {}, lightTo() {}, dispose() {} }) }));

const lesson = (courseId: string): MapLesson[] => [{ id: `${courseId}1`, slug: `${courseId}-l1`, title: { en: 'First mission', th: 'ภารกิจแรก' }, courseId, moduleId: 'm', sortOrder: 1, state: 'current' }];
let host: HTMLDivElement; let root: Root;
beforeEach(() => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  paper.mounts = []; paper.talk.mockClear(); paper.dispose.mockClear();
  host = document.body.appendChild(document.createElement('div')); root = createRoot(host);
});
afterEach(() => { act(() => root.unmount()); host.remove(); vi.unstubAllGlobals(); });

async function show(slug: string, { scene = true, still = false, lobbyStory = true, locale = 'en' } = {}) {
  await act(async () => root.render(h(MemoryRouter, null, h(HarborDispatch, {
    id: 'card', course: { id: slug, slug, title: { en: slug, th: slug } }, lessons: lesson(slug), modules: [],
    classId: 'cls', t: locale === 'th' ? studentTh : studentEn, locale, scene, still, lobbyStory }))));
  await act(async () => { await Promise.resolve(); await Promise.resolve(); });
}
const card = () => host.querySelector<HTMLElement>('.harbor-dispatch')!;

it.each([['mars', 'mars', 'Rover'], ['hkico-papers', 'hkico', 'Pong']] as const)('%s in the Lobby (Full): the %s wallpaper and Talk to %s in the dialogue row', async (slug, key, guide) => {
  await show(slug);
  expect(paper.mounts).toEqual([{ key, still: false }]);
  expect(card().dataset.wallpaper).toBe(key);
  const talk = host.querySelector<HTMLButtonElement>('.harbor-story-dialogue .harbor-talk')!;
  expect(talk.getAttribute('aria-label')).toBe(`Talk to ${guide}`);
  expect(host.querySelector('.harbor-cover')!.getAttribute('src')).toContain(`course-${key}-wide`);
  await act(async () => talk.click());
  expect(paper.talk).toHaveBeenLastCalledWith(1);
  await act(async () => talk.click());
  expect(paper.talk).toHaveBeenLastCalledWith(3);
});

it('ready hides the still; fallback shows it', async () => {
  await show('mars');
  await act(async () => paper.cb!.onState('ready'));
  expect(host.querySelector<HTMLElement>('.harbor-dispatch-art')!.dataset.scene).toBe('ready');
  await act(async () => paper.cb!.onState('fallback'));
  expect(host.querySelector<HTMLElement>('.harbor-dispatch-art')!.dataset.scene).toBe('fallback');
});

it('Lite / no WebGL and reduced motion show the still from the same scene, no 3D', async () => {
  await show('mars', { scene: false });
  expect(paper.mounts).toHaveLength(0);
  expect(host.querySelector('.harbor-cover')!.getAttribute('src')).toContain('course-mars-wide');
  await show('hkico-papers', { still: true });
  expect(paper.mounts).toHaveLength(0);
  expect(host.querySelector('.harbor-cover')!.getAttribute('src')).toContain('course-hkico-wide');
  expect(host.querySelector('source')!.getAttribute('srcset')).toContain('course-hkico-mobile');
});

it('outside the Lobby the course keeps its old cover', async () => {
  await show('mars', { lobbyStory: false });
  expect(paper.mounts).toHaveLength(0);
  expect(card().dataset.wallpaper).toBeUndefined();
  expect(host.querySelector('.harbor-cover')!.getAttribute('src')).not.toContain('course-mars');
});

it('Thai: Talk to Rover reads in Thai', async () => {
  await show('mars', { locale: 'th' });
  expect(host.querySelector('.harbor-story-dialogue .harbor-talk')!.getAttribute('aria-label')).toBe(studentTh.harborTalk('โรเวอร์'));
});
