import type { Cell, Facing, RoverMap } from '../blocks/rover.ts';

/** Expand axis-aligned waypoints. The final point of each trail is a dock.
 * Every missing cell is a real gap, including the inner lane of a switchback. */
export function trail(...corners: Cell[]): Cell[] {
  const cells: Cell[] = [[0, 0]];
  let x = 0, y = 0;
  for (const [endX, endY] of corners) {
    if (x !== endX && y !== endY) throw new Error('A Mars trail needs a corner before a diagonal');
    const dx = Math.sign(endX - x), dy = Math.sign(endY - y);
    while (x !== endX || y !== endY) {
      x += dx; y += dy;
      cells.push([x, y]);
    }
  }
  return cells;
}

export function road(...paths: Cell[][]): RoverMap {
  const docks = paths.map(path => path.at(-1)!);
  const tiles = new Map<string, Cell>();
  for (const path of paths) for (const cell of path.slice(0, -1)) tiles.set(cell.join(','), cell);
  return { tiles: [...tiles.values()], start: [0, 0], facing: 'e', docks };
}

export function planned(route: Cell[], facing: Facing = 'e') {
  return { route, map: { ...road(route), facing } };
}
