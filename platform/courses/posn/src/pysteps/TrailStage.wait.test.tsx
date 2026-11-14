// P1·B: the 3D desert's wait (TrailStage's stage loading over the canvas). Fake DOM (not a browser): the 3D stage is
// a stand-in that hands back onDressed, so the test drives "Pong is in the desert" itself. The look is on the gate pictures.
import { document as page, find, removeDom, resetDom } from '../scratch-dom.test-helper';
import { act, createElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { trekState } from './trek.ts';
import { lessonLoadingCopy as copy } from '../components/lessonLoadingCopy.ts';

const stage = vi.hoisted(() => ({ props: null as null | { onDressed?: () => void } }));
vi.mock('../blocks/scratch3d.ts', () => ({ want3d: () => true }));
vi.mock('../blocks/Stage3D.tsx', async () => {
  const { createElement: make } = await import('react');
  return { default: (props: { onDressed?: () => void }) => { stage.props = props; return make('canvas', { className: 'stand-in-3d' }); } };
});
const { TrailStage, TRAIL_3D_WAIT, resetTrailFallback, trailLabel } = await import('./TrailStage.tsx');

const steps = ['a', 'b', 'c', 'd'].map(id => ({ id }));
let root: Root | null = null;
beforeAll(() => {
  // The scene slot is tall enough for the 3D desert (TRAIL_3D_MIN); every box sits at the page's corner.
  const proto = Object.getPrototypeOf(page.body) as object;
  Object.defineProperty(proto, 'clientHeight', { configurable: true, get: () => 240 });
  Object.defineProperty(proto, 'clientLeft', { configurable: true, get: () => 0 });
  Object.defineProperty(proto, 'clientTop', { configurable: true, get: () => 0 });
  Object.defineProperty(proto, 'getBoundingClientRect', { configurable: true, value: () => ({ left: 0, top: 0, width: 320, height: 240, right: 320, bottom: 240 }) });
});
beforeEach(() => {
  vi.useFakeTimers(); stage.props = null; resetTrailFallback();
  Object.assign(window, { matchMedia: () => ({ matches: false, addEventListener: () => undefined, removeEventListener: () => undefined }) });
  root = createRoot(page.body.appendChild(page.createElement('div')) as unknown as HTMLElement);
});
afterEach(async () => {
  await act(async () => root?.unmount()); root = null;
  vi.useRealTimers(); resetDom();
});
afterAll(removeDom);
const show = () => act(async () => root!.render(createElement(TrailStage, { state: trekState(steps, {}, false), place: 'oasis', locale: 'en', label: trailLabel('en', 'oasis'), gust: 0 })));
const advance = (ms: number) => act(async () => { vi.advanceTimersByTime(ms); });
const cls = (name: string) => find(node => (node.getAttribute?.('class') ?? '').split(' ').includes(name));

describe('P1·B: the 3D desert waits under the kit stage loading', () => {
  it('covers the stage with the sand-boat scene and Pong riding it until Pong is in the 3D desert, then lets go', async () => {
    await show(); await advance(0);
    const trail = cls('trek');
    expect(trail?.getAttribute('data-trail')).toBe('3d');
    expect(trail?.getAttribute('aria-busy')).toBe('true');
    const wait = cls('trek-wait');
    expect(wait?.getAttribute('data-done')).toBeNull();
    expect(wait?.textContent).toContain(copy.en.stage);
    // The rider is Pong's own still (the real seal), never a stand-in shape.
    expect(find(node => node.tagName?.toLowerCase() === 'image' && /pong-trail[^/]*\.webp/.test(node.getAttribute?.('href') ?? ''))).toBeTruthy();
    expect(stage.props?.onDressed).toBeTypeOf('function');
    await advance(2000);
    expect(wait?.textContent).toContain('0:02');
    await act(async () => stage.props!.onDressed!());
    expect(cls('trek-wait')?.getAttribute('data-done')).toBe('true');
    expect(cls('trek')?.getAttribute('aria-busy')).toBeNull();
    // Once the desert is dressed, it never drops to flat for being slow.
    await advance(TRAIL_3D_WAIT * 2);
    expect(cls('trek')?.getAttribute('data-trail')).toBe('3d');
    expect(vi.getTimerCount()).toBe(0);
  });
  it('gives up on a 3D desert that has not dressed Pong in 20 s and shows the flat trail instead', async () => {
    await show(); await advance(TRAIL_3D_WAIT - 1);
    expect(cls('trek')?.getAttribute('data-trail')).toBe('3d');
    await advance(1);
    expect(cls('trek')?.getAttribute('data-trail')).toBe('flat');
    expect(cls('trek-wait')).toBeNull();
    expect(cls('trek-flat')).toBeTruthy();
  });
  it('fades out in 240 ms, takes no clicks once done, and goes at once in calm and reduced motion', () => {
    const css = readFileSync(new URL('./trek.css', import.meta.url), 'utf8');
    expect(css).toMatch(/\.trek-wait\[data-done\]\{opacity:0;visibility:hidden;pointer-events:none;transition:opacity 240ms/);
    expect(css).toMatch(/@media \(prefers-reduced-motion:reduce\)\{\.trek-wait,\.trek-wait\[data-done\]\{transition:none\}\}/);
    expect(css).toContain(':root[data-motion=calm] .trek-wait,:root[data-motion=calm] .trek-wait[data-done]{transition:none}');
  });
});
