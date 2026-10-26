// HKICO M5 (Owner 21:21, card 7, plan §8.3): each Scratch lesson's stage is a small world on the Beacon's coast at dusk. The
// scenery never changes a Check; it stays where no lesson program goes (world.test.ts runs every recorded program).
import type { Point } from './sprite.ts';

export type World = 'lantern' | 'dock' | 'path' | 'fireflies';
const worlds: Record<string, World> = { 'hkico-sc1-l1': 'lantern', 'hkico-sc1-l2': 'dock', 'hkico-sc1-l3': 'path', 'hkico-sc1-l4': 'fireflies' };
export const worldOf = (lesson?: string): World | undefined => (lesson ? worlds[lesson] : undefined);

/** Stage points (y up) and sizes: the sea along the bottom, rocks on the shore and the Beacon in the top left corner. */
export const SEA_Y = -150;
export const ROCKS: readonly [x: number, y: number, r: number][] = [[-205, -140, 14], [-178, -146, 9], [175, -138, 12], [214, -128, 9], [-212, 40, 10], [210, 70, 12]];
/** The fireflies of the variables lesson, on the x axis where its programs walk. */
export const FIREFLIES: readonly Point[] = [[-60, 0], [-40, 0], [-20, 0], [20, 0], [40, 0], [60, 0]];
/** The scenery's keep-out box: no lesson program goes past it (the tests check every recorded program stays inside). */
export const OPEN = { x: 150, y: 120 };

const near = ([px, py]: Point, [ax, ay]: Point, [bx, by]: Point, r: number) => {
  const dx = bx - ax, dy = by - ay; const len = dx * dx + dy * dy;
  const k = len ? Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / len)) : 0;
  return (ax + k * dx - px) ** 2 + (ay + k * dy - py) ** 2 <= r * r;
};
/** Which fireflies the sprite has passed: within 8 steps of its trail (each replay step's place, joined in order).
 * shortcut: a go to between two steps counts as a walk; the variables lesson's programs only move, upgrade if one jumps. */
export function collected(trail: readonly Point[]): boolean[] {
  return FIREFLIES.map(fly => trail.some((point, k) => near(fly, trail[Math.max(0, k - 1)]!, point, 8)));
}
