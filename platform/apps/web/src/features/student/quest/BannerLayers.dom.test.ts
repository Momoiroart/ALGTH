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
  it.each(['ck-m1', 'ck-m2', 'mars-m1', 'hkico'])('resolves all eleven approved %s layers by URL', key => {
    expect(Object.keys(QUEST_BANNER_LAYER_SETS)).toEqual(['ck-m1', 'ck-m2', 'mars-m1', 'hkico']);
    const pack = bannerLayerSet(key)!;
    const { motion } = pack;
    expect(motion).toBeDefined();
    const slots = {
      bg: pack.bg, mid: pack.mid, char: pack.char, fg: pack.fg, still: pack.still, peek: pack.peek,
      'idle-ambient': motion!.idle.ambient, 'hover-char': motion!.hover.char, 'hover-fx': motion!.hover.fx,
      'click-char': motion!.click.char, 'click-fx': motion!.click.fx,
    };
    for (const [slot, url] of Object.entries(slots)) {
      expect(url).toContain(`banner-${key}-25d/${key}-${slot}.webp`);
    }
    expect(pack.beats).toBeUndefined();
    expect(pack.alt.th.length).toBeGreaterThan(20); expect(pack.alt.en.length).toBeGreaterThan(20);
    expect(bannerLayerSet('ck-m3')).toBeUndefined();
    expect(bannerLayerSet(undefined)).toBeUndefined();
    expect(bannerLayerSet('ck-m1', synthetic)?.still).toBe(synthetic['ck-m1']!.still);
  });

  it('keeps the current banner for an unconfigured module', () => {
    render({});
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
    expect(banner.querySelector('a.quest-map')).not.toBeNull();
  });

  it('the shipped M1 files are Art\'s pack byte for byte, within the contract budget', async () => {
    const { readFileSync, readdirSync } = await import('node:fs');
    const { createHash } = await import('node:crypto');
    const { join } = await import('node:path');
    // jsdom rewrites import.meta.url, so read from the test's own folder.
    const folder = join(__dirname, 'assets', 'banner-ck-m1-25d');
    // Art's own SHA256.txt, shipped beside the files: every image listed, nothing extra, bytes unchanged.
    const PACK = Object.fromEntries(readFileSync(join(folder, 'SHA256.txt'), 'utf8').trim().split(/\r?\n/)
      .map(line => line.trim().split(/\s+/)).map(([sha, name]) => [name!, sha!.toUpperCase()]));
    expect(Object.keys(PACK)).toHaveLength(11);
    expect(readdirSync(folder).filter(name => name.endsWith('.webp')).sort()).toEqual(Object.keys(PACK).sort());
    let total = 0;
    for (const [name, sha] of Object.entries(PACK)) {
      const bytes = readFileSync(join(folder, name)); total += bytes.length;
      expect(createHash('sha256').update(bytes).digest('hex').toUpperCase(), name).toBe(sha);
      expect(bytes.subarray(8, 12).toString('ascii'), name).toBe('WEBP');
    }
    expect(total).toBe(819498);
    expect(total).toBeLessThanOrEqual(900 * 1024);
  });

  it('crops the duplicate sun out of the extension and uncovers the sand before the cave', async () => {
    const { readFileSync } = await import('node:fs');
    const { join } = await import('node:path');
    const css = readFileSync(join(__dirname, 'quest-banner-layers.css'), 'utf8');
    const sky = css.match(/\[data-wallpaper="ck-m1"\] \.quest-motion \{([^}]+)\}/)?.[1] ?? '';
    expect(sky).toContain('background-position: right center');
    expect(sky).toContain('background-repeat: no-repeat');
    const scale = Number(sky.match(/background-size: ([\d.]+)%/)?.[1]) / 100;
    expect(1800 - 1800 / scale).toBeGreaterThan(400); // right edge of the solar disc in the M1 source
    expect(css).toMatch(/\[data-layer="click-fx"\] \{\s*animation-name: quest-lantern-trail;/);
    const trail = css.split('@keyframes quest-lantern-trail {')[1]?.split('\n}')[0] ?? '';
    const edge = [...trail.matchAll(/clip-path: inset\(([\d.]+)%/g)].map(m => Math.round(Number(m[1]) * 7));
    expect(edge[0]).toBe(540);
    expect(edge).toContain(280);
    expect(edge).toEqual([...edge].sort((a, b) => b - a));
    expect(trail).toMatch(/100% \{[^}]*opacity: 0;/);
  });

  it('falls back to the current banner for a module whose key has no set (M2)', () => {
    render(synthetic);
    expect(bannerLayerSet('ck-m2', synthetic)).toBeUndefined();
  });
});
