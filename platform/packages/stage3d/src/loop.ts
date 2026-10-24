// The render loop every 3D view shares (the student-side motion plan §4.1): draw only when something changes, never two
// loops at once, pause off screen and in a hidden tab, follow size and display-scale changes, probe the device over the
// first 60 rendered frames, step down on slow busy frames (never up), report metrics on the canvas, and clean up fully.
// Merged from the garden's IslandStage3D loop and the journey's scene loop (GPT P1).
import type * as THREE from 'three';
import { DPR_CAP, pageQuality, probeTier, type StageQuality, type Tier } from './quality.ts';

/** Idle wakes (breathing, blinks, fireflies) at most 24 times a second (plan §1.7). */
export const IDLE_FRAME_MS = 1000 / 24;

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
  /** The context was lost or the probe found the device too slow (Lite): the page shows its static version. */
  onLost?: () => void;
  /** After every drawn frame (DOM overlays follow the camera here). */
  onFrame?: (dt: number, now: number) => void;
  /** Wait for probe() before measuring: a view that is still loading its models would measure the load, not its scene. */
  deferProbe?: boolean;
  /** The tier changed after the view was built (the probe's result or a step down): drop what the new tier leaves out. */
  onTier?: (tier: Tier) => void;
}

export interface RenderLoop {
  readonly tier: Tier;
  /** Runs `tick` every frame while it returns true; the loop renders at full rate meanwhile. */
  animate(tick: (dt: number, now: number) => boolean): void;
  /** A tick between busy frames, at most 24 times a second (null stops idle wakes). */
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
  const step = (now: number) => {
    raf = 0; timer = undefined;
    if (disposed || !visible || hidden()) return;
    stepping = true;
    try {
      // A wake stamps performance.now() and the next rAF its frame's start, which can be earlier: never a negative gap.
      const gap = last ? Math.max(0, now - last) : 0; last = Math.max(last, now);
      for (let i = ticks.length - 1; i >= 0; i--) if (!ticks[i]!(gap / 1000, now)) ticks.splice(i, 1);
      const busy = ticks.length > 0 || probe !== null;
      if (!busy && idleTick) idleTick(gap / 1000);
      const started = performance.now();
      options.draw();
      canvas.dataset.renderMs = (performance.now() - started).toFixed(1);
      canvas.dataset.tris = String(renderer.info.render.triangles); canvas.dataset.calls = String(renderer.info.render.calls);
      options.onFrame?.(gap / 1000, now);
      if (!ready) { ready = true; options.onReady?.(); }
      if (probe && gap) {
        probe.push(gap); quality.probeFrames = probe.length;
        if (probe.length === 60) {
          const measured = probeTier(probe, coarse, nav.hardwareConcurrency ?? 0, nav.deviceMemory);
          const before = tier; probe = null; tier = quality.limit(measured); canvas.dataset.tier = tier;
          if (tier === 'lite') { options.onLost?.(); return; }
          ratio(); if (tier !== before) options.onTier?.(tier);
        }
      } else if (busy && gap) {
        canvas.dataset.fps = String(Math.round(1000 / gap));
        // Only continuously requested frames count toward a step down (an idle wake's gap is not a slow frame).
        if (quality.recordBusy(gap)) { tier = quality.tier!; canvas.dataset.tier = tier; ratio(); options.onTier?.(tier); }
      }
      if (busy) raf = requestAnimationFrame(step);
      else if (idleTick) timer = setTimeout(() => step(performance.now()), IDLE_FRAME_MS);
    } finally { stepping = false; }
  };
  function wake() {
    if (stepping || disposed || !visible || hidden()) return;
    if (raf) cancelAnimationFrame(raf); if (timer) clearTimeout(timer); raf = 0; timer = undefined; last = 0;
    step(performance.now());
  }

  const intersect = typeof IntersectionObserver === 'undefined' ? null : new IntersectionObserver(entries => { visible = entries.some(entry => entry.isIntersecting); if (visible) wake(); }, { threshold: 0 });
  intersect?.observe(canvas);
  const onVisibility = () => { if (!hidden()) wake(); };
  if (typeof document !== 'undefined') document.addEventListener('visibilitychange', onVisibility);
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
  const onContextLost = (event: Event) => { event.preventDefault(); options.onLost?.(); };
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
      if (quality.tier !== null) { const before = tier; tier = quality.tier; canvas.dataset.tier = tier; if (tier === 'lite') { options.onLost?.(); return; } ratio(); if (tier !== before) options.onTier?.(tier); wake(); return; }
      probe = []; wake();
    },
    dispose() {
      if (disposed) return;
      disposed = true;
      if (raf) cancelAnimationFrame(raf); if (timer) clearTimeout(timer);
      intersect?.disconnect(); resizer?.disconnect(); resolution?.removeEventListener('change', onResolution);
      if (typeof document !== 'undefined') document.removeEventListener('visibilitychange', onVisibility);
      canvas.removeEventListener('webglcontextlost', onContextLost);
      // Release the WebGL context now (a pinned strip or a sheet mounts and drops renderers often).
      renderer.forceContextLoss(); renderer.dispose();
    },
  };
}
