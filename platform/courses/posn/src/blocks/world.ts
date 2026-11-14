// HKICO M5 (Owner 21:21, card 7, plan §8.3): each Scratch lesson's stage is a small world on the Beacon's coast at dusk. The
// scenery never changes a Check; it stays where no lesson program goes (world.test.ts runs every recorded program).
import type { Point } from './sprite.ts';

export type World = 'lantern' | 'dock' | 'path' | 'fireflies';
const worlds: Record<string, World> = { 'hkico-sc1-l1': 'lantern', 'hkico-sc1-l2': 'dock', 'hkico-sc1-l3': 'path', 'hkico-sc1-l4': 'fireflies' };
export const worldOf = (lesson?: string): World | undefined => (lesson ? worlds[lesson] : undefined);
/** Desert C0 (Owner 30 Oct 20:31): the lessons whose stage is the 3D desert walk to the oasis; Q5 (Owner 10 Nov 07:00, 26a,
 * one lesson at a time) adds sc1-l2's sand compass and sc1-l3's numbered move-end stones. Other lessons keep their world, and
 * the stage still passes that world on, so the 2D fallback (Stage3DSlot.tsx) and the 3D scenery can dress each lesson. */
export type World3D = 'oasis';
const worlds3d: Record<string, World3D> = {
  'hkico-sc1-l1': 'oasis', 'hkico-sc1-l2': 'oasis', 'hkico-sc1-l3': 'oasis',
  'hkico-bl1-l1': 'oasis', 'hkico-bl1-l2': 'oasis', 'hkico-bl1-l3': 'oasis', 'hkico-bl1-l4': 'oasis',
};
export const stage3dOf = (lesson?: string): World3D | undefined => (lesson ? worlds3d[lesson] : undefined);

/** Stage points (y up) and sizes: the sea along the bottom, rocks on the shore and the Beacon in the top right corner. */
export const SEA_Y = -150;
export const ROCKS: readonly [x: number, y: number, r: number][] = [[-205, -140, 14], [-178, -146, 9], [175, -138, 12], [214, -128, 9], [-212, 40, 10], [210, 70, 12]];
/** The variables lesson's fireflies, by step: on the challenge's walk (right 100 from x -40, then up 60 to the flag), so its
 * right answer lights them all (world.test.ts). The other steps' walks are under 50 steps, too short to hold any.
 * shortcut: keyed by step id only, as sc1-l4 is the one fireflies lesson; key by lesson + step when a second one comes. */
export const FIREFLIES: Partial<Record<string, readonly Point[]>> = { challenge: [[-15, -20], [10, -20], [35, -20], [60, -20], [60, 0], [60, 20]] };
/** The scenery's keep-out box: no lesson program goes past it (the tests check every recorded program stays inside). */
export const OPEN = { x: 150, y: 120 };

const near = ([px, py]: Point, [ax, ay]: Point, [bx, by]: Point, r: number) => {
  const dx = bx - ax, dy = by - ay; const len = dx * dx + dy * dy;
  const k = len ? Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / len)) : 0;
  return (ax + k * dx - px) ** 2 + (ay + k * dy - py) ** 2 <= r * r;
};
/** Which fireflies the sprite has passed: within 8 steps of one of its walks (sprite.ts: a go to jumps, so it starts a new
 * walk and lights nothing on the way). */
export function collected(flies: readonly Point[], walks: readonly (readonly Point[])[]): boolean[] {
  return flies.map(fly => passes(fly, walks, 8));
}
const passes = (p: Point, walks: readonly (readonly Point[])[], r: number) =>
  walks.some(walk => walk.some((point, k) => near(p, walk[Math.max(0, k - 1)]!, point, r)));
/** Card 7: the indexes of the ROCKS a walk runs into, within 8 steps of the rock's edge. Only a wrong program does: no
 * lesson program comes within 12 (world.test.ts). */
export const bumped = (walks: readonly (readonly Point[])[]): number[] =>
  ROCKS.flatMap(([x, y, r], i) => (passes([x, y], walks, r + 8) ? [i] : []));
