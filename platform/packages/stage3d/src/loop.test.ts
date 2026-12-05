// The shared loop's probe can wait for a finished scene, and a page that measured Lite stays Lite (Relief 14:37 P1, P2 4).
import { afterEach, describe, expect, it, vi } from 'vitest';
import type * as THREE from 'three';
import { createRenderLoop } from './loop.ts';
import { StageQuality, antialiasFor, liteCeiling, pageQuality } from './quality.ts';

const fakeCanvas = () => ({ clientWidth: 100, clientHeight: 100, dataset: {} as Record<string, string>, addEventListener() {}, removeEventListener() {} }) as unknown as HTMLCanvasElement;
const fakeRenderer = () => ({ setPixelRatio() {}, setSize() {}, info: { render: { triangles: 0, calls: 0 } }, forceContextLoss() {}, dispose() {} }) as unknown as THREE.WebGLRenderer;

describe('the shared render loop', () => {
  afterEach(() => { vi.unstubAllGlobals(); vi.restoreAllMocks(); });
  it('a deferred probe measures nothing until probe(); then it runs its frames', () => {
    const frames: FrameRequestCallback[] = [];
    vi.stubGlobal('requestAnimationFrame', (run: FrameRequestCallback) => { frames.push(run); return frames.length; });
    vi.stubGlobal('cancelAnimationFrame', () => undefined);
    const quality = new StageQuality();
    const loop = createRenderLoop({ canvas: fakeCanvas(), renderer: fakeRenderer(), draw: () => undefined, quality, deferProbe: true });
    loop.wake();
    expect(frames, 'no busy frames while the models load').toHaveLength(0);
    loop.probe();
    expect(frames.length, 'probing asks for frames').toBe(1);
    loop.dispose();
  });
  it('a deferred probe takes a ceiling another view measured meanwhile; a Lite one hands back at once', () => {
    vi.stubGlobal('requestAnimationFrame', () => 1);
    vi.stubGlobal('cancelAnimationFrame', () => undefined);
    const quality = new StageQuality();
    let lost = 0;
    const loop = createRenderLoop({ canvas: fakeCanvas(), renderer: fakeRenderer(), draw: () => undefined, quality, deferProbe: true, onLost: () => { lost++; } });
    quality.limit('lite');
    loop.probe();
    expect(loop.tier).toBe('lite');
    expect(lost).toBe(1);
    loop.dispose();
  });
  it('says when its tier drops after the view was built, so the view can drop its extras', () => {
    vi.stubGlobal('requestAnimationFrame', () => 1);
    vi.stubGlobal('cancelAnimationFrame', () => undefined);
    const quality = new StageQuality();
    const seen: string[] = [];
    const loop = createRenderLoop({ canvas: fakeCanvas(), renderer: fakeRenderer(), draw: () => undefined, quality, deferProbe: true, onTier: tier => { seen.push(tier); } });
    expect(loop.tier).toBe('medium');
    quality.limit('low');
    loop.probe();
    expect(seen).toEqual(['low']);
    loop.dispose();
  });
  // Director QA c93f413 item 5: idle drawing counts toward 30 FPS; a slow device goes Lite by itself; views do not compete.
  const display = () => {
    const frames: FrameRequestCallback[] = []; let clock = 0;
    vi.stubGlobal('requestAnimationFrame', (run: FrameRequestCallback) => { frames.push(run); return frames.length; });
    vi.stubGlobal('cancelAnimationFrame', () => undefined);
    vi.spyOn(performance, 'now').mockImplementation(() => clock);
    const timers = vi.spyOn(globalThis, 'setTimeout');
    /** Runs `ms` of a display at `hz`, each frame costing `cost` ms of main thread (a slow device). */
    const run = (ms: number, hz = 60, cost = 0) => {
      const end = clock + ms, period = 1000 / hz;
      for (let guard = 0; clock < end; guard++) {
        if (guard > 100000) throw new Error(`display stuck at ${clock}`);
        // The next vsync after the main thread is free (a long frame skips vsyncs, as on a real display).
        const vsync = (Math.floor(clock / period + 1e-6) + 1) * period;
        clock = vsync;
        const due = frames.splice(0);
        for (const frame of due) { frame(vsync); clock += cost; }
      }
    };
    return { run, timers, now: () => clock };
  };
  it('idles at 30 fps on display frames (60 and 144 Hz), never on a timer', () => {
    for (const hz of [60, 144]) {
      const screen = display();
      const quality = new StageQuality(); quality.tier = 'high';
      let draws = 0;
      const loop = createRenderLoop({ canvas: fakeCanvas(), renderer: fakeRenderer(), draw: () => { draws++; }, quality, deferProbe: true });
      loop.idle(() => {});
      screen.run(1000);
      draws = 0; screen.run(3000);
      expect(screen.timers, 'no idle timer').not.toHaveBeenCalled();
      expect(draws / 3, `${hz} Hz`).toBeGreaterThanOrEqual(29.5);
      expect(draws / 3, `${hz} Hz`).toBeLessThanOrEqual(37);
      loop.dispose(); vi.unstubAllGlobals(); vi.restoreAllMocks();
    }
  });
  it('a view under 28 fps for 2 s after its warm-up goes Lite by itself, once ("slow"), and the page stays Lite', () => {
    const screen = display();
    const quality = new StageQuality(); quality.tier = 'medium';
    const lost: string[] = [];
    const loop = createRenderLoop({ canvas: fakeCanvas(), renderer: fakeRenderer(), draw: () => {}, quality, deferProbe: true, onLost: reason => { lost.push(reason); } });
    loop.idle(() => {});
    // 50 ms of work per frame: about 15 fps.
    screen.run(4000, 60, 50);
    expect(lost).toEqual(['slow']);
    expect(quality.tier).toBe('lite');
    expect(quality.slowLite).toBe(true);
    expect(screen.now()).toBeLessThan(4300);
    loop.dispose();
  });
  it('a fast view never goes Lite', () => {
    const screen = display();
    const quality = new StageQuality(); quality.tier = 'medium';
    const lost: string[] = [];
    const loop = createRenderLoop({ canvas: fakeCanvas(), renderer: fakeRenderer(), draw: () => {}, quality, deferProbe: true, onLost: reason => { lost.push(reason); } });
    loop.idle(() => {});
    screen.run(6000, 60, 2);
    expect(lost).toEqual([]);
    loop.dispose();
  });
  it('while one view animates (a zoom), the other view\'s idle frames wait and are not counted as slow', () => {
    const screen = display();
    const quality = new StageQuality(); quality.tier = 'medium';
    let mapDraws = 0, bannerDraws = 0; const lost: string[] = [];
    const map = createRenderLoop({ canvas: fakeCanvas(), renderer: fakeRenderer(), draw: () => { mapDraws++; }, quality, deferProbe: true });
    const banner = createRenderLoop({ canvas: fakeCanvas(), renderer: fakeRenderer(), draw: () => { bannerDraws++; }, quality, deferProbe: true, onLost: reason => { lost.push(reason); } });
    banner.idle(() => {}); map.idle(() => {});
    screen.run(500);
    let left = 3000; map.animate(dt => (left -= dt * 1000) > 0);
    bannerDraws = 0; mapDraws = 0;
    screen.run(2900);
    expect(mapDraws / 2.9, 'the zoom runs at the display rate').toBeGreaterThan(50);
    expect(bannerDraws, 'the banner waits').toBeLessThanOrEqual(1);
    screen.run(1500);
    expect(bannerDraws, 'and comes back after').toBeGreaterThan(20);
    expect(lost).toEqual([]);
    map.dispose(); banner.dispose();
  });
  it('liteCeiling and antialiasFor read the page ceiling', () => {
    const before = pageQuality.tier;
    try {
      pageQuality.tier = null; expect(liteCeiling()).toBe(false); expect(antialiasFor()).toBe(true);
      pageQuality.tier = 'high'; expect(antialiasFor()).toBe(true);
      pageQuality.tier = 'medium'; expect(antialiasFor()).toBe(false);
      pageQuality.tier = 'lite'; expect(liteCeiling()).toBe(true);
    } finally { pageQuality.tier = before; }
  });
});
