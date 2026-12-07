// Coding Knight Lesson 2 "Bring the oasis back" on the shared stage kit: the Meadow-style oasis theme, and the picture
// the lesson's rules hand to the kit (STAGE-ADAPTER-SPEC.md). Owner #4358: planting grows the plant on the planted tile
// and turns the sand around it to grass. The rules (rules.ts), stars, saves and XP are unchanged; this module only
// reads the shown state (after the contact beat) and never decides a move or a win.
import type { SpriteClip } from '@algorithmics/ui';
import type { StageBedKind, StageBedState, StageCellView, StageDirection, StageGround, StagePicture } from '../../stage-kit/types';
import type { StageTheme } from '../../stage-kit/stageScene';
import { campPose } from './campStage';
import type { Board, Point, State } from './rules';

/** Oasis stages on the 3D kit. Start with the QA checkpoints (ck2-t12 is the only one with a well); add more after QA. */
export const OASIS_STAGE_TASKS: ReadonlySet<string> = new Set(['ck2-t8', 'ck2-t12']);

/**
 * How far grass spreads from a planted bed, in orthogonal steps, while the stage is in play. Director decision
 * 2026-12-08 (pending Owner): radius 1 during play, the whole board only on a win.
 */
export const OASIS_GRASS_RADIUS = 1;
export const OASIS_BLOOM_FILLS_BOARD = true;

/**
 * Bed state nodes in oasis-state-props.glb (ART-015 revision, node names verified in oasis-asset-verification.json:
 * S palm, Y flower, W well). When Art-Director delivers the Tripo pack, only this table changes.
 */
export const OASIS_BED_NODES: Readonly<Record<StageBedKind, Readonly<Record<'dry' | 'grown', string>>>> = {
  palm: { dry: 'palm_dry', grown: 'palm_grown' },
  flower: { dry: 'flower_dry', grown: 'flower_bloom' },
  well: { dry: 'well_empty', grown: 'well_filled' },
};

export const OASIS_THEME: StageTheme = {
  id: 'ck-oasis-meadow',
  look: {
    // Meadow Pond (#7016) daylight over desert sand: warm sun, soft sky, green that reads against the sand.
    clear: 0xe9cfa4,
    fog: { color: 0xead6b4, near: 12, far: 26 },
    exposure: 1.15,
    sun: { color: 0xfff1d6, intensity: 2.8, position: [-4.2, 7, 3.6] },
    rim: { color: 0xbfe3ff, intensity: .9, position: [3.4, 3.2, -5.6] },
    sky: { top: 0xcfe6ff, ground: 0xc9a77a, intensity: 1.9 },
    tileTops: [0xe8cc9c, 0xeed3a6, 0xe0c290],
    edge: 0x9a7350,
    reveal: 0x8fd16a,
    rock: 0xb08a68,
    mist: 0xf3e6cf,
  },
  // Kit: Meshy 7.1 + rig; flag and boulders: Tripo H3.5 (Art-Director batch 1). Grass tops are a placeholder colour
  // until the authored ck-oasis-tile-* set lands (ASSET-AUDIT-TILE-SPEC.md).
  kit: { group: 'characters', name: 'kit-meshy-web' },
  flag: { group: 'props', name: 'ck-goal-flag', format: 'gltf' },
  flagCloth: 'FlagCloth',
  rocks: [{ group: 'props', name: 'ck-boulders-a', format: 'gltf' }, { group: 'props', name: 'ck-boulders-b', format: 'gltf' }],
  beds: { group: 'props', name: 'oasis-state-props', size: .78, nodes: OASIS_BED_NODES },
  // The repaired v2 export has five roots; the Tripo-derived grown palm remains in the original bundle.
  grownPalm: { group: 'props', name: 'oasis-grown-palm-source' },
  groundTiles: {
    sand: { group: 'props', name: 'ck-oasis-tile-sand' },
    grass: { group: 'props', name: 'ck-oasis-tile-grass' },
    'grass-edge': { group: 'props', name: 'ck-oasis-tile-grass-edge' },
    'grass-corner': { group: 'props', name: 'ck-oasis-tile-grass-corner' },
  },
  props: [
    { group: 'models', name: 'ck-palm', format: 'gltf', place: ({ cols, rows }) => ({ x: -(cols - 1) / 2 - .9, y: -.7, z: -rows / 2 - .2, size: 1.3, turn: .6 }) },
    { group: 'models', name: 'ck-palm', format: 'gltf', place: ({ cols, rows }) => ({ x: cols / 2 + 1.1, y: -.7, z: rows / 2 - .5, size: 1.2, turn: 2.1 }) },
  ],
};

const key = (p: Point) => `${p.x},${p.y}`;

/** Bed state for one cell: the contact beat (`sprout`) wins over planted, planted is grown, else dry. */
export function oasisBedState(id: string, shown: State, growth: Readonly<Record<string, 'sprout'>>): StageBedState {
  if (growth[id] === 'sprout') return 'sprout';
  return shown.planted.includes(id) ? 'grown' : 'dry';
}

/** Cells that are grass: within `radius` orthogonal steps of a planted bed, or every cell once the oasis blooms. */
export function oasisGrass(board: Board, shown: State, radius = OASIS_GRASS_RADIUS, bloomFills = OASIS_BLOOM_FILLS_BOARD): ReadonlySet<string> {
  const grass = new Set<string>();
  if (bloomFills && shown.won) {
    for (let y = 0; y < board.height; y++) for (let x = 0; x < board.width; x++) grass.add(`${x},${y}`);
    return grass;
  }
  for (const id of shown.planted) {
    const [px, py] = id.split(',').map(Number) as [number, number];
    for (let dy = -radius; dy <= radius; dy++) for (let dx = -radius; dx <= radius; dx++) {
      if (Math.abs(dx) + Math.abs(dy) > radius) continue;
      const x = px + dx, y = py + dy;
      if (x >= 0 && y >= 0 && x < board.width && y < board.height) grass.add(`${x},${y}`);
    }
  }
  return grass;
}

export function oasisCells(board: Board, shown: State, growth: Readonly<Record<string, 'sprout'>> = {}): StageCellView[][] {
  const grass = oasisGrass(board, shown);
  return Array.from({ length: board.height }, (_, y) => Array.from({ length: board.width }, (_, x): StageCellView => {
    const p = { x, y }, id = key(p), kind = board.tile(p);
    if (kind === 'gap') return { tile: false };
    const ground: StageGround = grass.has(id) ? 'grass' : 'sand';
    if (kind === 'flag') return { tile: true, flag: true, ground };
    if (kind === 'rock') return { tile: true, rock: true, ground };
    if (kind === 'bed') {
      const bedKind = board.bedKind(p);
      if (bedKind) return { tile: true, ground, bed: { kind: bedKind, state: oasisBedState(id, shown, growth) } };
    }
    return { tile: true, ground };
  }));
}

export function oasisPicture(args: { board: Board; shown: State; growth?: Readonly<Record<string, 'sprout'>>; clip: SpriteClip; walked: readonly string[]; run: number; bumpBeat: number; facing?: StageDirection; bumped: boolean }): StagePicture {
  return {
    cells: oasisCells(args.board, args.shown, args.growth), at: args.shown.at, facing: args.facing, pose: args.clip === 'plant' && !args.bumped ? 'plant' : campPose(args.clip, args.bumped),
    walked: args.walked, run: args.run, bumpBeat: args.bumpBeat, won: args.shown.won,
  };
}
