// The render loop every 3D view shares (the student-side motion plan §4.1): draw only when something changes, never two
// loops at once, pause off screen and in a hidden tab, follow size and display-scale changes, probe the device over the
// first 60 rendered frames, step down on slow busy frames (never up), report metrics on the canvas, and clean up fully.
// Merged from the garden's IslandStage3D loop and the journey's scene loop (GPT P1).
import type * as THREE from 'three';
import { DPR_CAP, pageQuality, probeTier, type StageQuality, type Tier } from './quality.ts';

/**
 * Idle wakes (breathing, blinks, fireflies, the living wallpaper) at 30 a second (Director QA c93f413 item 5: the 30 FPS
 * gate counts idle drawing too; plan §1.7 had 24). They are paced on display frames, not a timer: a 24 fps timer plus the
 * draw time landed at ~23 fps.
 */
export const IDLE_FRAME_MS = 1000 / 30;
/** The living wallpaper's idle rate (the same 30 fps; kept as its own name for the banners). */
export const WALLPAPER_FRAME_MS = IDLE_FRAME_MS;
/**
 * Director QA c93f413 item 5: a view that draws fewer than this many frames a second for SLOW_WINDOW_MS in a row (busy or
 * idle, on screen, after its warm-up) hands the page to Lite (onLost 'slow'): the still picture of the same scene. 28,
 * not 30: a 60 Hz screen paced at 30 drops to 29.x on one late frame, which is not a slow device.
 */
export const SLOW_FPS = 28;
/**
 * Director r5b (QA baa6987 note 2: HKICO went Lite once on a briefly loaded machine): the window is 3 s and the rate
 * must stay under SLOW_FPS through all of it (counted over every half second, SLOW_SAMPLE_MS), so a dip of about 2 s
 * never hands the page to Lite, while a really slow device (CPU 10x/20x) still goes within 3 s.
 */
export const SLOW_WINDOW_MS = 3000;
export const SLOW_SAMPLE_MS = 500;
/** A single frame longer than this (a GC pause, a screenshot, a tab switch) is a stall, not a slow device: its time is left out. */
export const SLOW_LONG_FRAME_MS = 250;
/** Frames after a load, a resize or a return to the screen are not measured for this long (shader compile, uploads). */
export const SLOW_WARMUP_MS = 1000;
export type LostReason = 'context' | 'probe' | 'slow';
/**
 * Loops that are animating right now (a zoom, a Talk beat). Another view's idle frames wait while one runs, so two
 * canvases never split the frame budget (Director QA c93f413 item 5: the map and the banner must not compete).
 */
const busyLoops = new Set<object>();

// A still renderer cannot measure draw rate. Sample display frames without drawing,
// then allow one Full trial. Back off if real rendering immediately proves too heavy.
const lastTrial = new WeakMap<StageQuality, number>();
export function watchSlowRecovery(retry: () => void, quality: StageQuality = pageQuality) {
  if (quality.tier === 'lite' && !quality.slowLite) return () => {};
  let id = 0, last = 0, streak = 0, stopped = false;
  const focused = () => !document.hidden && document.hasFocus();
  const sample = (now: number) => {
    id = 0;
    if (stopped || !focused()) { last = streak = 0; return; }
    const gap = now - last;
    streak = last > 0 && gap > 0 && gap < 20 ? streak + 1 : 0;
    last = now;
    if (streak >= 60 && now - (lastTrial.get(quality) ?? -Infinity) >= 30000) {
      stop();
      // Never lift a device-probe Lite ceiling, only a slow-frame fallback.
      if (quality.slowLite) {
        quality.slowLite = false;
        if (quality.tier === 'lite') quality.tier = 'low';
      }
      lastTrial.set(quality, now);
      retry();
      return;
    }
    id = requestAnimationFrame(sample);
  };
  function restart() {
    if (id) cancelAnimationFrame(id);
    last = streak = id = 0;
    if (!stopped && focused()) id = requestAnimationFrame(sample);
  }
  function stop() {
    stopped = true;
    if (id) cancelAnimationFrame(id);
    window.removeEventListener('focus', restart);
    window.removeEventListener('blur', restart);
    document.removeEventListener('visibilitychange', restart);
  }
  window.addEventListener('focus', restart);
  window.addEventListener('blur', restart);
  document.addEventListener('visibilitychange', restart);
  restart();
  return stop;
}

export interface RenderLoopOptions {
  canvas: HTMLCanvasElement;
  renderer: THREE.WebGLRenderer;
  /** Draws one frame (the scene with its camera). */
  draw: () => void;
  /** Resizes the camera to a new canvas size. */
  resize?: (width: number, height: number) => void;
  /** The page's ceiling (shared by default). */
  quality?: StageQuality;
  /** After the first frame is on the canvas. */
  onReady?: () => void;
  /**
   * The context was lost, the probe found the device too slow (Lite), or the view kept drawing under SLOW_FPS ('slow'):
   * the page shows its static version.
   */
  onLost?: (reason: LostReason) => void;
  /** After every drawn frame (DOM overlays follow the camera here). */
  onFrame?: (dt: number, now: number) => void;
  /** Wait for probe() before measuring: a view that is still loading its models would measure the load, not its scene. */
  deferProbe?: boolean;
  /** The tier changed after the view was built (the probe's result or a step down): drop what the new tier leaves out. */
  onTier?: (tier: Tier) => void;
  /** Gap between idle frames (default IDLE_FRAME_MS), paced on display frames. */
  idleFrameMs?: number;
  /** Only judge sustained foreground drawing. Window throttling must not permanently lower the tier. */
  focusedFramesOnly?: boolean;
}

export interface RenderLoop {
  readonly tier: Tier;
  /** Runs `tick` every frame while it returns true; the loop renders at full rate meanwhile. */
  animate(tick: (dt: number, now: number) => boolean): void;
  /** A tick between busy frames, 30 times a second on display frames (null stops idle wakes). */
  idle(tick: ((dt: number) => void) | null): void;
  /** Draws one frame soon (a change that needs no animation). */
  wake(): void;
  /** Starts a deferred probe (deferProbe): the next 60 frames measure the device, unless the page has measured already. */
  probe(): void;
  dispose(): void;
}

export function createRenderLoop(options: RenderLoopOptions): RenderLoop {
  const { canvas, renderer } = options;
  const quality = options.quality ?? pageQuality;
  const nav = (typeof navigator === 'undefined' ? {} : navigator) as { hardwareConcurrency?: number; deviceMemory?: number };
  const coarse = typeof window !== 'undefined' && !!window.matchMedia?.('(pointer: coarse)').matches;
  let tier: Tier = quality.tier ?? (coarse ? 'low' : 'medium');
  // The first 60 rendered frames measure the device, once per page (a later view reuses the measured ceiling).
  let probe: number[] | null = quality.tier === null && !options.deferProbe ? [] : null;
  const ticks: ((dt: number, now: number) => boolean)[] = [];
  let idleTick: ((dt: number) => void) | null = null;
  let raf = 0; let timer: ReturnType<typeof setTimeout> | undefined; let last = 0;
  let visible = true; let ready = false; let disposed = false;
  // A tick that adds a tick (or a wake from inside a frame) must not start a second loop: the running frame books the next.
  let stepping = false;

  const ratio = () => renderer.setPixelRatio(Math.min((typeof window === 'undefined' ? 1 : window.devicePixelRatio) || 1, DPR_CAP[tier]));
  const size = () => {
    const width = canvas.clientWidth || 1, height = canvas.clientHeight || 1;
    ratio(); renderer.setSize(width, height, false); options.resize?.(width, height); wake();
  };
  const hidden = () => typeof document !== 'undefined' && document.hidden;
  const idleFrameMs = options.idleFrameMs ?? IDLE_FRAME_MS;
  const self = {};
  // The slow watcher (Director QA c93f413 item 5): the draws of the last SLOW_WINDOW_MS while the view keeps drawing.
  // It only measures while the view asks for continuous frames (busy, or an idle tick) and is on screen; a wake after a
  // pause, a resize or a return to the screen restarts the warm-up.
  // The rate is counted over the last half second at every frame; the view is slow when that count stays under SLOW_FPS
  // for the rest of the window in a row (half a second of look-back + 2.5 s = the 3 s window).
  let drawn: number[] = [];
  let measureFrom = 0;
  let slowSince: number | null = null;
  // The last measured frame's stall was left out: a second long frame in a row is a slow device, and counts.
  let stalled = false;
  const rewarm = () => { drawn = []; stalled = false; slowSince = null; measureFrom = performance.now() + SLOW_WARMUP_MS; };
  // A paused scheduler is not evidence of GPU load. Break the sample window
  // entirely so the next normal frame cannot inherit a stale slowSince.
  const breakSample = () => {
    rewarm();
    delete canvas.dataset.liveFps;
    delete canvas.dataset.idleFps;
    delete canvas.dataset.fps;
  };
  const tooSlow = (now: number) => {
    if (now < measureFrom) return false;
    const previous = drawn[drawn.length - 1];
    const long = previous !== undefined && now - previous > SLOW_LONG_FRAME_MS;
    drawn.push(now);
    while (drawn.length && now - drawn[0]! > SLOW_SAMPLE_MS) drawn.shift();
    // One long frame after normal ones (a GC pause, a screenshot): not judged. A second long frame in a row is a device
    // slow on every frame (CPU 20x): the slow time then starts at the first one.
    const wasStalled = stalled; stalled = long;
    if (long && !wasStalled) return false;
    if (now - measureFrom < SLOW_SAMPLE_MS) return false;
    const fps = drawn.length / (SLOW_SAMPLE_MS / 1000);
    canvas.dataset.liveFps = fps.toFixed(1);
    if (fps >= SLOW_FPS) { slowSince = null; return false; }
    // Slow since the last frame in the sample drawn at a normal pace (the slowness began there, not when the count fell).
    if (slowSince === null) {
      let start = drawn.length - 1;
      while (start > 0 && drawn[start]! - drawn[start - 1]! > 1000 / SLOW_FPS) start--;
      slowSince = drawn[start]!;
    }
    return now - slowSince >= SLOW_WINDOW_MS - SLOW_SAMPLE_MS;
  };
  const step = (now: number) => {
    raf = 0; timer = undefined;
    if (disposed || !visible || hidden()) return;
    // Another view on this page measured the device too slow: this one hands over to its still picture too.
    if (quality.slowLite && ready) { tier = 'lite'; canvas.dataset.tier = 'lite'; busyLoops.delete(self); options.onLost?.('slow'); return; }
    stepping = true;
    try {
      // A wake stamps performance.now() and the next rAF its frame's start, which can be earlier: never a negative gap.
      const gap = last ? Math.max(0, now - last) : 0; last = Math.max(last, now);
      for (let i = ticks.length - 1; i >= 0; i--) if (!ticks[i]!(gap / 1000, now)) ticks.splice(i, 1);
      const busy = ticks.length > 0 || probe !== null;
      if (ticks.length > 0) busyLoops.add(self); else busyLoops.delete(self);
      if (!busy && idleTick) idleTick(gap / 1000);
      const started = performance.now();
      options.draw();
      canvas.dataset.renderMs = (performance.now() - started).toFixed(1);
      canvas.dataset.tris = String(renderer.info.render.triangles); canvas.dataset.calls = String(renderer.info.render.calls);
      options.onFrame?.(gap / 1000, now);
      if (!ready) { ready = true; rewarm(); options.onReady?.(); }
      const previous = drawn[drawn.length - 1];
      const interrupted = options.focusedFramesOnly && (gap > SLOW_LONG_FRAME_MS ||
        (previous !== undefined && performance.now() - previous > SLOW_LONG_FRAME_MS) ||
        (typeof document !== 'undefined' && (document.hidden || !document.hasFocus())));
      if (interrupted) {
        breakSample();
      } else if (probe && gap) {
        probe.push(gap); quality.probeFrames = probe.length;
        if (probe.length === 60) {
          const measured = probeTier(probe, coarse, nav.hardwareConcurrency ?? 0, nav.deviceMemory);
          const before = tier; probe = null; tier = quality.limit(measured); canvas.dataset.tier = tier;
          if (tier === 'lite') { options.onLost?.('probe'); return; }
          ratio(); if (tier !== before) options.onTier?.(tier);
          rewarm();
        }
      } else if (busy && gap) {
        canvas.dataset.fps = String(Math.round(1000 / gap));
        // Only continuously requested frames count toward a step down (an idle wake's gap is not a slow frame).
        if (quality.recordBusy(gap)) { tier = quality.tier!; canvas.dataset.tier = tier; ratio(); options.onTier?.(tier); rewarm(); }
      } else if (idleTick && gap) {
        canvas.dataset.idleFps = String(Math.round(1000 / gap));
      }
      // Still under SLOW_FPS after the warm-up: the page goes Lite (the same still picture), once, without a stutter loop.
      const continuous = busy || !!idleTick;
      if (continuous && !probe && !interrupted && tooSlow(performance.now())) {
        busyLoops.delete(self);
        // Recoverable worlds must not turn a temporary stall into a page-wide
        // Lite preference on the next route. Other views retain the old policy.
        if (!options.focusedFramesOnly) {
          quality.limit('lite');
          quality.slowLite = true;
        }
        tier = 'lite'; canvas.dataset.tier = 'lite'; canvas.dataset.slow = 'true';
        options.onLost?.('slow');
        return;
      }
      if (!continuous) rewarm();
      if (busy) raf = requestAnimationFrame(step);
      // No display frames (a server render or a bare test runtime): the idle tick keeps its timer.
      else if (idleTick && typeof requestAnimationFrame === 'undefined') timer = setTimeout(() => step(performance.now()), idleFrameMs);
      else if (idleTick) raf = requestAnimationFrame(paced);
    } finally { stepping = false; }
  };
  /**
   * Paced idle: waits on display frames until most of the idle gap has passed. 7 ms of slack keeps every common refresh
   * rate at 30 or more (60 Hz: every 2nd frame; 75 Hz: every 2nd; 120 Hz and 144 Hz: every 4th).
   */
  const paced = (now: number) => {
    raf = 0;
    if (disposed) return;
    // Another view is animating: wait (its frames come first) and do not count the pause as slow.
    if ([...busyLoops].some(owner => owner !== self)) { rewarm(); raf = requestAnimationFrame(paced); return; }
    if (last && now - last < idleFrameMs - 7) { raf = requestAnimationFrame(paced); return; }
    step(now);
  };
  function wake() {
    if (stepping || disposed || !visible || hidden()) return;
    if (raf) cancelAnimationFrame(raf); if (timer) clearTimeout(timer); raf = 0; timer = undefined; last = 0;
    rewarm();
    step(performance.now());
  }

  // Off screen a view draws nothing, so it must not hold the others' idle frames either (r6c: on a phone the sea map
  // scrolled away mid-move and the Lobby banner above it froze, Talk included). Back on screen, its next frame re-adds it.
  const intersect = typeof IntersectionObserver === 'undefined' ? null : new IntersectionObserver(entries => { visible = entries.some(entry => entry.isIntersecting); if (visible) wake(); else busyLoops.delete(self); }, { threshold: 0 });
  intersect?.observe(canvas);
  // A hidden tab draws nothing and is not measured; back on screen, the warm-up starts again (r5b).
  const onVisibility = () => { if (options.focusedFramesOnly) breakSample(); else rewarm(); if (!hidden()) wake(); };
  if (typeof document !== 'undefined') document.addEventListener('visibilitychange', onVisibility);
  if (options.focusedFramesOnly && typeof window !== 'undefined') {
    window.addEventListener('blur', breakSample);
    window.addEventListener('focus', breakSample);
  }
  const resizer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(size);
  resizer?.observe(canvas);
  // A display-scale change (Ctrl+zoom, another monitor) changes the pixel ratio without a size change.
  let resolution: MediaQueryList | null = null;
  const onResolution = () => { resolution?.removeEventListener('change', onResolution); watchResolution(); size(); };
  const watchResolution = () => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    resolution = window.matchMedia(`(resolution: ${window.devicePixelRatio || 1}dppx)`); resolution.addEventListener('change', onResolution);
  };
  watchResolution();
  const onContextLost = (event: Event) => { event.preventDefault(); options.onLost?.('context'); };
  canvas.addEventListener('webglcontextlost', onContextLost);
  canvas.dataset.tier = tier;
  ratio();

  return {
    get tier() { return tier; },
    animate(tick) { ticks.push(tick); wake(); },
    idle(tick) { idleTick = tick; wake(); },
    wake,
    probe() {
      if (disposed || probe) return;
      // Another view on the page may have measured while this one loaded: take its ceiling instead of measuring again.
      if (quality.tier !== null) { const before = tier; tier = quality.tier; canvas.dataset.tier = tier; if (tier === 'lite') { options.onLost?.('probe'); return; } ratio(); if (tier !== before) options.onTier?.(tier); wake(); return; }
      probe = []; wake();
    },
    dispose() {
      if (disposed) return;
      disposed = true; busyLoops.delete(self);
      if (raf) cancelAnimationFrame(raf); if (timer) clearTimeout(timer);
      intersect?.disconnect(); resizer?.disconnect(); resolution?.removeEventListener('change', onResolution);
      if (typeof document !== 'undefined') document.removeEventListener('visibilitychange', onVisibility);
      if (options.focusedFramesOnly && typeof window !== 'undefined') {
        window.removeEventListener('blur', breakSample);
        window.removeEventListener('focus', breakSample);
      }
      canvas.removeEventListener('webglcontextlost', onContextLost);
      // Release the WebGL context now (a pinned strip or a sheet mounts and drops renderers often).
      renderer.forceContextLoss(); renderer.dispose();
    },
  };
}
