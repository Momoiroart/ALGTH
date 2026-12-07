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
  /** Thick fog covers the cell: the learner cannot see what is there yet. */
  fog?: boolean;
  /** Fog thins over this cell but its prop still shows through (the goal seen from afar). */
  haze?: boolean;
  /** The tile is hidden below the ground until it is revealed (a lantern's path). */
  sunk?: boolean;
  rock?: boolean;
  lantern?: { lit: boolean };
  flag?: boolean;
}

export type StagePose = 'idle' | 'walk' | 'torch' | 'cheer' | 'bump';

/** One frame of the lesson as the learner should see it. The kit diffs it against the last one. */
export interface StagePicture {
  cells: readonly (readonly StageCellView[])[];
  at: StagePoint;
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
}

export interface StageLanternStyle {
  asset: string;
  /** The model's glass material: the kit makes it glow when lit. */
  glass: string;
  ember: [number, number, number];
  light: number;
}
