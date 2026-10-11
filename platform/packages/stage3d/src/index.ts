// The shared 3D stage rules (the student-side motion plan §4.1): quality tiers with one page-wide ceiling, and the
// draw-on-demand render loop. Plain three.js; import only on a full-mode path (Lite and reduced motion never load it).
export { DPR_CAP, StageQuality, lowerTier, p95, pageQuality, probeTier, type Tier } from './quality.ts';
export { IDLE_FRAME_MS, createRenderLoop, type RenderLoop, type RenderLoopOptions } from './loop.ts';
