// Garden v3's layout (v3 plan §2.1, "plot rule, no leak"): where each plot sits on the island, as plain numbers so it can be
// tested without WebGL. A plot's place comes only from its row's position in the table (the first child row, the second,
// ...) along one winding path that runs away into the fog, never from a value; a plot exists only once its row is open
// (written, committed, or the next row); and rows join a bed group only after the child has written that row's outer value,
// keyed by the child's own text. So before any value is written, every program with the same table layout looks the same.
import type { World } from '../../stage/world.ts';

/** One spot on the path: ground position (x across, z away from the camera: negative is farther) and the path's heading. */
export interface PathSpot { x: number; z: number; heading: number }

/** Path spacing between neighbouring plots, and how far it swings left and right as it winds away. */
export const STEP = 1.7, SWING = 1.6, BEND = 0.62;
/** A view onto the authored island, never a limit on learner rows or saved progress. */
export const GARDEN_WINDOW_SIZE = 16;
export const gardenWindowStart = (row: number, given: number) => Math.floor(Math.max(0, row - given) / GARDEN_WINDOW_SIZE) * GARDEN_WINDOW_SIZE;
export const windowSpot = (k: number, start: number): PathSpot => { const spot = plotSpot(k); return { ...spot, z: spot.z + start * STEP }; };
export const inGardenWindow = (row: number, given: number, start: number) => row >= given + start && row < given + start + GARDEN_WINDOW_SIZE;

/** The spot of the child's k-th row (0 = the first row after the examples): a gentle S-curve running into the distance. */
export function plotSpot(k: number): PathSpot {
  const x = SWING * Math.sin(k * BEND);
  const z = -k * STEP;
  // The heading follows the curve's direction at k (for the stake and Tumtum to face along the path).
  const dx = SWING * BEND * Math.cos(k * BEND), dz = -STEP;
  return { x, z, heading: Math.atan2(dx, -dz) };
}

/** The rows whose plots exist now: every committed round, every planted row, and the next row; examples never. */
export function openRows(world: Pick<World, 'rounds' | 'planted' | 'next' | 'nextRow' | 'given'>): number[] {
  const open = new Set<number>([...world.rounds.map(each => each.row), ...world.planted]);
  if (world.next && world.nextRow >= world.given) open.add(world.nextRow);
  return [...open].filter(row => row >= world.given).sort((a, b) => a - b);
}

/** The plots to draw: each open row at its table position on the path. */
export function plotLayout(world: Pick<World, 'rounds' | 'planted' | 'next' | 'nextRow' | 'given'>): { row: number; spot: PathSpot }[] {
  return openRows(world).map(row => ({ row, spot: plotSpot(row - world.given) }));
}

export function windowPlots(world: Parameters<typeof plotLayout>[0], start: number) {
  return openRows(world).filter(row => inGardenWindow(row, world.given, start)).map(row => ({ row, spot: windowSpot(row - world.given, start) }));
}
export function windowBeds(world: Pick<World, 'beds' | 'given'>, start: number) {
  return bedGroups(world).map((bed, index) => ({ ...bed, index, rows: bed.rows.filter(row => inGardenWindow(row, world.given, start)) })).filter(bed => bed.rows.length);
}

/**
 * Bed groups: consecutive committed rounds that share the child's outer value (World.beds, keyed by the child's own text).
 * Only rows whose outer value the child has written are grouped; a group is drawn as a low border around its plots.
 */
export function bedGroups(world: Pick<World, 'beds' | 'given'>): { key: string; rows: readonly number[] }[] {
  return world.beds.filter(bed => bed.rows.length > 0).map(bed => ({ key: bed.key, rows: bed.rows.filter(row => row >= world.given) }));
}
