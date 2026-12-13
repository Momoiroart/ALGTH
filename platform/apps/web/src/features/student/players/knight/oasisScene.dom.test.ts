// @vitest-environment jsdom
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { act, createElement } from 'react';
import { createRoot } from 'react-dom/client';
import { expect, it, vi } from 'vitest';
import { playQueue } from './playQueue.test-helper';
import { player } from '../grid';
import { actionCommitAt } from './actionFeel';
import { intros } from '../../intro/introMemory';
import { PLANT_FEATURE } from './OasisIntros';

async function withOasis(locale: 'en' | 'th', mode: 'full' | 'calm' | 'lite', run: (scene: { host: HTMLElement; press: (...keys: string[]) => Promise<void>; progress: ReturnType<typeof vi.fn> }) => Promise<void>, initialCode = '') {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  vi.useFakeTimers();
  // DevicePrefs applies calm motion for both reduced-motion and Lite in the app.
  if (mode !== 'full') document.documentElement.dataset.motion = 'calm';
  if (mode === 'lite') document.documentElement.dataset.lite = '';
  // Each run starts as a learner who has not seen the planting intro (remembered per device and in this session).
  localStorage.clear(); intros.forget('guest', PLANT_FEATURE);
  const host = document.body.appendChild(document.createElement('div'));
  const root = createRoot(host);
  const progress = vi.fn();
  try {
    await act(async () => root.render(createElement(player.Player, { slug: 'ck-l2', locale, initialCode, note: '', onNoteChange: vi.fn(), onProgress: progress, onPredict: vi.fn(), onHint: vi.fn(), onRun: vi.fn(), onComplete: vi.fn() } as never)));
    const press = async (...keys: string[]) => { for (const key of keys) await act(async () => host.querySelector<HTMLButtonElement>(`.ck-source [data-key=${key}]`)!.click()); };
    await run({ host, press, progress });
  } finally {
    await act(async () => root.unmount()); host.remove(); vi.useRealTimers(); vi.unstubAllGlobals();
    delete document.documentElement.dataset.motion; delete document.documentElement.dataset.lite;
  }
}

it('shows stage 8 on the shared kit and keeps planting on its playable fallback', () => withOasis('en', 'full', async ({ host, press }) => {
  expect(host.querySelector('.stage-kit')?.getAttribute('data-theme-id')).toBe('ck-oasis-meadow');
  expect(host.querySelector('.stage-kit')?.getAttribute('data-stage')).toBe('off');
  await press('right', 'right', 'plant');
  await playQueue(host);
  expect(host.querySelectorAll('[data-grass]')).toHaveLength(0);
  await act(async () => { vi.advanceTimersByTime(actionCommitAt('plant', false)); });
  expect(host.querySelectorAll('[data-grass]')).toHaveLength(4);
  expect(host.querySelectorAll('[data-bed][data-planted]')).toHaveLength(1);
}, JSON.stringify({ v: 2, stars: Object.fromEntries(Array.from({ length: 7 }, (_, i) => [`ck2-t${i + 1}`, 3])) })));

it.each([['en', 'New: plant the oasis'], ['th', 'ใหม่: ปลูกโอเอซิส']] as const)('introduces planting once on the first stage-kit Oasis stage (%s)', (locale, title) => withOasis(locale, 'calm', async ({ host, press }) => {
  const intro = () => document.querySelector('.intro-cutscene[data-feature="ck.plant"], .intro-coach[data-feature="ck.plant"]');
  // Stage 8 opens on the kit: the cutscene shows first; skipping it to the tutorial points at Plant until Kit plants.
  await act(async () => { vi.advanceTimersByTime(400); });
  expect(document.querySelector('.intro-cutscene[data-feature="ck.plant"]')?.textContent).toContain(title);
  // Calm waits for Next on each of the two shots; the last one opens the hands-on step.
  for (let i = 0; i < 2; i++) await act(async () => document.querySelector<HTMLButtonElement>('.intro-cutscene[data-feature="ck.plant"] .intro-next')!.click());
  expect(document.querySelector('.intro-cutscene[data-feature="ck.plant"]')).toBeNull();
  await act(async () => { vi.advanceTimersByTime(400); });
  expect(document.querySelector('.intro-coach[data-feature="ck.plant"]')).not.toBeNull();
  await press('right', 'right', 'plant');
  await playQueue(host);
  await act(async () => { vi.advanceTimersByTime(600); });
  expect(intro()).toBeNull();
  expect(Object.keys(localStorage).some(k => k.endsWith(':ck.plant'))).toBe(true);
}, JSON.stringify({ v: 2, stars: Object.fromEntries(Array.from({ length: 7 }, (_, i) => [`ck2-t${i + 1}`, 3])) })));

it('teaches Plant on the very first bed on the shared board (stage 1)', () => withOasis('en', 'calm', async () => {
  await act(async () => { vi.advanceTimersByTime(400); });
  expect(document.querySelector('.intro-cutscene[data-feature="ck.plant"]')).not.toBeNull();
}));

it.each(['full', 'calm', 'lite'] as const)('grows one palm on its own tile and greens exactly three cells in %s', mode => withOasis('en', mode, async ({ host, press, progress }) => {
  const tiles = [...host.querySelectorAll('.kit-grid-tiles > .kit-grid-tile')];
  const grass = () => tiles.flatMap((el, x) => el.hasAttribute('data-grass') ? [x] : []);
  // Authored ART-015 art: the bed shows the dry palm until the plant lands, then the grown one.
  const palms = () => host.querySelectorAll('img[src*="palm"]');
  const palmState = () => palms()[0]?.getAttribute('src')?.match(/palm-(\w+)\.webp/)?.[1];
  await press('plant');
  await playQueue(host);
  expect(host.querySelector('[data-miss]')).not.toBeNull();
  await act(async () => host.querySelector<HTMLButtonElement>('.ck-bin')!.click());
  expect(grass()).toEqual([]);
  expect(palmState()).toBe('dry');
  await press('right', 'right', 'plant');
  await playQueue(host);
  if (mode === 'full') {
    await act(async () => { vi.advanceTimersByTime(actionCommitAt('plant', false) - 1); });
    expect(grass()).toEqual([]);
    await act(async () => { vi.advanceTimersByTime(1); });
    expect(palmState()).toBe('dry'); // the 420 ms contact beat shows the planted art next
    await act(async () => { vi.advanceTimersByTime(500); });
  }
  expect(grass()).toEqual([1, 2, 3]);
  expect(palmState()).toBe('grown');
  expect(palms()[0].closest('.kit-grid-tile')).toBe(tiles[2]);
  await act(async () => { vi.advanceTimersByTime(1200); });
  await press('plant');
  await playQueue(host);
  expect(host.querySelector('[data-miss]')).not.toBeNull();
  expect(palmState()).toBe('grown');
  expect(grass()).toEqual([1, 2, 3]);
  await act(async () => host.querySelector<HTMLButtonElement>('.ck-journey > .ck-btn')!.click());
  await act(async () => { vi.advanceTimersByTime(1000); });
  expect(grass()).toEqual([]);
  expect(palmState()).toBe('dry');
  expect(progress).not.toHaveBeenCalled();
}));

it.each(['plant', 'right'] as const)('keeps the contact frame after a quick %s without moving the palm to Kit’s new position', follow => withOasis('en', 'full', async ({ host, press }) => {
  await press('right', 'right', 'plant', follow);
  await playQueue(host, 3);
  const grass = () => host.querySelectorAll('[data-grass]');
  expect(grass()).toHaveLength(0);
  await act(async () => { vi.advanceTimersByTime(actionCommitAt('plant', false) - 1); });
  expect(grass()).toHaveLength(0);
  await act(async () => { vi.advanceTimersByTime(1); });
  expect(grass()).toHaveLength(3);
  await act(async () => { vi.advanceTimersByTime(500); });
  expect(host.querySelector('img[src*="palm-grown"]')).not.toBeNull();
  await act(async () => { vi.advanceTimersByTime(600); });
  expect(host.querySelector('.kit-grid-knight')?.getAttribute('style')).toContain(`--x: ${follow === 'right' ? 3 : 2}`);
}));

it('does not grow after restarting before contact', async () => withOasis('en', 'full', async ({ host, press }) => {
  await press('right', 'right', 'plant');
  await playQueue(host);
  await act(async () => host.querySelector<HTMLButtonElement>('.ck-journey > .ck-btn')!.click());
  await act(async () => { vi.advanceTimersByTime(actionCommitAt('plant', false) + 1000); });
  expect(host.querySelectorAll('[data-grass], [data-planted]')).toHaveLength(0);
  expect(host.querySelector('img[src*="palm-grown"]')).toBeNull();
}));

it.each([
  ['en', 'Plant every bed!', 'A palm! All planted!', 'Now the purple flag!'],
  ['th', 'ปลูกทุกแปลงนะ!', 'ต้นตาลขึ้น! ครบแล้ว', 'ไปที่ธงสีม่วงเลย!'],
] as const)('replaces the Oasis planting prompt at contact after a quick walk (%s)', (locale, initial, planted, next) =>
  withOasis(locale, 'full', async ({ host, press, progress }) => {
    const prompt = () => host.querySelector('.ck-guidance')?.textContent;
    const meter = () => host.querySelector('.ck-gardens')?.textContent;
    await press('right', 'right', 'plant', 'right');
    await playQueue(host, 3);
    await act(async () => { vi.advanceTimersByTime(actionCommitAt('plant', false) - 1); });
    expect(prompt()).toBe(initial);
    expect(meter()).toContain('0/1');
    await act(async () => { vi.advanceTimersByTime(1); });
    expect(prompt()).toBe(planted);
    expect(meter()).toContain('1/1');
    expect(host.querySelector('.ck-goal h2')?.textContent).toBe(next);
    await act(async () => host.querySelector<HTMLButtonElement>('.ck-journey > .ck-btn')!.click());
    expect(host.querySelector('.ck-journey')?.textContent).toContain(locale === 'th' ? 'ยืนบนแปลง กดปลูก' : 'Stand on the bed, tap Plant.');
    await press('right', 'right', 'plant', 'right');
    await playQueue(host, 3);
    await act(async () => { vi.advanceTimersByTime(actionCommitAt('plant', false)); });
    await act(async () => { vi.advanceTimersByTime(500); });
    expect(prompt()).toBe(planted);
    expect(host.querySelector('.kit-grid-knight')?.getAttribute('style')).toContain('--x: 3');
    expect(progress).not.toHaveBeenCalled();
  }));

it.each([['en', /restart/i], ['th', /เริ่มใหม่/]] as const)('explains how to recover from reaching the flag unplanted (%s)', (locale, hint) => withOasis(locale, 'calm', async ({ host, press, progress }) => {
  await press('right', 'right', 'right', 'right', 'right');
  await playQueue(host);
  expect(host.querySelector('.ck-after')).toBeNull();
  expect(host.querySelector('.ck-guidance')?.textContent).toMatch(hint);
  expect(progress).not.toHaveBeenCalled();
}));

it('keeps the well dry on an early Plant, then accepts a corrected plan without a second award', () =>
  withOasis('en', 'calm', async ({ host, press, progress }) => {
    await press('right', 'right', 'plant');
    await playQueue(host);
    expect(host.querySelector('.ck-track [data-miss]')?.getAttribute('data-key')).toBe('plant');
    expect(host.querySelectorAll('[data-planted]')).toHaveLength(0);
    expect(progress).not.toHaveBeenCalled();
    await act(async () => host.querySelector<HTMLButtonElement>('.ck-bin')!.click());
    await press('right', 'right', 'plant', 'left', 'left', 'plant', 'right', 'right', 'right', 'right');
    await playQueue(host);
    expect(host.querySelectorAll('[data-planted]')).toHaveLength(2);
    expect(progress).toHaveBeenCalledTimes(1);
    expect(JSON.parse(progress.mock.lastCall![0].code).stars['ck2-t10']).toBe(3);
  }, JSON.stringify({ v: 2, stars: Object.fromEntries(Array.from({ length: 9 }, (_, i) => [`ck2-t${i + 1}`, 3])) })));

const fallbackCases = [
  { stage: 8, rocks: [4, 8, 14], first: 3, count: 18,
    path: ['right', 'right', 'plant', 'right', 'down', 'right', 'plant', 'down', 'right'] },
  { stage: 12, rocks: [16], first: 4, count: 21,
    path: ['down', 'right', 'right', 'plant', 'up', 'right', 'plant', 'down', 'right', 'plant', 'down', 'plant', 'up', 'up', 'right', 'right'] },
];

it.each(fallbackCases)('keeps Oasis $stage ground upright and below props from first planting to bloom', ({ stage, rocks, first, count, path }) =>
  withOasis('en', 'calm', async ({ host, press }) => {
    const style = document.createElement('style');
    const dir = dirname(fileURLToPath(import.meta.url));
    style.textContent = ['../../../../../../../packages/ui/src/grid.css', '../grid.css']
      .map(file => readFileSync(join(dir, file), 'utf8')).join('\n');
    host.append(style);
    expect(host.querySelector('.stage-kit')?.getAttribute('data-stage')).toBe('off');
    const ground = () => [...host.querySelectorAll<HTMLImageElement>('[data-terrain=oasis] .kit-ground-art')];
    const upright = () => {
      for (const img of ground()) {
        const art = getComputedStyle(img), cell = getComputedStyle(img.parentElement!);
        expect(img.style.transform).toBe('');
        expect(['none', '']).toContain(art.transform);
        expect(art.zIndex).toBe('-1');
        expect(cell.isolation).toBe('isolate');
        expect(cell.position).toBe('relative');
        expect(cell.overflow).toBe('hidden');
      }
    };
    await press(...path.slice(0, first));
    await playQueue(host);
    expect(ground()).toHaveLength(stage === 8 ? 4 : 5);
    upright();
    await act(async () => { vi.advanceTimersByTime(300); });
    await press(...path.slice(first));
    await playQueue(host);
    expect(ground()).toHaveLength(count);
    upright();
    const tiles = [...host.querySelectorAll<HTMLElement>('.kit-grid-tile')];
    expect(tiles.flatMap((tile, i) => tile.dataset.kind === 'rock' ? [i] : [])).toEqual(rocks);
    for (const tile of tiles.filter(el => el.matches('[data-kind=rock], [data-kind=flag], [data-bed]'))) {
      const prop = tile.querySelector('img:not(.kit-ground-art)');
      expect(prop).toBeTruthy();
      const z = getComputedStyle(prop!).zIndex;
      expect(z === 'auto' ? 0 : Number(z)).toBeGreaterThan(-1);
    }
    expect(getComputedStyle(host.querySelector('.kit-grid-knight')!).zIndex).toBe('1');
  }, JSON.stringify({ v: 2, stars: Object.fromEntries(Array.from({ length: stage - 1 }, (_, i) => [`ck2-t${i + 1}`, 3])) })));
