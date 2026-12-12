// The shared stage kit (Owner #11777 CK 3ก: one kit for CK M1–M2 and CK8, other courses later). A lesson player keeps
// its own rules; every frame it hands the kit a picture of what the learner should see, and the kit draws it as one
// fixed high-angle 3D diorama (the approved #7016 look). Nothing here decides a move, a win, a star or XP.
import type { Ck8KitAssetGroup } from '../assets/ck8KitAssets';

export interface StagePoint { x: number; y: number }
export type StageDirection = 'left' | 'right' | 'up' | 'down';

/** What one board cell shows. A cell with no tile is open ground (the board's holes). */
export interface StageCellView {
  /** A walkable raised tile stands here (or will, once revealed). */
  tile: boolean;
  /** Cave trap. An ordinary gap is impassable, a pit returns Kit to the start. */
  pit?: boolean;
  /** Thick fog covers the cell: the learner cannot see what is there yet. */
  fog?: boolean;
  /** Fog thins over this cell but its prop still shows through (the goal seen from afar). */
  haze?: boolean;
  /** The tile is hidden below the ground until it is revealed (a lantern's path). */
  sunk?: boolean;
  crab?: { scared: boolean };
  rock?: boolean;
  lantern?: { lit: boolean };
  flag?: boolean;
  /** The ground this tile shows (Oasis: sand turns to grass around a planted bed). Absent = the theme's own tiles. */
  ground?: StageGround;
  /** A seed bed on this tile and how far it has grown. Absent = no bed. */
  bed?: StageBed;
  /** L4 pair. A single block starts on the preceding tile and fills this void. */
  bridge?: { pit: boolean; filled: boolean; start?: number };
  guardian?: { cleared: boolean; start?: number };
  ice?: { broken: boolean; start?: number };
  hearth?: { lit: boolean };
  castleKey?: { taken: boolean };
  castleDoor?: { open: boolean; stairs: boolean };
}

export type StageGround = 'sand' | 'grass';
export type StageBedKind = 'palm' | 'flower' | 'well';
/** dry = not planted yet; sprout = the contact beat right after Plant; grown = planted. */
export type StageBedState = 'dry' | 'sprout' | 'grown';
export interface StageBed { kind: StageBedKind; state: StageBedState }

export type StagePose = 'idle' | 'walk' | 'plant' | 'torch' | 'cheer' | 'bump' | 'push' | 'sword';

/** One frame of the lesson as the learner should see it. The kit diffs it against the last one. */
export interface StagePicture {
  cells: readonly (readonly StageCellView[])[];
  at: StagePoint;
  /** Spawn may be on either end of the snow path. */
  spawn?: StagePoint;
  tower?: {
    flag: StagePoint; finale: boolean;
    beat?: { at: StagePoint; start: number };
  };
  castleBeat?: { action: 'take' | 'unlock'; at: StagePoint; start: number };
  /** The way Kit last tried to go (a blocked tap still turns him). */
  facing?: StageDirection;
  pose: StagePose;
  /** Cells Kit has walked off this run, as "x,y" (footprints). */
  walked: readonly string[];
  /** Increments on every new run of the stage (Restart, Replay, the next stage): the kit snaps back with no tween. */
  run: number;
  /** Increments on every bump, so two bumps in a row both show. */
  bumpBeat: number;
  /** The lantern that was just lit (the reveal wave starts there). */
  litFrom?: StagePoint;
  won: boolean;
}

export interface StageAsset { group: Ck8KitAssetGroup; name: string; format?: 'glb' | 'gltf' }

export interface StageLook {
  clear: number;
  fog: { color: number; near: number; far: number };
  exposure: number;
  sun: { color: number; intensity: number; position: [number, number, number] };
  rim: { color: number; intensity: number; position: [number, number, number] };
  sky: { top: number; ground: number; intensity: number };
  /** Tile tops cycle through these; the ledge under them is `edge`. */
  tileTops: readonly number[];
  edge: number;
  /** The warm glow a freshly revealed tile gives off. */
  reveal: number;
  rock: number;
  mist: number;
  /** Optional per-theme staging (Camp stage 12 pilot). Leaving a field out keeps the shared kit's default. */
  frame?: StageFrame;
  /** Plinth under authored tiles: height (default .34) and side colour (default `edge`). */
  plinth?: { height: number; color?: number };
  /** Multiplies the colour of raw terrain meshes named *ground* so the walkable tiles read above the sand. */
  groundTint?: number;
  /** Kit's fitted height (default 1.32) and contact-shadow opacity (default .2). */
  kitSize?: number;
  kitShadow?: number;
  /** Kit's offset [x, z] beside a lantern, so he never covers its glass (default [-.22, .22], QA #8436). */
  kitAtLantern?: [number, number];
  /** Kit's offset [x, z] on the flag tile, in front of the pole so the cloth never covers him (default none). */
  kitAtFlag?: [number, number];
  /**
   * Feet-locked walk (Owner 11 Dec: a walk must show real steps). Kit crosses a tile at one steady speed in
   * `tileSeconds`, and the walk clip runs exactly fast enough that a planted foot keeps still on the tile. `stride` is
   * the ground the clip covers in one cycle, as a share of Kit's fitted height (kit-meshy-web kit_walk: .393).
   * Without it Kit eases to the tile and the clip keeps its own pace (the feet slide).
   */
  walk?: { tileSeconds: number; stride: number };
  /** On a win, leftover fog and haze fade to this share of their level (default 1: unchanged). */
  wonFog?: number;
}

/**
 * Fits the orthographic view: visible height = max((cols + side) / aspect, rows * rowScale + rowPad, floor); the camera
 * looks at z = `lookZ` (more negative moves the board lower on screen).
 */
export interface StageFrameFit { side: number; rowScale: number; rowPad: number; floor: number; lookZ: number }
export interface StageFrame { wide: StageFrameFit; narrow: StageFrameFit }

export interface StageLanternStyle {
  asset: string;
  /** The model's glass material: the kit makes it glow when lit. */
  glass: string;
  ember: [number, number, number];
  light: number;
}
