// Quality tiers for every 3D screen (v3 plan §1.7; the student-side motion plan §4.1): one set of rules for the login
// journey, the lesson islands, the lobby and Luau. Moved from the journey's rail.ts (GPT P1, reviewed by Relief) so the
// measured tier ceiling is shared: a page measures its device once and every 3D view on it keeps to that ceiling.

export type Tier = 'high' | 'medium' | 'low' | 'lite';
/** Device pixel ratio cap per tier. */
export const DPR_CAP: Record<Tier, number> = { high: 1.5, medium: 1.25, low: 1, lite: 1 };
const ORDER: readonly Tier[] = ['high', 'medium', 'low', 'lite'];

/**
 * The tier from the first 60 rendered frames: Lite when frames are not measurable or slower than 100 ms (the page falls
 * back to its static version), Low on a coarse pointer or past 25 ms, High only on 8+ cores and 8+ GB that also hold
 * 55 fps, Medium otherwise (school PCs, unknown memory).
 */
export function probeTier(frames: readonly number[], coarse: boolean, cores: number, memory?: number): Tier {
  if (frames.length < 60) return coarse ? 'low' : 'medium';
  const sorted = [...frames].sort((a, b) => a - b), p95 = sorted[Math.floor(sorted.length * 0.95)]!;
  if (!Number.isFinite(p95) || p95 > 100) return 'lite';
  if (coarse || p95 > 25) return 'low';
  return cores >= 8 && (memory ?? 0) >= 8 && p95 <= 1000 / 55 ? 'high' : 'medium';
}
/** One step down (never up within a page). */
export const lowerTier = (tier: Tier): Tier => tier === 'high' ? 'medium' : tier === 'medium' ? 'low' : tier;

/** The 95th percentile of frame times, in ms (0 for none). */
export function p95(frames: readonly number[]): number {
  if (!frames.length) return 0;
  const sorted = [...frames].sort((a, b) => a - b);
  return sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * 0.95))]!;
}

/** A page's measured tier ceiling: renderers come and go (a sheet, a pinned strip, a route), the ceiling only ever drops. */
export class StageQuality {
  tier: Tier | null = null;
  /** A view kept drawing under SLOW_FPS (loop.ts): every 3D view on the page shows its still picture. */
  slowLite = false;
  probeFrames = 0;
  private busyFrames: number[] = [];
  private slowFor = 0;
  /** Lowers the ceiling to `candidate` when that is lower (or sets the first one); returns the ceiling. */
  limit(candidate: Tier) {
    if (this.tier === null || ORDER.indexOf(candidate) > ORDER.indexOf(this.tier)) this.tier = candidate;
    return this.tier;
  }
  /** Call only for a continuously requested animation-frame gap, never an idle (24 fps) wake or a hidden-tab gap. */
  recordBusy(gap: number) {
    if (!Number.isFinite(gap) || gap <= 0 || this.tier === null) return false;
    this.busyFrames.push(gap); if (this.busyFrames.length > 60) this.busyFrames.shift();
    if (this.busyFrames.length < 60) return false;
    const slow = [...this.busyFrames].sort((a, b) => a - b)[57]!;
    this.slowFor = slow > 28 ? this.slowFor + gap : 0;
    if (this.slowFor < 2000) return false;
    const before = this.tier; this.limit(lowerTier(this.tier)); this.slowFor = 0; this.busyFrames = [];
    return this.tier !== before;
  }
}

/** The one ceiling every 3D view on this page shares (a new page load measures again). */
export const pageQuality = new StageQuality();
/**
 * True once this page measured the device as too slow for 3D (Lite): a later 3D view shows its static version at once and
 * never fetches three.js or its models (Relief 14:37 P1). Light to import: it needs no three.js.
 */
export const liteCeiling = () => pageQuality.tier === 'lite';
/** Antialiasing is fixed when a renderer is made: on before the first measure and on High, off once a lower ceiling is known (Relief 14:37 P3). */
export const antialiasFor = (quality: StageQuality = pageQuality) => quality.tier === null || quality.tier === 'high';
