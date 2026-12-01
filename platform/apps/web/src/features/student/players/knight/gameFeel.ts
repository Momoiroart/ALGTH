// Coding Knight game feel (Owner, 1 Dec: "engaging, full of motion and cinematic"). Pure helpers so every world shares one
// scale of juice and tests can pin it. Shake moves only the stage's picture (CSS variables), never the board's cells or
// any input; hit-stop is a short visual pause, not a stall of the rules. Calm (Lite or reduced motion) switches it all off.

export type FeelTier = 'small' | 'medium' | 'large' | 'oops' | 'calm';
export type Feel = { trauma: number; hitStopMs: number; particles: number; banner: boolean };

/** Small: a step or a pick (a pop, no shake). Medium: an impact. Large: a stage or world cleared. Oops: a soft bump. */
export const FEEL: Record<FeelTier, Feel> = {
  small: { trauma: 0, hitStopMs: 0, particles: 0, banner: false },
  medium: { trauma: 0.35, hitStopMs: 70, particles: 8, banner: false },
  large: { trauma: 0.55, hitStopMs: 120, particles: 24, banner: true },
  oops: { trauma: 0.18, hitStopMs: 0, particles: 0, banner: false },
  calm: { trauma: 0, hitStopMs: 0, particles: 0, banner: false },
};

const MEDIUM = new Set(['sword', 'push', 'light', 'torch', 'plant', 'smash', 'action']);
const LARGE = new Set(['win', 'clear', 'door', 'world']);
const OOPS = new Set(['bump', 'wrong', 'fail', 'look']);

/** Which tier an event belongs to; calm always wins. */
export function tierFor(event: string, calm = false): FeelTier {
  if (calm) return 'calm';
  if (LARGE.has(event)) return 'large';
  if (MEDIUM.has(event)) return 'medium';
  if (OOPS.has(event)) return 'oops';
  return 'small';
}

/** Hits add trauma; they never reset it. Capped at 1. */
export const addTrauma = (trauma: number, amount: number) => Math.min(1, Math.max(0, trauma + amount));

/** Trauma lost per second (a 0.35 bump settles in about 0.3 s). */
export const TRAUMA_DECAY = 1.2;

/** Smooth, self-ending shake: amplitude = trauma², sampled from sines (never per-frame random jitter). In px and degrees. */
export function shakeAt({ trauma, t, calm }: { trauma: number; t: number; calm: boolean }): { x: number; y: number; rot: number } {
  if (calm || trauma <= 0) return { x: 0, y: 0, rot: 0 };
  const s = trauma * trauma, phase = t * 30;
  return { x: 10 * s * Math.sin(phase * 1.7), y: 6 * s * Math.sin(phase * 2.3), rot: 1.5 * s * Math.sin(phase * 1.1) };
}

/** Drag and hold to repeat: 1× at once, then one more every 320 ms while held, up to `max`. */
export const HOLD_TICK_MS = 320;
export function holdCount(heldMs: number, max: number): number {
  return Math.min(Math.max(1, max), 1 + Math.floor(Math.max(0, heldMs) / HOLD_TICK_MS));
}

type Cell = { x: number; y: number };
const STEP: Record<string, Cell> = { left: { x: -1, y: 0 }, right: { x: 1, y: 0 }, up: { x: 0, y: -1 }, down: { x: 0, y: 1 } };

/** Where the knight would walk for `times` repeats of a move, stopping at the board edge. Walls are left to the rules:
 *  this is only a preview, the run itself still decides what happens. Non-moves preview nothing. */
export function ghostPath(from: Cell, move: string, times: number, cols: number, rows: number): Cell[] {
  const step = STEP[move]; if (!step) return [];
  const path: Cell[] = [];
  let at = { ...from };
  for (let i = 0; i < times; i++) {
    const next = { x: at.x + step.x, y: at.y + step.y };
    if (next.x < 0 || next.y < 0 || next.x >= cols || next.y >= rows) break;
    path.push(next); at = next;
  }
  return path;
}
