import type { StagePicture, StagePoint } from './types';

export const groundTiles = ['sand', 'grass', 'grass-edge', 'grass-corner'] as const;
export type GroundTile = typeof groundTiles[number];

/** A north-facing edge or northeast corner is rotated clockwise in board coordinates. */
export function groundTileAt(cells: StagePicture['cells'], { x, y }: StagePoint): { kind: GroundTile; quarter: number } {
  if (cells[y]?.[x]?.ground !== 'grass') return { kind: 'sand', quarter: 0 };
  const sides = [cells[y - 1]?.[x], cells[y]?.[x + 1], cells[y + 1]?.[x], cells[y]?.[x - 1]];
  const sand = sides.map(cell => cell?.tile === true && cell.ground === 'sand');
  const count = sand.filter(Boolean).length;
  if (count === 0) return { kind: 'grass', quarter: 0 };
  if (count === 2) {
    const corner = sand.findIndex((side, i) => side && sand[(i + 1) % 4]);
    if (corner >= 0) return { kind: 'grass-corner', quarter: corner };
  }
  // shortcut: no opposite/three/four-side assets; use the first sand edge until art supplies them.
  return { kind: 'grass-edge', quarter: sand.indexOf(true) };
}
