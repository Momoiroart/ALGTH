// Coding Knight Lesson 1 "Light the camp" on the shared stage kit: the dusk desert camp theme, and the picture the
// lesson's rules hand to the kit. Owner #8674: "you see objective point and start road but all other is thick fog of
// wars you need to light the lamp up". So: the start, the walkable road and the flag's place show; every hidden path
// stays under fog (its tiles sunk in the sand) until its lantern is lit, then the fog thins and the tiles rise in a wave
// from that lantern. The rules (rules.ts), stars, saves and XP are unchanged.
import type { SpriteClip } from '@algorithmics/ui';
import type { StageCellView, StageDirection, StagePicture, StagePose } from '../../stage-kit/types';
import type { StageTheme } from '../../stage-kit/stageScene';
import type { Board, Point, State } from './rules';

export const CAMP_THEME: StageTheme = {
  id: 'ck-camp-dusk',
  look: {
    // Match the exposed clearing edge instead of a purple void around the terrain.
    clear: 0xaa7667,
    fog: { color: 0x8a5d6e, near: 10, far: 22 },
    exposure: 1.2,
    sun: { color: 0xffc896, intensity: 2.6, position: [-4.2, 6.2, 3.4] },
    rim: { color: 0xa9b8ff, intensity: 1.1, position: [3.4, 3.2, -5.6] },
    sky: { top: 0xd8c8f0, ground: 0x8a5a68, intensity: 1.8 },
    tileTops: [0xe2bf93, 0xe8c79c, 0xd9b182],
    edge: 0x8a5a4a,
    reveal: 0xff9a4a,
    rock: 0xb4876a,
    mist: 0xdec8d0,
  },
  // Kit: Meshy 7.1 + rig. Flag, tiles, rocks, tent and palms: Tripo H3.5, Art-Director batch 1 (6 Dec 2026,
  // evidence/art-director-ck-m1-batch1/manifest.json, blender-asset-qa passed). No footprint model: the step ribbon
  // under the scene shows the walked program instead of the Blender-only ART-017 prop (#6759).
  kit: { group: 'characters', name: 'kit-meshy-web' },
  flag: { group: 'props', name: 'ck-goal-flag', format: 'gltf' },
  flagCloth: 'FlagCloth',
  tiles: [{ group: 'props', name: 'ck-sand-tile-a', format: 'gltf' }, { group: 'props', name: 'ck-sand-tile-b', format: 'gltf' }],
  rocks: [{ group: 'props', name: 'ck-boulders-a', format: 'gltf' }, { group: 'props', name: 'ck-boulders-b', format: 'gltf' }],
  // Shared by both camp variants and the crab cave. Only the glass responds to Light.
  lantern: { group: 'models', asset: 'ck-lantern-g2', format: 'glb', glass: 'LanternGlass', ember: [1, .42, .12], light: 7 },
  props: [
    // Tripo terrain (local X=depth 11.73 with cliff at −X, Y=height, Z=width 14). Keep scale Y=1 so measured clearing
    // heights stay below y=0; stretch local Z (= world X after −90° turn) so 1440px wide boards never expose slab edges.
    { group: 'models', name: 'ck-camp-ground', format: 'gltf', raw: true, place: ({ cols, rows }) => ({ x: 0, y: -1.54, z: -.4, turn: -Math.PI / 2, scale: cols >= 8 || rows >= 5 ? [1.14, 1, 1.38] : [1.06, 1, 1.18] }) },
    { group: 'models', name: 'ck-camp-tent', format: 'gltf', place: ({ cols, rows }) => ({ x: Math.min(cols / 2 - .75, 2.75), y: -.7, z: -rows / 2 - (rows <= 3 ? .95 : 1.15), size: 1.48, turn: -.5 }) },
    { group: 'models', name: 'ck-palm', format: 'gltf', place: ({ cols, rows }) => ({ x: -(cols - 1) / 2 + .15, y: -.7, z: -rows / 2 - .22, size: 1.32, turn: .6 }) },
    { group: 'models', name: 'ck-palm', format: 'gltf', place: ({ cols, rows }) => ({ x: cols / 2 + 1.25, y: -.7, z: rows / 2 - .6, size: 1.2, turn: 2.1 }) },
  ],
};

/**
 * Stage 12 pilot (Owner image-2 says the direction is right; refs #7016 Spider Cave 3 / Meadow Pond 4). Only stage 12
 * uses it until the Owner reviews the before/after pair; stages 6/7/9/11 keep CAMP_THEME unchanged. The s12 plates
 * (camp-{390,1440}-s12-*.webp) must be re-baked from this theme on the same SHA before QA, or no-WebGL keeps the old
 * camera.
 */
export const CAMP_PILOT_TASKS = new Set(['ck-t12']);
export const CAMP_PILOT_THEME: StageTheme = {
  ...CAMP_THEME,
  id: 'ck-camp-dusk-pilot',
  look: {
    ...CAMP_THEME.look,
    // Less fill light, so tile sides and the darker sand separate from the cream path; the lanterns stay the brightest
    // thing on a win.
    exposure: 1.1,
    rim: { ...CAMP_THEME.look.rim, intensity: .8 },
    sky: { ...CAMP_THEME.look.sky, intensity: 1.35 },
    groundTint: .82,
    // Tighter wide framing (board from ~45% to ~60% of the width at 1440) and the mobile board centred lower.
    frame: {
      wide: { side: 1.6, rowScale: .84, rowPad: 1.75, floor: 4.8, lookZ: -.22 },
      narrow: { side: .8, rowScale: .82, rowPad: 1.5, floor: 4.4, lookZ: -.3 },
    },
    // A thick block down to the clearing (props stand at y -0.7), its sides darker than the tile rim.
    plinth: { height: .5, color: 0x6e4438 },
    // ~1.3x the accepted Kit (ref Kit reads about twice as tall); he steps wider beside a lantern so the bigger body
    // never covers its glass (QA #8436).
    kitSize: 1.72,
    kitShadow: .34,
    kitAtLantern: [-.32, .28],
    // In front of the flag pole on the win, so the cloth never covers him.
    kitAtFlag: [.08, .3],
    wonFog: .2,
    // Owner 11 Dec: every walk shows real steps. kit_walk covers .393 of Kit's height per 1.04 s cycle, so at 1.72 one
    // tile is ~3 steps; .5 s per tile gives ~6 steps/s with each planted foot still on the tile (no slide).
    walk: { tileSeconds: .5, stride: .393 },
  },
  props: CAMP_THEME.props.map((prop, i) => i !== 2 ? prop
    // The back palm stood right behind the start tile (it read as growing out of Kit): stand it beside the start row on
    // the left, level with Kit, so it frames him instead of overlapping him.
    : { ...prop, place: ({ cols, rows }: { cols: number; rows: number }) => ({ x: -cols / 2 - .6, y: -.7, z: -rows / 2 + .15, size: 1.32, turn: .6 }) }),
};
export const campTheme = (taskId: string) => CAMP_PILOT_TASKS.has(taskId) ? CAMP_PILOT_THEME : CAMP_THEME;

/**
 * No-WebGL stills of this exact scene (same camera, light and state), rendered from the Full scene on the same SHA
 * (evidence plates-dd7ae1e2/camp-plate-*.png). Only the two checkpoint stages have plates so far.
 */
export const CAMP_PLATES: Readonly<Record<string, 's6' | 's12'>> = { 'ck-t6': 's6', 'ck-t12': 's12' };
export function campPlateSources(taskId: string, shown: State): { small: string; wide: string } | undefined {
  // These are the last verified Tripo plates. Re-export them after reviewing the new live framing.
  const stage = CAMP_PLATES[taskId];
  if (!stage) return undefined;
  // A baked frame includes Kit and the lanterns: never show it if it would misrepresent the current board.
  const at = `${shown.at.x},${shown.at.y}`;
  const lit = [...shown.lit].sort().join(';');
  const expectedLit = stage === 's6' ? '3,2' : '4,1;6,2';
  const state = shown.won ? undefined
    : at === (stage === 's6' ? '3,2' : '6,2') && lit === expectedLit ? '4-lit'
    : at === '0,0' && !lit ? '1-fog' : undefined;
  if (!state) return undefined;
  const base = `${import.meta.env.BASE_URL}ck8-kit/stage-plates/`;
  return { small: `${base}camp-390-${stage}-${state}.webp`, wide: `${base}camp-1440-${stage}-${state}.webp` };
}

/**
 * Terrain-only stills of the same Full camera (no board, no Kit, baked on the same SHA by
 * platform/.scratch/capture-camp-ground.mjs): the ground the no-WebGL fallback draws its live state on, so every
 * beat keeps the diorama look instead of falling back to a flat board.
 */
export function campGroundSources(taskId: string): { small: string; wide: string } | undefined {
  const stage = CAMP_PLATES[taskId];
  if (!stage) return undefined;
  const base = `${import.meta.env.BASE_URL}ck8-kit/stage-plates/`;
  return { small: `${base}camp-390-${stage}-ground.webp`, wide: `${base}camp-1440-${stage}-ground.webp` };
}

/** Which lesson stages show the camp on the stage kit (the rest keep the flat board until their pass). */
export const CAMP_STAGE_TASKS = new Set(['ck-t6', 'ck-t7', 'ck-t9', 'ck-t11', 'ck-t12']);

/** The cell a hidden path ends at: the flag sits behind fog until the path that reaches it is lit. */
function flagHidden(board: Board, lit: readonly string[]) {
  const { x, y } = board.flag;
  const near = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([dx, dy]) => ({ x: x + dx!, y: y + dy! }))
    .filter(p => p.x >= 0 && p.y >= 0 && p.x < board.width && p.y < board.height && board.tile(p) !== 'gap' && board.tile(p) !== 'rock');
  return near.length > 0 && near.every(p => board.tile(p) === 'hidden' && !board.open(p, lit));
}

export function campCells(board: Board, shown: State): StageCellView[][] {
  const hideFlag = flagHidden(board, shown.lit);
  return Array.from({ length: board.height }, (_, y) => Array.from({ length: board.width }, (_, x): StageCellView => {
    const p = { x, y }, kind = board.tile(p);
    if (kind === 'gap') return { tile: false };
    if (kind === 'hidden') {
      const open = board.open(p, shown.lit);
      return { tile: true, sunk: !open, fog: !open };
    }
    if (kind === 'flag') return { tile: true, flag: true, haze: hideFlag };
    if (kind === 'lantern') return { tile: true, lantern: { lit: shown.lit.includes(`${x},${y}`) } };
    return { tile: true, rock: kind === 'rock' };
  }));
}

export function campPose(clip: SpriteClip, bumped: boolean): StagePose {
  if (bumped) return 'bump';
  return clip === 'cheer' ? 'cheer' : clip === 'torch' ? 'torch' : clip === 'walk' ? 'walk' : 'idle';
}

export function campPicture(args: { board: Board; shown: State; clip: SpriteClip; walked: readonly string[]; run: number; bumpBeat: number; facing?: StageDirection; bumped: boolean; litFrom?: Point }): StagePicture {
  return {
    cells: campCells(args.board, args.shown), at: args.shown.at, facing: args.facing, pose: campPose(args.clip, args.bumped),
    walked: args.walked, run: args.run, bumpBeat: args.bumpBeat, litFrom: args.litFrom, won: args.shown.won,
  };
}
