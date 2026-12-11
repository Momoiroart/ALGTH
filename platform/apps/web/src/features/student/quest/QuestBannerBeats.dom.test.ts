// @vitest-environment jsdom
// Director d4bccf61: with an accepted layer set the Quest banner must still change on every Talk beat, keep the live
// Kit + guest scene (cast only, one canvas, in the layers' char slot) in Full with WebGL, and show the beat's still in
// Lite / reduced motion / no WebGL. SYNTHETIC fixture art only: no ART-019 or interim stills reach these paths.
import { act, createElement as h } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { MemoryRouter } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { studentEn } from '../../../i18n/student.en';
import { studentTh } from '../../../i18n/student.th';
import type { CourseMap, MapLesson } from '../courseMapModel';
import { intros } from '../intro/introMemory';
import type { BannerLayerSets } from './bannerLayerSets';
import { beatOverlays, beatStill } from './QuestBannerLayers';
import { QuestPicker } from './QuestPicker';

const mounts = vi.hoisted(() => [] as { host: HTMLElement; init: { still: boolean; beat?: number; castOnly?: boolean }; talks: number[]; disposed: boolean }[]);
vi.mock('./moduleWallpaper', () => ({
  mountModuleWallpaper: (host: HTMLElement, _key: string, init: { still: boolean; beat?: number; castOnly?: boolean }, cb: { onState(state: string): void }) => {
    const record = { host, init, talks: [] as number[], disposed: false };
    mounts.push(record);
    const canvas = document.createElement('canvas'); canvas.className = 'quest-banner-canvas'; host.append(canvas);
    queueMicrotask(() => cb.onState('ready'));
    return { talk: (beat: number) => record.talks.push(beat), setPaused() {}, dispose: () => { record.disposed = true; canvas.remove(); } };
  },
}));

const png = (name: string) => `data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" data-fixture="${name}" width="1800" height="700"/>`;
const SETS: BannerLayerSets = {
  'ck-m1': {
    bg: png('bg'), mid: png('mid'), char: png('char'), fg: png('fg'), still: png('still-0'),
    beats: [{}, { overlays: [png('beat1-lantern')], still: png('still-1') }, { overlays: [png('beat2-path'), png('beat2-guardian')], still: png('still-2') }],
    alt: { th: 'ฉากทดสอบ', en: 'Fixture scene' },
  },
};
const knight = { id: 'ck', slug: 'coding-knight', title: { en: 'Coding Knight', th: 'อัศวินนักโค้ด' } };
const m1 = { id: 'e1900000-0000-4000-8000-000000000001', courseId: 'ck', title: { en: 'M1', th: 'M1' }, sortOrder: 1 };
const lessons: MapLesson[] = ['ck-l1', 'ck-l2'].map((slug, i) => ({ id: `l${i}`, slug, title: { en: slug, th: slug }, courseId: 'ck', moduleId: m1.id, sortOrder: i + 1, state: i ? 'locked' : 'current' }));
const map: CourseMap = { classes: [{ id: 'B', name: 'B', courseIds: ['ck'] }], elsewhere: [], courses: [knight], modules: [m1], lessons, byClass: new Map([['B', lessons]]) };

let host: HTMLDivElement; let root: Root; let reduced = false;
beforeEach(() => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  for (const f of ['quest.scroll', 'quest.talk', 'quest.course-switcher']) intros.mark('guest', f);
  reduced = false; mounts.length = 0;
  vi.stubGlobal('matchMedia', (query: string) => ({ matches: query.includes('reduce') ? reduced : false, addEventListener() {}, removeEventListener() {} }));
  host = document.body.appendChild(document.createElement('div')); root = createRoot(host);
});
afterEach(() => { act(() => root.unmount()); host.remove(); vi.unstubAllGlobals(); });

async function show(mode: 'full' | 'lite' | 'reduced' | 'no-webgl', locale: 'en' | 'th' = 'en') {
  reduced = mode === 'reduced';
  const t = locale === 'th' ? studentTh : studentEn;
  await act(async () => root.render(h(MemoryRouter, { initialEntries: ['/learn/courses?course=ck&class=B'] },
    h(QuestPicker, { map, course: knight, modules: [m1], lessons, classId: 'B', locale, t, bannerLayerSets: SETS,
      calm: mode === 'lite' || mode === 'reduced', still: mode === 'reduced', scene: mode === 'full' }))));
  await act(async () => { await vi.dynamicImportSettled(); });
  await act(async () => { await Promise.resolve(); });
  return t;
}
const q = <T extends Element = HTMLElement>(selector: string) => host.querySelector<T>(selector);
const talk = async () => { await act(async () => { q<HTMLButtonElement>('.quest-banner-hit')!.click(); }); };
const overlays = () => [...host.querySelectorAll<HTMLImageElement>('.quest-banner-beat')].map(img => img.getAttribute('src'));

describe('beat helpers', () => {
  it('overlays build up beat by beat; stills fall back to the nearest earlier beat', () => {
    const art = SETS['ck-m1']!;
    expect(beatOverlays(art, 0)).toEqual([]);
    expect(beatOverlays(art, 1)).toEqual([png('beat1-lantern')]);
    expect(beatOverlays(art, 2)).toEqual([png('beat1-lantern'), png('beat2-path'), png('beat2-guardian')]);
    expect([0, 1, 2].map(b => beatStill(art, b))).toEqual([png('still-0'), png('still-1'), png('still-2')]);
    expect(beatStill({ ...art, beats: [{}, {}] }, 2)).toBe(png('still-0'));
    expect(beatOverlays({ ...art, beats: undefined }, 2)).toEqual([]);
  });

  it('opt-in ground light (under) draws above mid and below the live cast; front overlays stay above it', async () => {
    // Director 2c2e4698: trail / cave glow must never wash over Kit or the guest.
    const sets: BannerLayerSets = { 'ck-m1': { ...SETS['ck-m1']!, beats: [{}, { under: [png('trail')], still: png('still-1') }, { under: [png('cave')], overlays: [png('rim')], still: png('still-2') }] } };
    reduced = false;
    await act(async () => root.render(h(MemoryRouter, null, h(QuestPicker, { map, course: knight, modules: [m1], lessons, classId: 'B', locale: 'en', t: studentEn, calm: false, scene: true, bannerLayerSets: sets }))));
    await act(async () => { await vi.dynamicImportSettled(); });
    const order = () => [...host.querySelectorAll<HTMLElement>('.quest-banner-layers > .quest-banner-layer')].map(node => node.dataset.layer);
    expect(order()).toEqual(['bg', 'mid', 'char', 'fg']);
    await act(async () => { q<HTMLButtonElement>('.quest-banner-hit')!.click(); });
    expect(order()).toEqual(['bg', 'mid', 'beat-under', 'char', 'fg']);
    await act(async () => { q<HTMLButtonElement>('.quest-banner-hit')!.click(); });
    expect(order()).toEqual(['bg', 'mid', 'beat-under', 'beat-under', 'char', 'beat', 'fg']);
    expect(host.querySelector('.quest-banner-layer[data-layer="char"]')?.classList.contains('quest-banner-live')).toBe(true);
    expect(host.querySelectorAll('canvas')).toHaveLength(1);
  });
});

describe('Quest banner with an accepted layer set (fixture)', () => {
  it('Full + WebGL: one cast-only scene in the char slot, Talk reaches it, and each beat adds its overlays', async () => {
    const t = await show('full');
    expect(mounts).toHaveLength(1);
    expect(mounts[0]!.init.castOnly).toBe(true);
    expect(host.querySelectorAll('canvas')).toHaveLength(1);
    const slot = q('.quest-banner-layers .quest-banner-live[data-layer="char"]');
    expect(slot?.querySelector('.quest-banner-scene canvas')).not.toBeNull();
    expect(q('.quest-banner-layer[data-layer="char"]:not(.quest-banner-live)')).toBeNull();
    expect(q('.quest-banner')?.dataset.scene).toBe('ready');
    expect(overlays()).toEqual([]);
    await talk();
    expect(q('.quest-banner')?.dataset.beat).toBe('problem');
    expect(q('.quest-banner-layers')?.dataset.beat).toBe('1');
    expect(overlays()).toEqual([png('beat1-lantern')]);
    expect(mounts[0]!.talks.at(-1)).toBe(1);
    await talk();
    expect(q('.quest-banner-layers')?.dataset.beat).toBe('2');
    expect(overlays()).toEqual([png('beat1-lantern'), png('beat2-path'), png('beat2-guardian')]);
    expect(mounts[0]!.talks.at(-1)).toBe(2);
    expect(q('.quest-banner-line')?.textContent).toBe(t.harborResult('coding-knight'));
    // The fg layer stays on top of the beat overlays.
    const order = [...host.querySelectorAll('.quest-banner-layers > .quest-banner-layer')].map(el => el.getAttribute('data-layer'));
    expect(order).toEqual(['bg', 'mid', 'char', 'beat', 'beat', 'beat', 'fg']);
    expect(host.querySelectorAll('canvas')).toHaveLength(1);
  });

  it.each(['lite', 'reduced', 'no-webgl'] as const)('%s: no scene, the painted char, and the still follows the beat', async mode => {
    await show(mode);
    expect(mounts).toHaveLength(0);
    expect(host.querySelectorAll('canvas')).toHaveLength(0);
    const still = () => q<HTMLImageElement>('.quest-banner-layers-still')?.getAttribute('src');
    expect(still()).toBe(png('still-0'));
    await talk();
    expect(still()).toBe(png('still-1'));
    await talk();
    expect(still()).toBe(png('still-2'));
    expect(q('.quest-banner')?.dataset.beat).toBe('result');
    if (mode === 'no-webgl') expect(q('.quest-banner-layer[data-layer="char"]')?.getAttribute('src')).toBe(png('char'));
  });

  it('keeps the TH/EN alt on the char layer and the still, and the words of each beat', async () => {
    const t = await show('lite', 'th');
    expect(q('.quest-banner-layers-still')?.getAttribute('alt')).toBe('ฉากทดสอบ');
    expect(q('.quest-banner-line')?.textContent).toBe(t.moduleStories.knight.purpose);
    await talk();
    // Director 476e37c2: over the layers the beat-1 line is the short problem line, so the banner never changes height.
    expect(q('.quest-banner-line')?.textContent).toBe(t.harborProblem('coding-knight'));
    expect(t.harborProblem('coding-knight').length).toBeLessThan(t.moduleStories.knight.story.length / 2);
  });

  it('without a layer set the full scene is drawn as before (not cast only)', async () => {
    reduced = false;
    await act(async () => root.render(h(MemoryRouter, null, h(QuestPicker, { map, course: knight, modules: [m1], lessons, classId: 'B', locale: 'en', t: studentEn, calm: false, scene: true, bannerLayerSets: {} }))));
    await act(async () => { await vi.dynamicImportSettled(); });
    expect(mounts.at(-1)?.init.castOnly).toBe(false);
    expect(q('.quest-banner-layers')).toBeNull();
  });
});
