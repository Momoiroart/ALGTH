// The shared loop's probe can wait for a finished scene, and a page that measured Lite stays Lite (Relief 14:37 P1, P2 4).
import { afterEach, describe, expect, it, vi } from 'vitest';
import type * as THREE from 'three';
import { createRenderLoop, watchSlowRecovery } from './loop.ts';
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
  it('a view under 28 fps for 3 s after its warm-up goes Lite by itself, once ("slow"), and the page stays Lite', () => {
    const screen = display();
    const quality = new StageQuality(); quality.tier = 'medium';
    const lost: string[] = [];
    const loop = createRenderLoop({ canvas: fakeCanvas(), renderer: fakeRenderer(), draw: () => {}, quality, deferProbe: true, onLost: reason => { lost.push(reason); } });
    loop.idle(() => {});
    // 50 ms of work per frame: about 15 fps.
    screen.run(5000, 60, 50);
    expect(lost).toEqual(['slow']);
    expect(quality.tier).toBe('lite');
    expect(quality.slowLite).toBe(true);
    expect(screen.now()).toBeLessThan(5300);
    loop.dispose();
  });
  // Director r5b (QA baa6987 note 2): a short stall on a fast device never hands the page to Lite.
  const slowWatch = () => {
    const screen = display();
    const quality = new StageQuality(); quality.tier = 'medium';
    const lost: string[] = []; let lostAt = -1;
    const loop = createRenderLoop({ canvas: fakeCanvas(), renderer: fakeRenderer(), draw: () => {}, quality, deferProbe: true, onLost: reason => { lost.push(reason); lostAt = screen.now(); } });
    loop.idle(() => {});
    screen.run(2000, 60, 2);
    return { screen, quality, lost, loop, lostAt: () => lostAt };
  };
  it('a dip under 28 fps shorter than the 3 s window stays Full; a dip that lasts the window goes Lite within 3 s', () => {
    const { screen, quality, lost, loop, lostAt } = slowWatch();
    screen.run(2000, 60, 50);
    screen.run(3000, 60, 2);
    expect(lost, '2 s at ~15 fps on a fast device').toEqual([]);
    expect(quality.slowLite).toBe(false);
    const from = screen.now();
    screen.run(4000, 60, 50);
    expect(lost).toEqual(['slow']);
    expect(lostAt() - from, 'Lite within 3 s of going slow').toBeLessThanOrEqual(3000);
    loop.dispose();
  });
  it('a device slow on every frame (each over 250 ms, CPU 20x) still goes Lite within 3 s', () => {
    const { screen, lost, loop, lostAt } = slowWatch();
    const from = screen.now();
    screen.run(5000, 60, 300);
    expect(lost).toEqual(['slow']);
    expect(lostAt() - from).toBeLessThanOrEqual(3000);
    loop.dispose();
  });
  it('single long frames (over 250 ms: a GC pause, a screenshot) are left out', () => {
    const { screen, lost, loop } = slowWatch();
    // A 600 ms frame every 0.7 s: the half-second count would read 2-3 fps all along if long frames counted.
    for (let i = 0; i < 8; i++) { screen.run(700, 60, 2); screen.run(1, 60, 600); }
    screen.run(2000, 60, 2);
    expect(lost).toEqual([]);
    loop.dispose();
  });
  it('foreground-only worlds ignore blur and scheduler gaps but still step down on sustained slow draws', () => {
    let focused = true;
    vi.stubGlobal('document', { hasFocus: () => focused, hidden: false, addEventListener() {}, removeEventListener() {} });
    const screen = display();
    const quality = new StageQuality();
    const lost = vi.fn();
    const canvas = fakeCanvas();
    const loop = createRenderLoop({ canvas, renderer: fakeRenderer(), draw() {}, quality,
      deferProbe: true, focusedFramesOnly: true, onLost: lost });
    loop.idle(() => {});
    screen.run(2500);
    focused = false;
    screen.run(6000, 10);
    focused = true;
    screen.run(2500);
    screen.run(6000, 1);
    expect(canvas.dataset.liveFps).toBeUndefined();
    screen.run(2400);
    expect(Number(canvas.dataset.liveFps)).toBeGreaterThanOrEqual(28);
    expect(lost).not.toHaveBeenCalled();
    screen.run(5000, 15);
    expect(lost).toHaveBeenCalledExactlyOnceWith('slow');
    expect(loop.tier).toBe('lite');
    expect(quality.slowLite).toBe(false);
    expect(quality.tier).not.toBe('lite');
    loop.dispose();
  });
  it('never retries a hard Lite probe', () => {
    const quality = new StageQuality();
    quality.limit('lite');
    const screen = display();
    const retry = vi.fn();
    const cancel = watchSlowRecovery(retry, quality);
    screen.run(5000);
    expect(retry).not.toHaveBeenCalled();
    expect(quality.tier).toBe('lite');
    cancel();
  });
  it('recovers only after 60 uninterrupted focused display intervals, then backs off a second failure', () => {
    const screen = display();
    const quality = new StageQuality();
    quality.slowLite = true;
    quality.tier = 'lite';
    const retry = vi.fn();
    const win = new EventTarget();
    const doc = Object.assign(new EventTarget(), { hidden: false, hasFocus: () => true });
    vi.stubGlobal('window', win);
    vi.stubGlobal('document', doc);
    const stop = watchSlowRecovery(retry, quality);
    screen.run(800);
    screen.run(1200, 30);
    screen.run(800);
    doc.hidden = true;
    doc.dispatchEvent(new Event('visibilitychange'));
    screen.run(2000);
    doc.hidden = false;
    doc.dispatchEvent(new Event('visibilitychange'));
    screen.run(950);
    expect(retry).not.toHaveBeenCalled();
    screen.run(100);
    expect(retry).toHaveBeenCalledOnce();
    expect(quality.slowLite).toBe(false);
    expect(quality.tier).toBe('low');
    stop();
    quality.slowLite = true;
    const cancel = watchSlowRecovery(retry, quality);
    screen.run(2000);
    cancel();
    screen.run(31000);
    expect(retry).toHaveBeenCalledOnce();
    expect(quality.slowLite).toBe(true);
  });
  it('a hidden tab is not measured, and coming back starts the warm-up again', () => {
    const { screen, lost, loop } = slowWatch();
    const listeners: Record<string, () => void> = {};
    // The loop listens on document; the bare test runtime has none, so this test builds its own.
    loop.dispose();
    let hidden = false;
    vi.stubGlobal('document', { get hidden() { return hidden; }, addEventListener: (name: string, run: () => void) => { listeners[name] = run; }, removeEventListener() {} });
    const quality = new StageQuality(); quality.tier = 'medium';
    const back = createRenderLoop({ canvas: fakeCanvas(), renderer: fakeRenderer(), draw: () => {}, quality, deferProbe: true, onLost: reason => { lost.push(reason); } });
    back.idle(() => {});
    screen.run(2000, 60, 2);
    hidden = true; listeners.visibilitychange!();
    screen.run(10000, 60, 2);
    hidden = false; listeners.visibilitychange!();
    // Just back: the first frames are slow (the browser catches up), under the warm-up and a short dip.
    screen.run(1500, 60, 50);
    screen.run(3000, 60, 2);
    expect(lost).toEqual([]);
    back.dispose();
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
  // r6c: on a phone the sea map scrolls away mid-move (its tick never ends off screen); the banner must not wait on it.
  it('a view that leaves the screen mid-animation does not hold the other view\'s idle frames', () => {
    const screen = display();
    const observers: ((entries: { isIntersecting: boolean }[]) => void)[] = [];
    vi.stubGlobal('IntersectionObserver', class { constructor(run: (entries: { isIntersecting: boolean }[]) => void) { observers.push(run); } observe() {} disconnect() {} });
    const quality = new StageQuality(); quality.tier = 'medium';
    let bannerDraws = 0;
    const map = createRenderLoop({ canvas: fakeCanvas(), renderer: fakeRenderer(), draw: () => {}, quality, deferProbe: true });
    const banner = createRenderLoop({ canvas: fakeCanvas(), renderer: fakeRenderer(), draw: () => { bannerDraws++; }, quality, deferProbe: true });
    banner.idle(() => {}); map.idle(() => {});
    screen.run(500);
    map.animate(() => true);
    screen.run(200);
    observers[0]!([{ isIntersecting: false }]);
    bannerDraws = 0;
    screen.run(1000);
    expect(bannerDraws, 'the banner keeps its idle frames').toBeGreaterThan(20);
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
