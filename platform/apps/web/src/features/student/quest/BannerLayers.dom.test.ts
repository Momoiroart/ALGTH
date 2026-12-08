// @vitest-environment jsdom
// Quest banner wiring (Item 2): the 973a6d0d banner slot takes ONE module-to-layer map (bg/mid/char/fg + still + alt).
// A module with a set renders QuestBannerLayers; a module without one keeps the current banner untouched. The product
// map is empty until the Director accepts Art's banner-v2 files, so tests inject SYNTHETIC fixtures and assert that no
// test art ships.
import { act, createElement as h } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { MemoryRouter } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { studentEn } from '../../../i18n/student.en';
import type { CourseMap, MapLesson } from '../courseMapModel';
import { QuestPicker } from './QuestPicker';
import { BANNER_LAYER_ORDER } from './QuestBannerLayers';
import { bannerLayerSet, QUEST_BANNER_LAYER_SETS, type BannerLayerSets } from './bannerLayerSets';
import { intros } from '../intro/introMemory';

const knight = { id: 'ck', slug: 'coding-knight', title: { en: 'Coding Knight', th: 'อัศวินนักโค้ด' } };
const m1 = { id: 'm1', courseId: 'ck', title: { en: 'M1', th: 'M1' }, sortOrder: 1 };
const lesson = (id: string, slug: string, sortOrder: number, state: MapLesson['state']): MapLesson =>
  ({ id, slug, title: { en: `Quest ${id}`, th: `ภารกิจ ${id}` }, courseId: 'ck', moduleId: 'm1', sortOrder, state });
const lessons: MapLesson[] = [lesson('a', 'ck-l1', 1, 'completed'), lesson('b', 'ck-l2', 2, 'current')];
const map: CourseMap = { classes: [{ id: 'B', name: 'Class B', courseIds: ['ck'] }], elsewhere: [], courses: [knight], modules: [m1], lessons, byClass: new Map([['B', lessons]]) };

const svg = (seed: string) => `data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" width="1800" height="700"><rect width="1800" height="700" fill="%23${seed}"/></svg>`;
/** Synthetic fixtures only: these are test data-URIs, never Art's 1800x700 files. */
const synthetic: BannerLayerSets = {
  'ck-m1': {
    bg: svg('223344'), mid: svg('445566'), char: svg('778899'), fg: svg('aabbcc'), still: svg('ddeeff'),
    alt: { th: 'คิตยืนอยู่หน้าโคมไฟที่ยังไม่จุด', en: 'Kit stands before the unlit lanterns' },
  },
};

let host: HTMLDivElement; let root: Root;
beforeEach(() => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  for (const feature of ['quest.scroll', 'quest.talk', 'quest.course-switcher']) intros.mark('guest', feature);
  host = document.body.appendChild(document.createElement('div')); root = createRoot(host);
});
afterEach(() => { act(() => root.unmount()); host.remove(); vi.unstubAllGlobals(); });

function render(sets?: BannerLayerSets) {
  act(() => root.render(h(MemoryRouter, { initialEntries: ['/learn/courses?course=ck&class=B'] },
    h(QuestPicker, { map, course: knight, modules: [m1], lessons, classId: 'B', locale: 'en', t: studentEn, calm: false, bannerLayerSets: sets }))));
}

describe('Quest banner layer wiring (973a6d0d slot)', () => {
  it('ships an empty product map, so no synthetic/test art can reach the learner route', () => {
    expect(Object.keys(QUEST_BANNER_LAYER_SETS)).toEqual([]);
    expect(bannerLayerSet('ck-m1')).toBeUndefined();
    expect(bannerLayerSet(undefined)).toBeUndefined();
    expect(bannerLayerSet('ck-m1', synthetic)?.still).toBe(synthetic['ck-m1']!.still);
  });

  it('keeps the current banner for an unconfigured module', () => {
    render(undefined);
    expect(host.querySelector('.quest-banner-layers')).toBeNull();
    expect(host.querySelector('.quest-banner')?.getAttribute('data-layers')).toBeNull();
    // The M1 module still has its wallpaper backdrop and its click target.
    expect(host.querySelector('.quest-banner-backdrop')).not.toBeNull();
    expect(host.querySelector('.quest-banner-hit')).not.toBeNull();
    expect(host.querySelector('a.quest-start')).not.toBeNull();
  });

  it('renders the configured layer set for M1, replacing the old backdrop', () => {
    render(synthetic);
    const banner = host.querySelector('.quest-banner')!;
    expect(banner.getAttribute('data-layers')).toBe('true');
    expect(banner.querySelector('.quest-banner-backdrop')).toBeNull();
    const images = [...banner.querySelectorAll<HTMLImageElement>('.quest-banner-layers .quest-banner-layer')];
    expect(images.map(img => img.dataset.layer)).toEqual([...BANNER_LAYER_ORDER]);
    expect(images.map(img => img.getAttribute('src'))).toEqual(['bg', 'mid', 'char', 'fg'].map(key => synthetic['ck-m1']![key as 'bg']));
    expect(banner.querySelector('.quest-banner-layers-still')?.getAttribute('src')).toBe(synthetic['ck-m1']!.still);
    expect(banner.querySelector('.quest-banner-layer[data-layer="char"]')?.getAttribute('alt')).toBe(synthetic['ck-m1']!.alt.en);
    // Start/Explore and the banner click target stay usable.
    expect(banner.querySelector('a.quest-start')).toBeNull();
    expect(host.querySelector('a.quest-start')).not.toBeNull();
    expect(banner.querySelector('.quest-banner-hit')).not.toBeNull();
    expect(banner.querySelector('a.quest-explore')).not.toBeNull();
  });

  it('falls back to the current banner for a module whose key has no set (M2)', () => {
    render(synthetic);
    expect(bannerLayerSet('ck-m2', synthetic)).toBeUndefined();
  });
});
