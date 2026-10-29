// Whether an island may draw in real 3D (v3 plan §2; motion plan §4.1): full mode only. Lite (which moves, flat), calm and
// reduced motion (still()), a page that already measured Lite (the shared ceiling), no WebGL2 or ?<island>=2d keep the flat scene, and
// then three.js and the models are never fetched.
import { liteCeiling } from '@algorithmics/stage3d';
import { still } from './beat.ts';

/** WebGL2, probed once per page load; the probe's context is released at once (each pinned strip mounts a scene). */
let can3d: boolean | undefined;
export function probe3d(): boolean {
  if (can3d === undefined) {
    try { const gl = document.createElement('canvas').getContext('webgl2'); gl?.getExtension('WEBGL_lose_context')?.loseContext(); can3d = !!gl; } catch { can3d = false; }
  }
  return can3d;
}

/** True when `island` may mount its 3D view now. */
export function island3d(island: 'garden' | 'train' | 'meadow'): boolean {
  // still() first: a server render or a test's fake page (no media queries, maybe no location) never gets this far.
  if (typeof window === 'undefined' || still() || document.documentElement.hasAttribute('data-lite') || liteCeiling() || new URLSearchParams(window.location?.search ?? '').get(island) === '2d') return false;
  return probe3d();
}
