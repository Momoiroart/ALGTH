import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { groundTileAt } from '../../stage-kit/groundTiles';
import { campCells } from './campStage';
import { OASIS_BED_NODES, OASIS_GRASS_RADIUS, OASIS_STAGE_TASKS, OASIS_THEME, oasisCells, oasisGrass, oasisPicture } from './oasisStage';
import { readBoard, startState, tap, type Board, type State, type Tap } from './rules';
import { knightTasks } from './tasks';
import { oasisTasks } from './tasks-oasis';

const board = (id: string) => readBoard(oasisTasks.find(task => task.id === id)!);
const campBoard = (id: string) => readBoard(knightTasks.find(task => task.id === id)!);
/** Plays taps through the real rules, so every state here is one the lesson can reach. */
function play(b: Board, taps: readonly Tap[]): State {
  let state = startState(b);
  for (const what of taps) state = tap(b, state, what).state;
  return state;
}
const grassOf = (cells: ReturnType<typeof oasisCells>) =>
  cells.flatMap((row, y) => row.flatMap((cell, x) => cell.ground === 'grass' ? [`${x},${y}`] : [])).sort();

describe('oasis stage adapter (STAGE-ADAPTER-SPEC.md)', () => {
  it('1. maps every ck-l2 stage to a full grid: gaps are no tile, rocks and the flag keep their marks', () => {
    for (const task of oasisTasks) {
      const b = readBoard(task), cells = oasisCells(b, startState(b));
      expect(cells).toHaveLength(b.height);
      cells.forEach((row, y) => {
        expect(row).toHaveLength(b.width);
        row.forEach((cell, x) => {
          const kind = b.tile({ x, y });
          if (kind === 'gap') expect(cell).toEqual({ tile: false });
          else expect(cell.tile).toBe(true);
          if (kind === 'rock') expect(cell.rock).toBe(true);
          if (kind === 'flag') expect(cell.flag).toBe(true);
          if (kind === 'bed') expect(cell.bed?.kind).toBe(b.bedKind({ x, y }));
        });
      });
    }
  });

  it('2. starts dry: every bed is dry and every tile is sand', () => {
    for (const id of OASIS_STAGE_TASKS) {
      const b = board(id), cells = oasisCells(b, startState(b));
      for (const row of cells) for (const cell of row) {
        if (!cell.tile) continue;
        expect(cell.ground).toBe('sand');
        if (cell.bed) expect(cell.bed.state).toBe('dry');
      }
    }
  });

  it('3. planting one bed grows it and greens only the cells within the grass radius; planting twice changes nothing', () => {
    const b = board('ck2-t8'); // 'P.S.R.' / '..R.Y.' / '..R..F'
    const once = play(b, ['right', 'right', 'plant']);
    const cells = oasisCells(b, once);
    expect(OASIS_GRASS_RADIUS).toBe(1);
    expect(cells[0]![2]!.bed).toEqual({ kind: 'palm', state: 'grown' });
    expect(cells[1]![4]!.bed).toEqual({ kind: 'flower', state: 'dry' });
    expect(grassOf(cells)).toEqual(['1,0', '2,0', '2,1', '3,0']);
    const twice = tap(b, once, 'plant').state;
    expect(oasisCells(b, twice)).toEqual(cells);
  });

  it('4. the contact beat shows the planted bed as a sprout only while the beat lasts', () => {
    const b = board('ck2-t8'), planted = play(b, ['right', 'right', 'plant']);
    expect(oasisCells(b, planted, { '2,0': 'sprout' })[0]![2]!.bed?.state).toBe('sprout');
    expect(oasisCells(b, planted, {})[0]![2]!.bed?.state).toBe('grown');
    expect(oasisCells(b, startState(b), { '4,1': 'sprout' })[1]![4]!.bed?.state).toBe('sprout');
  });

  it('5. ck2-t12 well binds dry to well_empty and grown to well_filled', () => {
    const b = board('ck2-t12'); // 'P..S..F' / '..S.Y..' / '..R.W..'
    const well = b.beds.find(p => b.bedKind(p) === 'well')!;
    expect(oasisCells(b, startState(b))[well.y]![well.x]!.bed).toEqual({ kind: 'well', state: 'dry' });
    const filled = { ...startState(b), planted: [`${well.x},${well.y}`] };
    expect(oasisCells(b, filled)[well.y]![well.x]!.bed).toEqual({ kind: 'well', state: 'grown' });
    expect(OASIS_BED_NODES.well).toEqual({ dry: 'well_empty', grown: 'well_filled' });
    expect(OASIS_BED_NODES.palm).toEqual({ dry: 'palm_dry', grown: 'palm_grown' });
    expect(OASIS_BED_NODES.flower).toEqual({ dry: 'flower_dry', grown: 'flower_bloom' });
    expect(OASIS_THEME.beds?.nodes).toBe(OASIS_BED_NODES);
    // The repaired v2 bundle carries five roots (no grown palm); that state comes from the original Tripo bundle.
    expect(Object.keys(OASIS_THEME.groundTiles ?? {})).toEqual(['sand', 'grass', 'grass-edge', 'grass-corner']);
    expect(OASIS_THEME.grownPalm?.name).toBe('oasis-grown-palm-source');
  });

  it('6. regression: ck2-t1 greens the same cells the old flat-board rule did (x 1..3 on row 0 after planting 2,0)', () => {
    const b = board('ck2-t1'); // 'P.S..F'
    const planted = { ...startState(b), planted: ['2,0'] };
    expect(grassOf(oasisCells(b, planted))).toEqual(['1,0', '2,0', '3,0']);
  });

  it('7. grass radius and the bloom rule stay parameters: radius 0/2, and the whole board on bloom or a win', () => {
    const b = board('ck2-t8'), planted = { ...startState(b), planted: ['2,0'] };
    expect([...oasisGrass(b, planted, 0)]).toEqual(['2,0']);
    expect([...oasisGrass(b, planted, 2)].sort()).toEqual(['0,0', '1,0', '1,1', '2,0', '2,1', '2,2', '3,0', '3,1', '4,0'].sort());
    const allBeds = { ...startState(b), planted: b.beds.map(p => `${p.x},${p.y}`) };
    // ck2-t8 has no well, so planting both beds is not the bloom: the board only fills on the win.
    expect(oasisGrass(b, allBeds, 1, true).size).toBeLessThan(b.width * b.height);
    const won = { ...allBeds, won: true };
    expect(oasisGrass(b, won, 1, true).size).toBe(b.width * b.height);
    expect(oasisGrass(b, won, 1, false).size).toBeLessThan(b.width * b.height);
    const b12 = board('ck2-t12'), bloom12 = { ...startState(b12), planted: b12.beds.map(p => `${p.x},${p.y}`) };
    expect(oasisGrass(b12, bloom12, 1, true).size).toBeLessThan(b12.width * b12.height);
    expect(oasisGrass(b12, { ...bloom12, won: true }, 1, true).size).toBe(b12.width * b12.height);
  });

  it('8. the picture passes position, facing, footprints, run, bump and win straight through, with no lantern wave', () => {
    const b = board('ck2-t8'), shown = { ...play(b, ['right', 'right', 'plant']), won: true };
    const picture = oasisPicture({ board: b, shown, growth: {}, clip: 'walk', walked: ['0,0', '1,0'], run: 3, bumpBeat: 2, facing: 'right', bumped: false });
    expect(picture).toMatchObject({ at: shown.at, facing: 'right', pose: 'walk', walked: ['0,0', '1,0'], run: 3, bumpBeat: 2, won: true });
    expect(picture.litFrom).toBeUndefined();
    expect(oasisPicture({ board: b, shown, clip: 'idle', walked: [], run: 0, bumpBeat: 0, bumped: true }).pose).toBe('bump');
  });

  it('10. one board cell = one whole ground block: each shipped tile GLB is a single mesh with a 1-cell footprint and top at y 0', () => {
    // OASIS-V2-FIX-PROPOSAL A/B: the old Tripo grass read as a 2x2 group of blocks; the ART-015 candidate is one block.
    const glb = (name: string) => {
      const bytes = readFileSync(new URL(`../../../../../public/ck8-kit/props/${name}.glb`, import.meta.url));
      const json = JSON.parse(bytes.subarray(20, 20 + bytes.readUInt32LE(12)).toString('utf8')) as {
        meshes: { primitives: { attributes: { POSITION: number } }[] }[]; accessors: { min: number[]; max: number[] }[];
        nodes: { mesh?: number; scale?: number[]; rotation?: number[]; matrix?: number[] }[];
      };
      return { bytes: bytes.length, json };
    };
    for (const kind of Object.keys(OASIS_THEME.groundTiles ?? {}) as (keyof NonNullable<typeof OASIS_THEME.groundTiles>)[]) {
      const { bytes, json } = glb(OASIS_THEME.groundTiles![kind].name);
      expect(json.meshes, kind).toHaveLength(1);
      expect(json.meshes[0]!.primitives, kind).toHaveLength(1);
      const node = json.nodes.find(n => n.mesh === 0)!;
      expect(node.matrix, kind).toBeUndefined();
      expect(node.scale ?? [1, 1, 1], kind).toEqual([1, 1, 1]);
      const { min, max } = json.accessors[json.meshes[0]!.primitives[0]!.attributes.POSITION]!;
      // Footprint ~0.97 of a cell on both axes (a clear gap between cells, no gap inside one), walk plane y 0.
      for (const axis of [0, 2]) expect(max[axis]! - min[axis]!, kind).toBeGreaterThan(.9);
      for (const axis of [0, 2]) expect(max[axis]! - min[axis]!, kind).toBeLessThanOrEqual(1);
      expect(Math.abs(max[1]!), kind).toBeLessThan(.01);
      if (kind !== 'sand') expect(bytes, kind).toBeLessThan(100_000);
    }
  });

  it('11. edge and corner turns point the sand side at real sand neighbours (ART-015 quarter 0 = sand north / north+east)', () => {
    // ART-015 GLB-CHECKS: edge q0..3 = N,E,S,W; corner q0..3 = NE,ES,SW,WN. Check groundTileAt against that on ck2-t8.
    const sides = ['N', 'E', 'S', 'W'] as const;
    const sandSides = { 'grass-edge': (q: number) => [sides[q]], 'grass-corner': (q: number) => [sides[q], sides[(q + 1) % 4]] } as const;
    const b = board('ck2-t8'), cells = oasisCells(b, { ...startState(b), planted: ['2,0'] });
    const near = (x: number, y: number, side: typeof sides[number]) =>
      side === 'N' ? cells[y - 1]?.[x] : side === 'E' ? cells[y]?.[x + 1] : side === 'S' ? cells[y + 1]?.[x] : cells[y]?.[x - 1];
    let checked = 0;
    cells.forEach((row, y) => row.forEach((_, x) => {
      const { kind, quarter } = groundTileAt(cells, { x, y });
      if (kind !== 'grass-edge' && kind !== 'grass-corner') return;
      for (const side of sandSides[kind](quarter)) expect(near(x, y, side!)?.ground, `${x},${y} ${kind} q${quarter} ${side}`).toBe('sand');
      checked++;
    }));
    expect(checked).toBeGreaterThan(0);
  });

  it('9. Camp is untouched: its cells never carry the Oasis ground or bed fields', () => {
    for (const id of ['ck-t6', 'ck-t12']) {
      const b = campBoard(id);
      for (const row of campCells(b, startState(b))) for (const cell of row) {
        expect(cell).not.toHaveProperty('ground');
        expect(cell).not.toHaveProperty('bed');
      }
    }
  });
});
