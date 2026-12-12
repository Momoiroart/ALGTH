// @vitest-environment jsdom
import { playQueue } from './playQueue.test-helper';
import { act, createElement } from 'react';
import { createRoot } from 'react-dom/client';
import { expect, it, vi } from 'vitest';
import { WIN_BEAT_MS, player } from '../grid';

/** The win card waits one scene beat (Kit cheering at the flag): fake timers go on before the winning press so the
 * beat timer is fake, then the test jumps straight to the card. */
const beatTimers = () => vi.useFakeTimers();
async function winBeat() { await act(async () => vi.advanceTimersByTime(WIN_BEAT_MS)); vi.useRealTimers(); }

async function withScene(stage: number, run: (scene: { coords: (selector: string) => string[]; press: (...keys: string[]) => Promise<void>; host: HTMLElement; save: ReturnType<typeof vi.fn> }) => Promise<void>, slug = 'ck-l1', locale: 'en' | 'th' = 'en') {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  const host = document.body.appendChild(document.createElement('div'));
  const root = createRoot(host);
  const save = vi.fn();
  try {
    const stars = Object.fromEntries(Array.from({ length: stage - 1 }, (_, i) => [`ck-t${i + 1}`, 3]));
    await act(async () => root.render(createElement(player.Player, { slug, locale, initialCode: JSON.stringify({ v: 2, stars }), note: '', onNoteChange: vi.fn(), onProgress: save, onPredict: vi.fn(), onHint: vi.fn(), onRun: vi.fn(), onComplete: vi.fn() } as never)));
    const width = stage === 6 ? 7 : 9;
    const coords = (selector: string) => [...host.querySelectorAll('.kit-grid-tiles > .kit-grid-tile')].flatMap((cell, i) => cell.matches(selector) ? [`${i % width},${Math.floor(i / width)}`] : []);
    const press = async (...keys: string[]) => { for (const key of keys) await act(async () => host.querySelector<HTMLButtonElement>(`.ck-source [data-key=${key}]`)!.click()); };
    vi.useFakeTimers();
    await run({ coords, press: async (...keys) => {
      await press(...keys);
      await playQueue(host);
      if (!save.mock.calls.length && !host.querySelector('[data-miss]')) {
        await act(async () => { vi.advanceTimersByTime(1500); });
      }
    }, host, save });
  } finally { await act(async () => root.unmount()); host.remove(); vi.useRealTimers(); vi.unstubAllGlobals(); }
}

it('Stage 6 reveals only the lit route and its flag, then replay restores the fog without losing stars', async () => withScene(6, async ({ coords, press, host, save }) => {
  expect(host.querySelector('.ck-desert-stage .kit-grid')).not.toBeNull();
  expect(host.querySelector('.stage-kit-canvas')).toBeNull();
  const hidden = ['4,0', '5,0', '6,0', '4,1', '4,2'];
  const fog = () => coords('[data-fog]');
  expect(coords('[data-kind=flag]')).toEqual([]);
  expect(fog()).toEqual(hidden);
  expect(host.textContent).toContain('Stand on the lantern, then Light.');
  await press('light');
  expect(host.querySelector('[data-miss]')).not.toBeNull();
  await act(async () => host.querySelector<HTMLButtonElement>('.ck-bin')!.click());
  await press('right', 'down', 'down', 'right', 'right');
  expect(fog()).toEqual(hidden);
  expect(coords('[data-fresh]')).toEqual([]);
  await press('light');
  expect(coords('[data-lit]')).toEqual(['3,2']);
  expect(host.textContent).toContain('Follow the lit path to the flag.');
  expect(host.textContent).not.toContain('Stand on the lantern, then Light.');
  expect(coords('[data-fresh]')).toEqual(['4,0', '5,0', '4,1', '4,2']);
  expect(coords('[data-kind=flag]')).toEqual(['6,0']);
  expect(fog()).toEqual([]);
  await press('light');
  expect(coords('[data-fresh]')).toEqual(['4,0', '5,0', '4,1', '4,2']);
  expect(save).not.toHaveBeenCalled();
  await act(async () => host.querySelector<HTMLButtonElement>('.ck-bin')!.click());
  await press('right', 'up', 'up', 'right', 'right');
  expect(save).toHaveBeenCalledTimes(1);
  expect(JSON.parse(save.mock.lastCall![0].code).stars['ck-t6']).toBeGreaterThan(0);
  expect(host.querySelector('.ck-after')).toBeNull(); // Kit's cheer beat first: no card over the scene yet
  await winBeat();
  await act(async () => host.querySelector<HTMLButtonElement>('.ck-after-actions button:last-child')!.click());
  expect(fog()).toEqual(hidden);
  expect(coords('[data-kind=flag]')).toEqual([]);
  expect(save).toHaveBeenCalledTimes(1);
}));

it('Stage 6 fallback keeps a lantern sign above Kit and a footprint trail that a replay clears (QA #8436)', async () => withScene(6, async ({ press, host }) => {
  const sign = () => host.querySelector<HTMLElement>('.kit-grid .ck-lantern-sign');
  const trail = () => [...host.querySelectorAll<HTMLElement>('.kit-grid .ck-trail-step')].map(step => `${step.dataset.x},${step.dataset.y}`);
  expect(sign()?.dataset.lit).toBeUndefined();
  expect(sign()?.style.getPropertyValue('--gx')).toBe('4');
  expect(sign()?.style.getPropertyValue('--gy')).toBe('3');
  expect(trail()).toEqual([]);
  await press('left');
  await act(async () => host.querySelector<HTMLButtonElement>('.ck-bin')!.click());
  expect(trail()).toEqual([]);
  await press('right', 'down', 'down', 'right', 'right', 'light');
  expect(trail()).toEqual(['0,0', '1,0', '1,1', '1,2', '2,2']);
  expect(sign()?.dataset.lit).toBe('');
  await press('light');
  expect(trail()).toEqual(['0,0', '1,0', '1,1', '1,2', '2,2']);
  await act(async () => host.querySelector<HTMLButtonElement>('.ck-bin')!.click());
  await press('right', 'up', 'up', 'right', 'right');
  await winBeat();
  await act(async () => host.querySelector<HTMLButtonElement>('.ck-after-actions button:last-child')!.click());
  expect(trail()).toEqual([]);
  expect(sign()?.dataset.lit).toBeUndefined();
}));

it('Stage 12 opens C’s branch without revealing the flag; B and then D open the actual entrance', async () => withScene(12, async ({ coords, press, host }) => {
  // Every Lesson 1 stage stands on the shared stage kit now (Owner #11777); jsdom has no WebGL, so the flat board shows.
  expect(host.querySelector('.ck-desert-stage .stage-kit[data-stage=off] .kit-grid')).not.toBeNull();
  await press('right', 'down', 'down', 'left', 'light');
  expect(coords('[data-fresh]')).toEqual(['0,3', '0,4', '1,4', '2,4']);
  expect(coords('[data-kind=flag]')).toEqual([]);
  await act(async () => host.querySelector<HTMLButtonElement>('.ck-journey .ck-btn')!.click());
  await press('right', 'right', 'right', 'down', 'right', 'light');
  expect(coords('[data-fresh]')).toEqual(['4,2', '5,2', '4,3', '4,4']);
  expect(coords('[data-kind=flag]')).toEqual([]);
  // A premature Up into fog now pauses execution. Correct it in the tray.
  await press('down', 'right', 'right', 'up');
  expect(host.querySelector('[data-miss]')).not.toBeNull();
  await act(async () => host.querySelector<HTMLButtonElement>('.ck-bin')!.click());
  await press('light');
  expect(coords('[data-lit]')).toEqual(['4,1', '6,2']);
  expect(coords('[data-fresh]')).toEqual(['6,0', '6,1', '4,2', '5,2', '4,3', '4,4']);
  expect(coords('[data-kind=flag]')).toEqual(['7,0']);
  expect(host.querySelector('.ck-after')).toBeNull();
}));

it('Stage 12 finish records the run and completion once even when the finish button is pressed twice', async () => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  const host = document.body.appendChild(document.createElement('div'));
  const root = createRoot(host);
  let releaseRun!: () => void;
  const onRun = vi.fn(() => new Promise<void>(resolve => { releaseRun = resolve; }));
  const onComplete = vi.fn(async () => ({ cleanRetry: false }));
  try {
    const stars = Object.fromEntries(Array.from({ length: 11 }, (_, i) => [`ck-t${i + 1}`, 3]));
    await act(async () => root.render(createElement(player.Player, { slug: 'ck-l1', locale: 'en', initialCode: JSON.stringify({ v: 2, stars }), note: '', onNoteChange: vi.fn(), onProgress: vi.fn(), onPredict: vi.fn(), onHint: vi.fn(), onRun, onComplete } as never)));
    beatTimers();
    for (const key of ['right', 'right', 'right', 'down', 'right', 'light', 'down', 'right', 'right', 'light', 'up', 'up', 'right']) {
      await act(async () => host.querySelector<HTMLButtonElement>(`.ck-source [data-key=${key}]`)!.click());
    }
    await playQueue(host);
    await winBeat();
    const finish = host.querySelector<HTMLButtonElement>('.ck-camp-result .ck-after-actions [data-main]')!;
    expect(finish).not.toBeNull();
    // GameZone measures its dock to size the scene: neither can contain the result card.
    expect(finish.closest('.kit-gamezone')).toBeNull();
    await act(async () => { finish.click(); finish.click(); });
    expect(onRun).toHaveBeenCalledTimes(1);
    await act(async () => { releaseRun(); await Promise.resolve(); });
    expect(onComplete).toHaveBeenCalledTimes(1);
  } finally { await act(async () => root.unmount()); host.remove(); vi.useRealTimers(); vi.unstubAllGlobals(); }
});

it('keeps the Thai camp word unbroken in the story heading without altering textContent', async () => withScene(12, async ({ host }) => {
  const story = host.querySelector('.ck-story');
  expect(story?.textContent).toBe('ทะเลทรายใกล้มืดแล้ว ช่วยอัศวินคิดจุดตะเกียงที่แคมป์ให้ทันก่อนค่ำนะ');
  expect(story?.querySelector('.ck-nowrap')?.textContent).toBe('แคมป์');
}, 'ck-l1', 'th'));

it('keeps the equivalent World 1 task on its circuit renderer', async () => withScene(6, async ({ host }) => {
  expect(host.querySelector('.ck-circuit-backdrop')).not.toBeNull();
  expect(host.querySelector('.ck-desert-stage')).toBeNull();
}, 'ck8-w1-s06'));
