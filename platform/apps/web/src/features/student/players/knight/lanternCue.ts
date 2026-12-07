// ART-019 (#7906 lantern-cue.mjs, sha256 8dd3a270…): visual values only.
// Feed it the displayed rule state once per render tick; it never delays collision, scoring or navigation.
export type LanternCue = {
  lit: boolean;
  pulse: boolean;
  pose: 'idle' | 'torch';
  light: number;
  emberScale: number;
  pathEmission: number;
};

const OFF: LanternCue = Object.freeze({ lit: false, pulse: false, pose: 'idle', light: 0, emberScale: 0, pathEmission: 0 });
const SETTLED: LanternCue = Object.freeze({ lit: true, pulse: false, pose: 'idle', light: 7.5, emberScale: 1, pathEmission: 0.12 });
export const LANTERN_CUE_MS = 420;
const HAND_RELEASE_MS = 330;

export function createLanternCue(initialLit = false) {
  let previousLit = initialLit;
  let startedAt: number | null = null;

  return function sample(lit: boolean, nowMs: number, { reset = false, calm = false } = {}): LanternCue {
    if (reset || !lit) {
      previousLit = lit && !reset;
      startedAt = null;
      return OFF;
    }
    if (!previousLit && !calm) startedAt = nowMs;
    previousLit = true;
    if (calm) startedAt = null;
    if (startedAt === null) return SETTLED;

    const age = Math.max(0, nowMs - startedAt);
    if (age >= LANTERN_CUE_MS) {
      startedAt = null;
      return SETTLED;
    }
    const progress = age / LANTERN_CUE_MS;
    const envelope = Math.sin(Math.PI * progress) * (1 - progress);
    const rise = 1 - (1 - Math.min(1, age / 110)) ** 3;
    return {
      lit: true,
      pulse: true,
      pose: age < HAND_RELEASE_MS ? 'torch' : 'idle',
      light: SETTLED.light * (0.7 + 0.3 * rise) + 3.4 * envelope,
      emberScale: 0.82 + 0.18 * rise + 0.24 * envelope,
      pathEmission: SETTLED.pathEmission + 0.36 * envelope,
    };
  };
}
