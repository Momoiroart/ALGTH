/** P1's input rail is independent of React, WebGL, lessons, storage and auth. */
export const STOPS = [0.07, 0.23, 0.44, 0.69, 0.82, 0.97] as const;
export const clamp = (v: number, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, v));
export const smooth = (v: number) => { const x = clamp(v); return x * x * (3 - 2 * x); };
export const nearestStop = (p: number) => STOPS.reduce<number>((best, s, i) => Math.abs(s - p) < Math.abs(STOPS[best]! - p) ? i : best, 0);
export const pacing = (p: number) => Math.abs(STOPS[nearestStop(p)]! - p) < 0.045 ? 0.4 : 1.6;
export function wheelPixels(delta: number, mode: number, height: number) { return delta * (mode === 1 ? 16 : mode === 2 ? height : 1); }
export function swipeDirection(dx: number, dy: number): -1 | 0 | 1 { return Math.abs(dy) >= 40 && Math.abs(dy) > Math.abs(dx) ? (dy < 0 ? 1 : -1) : 0; }
type Leg = { from: number; to: number; elapsed: number; duration: number };
export class JourneyRail {
  progress: number = STOPS[0];
  target: number = STOPS[0];
  velocity = 0;
  private leg: Leg | null = null;
  private queued: -1 | 0 | 1 = 0;
  private idle = Infinity;
  private snapped = true;
  get moving() { return this.leg !== null || Math.abs(this.target - this.progress) > 0.00005; }
  get destination() { return nearestStop(this.leg?.to ?? this.target); }
  go(index: number, reduced = false, touch = false) {
    const to = STOPS[clamp(index, 0, STOPS.length - 1)]!;
    this.queued = 0; this.target = to; this.idle = 0; this.snapped = true;
    if (reduced) { this.progress = to; this.velocity = 0; this.leg = null; return; }
    const legs = Math.abs(nearestStop(this.progress) - nearestStop(to));
    this.leg = { from: this.progress, to, elapsed: 0, duration: touch ? 1000 : Math.min(3000, Math.max(600, legs * 600)) };
  }
  step(direction: -1 | 1, reduced = false, touch = false) {
    // One queued swipe survives the current leg. Further swipes replace that one, never build a long lock.
    if (touch && this.leg && !reduced) { this.queued = direction; return; }
    this.go(clamp(this.destination + direction, 0, STOPS.length - 1), reduced, touch);
  }
  wheel(pixels: number, reduced = false) {
    if (!Number.isFinite(pixels) || !pixels) return;
    if (reduced) { this.step(pixels > 0 ? 1 : -1, true); return; }
    this.leg = null; this.queued = 0;
    this.target = clamp(this.target + clamp(pixels, -600, 600) / 7200 * pacing(this.progress));
    this.idle = 0; this.snapped = false;
  }
  cancel() { this.leg = null; this.queued = 0; this.target = this.progress; this.velocity = 0; this.snapped = true; }
  tick(dt: number) {
    // A hidden tab resumes without jumping across the world.
    dt = clamp(dt, 0, 100); const before = this.progress;
    this.idle += dt;
    if (this.leg) {
      this.leg.elapsed += dt;
      const f = clamp(this.leg.elapsed / this.leg.duration);
      this.progress = this.leg.from + (this.leg.to - this.leg.from) * smooth(f);
      if (f === 1) { this.progress = this.leg.to; this.leg = null; const next = this.queued; this.queued = 0; if (next) this.step(next, false, true); }
    } else {
      this.progress += (this.target - this.progress) * (1 - Math.exp(-dt / 150));
      if (Math.abs(this.progress - this.target) < 0.00005) this.progress = this.target;
      if (!this.snapped && this.idle >= 400) {
        const stop = STOPS[nearestStop(this.target)]!;
        this.snapped = true;
        if (Math.abs(stop - this.target) < 0.035) { this.target = stop; this.leg = { from: this.progress, to: stop, elapsed: 0, duration: 600 }; }
      }
    }
    this.velocity = dt ? (this.progress - before) / (dt / 1000) : 0;
    return this.progress;
  }
}

export type Tier = 'high' | 'medium' | 'low' | 'lite';
export const DPR_CAP: Record<Tier, number> = { high: 1.5, medium: 1.25, low: 1, lite: 1 };
export function probeTier(frames: readonly number[], coarse: boolean, cores: number, memory?: number): Tier {
  if (frames.length < 60) return coarse ? 'low' : 'medium';
  const sorted = [...frames].sort((a, b) => a - b), p95 = sorted[Math.floor(sorted.length * 0.95)]!;
  if (!Number.isFinite(p95) || p95 > 100) return 'lite';
  if (coarse || p95 > 25) return 'low';
  return cores >= 8 && (memory ?? 0) >= 8 && p95 <= 1000 / 55 ? 'high' : 'medium';
}
export const lowerTier = (tier: Tier): Tier => tier === 'high' ? 'medium' : tier === 'medium' ? 'low' : tier;
