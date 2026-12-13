// The shared 3D stage rules (the student-side motion plan §4.1): quality tiers with one page-wide ceiling, and the
// draw-on-demand render loop. Neither imports three.js at run time (the loop takes the renderer it is given), so a page
// can read the ceiling (liteCeiling) before deciding to load three.js at all.
export { DPR_CAP, StageQuality, antialiasFor, liteCeiling, lowerTier, p95, pageQuality, probeTier, type Tier } from './quality.ts';
export { IDLE_FRAME_MS, SLOW_FPS, SLOW_WARMUP_MS, SLOW_WINDOW_MS, WALLPAPER_FRAME_MS, createRenderLoop, watchSlowRecovery, type LostReason, type RenderLoop, type RenderLoopOptions } from './loop.ts';
export { pageLook, type Look } from './pageLook.ts';
