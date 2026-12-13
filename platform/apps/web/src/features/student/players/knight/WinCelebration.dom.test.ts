// @vitest-environment jsdom
// The win celebration (Worlds 1-2): a row of the stars this run earned, a badge line, a short confetti burst in the
// stage and one celebratory cue after cue('win'). Calm (data-motion=calm, reduced motion, Lite) shows the stars and the
// badge still, with no confetti. The win card's main button stays present and focused.
import { playQueue } from './playQueue.test-helper';
import { act, createElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const cues = vi.hoisted(() => [] as unknown[]);
vi.mock('@algorithmics/course-sdk', async (importOriginal) => {
  const real = await importOriginal<typeof import('@algorithmics/course-sdk')>();
  return { ...real, cue: (name: unknown) => { cues.push(name); } };
});

import { player } from '../grid';
import { WIN_BEAT_MS } from '../grid';
import { WinCelebration, CONFETTI_PIECES, BURST_MS } from './WinCelebration';
import { winCopy } from './copy';

let root: Root | undefined; let host: HTMLDivElement;
beforeEach(() => {
  vi.useFakeTimers();
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  cues.length = 0;
  host = document.createElement('div'); document.body.append(host);
  root = createRoot(host);
});
afterEach(async () => {
  await act(async () => root?.unmount()); root = undefined;
  delete document.documentElement.dataset.motion;
  document.documentElement.removeAttribute('data-lite');
  document.body.replaceChildren(); vi.unstubAllGlobals(); vi.useRealTimers();
});

const stars = () => host.querySelectorAll('.ck-win-star').length;
const confetti = () => host.querySelectorAll('.ck-confetti-piece').length;
const badge = () => host.querySelector('.ck-win-badge')?.textContent ?? '';
const wait = async (ms: number) => { await act(async () => { vi.advanceTimersByTime(ms); }); };

describe('WinCelebration on its own', () => {
  it.each([1, 2, 3] as const)('shows %i stars and the badge for that many, with a burst that leaves after it ends', async (n) => {
    await act(async () => root!.render(createElement(WinCelebration, { stars: n, locale: 'en' })));
    expect(stars()).toBe(n);
    expect(badge()).toBe(winCopy.en.badge(n));
    expect(host.querySelector('.ck-win-stars')!.getAttribute('aria-label')).toBe(winCopy.en.starsLabel(n));
    expect(confetti()).toBe(CONFETTI_PIECES);
    const layer = host.querySelector('.ck-confetti')!;
    expect(layer.getAttribute('aria-hidden')).toBe('true');
    await wait(BURST_MS);
    expect(confetti()).toBe(0);
  });
  it('plays one celebratory cue for the badge, never win again', async () => {
    await act(async () => root!.render(createElement(WinCelebration, { stars: 3, locale: 'th' })));
    await wait(BURST_MS);
    expect(cues).toEqual(['levelUp']);
    expect(badge()).toBe(winCopy.th.badge(3));
  });
  it.each([
    ['data-motion=calm', () => { document.documentElement.dataset.motion = 'calm'; }],
    ['Lite', () => { document.documentElement.setAttribute('data-lite', ''); }],
    ['reduced motion', () => { vi.stubGlobal('matchMedia', (q: string) => ({ matches: q.includes('reduce'), media: q, addEventListener() {}, removeEventListener() {} })); }],
  ])('%s: still stars and badge, no confetti and no star motion', async (_name, setup) => {
    setup();
    await act(async () => root!.render(createElement(WinCelebration, { stars: 2, locale: 'en' })));
    expect(stars()).toBe(2);
    expect(badge()).toBe(winCopy.en.badge(2));
    expect(confetti()).toBe(0);
    expect(host.querySelector('.ck-win')!.hasAttribute('data-calm')).toBe(true);
  });
});

describe('confetti paints under the win card buttons', () => {
  // jsdom does not paint, so this checks the stacking rules the browser follows: the card is its own stacking context,
  // the buttons are positioned above the burst's layer, and the burst takes no pointer.
  // Read from disk: the test runner turns a CSS import into an empty string.
  const css = readFileSync(join(dirname(fileURLToPath(import.meta.url)), 'celebration.css'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
  const rule = (selector: string) => {
    const found = [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)].filter(m => m[1]!.split(',').map(s => s.trim()).includes(selector)).map(m => m[2]).join(';');
    return (prop: string) => found.match(new RegExp(`(?:^|;)\\s*${prop}\\s*:\\s*([^;]+)`))?.[1]?.trim();
  };
  it('the card isolates, the actions sit above the burst, the burst takes no pointer', () => {
    expect(rule('.ck-after')('isolation')).toBe('isolate');
    const actions = rule('.ck-after-actions');
    expect(actions('position')).toBe('relative');
    const burst = rule('.ck-confetti');
    expect(Number(actions('z-index'))).toBeGreaterThan(Number(burst('z-index')));
    expect(burst('pointer-events')).toBe('none');
  });
});

const props = (slug: string) => ({ slug, locale: 'en', initialCode: '', note: '', onNoteChange: vi.fn(), onProgress: vi.fn(), onPredict: vi.fn(), onHint: vi.fn(), onRun: vi.fn(async () => undefined), onComplete: vi.fn(async () => undefined) } as never);
const tapKey = async (name: string) => { await act(async () => host.querySelector<HTMLButtonElement>(`.kit-move-key[data-key="${name}"], .ck-source [data-key="${name}"]`)!.click()); };

describe('GridPlayer (ck-l1) win', () => {
  it('shows 3 stars, the badge and a burst in the win card; Next stays and keeps the focus', async () => {
    await act(async () => root!.render(createElement(player.Player, props('ck-l1'))));
    for (let i = 0; i < 6; i++) await tapKey('right');
    await playQueue(host);
    await wait(WIN_BEAT_MS); // Kit's cheer beat first: the card shows after the scene has had the win to itself
    expect(host.querySelectorAll('.ck-after .ck-win-star').length).toBe(3);
    expect(host.querySelector('.ck-after .ck-win-badge')?.textContent).toBe(winCopy.en.badge(3));
    expect(host.querySelectorAll('.ck-after .ck-confetti-piece').length).toBe(CONFETTI_PIECES);
    const next = host.querySelector<HTMLButtonElement>('.ck-after button[data-main]');
    expect(next?.textContent).toContain('Next');
    expect(document.activeElement).toBe(next);
    expect(cues.filter(c => c === 'win')).toHaveLength(1);
    await wait(BURST_MS);
    expect(cues.filter(c => c === 'levelUp')).toHaveLength(1);
  });
  it('calm: stars and badge, no confetti pieces, Next present', async () => {
    document.documentElement.dataset.motion = 'calm';
    await act(async () => root!.render(createElement(player.Player, props('ck-l1'))));
    for (let i = 0; i < 6; i++) await tapKey('right');
    await playQueue(host);
    await wait(WIN_BEAT_MS);
    expect(host.querySelectorAll('.ck-after .ck-win-star').length).toBe(3);
    expect(host.querySelector('.ck-after .ck-win-badge')).not.toBeNull();
    expect(host.querySelectorAll('.ck-confetti-piece').length).toBe(0);
    expect(host.querySelector('.ck-after button[data-main]')).not.toBeNull();
  });
});

describe('PlanPlayer (ck-l4) win and feel', () => {
  const run = async (program: string[]) => {
    for (const key of program) await tapKey(key);
    await act(async () => host.querySelector<HTMLButtonElement>('.ck-go, .kit-program-play')!.click());
  };
  it.each([
    [['right', 'right', 'right'], 3],
    [['right', 'left', 'right', 'left', 'right', 'left', 'right', 'right', 'right'], 1],
  ] as const)('%j wins with %i stars in the card and Next present', async (program, n) => {
    await act(async () => root!.render(createElement(player.Player, props('ck-l4'))));
    await run([...program]);
    await wait(program.length * 400 + 1000);
    expect(host.querySelectorAll('.ck-after .ck-win-star').length).toBe(n);
    expect(host.querySelector('.ck-after .ck-win-badge')?.textContent).toBe(winCopy.en.badge(n));
    const card = host.querySelector('.ck-after')!;
    const buttons = card.querySelectorAll<HTMLButtonElement>(':scope > button');
    expect(buttons.length).toBeGreaterThan(0);
    expect(card.querySelector(':scope > button[data-main]')).not.toBeNull();
    // Apply the real stylesheet to the rendered PlanPlayer structure, not a synthetic .ck-after-actions wrapper.
    // jsdom can check selector matching and computed stacking properties, but cannot verify browser painting.
    const style = document.createElement('style');
    style.textContent = readFileSync(join(dirname(fileURLToPath(import.meta.url)), 'celebration.css'), 'utf8');
    host.append(style);
    const burst = card.querySelector('.ck-confetti')!;
    expect(burst).not.toBeNull();
    const burstStyle = getComputedStyle(burst);
    expect(burstStyle.pointerEvents).toBe('none');
    for (const button of buttons) {
      const buttonStyle = getComputedStyle(button);
      expect(buttonStyle.position).toBe('relative');
      expect(Number(buttonStyle.zIndex)).toBeGreaterThan(Number(burstStyle.zIndex));
    }
    const next = card.querySelector<HTMLButtonElement>(':scope > button[data-main]')!;
    next.focus();
    expect(document.activeElement).toBe(next);
    await act(async () => next.click());
    expect(host.querySelector('.ck-after')).toBeNull();
  });
  it('a blocked run gives the oops tier on the stage', async () => {
    await act(async () => root!.render(createElement(player.Player, props('ck-l4'))));
    await run(['left']);
    expect(host.querySelector('.ck-stage-wrap')!.getAttribute('data-feel')).toBe('oops');
  });
  it('a run that ends short of the flag gives the oops tier too', async () => {
    await act(async () => root!.render(createElement(player.Player, props('ck-l4'))));
    await run(['right']);
    expect(host.querySelector('.ck-stage-wrap')!.hasAttribute('data-feel')).toBe(false);
    await wait(360);
    expect(host.textContent).toContain('Not at the flag yet');
    expect(host.querySelector('.ck-stage-wrap')!.getAttribute('data-feel')).toBe('oops');
  });
  it('the finale card before a win shows no celebration', async () => {
    const initialCode = JSON.stringify({ version: 1, complete: Array.from({ length: 12 }, (_, i) => `ck8-t${i + 1}`), queue: [] });
    await act(async () => root!.render(createElement(player.Player, { ...(props('ck-l8') as object), initialCode } as never)));
    expect(host.querySelector('.ck-after button[data-main]')).not.toBeNull();
    expect(host.querySelector('.ck-win')).toBeNull();
  });
});
