// The action the child sees must land when Kit's body does. Pressing Plant changes the bed at the kneeling frame
// (actionCommitAt), not at the tap; the strip plays out its full length; a second tap during the strip replaces it
// rather than leaving a stale timer to snap Kit back; calm motion changes the world at once.
import { document as page, resetDom, removeDom, find, reactProps } from '../../../../../../../courses/posn/src/scratch-dom.test-helper';
import { act, createElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterAll, afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { player } from '../grid';
import { actionCommitAt, actionHoldFor } from './actionFeel';
import { oasisBloom } from './growth';

const propsFor = (slug: string) => ({ slug, locale: 'en' as const, initialCode: '', initialCompleted: slug === 'ck-l2' || slug === 'ck-l3', note: '', onNoteChange: vi.fn(), onProgress: vi.fn(), onPredict: vi.fn(), onHint: vi.fn(), onRun: vi.fn(), onComplete: vi.fn() });
let root: Root | undefined;
const press = async (keyName: string) => {
  const button = find((el) => el.getAttribute('data-key') === keyName);
  await act(async () => { reactProps(button).onClick({ detail: 0 }); });
};
const planted = () => find((el) => el.getAttribute('data-kind') === 'bed' && el.getAttribute('data-planted') === '') !== null;
const clip = () => find((el) => el.getAttribute('class')?.includes('kit-game-pong') ?? false)?.getAttribute('data-clip');
const boardLabel = () => find((el) => el.getAttribute('class') === 'kit-grid')?.getAttribute('aria-label') ?? '';
const meterText = () => find((el) => el.getAttribute('class') === 'ck-gardens')?.textContent ?? '';
const faceLine = () => find((el) => el.getAttribute('class') === 'ck-guidance')?.textContent ?? '';
const taskHeading = () => find((el) => el.getAttribute('class') === 'ck-idea')?.textContent ?? '';
const effect = () => find((el) => el.getAttribute('class') === 'kit-grid-effect');

beforeEach(() => {
  vi.useFakeTimers();
  // The fake page has no styling, and isCalm() reads that as a calm page. Give it one so the strips play.
  (globalThis as { getComputedStyle?: unknown }).getComputedStyle ??= () => ({});
});
afterEach(async () => {
  await act(async () => root?.unmount());
  root = undefined;
  delete (page.documentElement as unknown as { dataset?: Record<string, string> }).dataset;
  resetDom(); vi.useRealTimers();
});
/** Mount, then move the clock by hand. act() flushes React; the clock only moves when this says so. */
const mount = async (slug = 'ck-l2') => {
  root = createRoot(page.body.appendChild(page.createElement('div')) as never);
  await act(async () => { root!.render(createElement(player.Player, propsFor(slug))); });
};
const wait = async (ms: number) => { await act(async () => { vi.advanceTimersByTime(ms); }); };
afterAll(removeDom);

async function startPlant(calm = false) {
  await press('right'); await press('right'); await press('plant');
  const go = find(el => el.getAttribute('class') === 'ck-gem ck-go');
  await act(async () => { reactProps(go).onClick(); });
  await wait(100); await wait(calm ? 270 : 430); await wait(calm ? 270 : 430);
}

describe('the plant beat lands with the knee', () => {
  it('keeps meters and Pong feedback at the pre-plant state until knee contact', async () => {
    await mount(); await startPlant();
    expect(meterText()).toContain('Gardens 0/1');
    expect(faceLine()).toContain('Plant every bed!');
    await wait(actionCommitAt('plant', false) - 1);
    expect(meterText()).toContain('Gardens 0/1');
    expect(faceLine()).toContain('Plant every bed!');
    await wait(1);
    expect(meterText()).toContain('Gardens 1/1');
    expect(faceLine()).toContain('A palm! All planted!');
    expect(taskHeading()).not.toContain('press Plant');
    expect(taskHeading()).toContain('flag');
  });
  it('keeps the bed bare until the kneeling frame, then plants, and holds the whole strip', async () => {
    await mount();
    await startPlant();
    expect(planted()).toBe(false);
    await wait(actionCommitAt('plant', false) - 1);
    expect(planted()).toBe(false);
    await wait(1);
    expect(planted()).toBe(true);
    expect(clip()).toBe('plant');
    expect(effect()?.getAttribute('data-effect-x')).toBe('2');
    expect(effect()?.getAttribute('data-effect-y')).toBe('0');
    await wait(actionHoldFor('plant', false) - actionCommitAt('plant', false) - 1);
    expect(clip()).toBe('plant');
    await wait(1);
    expect(clip()).toBe('idle');
  });

  it('shows the sprout beat before the final palm picture', async () => {
    await mount();
    await startPlant();
    await wait(actionCommitAt('plant', false));
    expect(find((el) => el.getAttribute('data-growth') === 'sprout')).not.toBeNull();
    await wait(419);
    expect(find((el) => el.getAttribute('data-growth') === 'sprout')).not.toBeNull();
    await wait(1);
    expect(find((el) => el.getAttribute('data-growth') === 'sprout')).toBeNull();
    expect(find((el) => el.getAttribute('data-kind') === 'bed' && el.getAttribute('data-planted') === '')).not.toBeNull();
  });
  it('blooms the whole oasis only after the well is full and all beds are planted', async () => {
    await mount();
    const gameZone = () => find((el) => el.getAttribute('class') === 'kit-gamezone');
    expect(gameZone()?.getAttribute('data-bloom')).toBeNull();
    // Unit-level contract for the same condition used by GridPlayer.
    expect(oasisBloom({ beds: 4, planted: 3, well: false })).toBe(false);
    expect(oasisBloom({ beds: 4, planted: 4, well: true })).toBe(true);
  });
  it('completes the plant state immediately on a calm page', async () => {
    Object.assign(page.documentElement as unknown as { dataset: Record<string, string> }, { dataset: { motion: 'calm' } });
    await mount(); await startPlant(true);
    expect(planted()).toBe(true);
    expect(meterText()).toContain('Gardens 1/1');
    expect(taskHeading()).toContain('purple flag');
    expect(faceLine()).toContain('A palm! All planted!');
  });

  it('stopping a plant clears its late timer before the next plan', async () => {
    await mount();
    await startPlant();
    await wait(actionCommitAt('plant', false) + 100);
    const stop = find(el => el.getAttribute('class') === 'ck-gem ck-go');
    await act(async () => { reactProps(stop).onClick(); });
    await wait(actionHoldFor('plant', false));
    expect(clip()).toBe('idle');
  });
});

describe('Level 4 queues a plan and only runs it on Play', () => {
  it('keeps Kit still while queueing, then plays the short program on Play', async () => {
    const l4 = { ...propsFor('ck-l4'), onRun: vi.fn(async () => undefined), onComplete: vi.fn(async () => ({ cleanRetry: false })) };
    root = createRoot(page.body.appendChild(page.createElement('div')) as never);
    await act(async () => { root!.render(createElement(player.Player, l4)); });
    const boardLabel = () => find((el) => el.getAttribute('class') === 'kit-grid')?.getAttribute('aria-label') ?? '';
    expect(boardLabel()).toContain('column 1');
    await press('right'); await press('right'); await press('right');
    expect(boardLabel()).toContain('column 1');
    const run = find((el) => el.getAttribute('class') === 'ck-gem ck-go');
    await act(async () => { reactProps(run).onClick(); });
    await wait(3 * 360);
    expect(page.body.textContent).toContain('Gate reached!');
    expect(l4.onRun).not.toHaveBeenCalled();
    expect(l4.onComplete).not.toHaveBeenCalled();
    expect(boardLabel()).toContain('column 4');
  });
});

describe('the torch and the pit land with the body', () => {
  const text = () => page.body.textContent ?? '';
  const runQueue = async (steps: number) => {
    const go = find(el => el.getAttribute('class') === 'ck-gem ck-go');
    await act(async () => { reactProps(go).onClick(); });
    for (let i = 0; i < steps; i++) await wait(i === 0 ? 100 : 430);
  };
  const crabGone = () => find((el) => el.getAttribute('data-kind') === 'crab' && el.getAttribute('data-scared') === '') !== null;

  it('keeps the crab and Pong instruction until torch contact, then clears both together', async () => {
    await mount('ck-l3');
    const stop = find((el) => el.getAttribute('aria-label')?.startsWith('2,') ?? false);
    await act(async () => { reactProps(stop).onClick(); });
    await press('left'); await press('left'); await press('left');
    await press('torch');
    await runQueue(4);
    expect(crabGone()).toBe(false);
    expect(text()).not.toContain('scuttles away');
    await wait(actionCommitAt('torch', false) - 1);
    expect(crabGone()).toBe(false);
    expect(text()).not.toContain('scuttles away');
    await wait(1);
    expect(crabGone()).toBe(true);
    expect(text()).toContain('scuttles away');
  });

  it('falls into the pit where Kit stepped, then climbs back to the start', async () => {
    await mount('ck-l3');
    // ck3-t4: P.O..# / #...XF — move once to x=1, then try to enter pit O at x=2.
    const stop = find((el) => el.getAttribute('aria-label')?.startsWith('4,') ?? false);
    await act(async () => { reactProps(stop).onClick(); });
    await press('right'); await press('right');
    await runQueue(2);
    // The board's screen-reader label names where Kit is shown (the fake page drops CSS variables).
    expect(text()).toContain('dark pit');
    expect(boardLabel()).toContain('column 3');
    await wait(449);
    expect(boardLabel()).toContain('column 3');
    await wait(1);
    expect(boardLabel()).toContain('column 1');
  });
});
