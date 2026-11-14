// Desert C0 (Owner 30 Oct 20:31, plan 7a): the 3D desert walk to the oasis for HKICO Scratch L1, in plain three.js on the
// lazy 3D path only (Stage3D.tsx loads this file; the lesson chunk never does). The scene is built by buildDesert (no
// renderer, so the tests build it in Node) and drawn by mountDesert on the shared draw-on-demand loop. The sandstorm fix
// (Owner 31 Oct 19:17): a sandstorm (GPT's sandstorm.ts) covers the far side of the track and Nana gives the oasis's x;
// a sand ruler measures the track; the oasis grows in round Pong only where he stops on the goal, and a wrong stop gets a
// red cross under him. The scenery and cast are GPT's art (scratchAssets.ts SCENERY and CAST, contract
// art/desert-oasis/README.md), put in by dress() once loaded; until then, and in the Node tests, simple stand-ins drawn in
// code hold their places.
import * as THREE from 'three';
import { clone as cloneSkinned } from 'three/addons/utils/SkeletonUtils.js';
import { antialiasFor, createRenderLoop, pageLook, type Look, type Tier } from '@algorithmics/stage3d';
import { celShade, lookRenderer, softRamp } from '@algorithmics/stage3d/look';
import { loadCast, loadModel, type CastMember } from '../components/scenes/cast3d.ts';
import { CAST, OASIS_ART, SCENERY, SCENERY_NODES, modelFor } from './scratchAssets.ts';
import { createSandstorm } from './sandstorm.ts';
import {
  CELL, HALF_H, HALF_W, PALMS, RULER_TICK, WRONG_ENDS, createWalker, headingY, oasisState, pathBetween, rulerOf,
  shortTurn, stormOf, toM, walkPace, walkTimeScale, wrapDirection, type Footprint, type OasisState, type Segment,
} from './scratch3d.ts';
import type { Point } from './sprite.ts';
import type { World } from './world.ts';

export type Walks = readonly (readonly Point[])[];
/** What the stage shows, from SpriteStage's own props (Stage3D.tsx). */
export interface DesertState {
  sprite: { x: number; y: number; direction: number };
  walks: Walks;
  goal?: { x: number; y: number };
  pass: boolean; notYet: boolean; step?: string;
  /** The child's own Run has played to its end (never the first look's replay; oasisState). */
  ended?: boolean;
  /**
   * Q7 G1 (Owner 10 Nov 00:14): the lesson's trail game (pysteps/trek.ts). The walks are the trail as far as Pong has walked
   * and the goal is the trail's end; the grid, the ruler and the cross stay off, and a dot marks the end of every leg
   * (walked brown, shown a pale ring, ahead a small light dot). dots[0] is the camp; leg i ends at dots[i + 1]. instant:
   * Pong stands where the trail says with nothing played (a lesson opened again), as under reduced motion.
   */
  trail?: { dots: readonly Point[]; legs: readonly TrailLeg[]; instant?: boolean; place?: TrailArrival };
  /**
   * Q5 (Owner 07:00, 26a): the lesson's world (world.ts). 'dock' (sc1-l2, Pong's trail walk) draws a compass in the sand
   * under Pong whose needle turns with him; l1's wrong stops (WRONG_ENDS) stay with the lantern lesson (or no world).
   */
  world?: World;
}
/** How a trail leg shows (pysteps/trek.ts Leg). */
export type TrailLeg = 'walked' | 'shown' | 'ahead';
/**
 * Q7 G4: what grows in where the trail ends (none: the oasis). camp: a lantern post that lights; tent: the supply tent with
 * two crates. G6: nana: Nana's workshop, a workbench whose gear turns as it grows in; yard: the sand-boat yard, a boat whose
 * sail rises. Stand-ins of plain shapes (the plan: no new model), grown in on the oasis's timing, so the cheer and the
 * waves wait for them as they wait for the oasis.
 */
export type TrailArrival = 'oasis' | 'camp' | 'tent' | 'nana' | 'yard';
/** A point of the scene on the canvas (CSS px from its top left); `on` is false behind the camera or off the canvas. */
export interface Anchor { x: number; y: number; on: boolean }
/** Over Pong's head, over Nana's, over the tent, and the sand at the near edge of the cross in front of Pong (the miss label hangs below it). */
export type AnchorName = 'pong' | 'nana' | 'camp' | 'feet';
/** A screen box on the canvas, CSS px from its top left. */
export interface Box { x: number; y: number; w: number; h: number }
/** A number of the sand ruler: its axis, its value (Scratch steps) and where its tick meets the line on the canvas. */
export interface RulerMark { axis: 'x' | 'y'; value: number; at: Anchor }
/** Q5: a direction of the sand compass (0, 90, 180 or -90), where its tick ends on the canvas, and whether Pong faces it now. */
export interface CompassMark { value: CompassDirection; at: Anchor; on: boolean }
/** Q5 (sc1-l3, world 'path'): a numbered glowing path stone where each move ended. */
export interface StoneMark { index: number; at: Anchor }
/** What the HTML overlay needs after each drawn frame. */
export interface DesertFrame {
  anchors: Record<AnchorName, Anchor>;
  /** `cross`: the red cross's bars while it shows (FIX-V, Relief 1 Nov 01:26 item 1: no label covers it). */
  boxes: { pong: Box | null; nana: Box | null; oasis: Box | null; cross: Box | null };
  /** Where Pong stands now, in whole Scratch steps (the live chip). */
  pose: { x: number; y: number };
  /** The sand ruler's numbers. */
  ruler: RulerMark[];
  /** Q5: the sand compass's directions (none unless the world is 'dock', and none in trail mode). */
  compass: CompassMark[];
  /** Q5 (sc1-l3): glowing path stones' numbers (none unless world is 'path', and none in trail mode). */
  stones: StoneMark[];
  /** Footprints shown on the sand. */
  prints: number;
  /** Pong has arrived (the cross and the miss label show only then). */
  settled: boolean;
  /** The red cross is in front of Pong (a wrong stop, Pong arrived). */
  miss: boolean;
  /**
   * A pass's show on the found oasis is on, from Pong's arrival: the storm blows off, the oasis grows in round him, then he
   * cheers for CHEER_S (Stage3D's data-acting="cheer": the result drawer waits for all of it).
   */
  cheering: boolean;
  /** P1-B: the scenery and the cast are in (the stand-ins are gone), so the loading scene over the canvas may go. */
  dressed: boolean;
}

const W = (2 * HALF_W) / CELL, D = (2 * HALF_H) / CELL; // 9.6 x 7.2 m
/**
 * Camp, west of the map (the desert's sockets, README.md): Nana by the tent at glTF (-5.9, 0, 1.5) facing +70° about Y,
 * the tent at about (-6.35, 0, -0.75), and the `camp` socket (Pong's spawn spot) at (-4, 0, 0). In Scratch steps.
 */
export const NANA_AT: Point = [-295, -75];
export const NANA_YAW = (70 * Math.PI) / 180;
export const TENT_AT: Point = [-317.5, 37.5];
export const CAMP_AT: Point = [-200, 0];
const SAND = 0xe8cd96, SAND_FAR = 0xd9b77c, SKY = 0xf4e0b4;
/** The mock's oasis colours (grass, water), the wrong stop's red cross and the ruler's dark ink (over 7:1 on the sand). */
const GRASS = 0x8fbf4a, WATER = 0x2fa8dc, CROSS = 0xd23a22, RULER_INK = 0x3d2508;
/**
 * The found oasis (Owner 19:17 item 4): a pond POND_M across at least (and never under 0.8 of Pong's width, so it is over
 * 1.5 times as wide as he is), grass GRASS_M round it, its middle RIM_M past Pong's reach toward the far side (BEARING up
 * from east), so he stands at its near edge on the grass, never on the water.
 */
const POND_M = 0.45, GRASS_M = 0.3, RIM_M = 0.08, BEARING = (25 * Math.PI) / 180;
/**
 * FIX-V (Relief 1 Nov 00:24 item 5): the wrong stop's red cross lies on the sand in front of Pong (toward the camera, so
 * his body never hides it), CROSS_GAP m past his reach: two bars CROSS_M long at least (CROSS_PX on screen at least, so
 * it reads as a cross on the phone strip too), CROSS_THICK of that wide. The miss label sits under its near edge.
 */
export const CROSS_M = 0.42, CROSS_GAP = 0.06, CROSS_THICK = 0.22, CROSS_PX = 16;
/** The sand ruler: the x line RULER_Y Scratch steps south of the track (clear of the found oasis and of the miss label). */
export const RULER_Y = -40;
/**
 * Q5 (sc1-l2, world 'dock'): the sand compass under Pong, a ring COMPASS_PAD m past his reach (never under COMPASS_MIN m
 * across its radius) with a tick at each of Scratch's four directions, and a teal needle along where he faces. Its ink is
 * the ruler's; the needle is never red (red is the wrong stop's cross).
 */
export const COMPASS_MIN = 0.42, COMPASS_PAD = 0.18, COMPASS_TICK = 1.25;
export type CompassDirection = 0 | 90 | 180 | -90;
export const COMPASS_DIRECTIONS: readonly CompassDirection[] = [0, 90, 180, -90];
const NEEDLE = 0x1f6f8b;
/** A Scratch direction's way on the sand (m, x east and z south): 0 is up the map (-z), 90 is east (+x). */
const compassWay = (value: number) => ({ x: Math.sin((value * Math.PI) / 180), z: -Math.cos((value * Math.PI) / 180) });
/** Q5 (sc1-l3, world 'path'): a glowing stepping stone where each move ended (Scratch units), up to 12. */
export const STONE_NEAR = 14, STONE_MAX = 12;
export const glowStones = (walks: Walks): Point[] => {
  const stones: Point[] = [];
  for (const walk of walks) for (let i = 1; i < walk.length && stones.length < STONE_MAX; i++) {
    const [x, y] = [walk[i]![0], walk[i]![1]];
    if (!stones.some(([sx, sy]) => Math.hypot(sx - x, sy - y) < STONE_NEAR)) stones.push([x, y]);
  }
  return stones;
};
/** The storm's clear zone round Pong (m), and how long it takes to blow away from him on the goal (s). */
export const CLEAR_R = 0.9, BLOW_S = 0.8;
/** Q7 G4: the camp lantern's lamp, dark and lit (its glow on the sand is the lit colour, faint). */
const LAMP_DARK = 0x6b5a3a, LAMP_LIT = 0xffd36b;
/**
 * Q7 G4: how far (m) past Pong's reach the middle of a trail's place stands beside him: the lantern, the wider supply tent;
 * G6 the workbench and the long sand boat.
 */
const LANDMARK_GAP: Readonly<Record<Exclude<TrailArrival, 'oasis'>, number>> = { camp: 0.12, tent: 0.42, nana: 0.32, yard: 0.5 };
/** G6 r2: how high (m) the found oasis's palms reach, so a trail ending there keeps their tops in view too. */
const PALM_TOP = 1.0;
/** The found oasis grows in from GROW_FROM s after Pong arrives, each part over GROW_PART s, all in by GROWN_S. */
const GROW_FROM = 0.3, GROW_PART = 0.6;
export const GROWN_S = GROW_FROM + 0.4 + GROW_PART;
/**
 * Owner 14 Nov ("the game part when win do not reveal the oasis"): on a trail, each step finished shows a little more of
 * the place before Pong gets there (the glimpse: the share of legs walked). The camera looks ahead to it (the peek):
 * PEEK_WAIT s after Pong stops on his dot it eases out (FOLLOW_S) to take the place in, the new part grows in over
 * GLIMPSE_S, holds PEEK_HOLD s, then the camera eases back to him. The oasis's water and the camp lamp's light wait for
 * his arrival (the lesson complete), which grows the rest in as before.
 */
export const PEEK_WAIT = 0.4, GLIMPSE_S = 0.9, PEEK_HOLD = 1.2;
/** How much of the trail's place the glimpse shows: the share of legs walked or shown (0 with no legs). */
export const trailShare = (legs: readonly TrailLeg[]) => (legs.length ? legs.filter(leg => leg !== 'ahead').length / legs.length : 0);
/** How far a part that grows in over [from, to] of the glimpse has grown at `glimpsed` (0..1). */
export const seenBy = (glimpsed: number, from: number, to: number) => Math.min(1, Math.max(0, (glimpsed - from) / (to - from)));
/** Pong walks at his walk clip's time scale 1.5 (feet planted, GPT's contract), faster only to keep up with a quick replay. */
export const WALK_TIME_SCALE = 1.5;
/**
 * Owner 31 Oct 14:30 (oasis far off, walk toward it): Pong waits at camp (CAMP_AT, facing the oasis) until a Run, then
 * walks in to the program's start in WALK_IN_S at most (4 m: the walk clip sped up to keep his feet planted), so the
 * walk in never holds the replay up for long; the program's own legs then keep their pace.
 */
export const WALK_IN_S = 2.8;
/** Relief 22:14 H2/H3: a stage off screen or in a hidden tab finishes what Pong acts out in SETTLE_TICKS steps of SETTLE_S. */
export const SETTLE_S = 60, SETTLE_TICKS = 4;
/**
 * Owner 31 Oct 14:30 (no celebrating motion when the sparkles come): once the found oasis has grown in, on a pass, Pong
 * cheers for CHEER_S, CHEER_UP.length happy hops, each a crouch (squashed) then a jump (stretched as he rises and falls), higher
 * each time, the last with a full spin; he ends still, as he started.
 */
export const CHEER_S = 1.5;
const CHEER_UP = [0.12, 0.16, 0.22] as const, CROUCH = 0.25;
/** Pong's cheer `t` seconds in: his body's lift (m), spin (radians about Y) and squash (+ squashed, - stretched). */
export function cheerPose(t: number): { lift: number; spin: number; squash: number } {
  if (!(t > 0 && t < CHEER_S)) return { lift: 0, spin: 0, squash: 0 };
  const k = (t / CHEER_S) * CHEER_UP.length, i = Math.min(CHEER_UP.length - 1, Math.floor(k)), v = k - i;
  if (v < CROUCH) return { lift: 0, spin: 0, squash: 0.16 * Math.sin((Math.PI * v) / CROUCH) };
  const w = (v - CROUCH) / (1 - CROUCH);
  const spin = i === CHEER_UP.length - 1 ? Math.PI * 2 * w * w * (3 - 2 * w) : 0;
  return { lift: Math.sin(Math.PI * w) * CHEER_UP[i]!, spin, squash: -0.1 * Math.abs(Math.sin(2 * Math.PI * w)) };
}

/** A 3-band toon ramp (the 2D cast's flat bands). */
function ramp(): THREE.DataTexture {
  const data = new Uint8Array([90, 90, 90, 255, 175, 175, 175, 255, 255, 255, 255, 255]);
  const texture = new THREE.DataTexture(data, 3, 1, THREE.RGBAFormat);
  texture.minFilter = texture.magFilter = THREE.NearestFilter; texture.generateMipmaps = false; texture.needsUpdate = true;
  return texture;
}

/**
 * The play area's faint grid every 1 m, on a clear canvas laid over the sand (null without a document). No numbers: the
 * sand ruler carries them (Owner 19:17: the grid's 50 sat on a label).
 */
function gridTexture(size: number): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas'); const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  canvas.width = size; canvas.height = Math.round((size * D) / W);
  const px = canvas.width / W; // pixels per metre
  const X = (m: number) => (m + W / 2) * px, Y = (m: number) => (D / 2 - m) * px; // metres (y up) to pixels
  ctx.lineWidth = Math.max(1, px / 60);
  for (let m = -4; m <= 4; m++) { ctx.strokeStyle = m === 0 ? 'rgba(110,74,34,.42)' : 'rgba(110,74,34,.17)'; ctx.beginPath(); ctx.moveTo(X(m), 0); ctx.lineTo(X(m), canvas.height); ctx.stroke(); }
  for (let m = -3; m <= 3; m++) { ctx.strokeStyle = m === 0 ? 'rgba(110,74,34,.42)' : 'rgba(110,74,34,.17)'; ctx.beginPath(); ctx.moveTo(0, Y(m)); ctx.lineTo(canvas.width, Y(m)); ctx.stroke(); }
  ctx.strokeStyle = 'rgba(110,74,34,.35)'; ctx.lineWidth = Math.max(2, px / 30); ctx.strokeRect(1, 1, canvas.width - 2, canvas.height - 2);
  const texture = new THREE.CanvasTexture(canvas); texture.colorSpace = THREE.SRGBColorSpace; texture.anisotropy = 4;
  return texture;
}

const ease = (u: number) => 1 - (1 - Math.min(1, Math.max(0, u))) ** 3;
const at = ([x, y]: Point, lift = 0) => { const m = toM(x, y); return new THREE.Vector3(m.x, lift, m.z); };

/**
 * A footprint every `spacing` m along the walks (not the hops), `sway` m left and right of the path in turn, each with how
 * far along the walking it is; `yaw` turns local +Z along the path (the trail art's direction of travel). The stand-in prints
 * are single feet (0.16 m, sway 0.045); the trail art is a pair of feet on the path (TRAIL_M, no sway).
 */
const FOOT_M = 0.16, FOOT_SWAY = 0.045, TRAIL_M = 0.3, MAX_PRINTS = 360;
export function footprints(walks: Walks, spacing = FOOT_M, sway = FOOT_SWAY): { x: number; z: number; yaw: number; along: number }[] {
  const out: { x: number; z: number; yaw: number; along: number }[] = [];
  let along = 0, side = 1;
  for (const walk of walks) {
    for (let k = 1; k < walk.length; k++) {
      const a = toM(...walk[k - 1]!), b = toM(...walk[k]!);
      const len = Math.hypot(b.x - a.x, b.z - a.z); if (!len) continue;
      const ux = (b.x - a.x) / len, uz = (b.z - a.z) / len; const yaw = Math.atan2(ux, uz);
      for (let s = spacing / 2; s < len && out.length < MAX_PRINTS; s += spacing) {
        out.push({ x: a.x + ux * s - uz * sway * side, z: a.z + uz * s + ux * sway * side, yaw, along: along + s }); side = -side;
      }
      along += len;
    }
  }
  return out;
}

/** Metres of walking (not hops) in legs. */
const walkingMetres = (legs: readonly Segment[]) => legs.reduce((sum, leg) => sum + (leg.hop ? 0 : Math.hypot(leg.to[0] - leg.from[0], leg.to[1] - leg.from[1]) / CELL), 0);

export interface Desert {
  root: THREE.Group;
  /** Pong's and Nana's holders (their models go inside once loaded); Pong's body is lifted by a hop. */
  pong: THREE.Group; pongBody: THREE.Group; nana: THREE.Group; oasis: THREE.Group;
  /** Q7 G4: a trail's place other than the oasis (TrailArrival), beside Pong at the trail's end; hidden until it grows in. */
  landmark: THREE.Group;
  /**
   * G6 r2 (Relief 08:00 M1): the trail's place at its full size, the corners of its box (m, the root's frame), so the
   * camera keeps all of it in view; none outside trail mode or with no goal. A new array only when the place moved.
   */
  readonly placeFrame: readonly THREE.Vector3[];
  toon(color: number): THREE.MeshToonMaterial;
  /** Applies a new state; returns true when something now animates. */
  set(state: DesertState): boolean;
  /** Advances the animation by dt seconds; true while anything still moves (not the storm's own drift: idle()). */
  tick(dt: number): boolean;
  /** The storm's drift between busy frames (the loop's idle wakes); true when it moved, so the frame needs drawing. */
  idle(dt: number): boolean;
  /** Where Pong stands now (Scratch steps), how high he is, how much faster than his pace he walks (rate), and how long
   * the leg he is on lasts at his pace (span, s; 0 at rest). */
  pose(): { x: number; y: number; lift: number; moving: boolean; hop: boolean; rate: number; span: number };
  /** Pong's walking pace in m/s (from the walk clip's contract once his model is scaled). */
  setPace(pace: number): void;
  /** Pong's footprint on the sand (m, in his own frame; one number when he is round), so the found pond stays clear of him. */
  setReach(reach: number | Footprint): void;
  readonly state: OasisState;
  /** The found oasis's radius (m, its grass disc under Pong; the pond on it is pondR) and how far it has grown in (0..1). */
  readonly radius: number; readonly grown: number;
  /**
   * Owner 14 Nov: how much of the trail's place shows before Pong arrives (0..1, trailShare once grown in), and whether
   * the camera should look ahead to it now (the peek, PEEK_WAIT s after Pong stops until the glimpse has held PEEK_HOLD s).
   */
  readonly glimpsed: number; readonly peeking: boolean;
  /** Footprints shown now, whether Pong has arrived, and whether he is cheering on the found oasis now. */
  readonly prints: number; readonly settled: boolean; readonly cheering: boolean;
  /** The red cross shows in front of Pong (a wrong stop he has arrived at). */
  readonly miss: boolean;
  /** How far (m) in front of Pong's feet (toward the camera) the cross's near edge lies: the miss label's anchor. */
  readonly crossNear: number;
  /** The corners of the cross's two bars on the sand (m, x and z; none while it is hidden): its box on screen. */
  readonly crossCorners: readonly { x: number; z: number }[];
  /** Sizes the cross's bars (m, never under CROSS_M); true when that changed what is drawn. */
  setCross(length: number): boolean;
  /** The sandstorm (GPT's sandstorm.ts); the ruler's numbers on the sand (m). */
  readonly storm: ReturnType<typeof createSandstorm>;
  readonly marks: readonly { axis: 'x' | 'y'; value: number; x: number; z: number }[];
  /** Q5: the sand compass's tick ends (m) and whether Pong faces each now; none while it is off. */
  readonly compassMarks: readonly { value: CompassDirection; x: number; z: number; on: boolean }[];
  /** Q5: the compass's ring radius (m) and the needle's heading (radians about Y, as Pong's). */
  readonly compass: { on: boolean; radius: number; heading: number };
  /** Q5 (sc1-l3, world 'path'): glowing path stones where each move ended (m). */
  readonly stoneMarks: readonly { index: number; x: number; z: number }[];
  /** Puts GPT's scenery in place of the stand-ins (each a scene clone; art/desert-oasis/README.md). */
  dress(scenery: Scenery): void;
  /** True once dress() has put the art in. */
  readonly dressed: boolean;
  dispose(): void;
}
/** The loaded scenery, one scene clone each (scratchAssets.ts SCENERY). */
export interface Scenery { desert: THREE.Object3D; oasis: THREE.Object3D; trail: THREE.Object3D }
/** How the trail art's footprint pair is scaled: it was drawn for a 0.7 m Pong (README.md "Actors at runtime scale"). */
const TRAIL_SCALE = CAST.pong.height / 0.7;

/**
 * The scene graph: the sand with its faint grid, the dunes around it, the camp (tent, Nana's spot, Pong waiting), the sand
 * ruler, the sandstorm over the far side of the track (thinned round Pong), the oasis that grows in round Pong once he
 * stops on the goal (grass, pond, three palms behind it; sparkles on a pass), Pong's footprints, and a wrong stop's red
 * cross under him. Every geometry, material and texture it makes is disposed by dispose().
 */
export function buildDesert({ tier = 'medium' as Tier, ground = true, look = 'classic' as Look, reduced = false } = {}): Desert {
  const root = new THREE.Group(); root.name = 'desert';
  const geometries: THREE.BufferGeometry[] = [], materials: THREE.Material[] = [], textures: THREE.Texture[] = [];
  const instanced: THREE.InstancedMesh[] = [];
  const keep = <T extends THREE.BufferGeometry>(made: T) => { geometries.push(made); return made; };
  const paint = <T extends THREE.Material>(made: T) => { materials.push(made); return made; };
  const many = (geometry: THREE.BufferGeometry, material: THREE.Material, count: number) => {
    const mesh = new THREE.InstancedMesh(geometry, material, count); mesh.count = 0; mesh.frustumCulled = false; instanced.push(mesh); return mesh;
  };
  // The page's look (look.ts): the cel look's soft ramp and rim, as on the islands; else three flat bands.
  const cel = look === 'cel';
  const gradient = cel ? softRamp() : ramp(); textures.push(gradient);
  const toon = (color: number) => { const made = paint(new THREE.MeshToonMaterial({ color, gradientMap: gradient })); return cel ? celShade(made) : made; };
  const low = tier === 'low' || tier === 'lite';
  const place = new THREE.Object3D();
  const flatGeo = (geometry: THREE.BufferGeometry) => keep(geometry.rotateX(-Math.PI / 2));
  // GPT's art (one material a file, its palette baked in an atlas) is drawn plain lit on the stage's own lights: no PBR cost.
  // Its geometry and textures stay with the page's model cache (cast3d.ts loadModel); only these materials are ours to dispose.
  const plain = (from: THREE.Material) => {
    const was = from as THREE.MeshStandardMaterial;
    return paint(new THREE.MeshLambertMaterial({ color: was.color ? was.color.clone() : new THREE.Color(0xffffff), map: was.map ?? null, vertexColors: !!was.vertexColors, side: was.side ?? THREE.FrontSide }));
  };
  const meshesOf = (node: THREE.Object3D) => { const out: THREE.Mesh[] = []; node.traverse(each => { if ((each as THREE.Mesh).isMesh) out.push(each as THREE.Mesh); }); return out; };
  const repaint = (node: THREE.Object3D, made: (from: THREE.Material) => THREE.Material) => {
    const done = new Map<THREE.Material, THREE.Material>();
    for (const mesh of meshesOf(node)) {
      const from = (Array.isArray(mesh.material) ? mesh.material[0] : mesh.material) as THREE.Material;
      let to = done.get(from); if (!to) { to = made(from); done.set(from, to); }
      mesh.material = to;
    }
  };

  // The play area: the stand-in sand, and the faint numbered grid laid over it (and over the art's flat map, which is at y 0).
  const sand = new THREE.Mesh(keep(new THREE.PlaneGeometry(W, D)), paint(new THREE.MeshLambertMaterial({ color: SAND })));
  sand.rotation.x = -Math.PI / 2; sand.name = 'sand'; root.add(sand);
  const gridMap = ground ? gridTexture(low ? 1024 : 2048) : null;
  /** The numbered grid (off in trail mode: the trail is a path, never a coordinate lesson). */
  let gridMesh: THREE.Mesh | null = null;
  if (gridMap) {
    textures.push(gridMap);
    const grid = gridMesh = new THREE.Mesh(flatGeo(new THREE.PlaneGeometry(W, D)), paint(new THREE.MeshBasicMaterial({ map: gridMap, transparent: true, depthWrite: false })));
    grid.position.y = 0.002; grid.name = 'grid'; root.add(grid);
  }
  // The desert beyond: a wide floor a little lower and dunes outside the play area (instanced: one draw call).
  const floor = new THREE.Mesh(keep(new THREE.CircleGeometry(30, low ? 24 : 48)), paint(new THREE.MeshLambertMaterial({ color: SAND_FAR })));
  floor.rotation.x = -Math.PI / 2; floor.position.y = -0.01; root.add(floor);
  const DUNES: [x: number, z: number, sx: number, sy: number, sz: number][] = [
    [-6.5, -6.2, 3.4, 0.9, 1.8], [-1.5, -6.8, 3.0, 0.7, 1.5], [3.8, -6.4, 3.6, 1.0, 1.9], [8.2, -5.2, 2.6, 0.8, 1.6],
    [-8.4, -2.0, 1.8, 0.6, 2.4], [8.6, -0.6, 1.6, 0.55, 2.2], [-8.0, 3.2, 1.6, 0.4, 1.8], [8.0, 3.6, 1.6, 0.4, 1.8],
  ];
  const dunes = many(keep(new THREE.SphereGeometry(1, low ? 10 : 16, low ? 5 : 8, 0, Math.PI * 2, 0, Math.PI / 2)), toon(0xe2c088), DUNES.length);
  DUNES.forEach(([x, z, sx, sy, sz], i) => { place.position.set(x, -0.02, z); place.scale.set(sx, sy, sz); place.updateMatrix(); dunes.setMatrixAt(i, place.matrix); });
  dunes.count = DUNES.length; root.add(dunes);

  // Camp stand-in: a small tent (a 4-sided cone) and a log beside it, where the art's tent and crates stand.
  const tent = new THREE.Mesh(keep(new THREE.ConeGeometry(0.34, 0.5, 4)), toon(0xd9734a)); tent.position.copy(at(TENT_AT, 0.25)); tent.rotation.y = Math.PI / 4; tent.name = 'tent'; root.add(tent);
  const log = new THREE.Mesh(keep(new THREE.CylinderGeometry(0.05, 0.05, 0.36, 6)), toon(0x8a5a33)); log.rotation.z = Math.PI / 2; log.position.copy(at([TENT_AT[0] + 22, TENT_AT[1] - 40], 0.05)); root.add(log);
  const standIns: THREE.Object3D[] = [sand, floor, dunes, tent, log];

  // Pong and Nana: holders on the sand, each with a soft contact shadow; the models go inside once loaded.
  const shadowGeo = flatGeo(new THREE.CircleGeometry(0.2, 16)); const shadowMat = paint(new THREE.MeshBasicMaterial({ color: 0x6b4a22, transparent: true, opacity: 0.22, depthWrite: false }));
  const holder = (name: string, spot: Point) => {
    const group = new THREE.Group(); group.name = name; group.position.copy(at(spot));
    const blob = new THREE.Mesh(shadowGeo, shadowMat); blob.position.y = 0.004; blob.name = `${name}-shadow`; group.add(blob);
    root.add(group); return group;
  };
  // Pong waits at camp facing the oasis (Owner 31 Oct 14:30); a Run walks him in.
  const pong = holder('pong', CAMP_AT); pong.rotation.y = headingY(90); const nana = holder('nana', NANA_AT); nana.rotation.y = NANA_YAW;
  const pongBody = new THREE.Group(); pongBody.name = 'pong-body'; pong.add(pongBody);

  // Footprints (instanced, one draw call), shown as far as Pong has walked.
  let prints = many(flatGeo(new THREE.CircleGeometry(0.03, 6).scale(1, 1.6, 1)), paint(new THREE.MeshBasicMaterial({ color: 0xb48650, transparent: true, opacity: 0.75, depthWrite: false })), MAX_PRINTS);
  prints.position.y = 0.003; prints.name = 'footprints'; root.add(prints);
  let printList: ReturnType<typeof footprints> = []; let printSpacing = FOOT_M, printSway = FOOT_SWAY, printScale = 1;

  // The oasis, hidden until Pong stops on the goal, then grown in round him (Owner 19:17 item 4): a grass disc (the radius)
  // under Pong and the pond on it (pondR), the palms behind it. (Named so it never shadows the art's own `oasis` mesh, README.md.)
  const oasis = new THREE.Group(); oasis.name = 'oasis-spot'; oasis.visible = false; root.add(oasis);
  const grassMat = toon(GRASS), waterMat = toon(WATER), shineMat = paint(new THREE.MeshBasicMaterial({ color: 0xbfeeff }));
  const pool = new THREE.Group(); pool.name = 'pool'; oasis.add(pool);
  const grass = new THREE.Mesh(flatGeo(new THREE.CircleGeometry(1, low ? 28 : 40)), grassMat); grass.position.y = 0.006; grass.name = 'grass';
  const pond = new THREE.Mesh(flatGeo(new THREE.CircleGeometry(1, low ? 24 : 32)), waterMat); pond.position.y = 0.01; pond.name = 'pond';
  const shine = new THREE.Mesh(flatGeo(new THREE.RingGeometry(0.23, 0.31, 20)), shineMat); shine.position.set(-0.46, 0.002, 0.32); shine.name = 'shine';
  pond.add(shine); pool.add(grass, pond);
  // Palms (desert3d.html: five trunk pieces leaning back, seven leaves): instanced, so all three are two draw calls.
  const trunkMat = toon(0xffffff), leafMat = toon(0xffffff);
  const trunks = many(keep(new THREE.CylinderGeometry(0.026, 0.032, 1, low ? 5 : 7)), trunkMat, PALMS.length * 5);
  const leaves = many(keep(new THREE.ConeGeometry(0.055, 0.42, 4)), leafMat, PALMS.length * 7);
  trunks.name = 'palm-trunks'; leaves.name = 'palm-leaves'; oasis.add(trunks, leaves);
  const palmScale = 0.8; // the mock's units to metres
  const trunkColour = new THREE.Color(0x8a5a2b), leafColours = [new THREE.Color(0x57a843), new THREE.Color(0x3f8f3a)];
  const palmMatrix = new THREE.Matrix4(), part = new THREE.Object3D();
  /** The stand-in palms behind the pond, on its `side` away from Pong, each grown `size(p)` (0..1). */
  const placePalms = (side: number, radius: number, size: (p: number) => number) => {
    const k = radius / (9 / CELL);
    PALMS.forEach(([across, back, height], p) => {
      // Height in the mock's units; the lean is the mock's (lx, lz), away from Pong and back.
      const h = height / palmScale, lx = side * [0.5, 0.2, 0.9][p]!, lz = -[0.85, 1, 0.4][p]!;
      place.position.set(side * across * k, 0, -back * k); place.rotation.set(0, 0, 0); place.scale.setScalar(palmScale * Math.max(1e-3, size(p))); place.updateMatrix(); palmMatrix.copy(place.matrix);
      for (let i = 0; i < 5; i++) {
        part.position.set(lx * i * i * 0.012, h / 10 + (i * h) / 5, lz * i * i * 0.012); part.rotation.set(0, 0, 0); part.scale.set(1, h / 5, 1); part.updateMatrix();
        trunks.setMatrixAt(p * 5 + i, part.matrix.premultiply(palmMatrix)); trunks.setColorAt(p * 5 + i, trunkColour);
      }
      for (let i = 0; i < 7; i++) {
        part.position.set(lx * 16 * 0.012, h, lz * 16 * 0.012); part.scale.set(1, 1, 0.35); part.rotation.set(0, (i / 7) * Math.PI * 2, 0);
        part.rotateZ(1.95); part.translateY(0.18); part.updateMatrix();
        leaves.setMatrixAt(p * 7 + i, part.matrix.premultiply(palmMatrix)); leaves.setColorAt(p * 7 + i, leafColours[i % 2]!);
      }
    });
    trunks.count = PALMS.length * 5; leaves.count = PALMS.length * 7;
    trunks.instanceMatrix.needsUpdate = leaves.instanceMatrix.needsUpdate = true;
    if (trunks.instanceColor) trunks.instanceColor.needsUpdate = true; if (leaves.instanceColor) leaves.instanceColor.needsUpdate = true;
  };
  // A pass: a ring of sparkles over the water (instanced, one draw call).
  const SPARKS = 8;
  const sparks = many(keep(new THREE.OctahedronGeometry(0.048)), paint(new THREE.MeshBasicMaterial({ color: 0xfff7b0, transparent: true })), SPARKS); sparks.name = 'sparkles'; oasis.add(sparks);

  // Q7 G4: a trail's other places (TrailArrival), plain shapes beside Pong at the trail's end, grown in as the oasis would be.
  const landmark = new THREE.Group(); landmark.name = 'trail-place'; landmark.visible = false; root.add(landmark);
  const mesh = (geometry: THREE.BufferGeometry, material: THREE.Material, name: string, x: number, y: number, z = 0) => {
    const made = new THREE.Mesh(keep(geometry), material); made.position.set(x, y, z); made.name = name; return made;
  };
  // Camp: a lantern post, its lamp dark until Pong arrives, then lit warm with a glow on the sand under it.
  const lantern = new THREE.Group(); lantern.name = 'lantern'; landmark.add(lantern);
  const wood = toon(0x5a3e1e), iron = toon(0x3d2a14);
  const lampMat = paint(new THREE.MeshBasicMaterial({ color: LAMP_DARK }));
  const glowMat = paint(new THREE.MeshBasicMaterial({ color: LAMP_LIT, transparent: true, opacity: 0, depthWrite: false }));
  const glow = new THREE.Mesh(flatGeo(new THREE.CircleGeometry(0.34, 24)), glowMat); glow.position.set(0.13, 0.004, 0); glow.name = 'lantern-glow'; glow.renderOrder = 10;
  lantern.add(
    mesh(new THREE.CylinderGeometry(0.022, 0.028, 0.72, 6), wood, 'lantern-post', 0, 0.36),
    mesh(new THREE.BoxGeometry(0.17, 0.022, 0.022), wood, 'lantern-arm', 0.075, 0.71),
    mesh(new THREE.CylinderGeometry(0.048, 0.048, 0.09, 8), lampMat, 'lantern-lamp', 0.13, 0.6),
    mesh(new THREE.ConeGeometry(0.07, 0.06, 6), iron, 'lantern-cap', 0.13, 0.675),
    mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.018, 6), iron, 'lantern-base', 0.13, 0.55),
    glow,
  );
  // The supply tent: a teal canvas tent (the camp's own tent is orange) and two crates of supplies beside it.
  const supplies = new THREE.Group(); supplies.name = 'supply-tent'; landmark.add(supplies);
  const canvasTent = mesh(new THREE.ConeGeometry(0.4, 0.58, 4), toon(0x3f7f86), 'supply-canvas', 0, 0.29); canvasTent.rotation.y = Math.PI / 4;
  const crateMat = toon(0xa8743f);
  const crates = new THREE.Group(); crates.name = 'supply-crates'; crates.position.set(0.36, 0, 0.2);
  const lower = mesh(new THREE.BoxGeometry(0.17, 0.15, 0.17), crateMat, 'crate', 0, 0.075); lower.rotation.y = 0.3;
  const upper = mesh(new THREE.BoxGeometry(0.13, 0.12, 0.13), crateMat, 'crate', 0.02, 0.21); upper.rotation.y = -0.2;
  crates.add(lower, upper); supplies.add(canvasTent, mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.16, 5), wood, 'supply-pole', 0, 0.62), crates);
  // G6, Nana's workshop: a workbench with her red toolbox, and a brass gear standing on it that turns a quarter as it grows in.
  const workshop = new THREE.Group(); workshop.name = 'workshop'; landmark.add(workshop);
  const benchLeg = (x: number, z: number) => mesh(new THREE.BoxGeometry(0.03, 0.3, 0.03), wood, 'bench-leg', x, 0.15, z);
  // The gear is built flat and stood up on its edge by its pivot, so it turns about its own axle (gear.rotation.y).
  const gear = new THREE.Group(); gear.name = 'workshop-gear';
  const gearStand = new THREE.Group(); gearStand.position.set(-0.1, 0.45, 0); gearStand.rotation.x = Math.PI / 2; gearStand.add(gear);
  const brass = toon(0xb08a3e);
  gear.add(mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.03, 14), brass, 'gear-wheel', 0, 0));
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2, tooth = mesh(new THREE.BoxGeometry(0.035, 0.03, 0.035), brass, 'gear-tooth', Math.cos(a) * 0.088, 0, Math.sin(a) * 0.088);
    tooth.rotation.y = -a; gear.add(tooth);
  }
  workshop.add(
    mesh(new THREE.BoxGeometry(0.48, 0.04, 0.24), wood, 'bench-top', 0, 0.32),
    benchLeg(-0.21, -0.09), benchLeg(0.21, -0.09), benchLeg(-0.21, 0.09), benchLeg(0.21, 0.09),
    mesh(new THREE.BoxGeometry(0.14, 0.08, 0.09), toon(0xb5452f), 'toolbox', 0.12, 0.38),
    mesh(new THREE.BoxGeometry(0.07, 0.015, 0.015), iron, 'toolbox-handle', 0.12, 0.43),
    gearStand,
  );
  // G6, the sand-boat yard: a wooden sand boat on its runners, its mast up and its cream sail rising as it grows in.
  const yard = new THREE.Group(); yard.name = 'boat-yard'; landmark.add(yard);
  // The hull: half a cylinder lying along x, its round side down and open on top (both faces drawn, so its inside shows).
  const hullMat = toon(0x8a5a2b); hullMat.side = THREE.DoubleSide;
  const hull = mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.78, 10, 1, false, 0, Math.PI), hullMat, 'boat-hull', 0, 0.2);
  hull.rotation.z = -Math.PI / 2;
  // The sail: a triangle off the mast, away from Pong; it rises from the boom (scale.y) as the yard grows in.
  const sailMat = toon(0xf1e4c4); sailMat.side = THREE.DoubleSide;
  const sailShape = new THREE.Shape([new THREE.Vector2(0, 0), new THREE.Vector2(0.34, 0), new THREE.Vector2(0, 0.56)]);
  const sail = mesh(new THREE.ShapeGeometry(sailShape), sailMat, 'boat-sail', 0.02, 0.28);
  yard.add(
    hull,
    mesh(new THREE.BoxGeometry(0.86, 0.025, 0.025), iron, 'boat-runner', 0, 0.035, 0.09),
    mesh(new THREE.BoxGeometry(0.86, 0.025, 0.025), iron, 'boat-runner', 0, 0.035, -0.09),
    mesh(new THREE.CylinderGeometry(0.014, 0.018, 0.68, 6), wood, 'boat-mast', 0, 0.54),
    sail,
  );
  /** The trail's place now (set() reads it from the trail; the oasis outside trail mode). */
  let arrival: TrailArrival = 'oasis';

  // A wrong stop: a red cross on the sand just in front of Pong (drawCross). The sand ruler: a dark line along the track
  // with a tick every RULER_TICK steps. Both are transparent (three draws every opaque mesh before every transparent one)
  // at renderOrder 10, so they draw after the storm's dust (transparent, renderOrder 0 and 1, never writing depth) and read
  // through it.
  const unit = flatGeo(new THREE.PlaneGeometry(1, 1));
  const cross = many(unit, paint(new THREE.MeshBasicMaterial({ color: CROSS, transparent: true, depthWrite: false })), 2); cross.name = 'cross'; cross.visible = false; cross.renderOrder = 10; root.add(cross);
  const rulerMat = paint(new THREE.MeshBasicMaterial({ color: RULER_INK, transparent: true, opacity: 0.92, depthWrite: false }));
  const ruler = many(unit, rulerMat, (2 * (HALF_W + HALF_H)) / RULER_TICK + 8); ruler.name = 'ruler'; ruler.renderOrder = 10; root.add(ruler);
  /** A flat strip on the sand from (ax, az) to (bx, bz), `width` m wide, `y` m up. */
  const strip = (mesh: THREE.InstancedMesh, ax: number, az: number, bx: number, bz: number, width: number, y: number) => {
    const length = Math.hypot(bx - ax, bz - az); if (length < 1e-6 || mesh.count >= mesh.instanceMatrix.count) return;
    place.position.set((ax + bx) / 2, y, (az + bz) / 2); place.rotation.set(0, Math.atan2(-(bz - az), bx - ax), 0); place.scale.set(length, 1, width); place.updateMatrix();
    mesh.setMatrixAt(mesh.count++, place.matrix);
  };
  // Q5 (sc1-l2, world 'dock'): the sand compass. The ring and its four ticks (one draw call for the ticks) lie flat under
  // Pong and go where he goes (putPong), never turning; the needle is Pong's own child on the sand, so it turns with him. All
  // are transparent at renderOrder 10, as the ruler, so they read through the storm's dust. Built at a radius of 1, then
  // scaled to the ring's radius (sizeCompass).
  const compass = new THREE.Group(); compass.name = 'compass'; compass.visible = false; root.add(compass);
  const compassInk = paint(new THREE.MeshBasicMaterial({ color: RULER_INK, transparent: true, opacity: 0.85, depthWrite: false }));
  const compassRing = new THREE.Mesh(flatGeo(new THREE.RingGeometry(0.9, 1, low ? 32 : 48)), compassInk);
  compassRing.position.y = 0.024; compassRing.name = 'compass-ring'; compassRing.renderOrder = 10;
  const compassTicks = many(unit, compassInk, COMPASS_DIRECTIONS.length); compassTicks.name = 'compass-ticks'; compassTicks.renderOrder = 10;
  COMPASS_DIRECTIONS.forEach((value, i) => {
    const way = compassWay(value), mid = (1 + COMPASS_TICK) / 2;
    place.position.set(way.x * mid, 0.024, way.z * mid); place.rotation.set(0, Math.atan2(-way.z, way.x), 0); place.scale.set(COMPASS_TICK - 0.95, 1, 0.08); place.updateMatrix();
    compassTicks.setMatrixAt(i, place.matrix);
  });
  compassTicks.count = COMPASS_DIRECTIONS.length; compassTicks.instanceMatrix.needsUpdate = true;
  compass.add(compassRing, compassTicks);
  // The needle: an arrow on the sand from just past Pong's body to inside the ring, along his own +Z (where he faces). Drawn
  // in the shape's x-y plane with its tip at -y, which flatGeo turns to +z.
  const needleShape = new THREE.Shape([new THREE.Vector2(-0.16, -0.5), new THREE.Vector2(0, -0.86), new THREE.Vector2(0.16, -0.5), new THREE.Vector2(0, -0.58)]);
  const needle = new THREE.Mesh(flatGeo(new THREE.ShapeGeometry(needleShape)), paint(new THREE.MeshBasicMaterial({ color: NEEDLE, transparent: true, opacity: 0.95, depthWrite: false, side: THREE.DoubleSide })));
  needle.position.y = 0.026; needle.name = 'compass-needle'; needle.renderOrder = 10; needle.visible = false; pong.add(needle);
  /** The compass shows (world 'dock', outside trail mode); its ring's radius (m). */
  let compassOn = false, compassR = COMPASS_MIN;
  const sizeCompass = () => { compassR = Math.max(COMPASS_MIN, reach + COMPASS_PAD); compass.scale.setScalar(compassR); needle.scale.setScalar(compassR); };
  const showCompass = () => { compass.visible = needle.visible = compassOn; };
  let marks: { axis: 'x' | 'y'; value: number; x: number; z: number }[] = []; let rulerKey = '';
  /** The ruler for the step (rulerOf): the x line RULER_Y south of the track, and a goal off the x axis's short y line. */
  const drawRuler = (goal: Point, wrong: readonly Point[], stop?: Point) => {
    const line = rulerOf(goal, wrong, stop); const key = JSON.stringify(line);
    if (key === rulerKey) return;
    rulerKey = key; ruler.count = 0; marks = [];
    const z = toM(0, RULER_Y).z, tick = (value: number, numbered: boolean) => (numbered ? 0.17 : value % 50 ? 0.07 : 0.11);
    strip(ruler, line.x.from / CELL, z, line.x.to / CELL, z, 0.018, 0.02);
    for (let value = line.x.from; value <= line.x.to; value += RULER_TICK) {
      const numbered = line.x.numbers.includes(value), size = tick(value, numbered);
      strip(ruler, value / CELL, z - size / 2, value / CELL, z + size / 2, numbered ? 0.016 : 0.011, 0.02);
    }
    for (const value of line.x.numbers) marks.push({ axis: 'x', value, x: value / CELL, z });
    if (line.y) {
      const x = line.y.at / CELL;
      strip(ruler, x, toM(0, line.y.from).z, x, toM(0, line.y.to).z, 0.018, 0.02);
      for (let value = line.y.from; value <= line.y.to; value += RULER_TICK) {
        const numbered = line.y.numbers.includes(value), size = tick(value, numbered), m = toM(0, value).z;
        strip(ruler, x - size / 2, m, x + size / 2, m, numbered ? 0.016 : 0.011, 0.02);
      }
      for (const value of line.y.numbers) marks.push({ axis: 'y', value, x, z: toM(0, value).z });
    }
    ruler.instanceMatrix.needsUpdate = true;
  };
  // Q7 G1: the trail's leg ends, flat dots on the sand over the storm's dust (renderOrder 10, as the ruler): a filled dot
  // per walked or ahead leg (its colour per instance) and a ring per shown leg, so a shown leg never reads by colour alone.
  const dots = many(flatGeo(new THREE.CircleGeometry(1, 20)), paint(new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.95, depthWrite: false })), 64);
  dots.name = 'trail-dots'; dots.renderOrder = 10; root.add(dots);
  const rings = many(flatGeo(new THREE.RingGeometry(0.62, 1, 24)), paint(new THREE.MeshBasicMaterial({ color: 0xfff6e0, transparent: true, opacity: 0.95, depthWrite: false })), 64);
  rings.name = 'trail-rings'; rings.renderOrder = 10; root.add(rings);
  // Q5 (sc1-l3, world 'path'): glowing path stones where each move ended. The golden sand halo, the stone pebble and
  // its rim, all flat on the sand over the dust (renderOrder 10, as the ruler).
  const stoneHaloMat = paint(new THREE.MeshBasicMaterial({ color: 0xffe89c, transparent: true, opacity: 0.65, depthWrite: false, side: THREE.DoubleSide }));
  const stoneHalos = many(flatGeo(new THREE.RingGeometry(0.12, 0.44, low ? 16 : 24)), stoneHaloMat, STONE_MAX);
  stoneHalos.name = 'stone-halos'; stoneHalos.renderOrder = 10; root.add(stoneHalos);
  const stonePebbleMat = paint(new THREE.MeshBasicMaterial({ color: 0xfff1b8, transparent: true, opacity: 0.95, depthWrite: false }));
  const stonePebbles = many(flatGeo(new THREE.CircleGeometry(0.18, low ? 14 : 20)), stonePebbleMat, STONE_MAX);
  stonePebbles.name = 'stone-pebbles'; stonePebbles.renderOrder = 10; root.add(stonePebbles);
  const stoneRimMat = paint(new THREE.MeshBasicMaterial({ color: 0xa8741f, transparent: true, opacity: 0.95, depthWrite: false }));
  const stoneRims = many(flatGeo(new THREE.RingGeometry(0.16, 0.19, low ? 14 : 20)), stoneRimMat, STONE_MAX);
  stoneRims.name = 'stone-rims'; stoneRims.renderOrder = 10; root.add(stoneRims);
  let stoneMarks: { index: number; x: number; z: number }[] = [];
  const drawStones = (walks: Walks) => {
    if (world !== 'path' || trailOn) {
      stoneHalos.count = stonePebbles.count = stoneRims.count = 0; stoneMarks = [];
      stoneHalos.instanceMatrix.needsUpdate = stonePebbles.instanceMatrix.needsUpdate = stoneRims.instanceMatrix.needsUpdate = true;
      return;
    }
    const stones = glowStones(walks);
    stoneHalos.count = stonePebbles.count = stoneRims.count = 0; stoneMarks = [];
    stones.forEach((stone, i) => {
      const m = toM(stone[0], stone[1]);
      place.position.set(m.x, 0.022, m.z); place.rotation.set(0, 0, 0); place.scale.set(1, 1, 1); place.updateMatrix();
      stoneHalos.setMatrixAt(i, place.matrix);
      place.position.set(m.x, 0.024, m.z); place.updateMatrix();
      stonePebbles.setMatrixAt(i, place.matrix);
      place.position.set(m.x, 0.0245, m.z); place.updateMatrix();
      stoneRims.setMatrixAt(i, place.matrix);
      stoneMarks.push({ index: i + 1, x: m.x === 0 ? 0 : m.x, z: m.z === 0 ? 0 : m.z });
    });
    stoneHalos.count = stonePebbles.count = stoneRims.count = stones.length;
    stoneHalos.instanceMatrix.needsUpdate = stonePebbles.instanceMatrix.needsUpdate = stoneRims.instanceMatrix.needsUpdate = true;
  };
  // G1b (Relief 02:03 item 4): an ahead dot is a small brown dot, 3:1 or more on the sand, not a pale one; size tells it apart.
  const WALKED_DOT = new THREE.Color(0x7a4a22), AHEAD_DOT = new THREE.Color(0x8a5a2b);
  let trailKey = '';
  /** The dots for the trail now (none outside trail mode). */
  const drawTrail = (trail: DesertState['trail']) => {
    const key = trail ? JSON.stringify([trail.dots, trail.legs]) : '';
    if (key === trailKey) return;
    trailKey = key; dots.count = 0; rings.count = 0;
    trail?.legs.forEach((leg, i) => {
      const spot = trail.dots[i + 1]; if (!spot || dots.count >= dots.instanceMatrix.count) return;
      const m = toM(spot[0], spot[1]), size = leg === 'ahead' ? 0.035 : 0.07;
      place.position.set(m.x, 0.022, m.z); place.rotation.set(0, 0, 0); place.scale.setScalar(size); place.updateMatrix();
      if (leg === 'shown') rings.setMatrixAt(rings.count++, place.matrix);
      else { dots.setColorAt(dots.count, leg === 'walked' ? WALKED_DOT : AHEAD_DOT); dots.setMatrixAt(dots.count++, place.matrix); }
    });
    dots.instanceMatrix.needsUpdate = rings.instanceMatrix.needsUpdate = true;
    if (dots.instanceColor) dots.instanceColor.needsUpdate = true;
  };
  /** Trail mode is on (set by set()): no ruler, no cross, no grid. */
  let trailOn = false;
  /** This frame's reveal is cut (reduced motion, or a trail shown at once). */
  let quick = reduced;
  // The sandstorm over the far side of the track (GPT's sandstorm.ts), thinned round Pong.
  const storm = createSandstorm({ tier, reduced }); storm.group.visible = false; root.add(storm.group);
  let stormKey = '';

  let reach = 0.2;
  let body: Footprint = { minX: -reach, maxX: reach, minZ: -reach, maxZ: reach };

  // Owner 31 Oct 14:30 (oasis far off, walk toward it): every route starts at camp, where Pong waits until a Run.
  const walker = createWalker(CAMP_AT, 90);
  let before: Walks = [[CAMP_AT]];
  let totalWalk = 0; let left = 0; // metres of walking in the target route, and still to go
  let state: OasisState = 'hidden'; let goal: Point | null = null; let end: Point = [0, 0];
  /** The found pond's radius and the oasis's (its grass), m, and which side of Pong it lies on (+1 east). */
  let pondR = POND_M, radius = POND_M + 0.2 + RIM_M + GRASS_M, side = 1;
  /** The red cross is in front of Pong; the storm has been told to blow away. */
  let miss = false, blown = false;
  /** The frame shown before was a run still playing (not its last frame): only then does its last frame hurry Pong on. */
  let playing = false;
  /** The storm is still blowing off the found goal (BLOW_S): Pong's show is not over until it has gone. */
  const blowing = () => state === 'found' && blown && !storm.cleared;
  /**
   * Seconds since Pong arrived on the found goal (Infinity unless found): the storm blows away from him in BLOW_S, the
   * oasis grows in from GROW_FROM (the water, then the grass, then each palm, GROW_PART each with a little overshoot), all
   * in by GROWN_S. Reduced motion cuts straight to GROWN_S.
   */
  let reveal = Infinity;
  /** A pass on the found oasis (never under reduced motion): the cheer and the sparkles, once it has grown in. */
  let party = false;
  /** Seconds into the cheer (Infinity unless a pass; it waits at 0 until the oasis has grown in). */
  let cheer = Infinity;
  const SPARK_S = 0.6;
  const pop = (u: number) => { const v = Math.min(1, Math.max(0, u)) - 1; return 1 + 2.7 * v ** 3 + 1.7 * v ** 2; };
  /** How far a part `delay` s behind the water has grown in (0..1, a little over on the way). */
  const grownBy = (delay: number) => (reveal === Infinity ? 0 : pop((Math.min(reveal, GROWN_S) - GROW_FROM - delay) / GROW_PART));
  /**
   * Owner 14 Nov: the trail's place shown before Pong arrives (0..1, trailShare), growing from glimpseFrom to glimpseTo, and
   * seconds into the peek that grows it (Infinity when none plays).
   */
  let glimpsed = 0, glimpseFrom = 0, glimpseTo = 0, peek = Infinity;
  const PEEK_IN = PEEK_WAIT + FOLLOW_S, PEEK_BACK = PEEK_IN + GLIMPSE_S + PEEK_HOLD;
  /** How far a part that the glimpse grows over [from, to] has grown (0 outside trail mode). */
  const glimpseOf = (from: number, to: number) => (trailOn ? seenBy(glimpsed, from, to) : 0);
  // The glimpse's order: the palms one by one first, then the grass, then (a trail's own place) the landmark, its crates
  // and the boat's sail. Never the water or the lamp's light: those are the arrival's.
  const GLIMPSE_GRASS = [0.3, 1] as const;
  const palmGrown = (p: number) => Math.max(grownBy(0.2 + 0.1 * p), glimpseOf(0.2 * p, 0.35 + 0.2 * p));

  /**
   * GPT's oasis once dressed (README.md): one skinned mesh whose joints are the water, the grass, the stake (with its pennant
   * and target ring) and the three palms on the far side (-Z), each scaled about its pivot. The water and grass joints grow to
   * the found pond and grass, the palms move out with the grass (mirrored when the pond lies west of Pong), and the stake
   * joint stays at 0: there is no target stake any more (the storm hides the goal; Nana gives its x).
   */
  let art: { water: THREE.Object3D; grass: THREE.Object3D; palms: THREE.Object3D[]; rest: THREE.Vector3[]; stake: THREE.Object3D } | null = null;
  let dressed = false;
  const sizeArt = () => {
    if (!art) return;
    const water = pondR / OASIS_ART.water, ground = radius / OASIS_ART.ground;
    const grow = (joint: THREE.Object3D, k: number, by: number) => { const g = Math.max(1e-3, by); joint.scale.set(k * g, Math.min(k, 2) * g, k * g); };
    grow(art.water, water, grownBy(0)); grow(art.grass, ground, Math.max(grownBy(0.1), glimpseOf(...GLIMPSE_GRASS)));
    art.palms.forEach((palm, i) => {
      const rest = art!.rest[i]!;
      palm.position.set((side < 0 ? -rest.x : rest.x) * ground, rest.y, rest.z * ground);
      palm.scale.setScalar(Math.max(1e-3, palmGrown(i)));
    });
    art.stake.scale.setScalar(0);
  };
  /** Pong where the walker has him, his body lifted by a hop and moved by the cheer (cheerPose: still outside it). */
  const putPong = () => {
    const now = walker.pose(), m = toM(now.x, now.y), c = cheerPose(cheer);
    pong.position.set(m.x, 0, m.z); pongBody.position.y = now.lift + c.lift; pongBody.rotation.y = c.spin;
    compass.position.set(m.x, 0, m.z);
    const y = 1 - c.squash, xz = 1 / Math.sqrt(y); pongBody.scale.set(xz, y, xz);
    storm.keepClear(m.x, m.z, CLEAR_R);
    return now;
  };

  const showPrints = (force = false) => {
    const done = totalWalk - left; let n = 0;
    for (const print of printList) {
      if (print.along > done + 1e-6) break;
      place.position.set(print.x, 0, print.z); place.rotation.set(0, print.yaw, 0); place.scale.setScalar(printScale); place.updateMatrix(); prints.setMatrixAt(n++, place.matrix);
    }
    if (force || n !== prints.count) { prints.count = n; prints.instanceMatrix.needsUpdate = true; }
  };
  /** The found oasis now: grown in as far as `reveal` has got, and on a pass the sparkles rising once it is all in. */
  const showFound = () => {
    const found = state === 'found' && reveal !== Infinity && reveal > GROW_FROM, own = trailOn && arrival !== 'oasis';
    // Owner 14 Nov: on a trail the place also shows as far as the glimpse has grown it, before Pong arrives.
    const shown = found || (trailOn && !!goal && glimpsed > 0);
    oasis.visible = shown && !own;
    // Q7 G4: a trail's own place grows in instead (the oasis's timing), the lantern's lamp lighting once it stands.
    landmark.visible = shown && own;
    lantern.visible = arrival === 'camp'; supplies.visible = arrival === 'tent';
    workshop.visible = arrival === 'nana'; yard.visible = arrival === 'yard';
    landmark.scale.setScalar(Math.max(1e-3, grownBy(0), glimpseOf(0, 0.8)));
    const stocked = Math.max(grownBy(0.2), glimpseOf(0.4, 1));
    crates.scale.setScalar(Math.max(1e-3, stocked));
    // G6: the workshop's gear turns a quarter as it grows in; the boat's sail rises.
    gear.rotation.y = (Math.PI / 2) * Math.min(1, Math.max(0, stocked));
    sail.scale.y = Math.max(1e-3, grownBy(0.3), glimpseOf(0.5, 1));
    const lit = Math.min(1, Math.max(0, grownBy(0.3)));
    lampMat.color.setHex(LAMP_DARK).lerp(new THREE.Color(LAMP_LIT), lit); glowMat.opacity = 0.32 * lit;
    const water = Math.max(1e-3, grownBy(0)) * (pondR / radius), green = Math.max(1e-3, grownBy(0.1), glimpseOf(...GLIMPSE_GRASS));
    pool.scale.set(radius, 1, radius); pond.scale.set(water, 1, water); grass.scale.set(green, 1, green);
    placePalms(side, radius, palmGrown);
    sizeArt();
    const sparkle = party && reveal >= GROWN_S ? Math.min(1, cheer / SPARK_S) : -1;
    sparks.count = sparkle < 0 ? 0 : SPARKS;
    for (let i = 0; i < sparks.count; i++) {
      const a = (i / SPARKS) * Math.PI * 2, rise = ease(sparkle);
      place.position.set(Math.cos(a) * pondR * 0.8, (0.56 + (i % 3) * 0.12) * rise, Math.sin(a) * pondR * 0.8); place.rotation.set(0, a, 0); place.scale.setScalar(Math.max(1e-3, rise)); place.updateMatrix();
      sparks.setMatrixAt(i, place.matrix);
    }
    sparks.instanceMatrix.needsUpdate = true;
  };
  let step = '';
  /** Q5: the lesson's world (DesertState.world). */
  let world: World | undefined;
  /** The scene for the goal and state now: the storm's cover and the ruler for the step, the oasis's spot, the cross. */
  const shape = () => {
    storm.group.visible = !!goal;
    if (!goal) { oasis.visible = false; ruler.count = 0; marks = []; rulerKey = ''; return; }
    // Q5: WRONG_ENDS are l1's wrong stops, keyed by step; sc1-l2 has a fix and a write step too, so they stay with the
    // lantern lesson (or no world given), as GPT's 2D desert does.
    const wrong = (!world || world === 'lantern' ? WRONG_ENDS[step] : undefined) ?? [];
    const box = stormOf(goal, wrong), key = `${box.minX},${box.maxX},${box.minY},${box.maxY}`;
    if (key !== stormKey) { stormKey = key; storm.cover(box.minX / CELL, box.maxX / CELL, -box.maxY / CELL, -box.minY / CELL); blown = false; }
    if (trailOn) { ruler.count = 0; marks = []; rulerKey = ''; }
    else drawRuler(goal, wrong, state === 'wrong' ? end : undefined);
    // The found oasis: its middle past Pong's reach, a little toward the far side, east of him (west near the map's east edge).
    pondR = Math.max(POND_M, 0.8 * Math.max(body.maxX - body.minX, body.maxZ - body.minZ));
    const d = pondR + reach + RIM_M, g = toM(goal[0], goal[1]); radius = d + GRASS_M;
    side = g.x + d + radius > W / 2 - 0.2 ? -1 : 1;
    oasis.position.set(g.x + side * d * Math.cos(BEARING), 0, g.z - d * Math.sin(BEARING));
    // Q7 G4: a trail's own place stands beside Pong on the oasis's side, a little behind him, clear of his reach.
    // The lamp hangs toward Pong; the crates stand on the tent's far side from him.
    if (arrival !== 'oasis') landmark.position.set(g.x + side * (reach + LANDMARK_GAP[arrival]), 0, g.z - 0.18);
    lantern.rotation.y = side > 0 ? Math.PI : 0; crates.position.x = 0.36 * side;
    // G6: the toolbox and the sail stand on the far side from Pong, the gear toward him.
    workshop.rotation.y = yard.rotation.y = side > 0 ? 0 : Math.PI;
    drawCross();
    showFound();
    framePlace();
  };
  /** G6 r2 (M1): the place's full-size box corners for the camera (placeFrame); kept as is when nothing moved. */
  let placeCorners: THREE.Vector3[] = [], placeKey = '';
  const placeBox = new THREE.Box3();
  const framePlace = () => {
    const corners: THREE.Vector3[] = [];
    if (trailOn && goal && arrival === 'oasis') {
      // The found oasis: its grass disc on the sand, and its palms' tops (about PALM_TOP m) on the far side.
      const { x, z } = oasis.position;
      for (const dx of [-radius, radius]) {
        for (const dz of [-radius, radius]) corners.push(new THREE.Vector3(x + dx, 0, z + dz));
        corners.push(new THREE.Vector3(x + dx, PALM_TOP, z - radius));
      }
    } else if (trailOn && goal && arrival !== 'oasis') {
      // Measured with its growing parts at full size (the landmark, the crates, the sail), then put back as they were.
      const part = { camp: lantern, tent: supplies, nana: workshop, yard }[arrival];
      const was = { landmark: landmark.scale.x, crates: crates.scale.x, sail: sail.scale.y };
      landmark.scale.setScalar(1); crates.scale.setScalar(1); sail.scale.y = 1;
      root.updateMatrixWorld(true); placeBox.setFromObject(part);
      landmark.scale.setScalar(was.landmark); crates.scale.setScalar(was.crates); sail.scale.y = was.sail;
      root.updateMatrixWorld(true);
      const toRoot = root.matrixWorld.clone().invert();
      for (const x of [placeBox.min.x, placeBox.max.x]) for (const y of [placeBox.min.y, placeBox.max.y]) for (const z of [placeBox.min.z, placeBox.max.z]) {
        corners.push(new THREE.Vector3(x, y, z).applyMatrix4(toRoot));
      }
    }
    const key = corners.map(c => `${c.x.toFixed(3)},${c.y.toFixed(3)},${c.z.toFixed(3)}`).join(';');
    if (key !== placeKey) { placeKey = key; placeCorners = corners; }
  };
  /** The cross for the stop (shown by follow() once Pong stands there): in front of him, clear of his reach. */
  let crossLength = CROSS_M;
  const crossHalf = () => (crossLength * (1 + CROSS_THICK) * Math.SQRT1_2) / 2;
  let crossCorners: { x: number; z: number }[] = [];
  const drawCross = () => {
    cross.count = 0; crossCorners = []; const p = toM(end[0], end[1]), z = p.z + reach + CROSS_GAP + crossHalf();
    const along = crossLength / 2, across = (crossLength * CROSS_THICK) / 2;
    for (const turn of [Math.PI / 4, -Math.PI / 4]) {
      place.position.set(p.x, 0.021, z); place.rotation.set(0, turn, 0); place.scale.set(crossLength, 1, crossLength * CROSS_THICK); place.updateMatrix(); cross.setMatrixAt(cross.count++, place.matrix);
      // The bar's corners turned about Y as three.js turns it.
      for (const [u, w] of [[along, across], [along, -across], [-along, across], [-along, -across]] as const) {
        crossCorners.push({ x: p.x + u * Math.cos(turn) + w * Math.sin(turn), z: z - u * Math.sin(turn) + w * Math.cos(turn) });
      }
    }
    cross.instanceMatrix.needsUpdate = true;
  };
  /** The cross shows once Pong stands on the wrong stop (never while he waits at camp: a wrong Check with no Run on screen). */
  const follow = () => {
    const now = walker.pose();
    miss = !trailOn && state === 'wrong' && !walker.busy && now.x === end[0] && now.y === end[1];
    cross.visible = miss;
  };
  /** Pong has arrived on the found goal: the storm blows away from the goal (cut under reduced motion), the oasis grows in. */
  const arrive = () => {
    if (state !== 'found' || walker.busy || blown || !goal) return;
    blown = true; const g = toM(goal[0], goal[1]);
    storm.clearFrom(g.x, g.z, quick ? 0 : BLOW_S);
    if (quick) reveal = GROWN_S;
    showFound();
  };

  return {
    root, pong, pongBody, nana, oasis, landmark, toon, storm,
    get placeFrame() { return placeCorners; },
    get state() { return state; },
    get radius() { return radius; },
    get grown() { return grownBy(0.4); },
    get glimpsed() { return glimpsed; },
    get peeking() { return peek >= PEEK_WAIT && peek < PEEK_BACK; },
    get prints() { return prints.count; },
    get settled() { return !walker.busy; },
    // The pass's show on the found oasis, from Pong's arrival: the storm blowing off, the oasis growing in, his cheer.
    get cheering() { return !walker.busy && party && (reveal < GROWN_S || cheer < CHEER_S); },
    get miss() { return miss; },
    get crossNear() { return reach + CROSS_GAP + 2 * crossHalf(); },
    get crossCorners() { return miss ? crossCorners : []; },
    setCross(length) {
      const next = Math.max(CROSS_M, length);
      if (!Number.isFinite(next) || Math.abs(next - crossLength) <= 0.05 * crossLength) return false;
      crossLength = next; drawCross();
      return cross.visible;
    },
    get marks() { return marks; },
    get compassMarks() {
      if (!compassOn) return [];
      const facing = wrapDirection(walker.pose().facing);
      return COMPASS_DIRECTIONS.map(value => {
        const way = compassWay(value);
        return { value, x: compass.position.x + way.x * compassR * COMPASS_TICK, z: compass.position.z + way.z * compassR * COMPASS_TICK, on: Math.abs(facing - value) < 0.5 };
      });
    },
    get compass() { return { on: compassOn, radius: compassR, heading: pong.rotation.y }; },
    get stoneMarks() { return stoneMarks; },
    set(next) {
      // Owner 31 Oct 14:30 (oasis far off, walk toward it): the route is camp, then the run's walks (sprite.ts: each run
      // starts at 0, 0); with no run on screen Pong waits at camp facing the far side. The caption and checks keep the
      // sprite's own x and y (Stage3D.tsx); the chip shows where Pong stands (the ruler's numbers, camp at -200).
      const run = next.walks.length > 0 && next.walks[0]!.length > 0;
      const route: Walks = run ? [[CAMP_AT, ...next.walks[0]!], ...next.walks.slice(1)] : [[CAMP_AT]];
      end = [next.sprite.x, next.sprite.y];
      const stand: Point = run ? end : CAMP_AT, face = run ? next.sprite.direction : 90;
      let prior = before, legs = pathBetween(prior, route);
      // A run's first frame (Pong at its start) that does not carry on from the frame shown walks in from camp again, not a
      // jump to the start: a new Run checked straight from a finished one, a saved run, Back to the first frame.
      if (!legs && run && next.walks.length === 1 && next.walks[0]!.length === 1) { prior = [[CAMP_AT]]; walker.place(CAMP_AT, 90); legs = pathBetween(prior, route); }
      // The walk in (the leg from camp itself) is timed, WALK_IN_S at most, outside the lag rule; the program's legs queue
      // behind it. The fix step (go to x:100 y:0, change x by -30; the answer -50) walks in to 0, 0, jumps its go to high to
      // 100, 0 (hopOf, scratch3d.ts) and walks its last leg back: the program is the child's, unchanged; only how Pong
      // travels it is staged.
      const first = legs?.[0];
      if (legs && first && first.from === CAMP_AT && !first.hop) {
        const metres = Math.hypot(first.to[0] - first.from[0], first.to[1] - first.from[1]) / CELL;
        legs = [{ ...first, seconds: Math.min(WALK_IN_S, metres / walker.pace) }, ...legs.slice(1)];
      }
      // Relief 22:14 H2/H3: once the replay is on its last frame (ended), the walk in from camp hurries with the rest. Relief
      // r3b (c): only when a frame of the run before it was still playing; a last frame shown on its own (a passed step
      // opened again, a saved run) walks in from camp at Pong's own pace.
      // Q7 G1 trail mode: a leg walks at Pong's own pace (never hurried), and with nothing to play (instant, reduced motion)
      // he stands where the trail says.
      trailOn = !!next.trail; quick = reduced || !!next.trail?.instant;
      arrival = next.trail?.place ?? 'oasis';
      if (gridMesh) gridMesh.visible = !trailOn;
      drawTrail(next.trail);
      walker.hurry = !trailOn && !!next.ended && playing;
      playing = !trailOn && run && !next.ended;
      const lands = legs && legs.length ? legs.at(-1)!.to : prior.at(-1)!.at(-1)!;
      printList = footprints(route, printSpacing, printSway);
      totalWalk = walkingMetres(route.flatMap(walk => walk.slice(1).map((to, k): Segment => ({ from: walk[k]!, to, hop: false }))));
      if (!legs || lands[0] !== stand[0] || lands[1] !== stand[1] || (trailOn && quick)) walker.place(stand, face);
      else walker.walk(legs, face);
      left = walker.walkLeft();
      before = route;
      const was = state;
      state = oasisState({ goal: next.goal, at: next.sprite, pass: next.pass, notYet: next.notYet, ended: next.ended });
      goal = next.goal ? [next.goal.x, next.goal.y] : null; step = next.step ?? ''; world = next.world;
      compassOn = world === 'dock' && !trailOn; sizeCompass(); showCompass();
      drawStones(next.walks);
      // Found: the reveal starts once Pong arrives (arrive); any other state puts the full storm back at once and hides the
      // oasis. A pass on it adds the cheer and the sparkles once it has grown in.
      if (state === 'found' && was !== 'found') { reveal = 0; blown = false; }
      else if (state !== 'found') { reveal = Infinity; if (blown) storm.reset(); blown = false; }
      const partyNow = state === 'found' && next.pass && !reduced;
      // A trail shown at once keeps the found oasis's end state: grown in, the sparkles up, no cheer played.
      if (partyNow && !party) cheer = trailOn && quick ? CHEER_S : 0; else if (!partyNow) cheer = Infinity;
      party = partyNow;
      // Owner 14 Nov: the glimpse follows the legs walked. A new leg grows the next part in with a peek once Pong stops (a
      // trail shown at once just shows it); fewer legs (a new lesson, a reset) cut it back at once. Arrival takes over.
      const share = trailOn ? trailShare(next.trail!.legs) : 0;
      if (!trailOn || !goal) { glimpsed = glimpseFrom = glimpseTo = 0; peek = Infinity; }
      else if (state === 'found') { glimpsed = glimpseFrom = glimpseTo; peek = Infinity; }
      else if (share > glimpseTo + 1e-9 && !quick) { glimpseFrom = glimpsed; glimpseTo = share; peek = 0; }
      // A trail opened part way (instant) shows its glimpse at once, and the camera still peeks at it once, so the student
      // sees where Pong is going (the camera only: nothing grows; never under reduced motion).
      else if (Math.abs(share - glimpseTo) > 1e-9) { glimpsed = glimpseFrom = glimpseTo = share; peek = share > 0 && !reduced && next.trail!.instant ? 0 : Infinity; }
      shape(); putPong(); showPrints(); follow(); arrive();
      return walker.busy || blowing() || (state === 'found' && reveal < GROWN_S) || cheer < CHEER_S || peek < PEEK_BACK;
    },
    tick(dt) {
      if (walker.busy) walker.step(dt);
      left = walker.walkLeft();
      if (storm.group.visible) storm.update(dt);
      // The found reveal waits for Pong to arrive (the verdict never waits for it); the cheer waits for the oasis.
      arrive();
      if (state === 'found' && blown && reveal < GROWN_S) { reveal = Math.min(GROWN_S, reveal + dt); showFound(); }
      else if (party && reveal >= GROWN_S && cheer < CHEER_S) { cheer = Math.min(CHEER_S, cheer + dt); showFound(); }
      // The peek waits for Pong to stop on his dot, then the glimpse grows its new part in (at once under reduced motion).
      if (peek < PEEK_BACK && !walker.busy) {
        peek = Math.min(PEEK_BACK, peek + dt);
        const u = reduced ? (peek >= PEEK_IN ? 1 : 0) : ease((peek - PEEK_IN) / GLIMPSE_S);
        glimpsed = glimpseFrom + (glimpseTo - glimpseFrom) * u; showFound();
      }
      const now = putPong();
      // Pong turns the short way round to face where he walks, then the sprite's own direction once he stops.
      const want = shortTurn(pong.rotation.y, headingY(now.facing));
      pong.rotation.y += (want - pong.rotation.y) * Math.min(1, dt * 12);
      const turning = Math.abs(want - pong.rotation.y) > 0.01;
      if (!turning) pong.rotation.y = want;
      showPrints(); follow();
      // Relief r3b (d): the storm's blow counts as acting, so a stage settled off screen never leaves it to play over a grown
      // oasis (a found stop that is not a pass has no cheer to keep the settle going).
      return walker.busy || turning || blowing() || (state === 'found' && reveal < GROWN_S) || cheer < CHEER_S || peek < PEEK_BACK;
    },
    // Relief 19:49: the storm drifts only while it shows (never a draw every frame for nothing).
    idle(dt) { return storm.group.visible && !storm.cleared && storm.update(dt); },
    pose() { const now = walker.pose(); return { x: now.x, y: now.y, lift: now.lift, moving: now.moving, hop: now.hop, rate: walker.rate, span: now.span }; },
    setPace(pace) { walker.pace = pace; },
    setReach(value) {
      const box = typeof value === 'number' ? { minX: -value, maxX: value, minZ: -value, maxZ: value } : value;
      const most = Math.max(-box.minX, box.maxX, -box.minZ, box.maxZ);
      if (!(most > 0 && Number.isFinite(most))) return;
      reach = most; body = box;
      sizeCompass(); shape(); follow();
    },
    get dressed() { return dressed; },
    dress(scenery) {
      if (dressed) return;
      dressed = true;
      const names = SCENERY_NODES;
      // The desert: the map (flat at y 0, under the grid), dunes, far ring and camp replace the stand-ins; Nana takes her socket.
      repaint(scenery.desert, from => plain(from));
      scenery.desert.updateMatrixWorld(true);
      const socket = scenery.desert.getObjectByName(names.desert.nana);
      if (socket) { socket.getWorldPosition(nana.position); nana.position.y = 0; socket.getWorldQuaternion(nana.quaternion); }
      root.add(scenery.desert);
      for (const each of standIns) each.visible = false;
      // The oasis, its origin at the pond's middle: one skinned mesh and its baked outline (one opaque material), driven by
      // its joints. It is never outlined again (the shell is baked) and never culled (its joints move off the bind pose).
      const o = scenery.oasis; o.updateMatrixWorld(true);
      const find = (name: string) => o.getObjectByName(name);
      const water = find(names.oasis.water), grass = find(names.oasis.grass), stakeArt = find(names.oasis.stake);
      const palms = names.oasis.palms.map(find).filter((each): each is THREE.Object3D => !!each);
      const skins = meshesOf(o);
      if (water && grass && stakeArt && palms.length === names.oasis.palms.length && skins.length) {
        repaint(o, from => plain(from));
        for (const skin of skins) skin.frustumCulled = false;
        for (const each of [pool, trunks, leaves]) each.visible = false;
        oasis.add(o);
        art = { water, grass, palms, rest: palms.map(palm => palm.position.clone()), stake: stakeArt };
      }
      // The trail: the art's footprint pair, instanced along the path in place of the stand-in prints.
      const pair = scenery.trail.getObjectByName(names.trail.prints) as THREE.Mesh | undefined;
      if (pair?.isMesh) {
        const made = many(pair.geometry, plain(pair.material as THREE.Material), MAX_PRINTS); made.position.y = 0.003; made.name = 'footprints';
        root.remove(prints); root.add(made); prints = made;
        printSpacing = TRAIL_M; printSway = 0; printScale = TRAIL_SCALE;
        printList = footprints(before, printSpacing, printSway);
      }
      shape(); showPrints(true); follow();
    },
    dispose() {
      storm.dispose();
      root.removeFromParent(); instanced.forEach(each => each.dispose());
      geometries.forEach(each => each.dispose()); materials.forEach(each => each.dispose()); textures.forEach(each => each.dispose());
    },
  };
}

/** Triangles and draw calls of a built scene, as a renderer would draw it (visible meshes, instances counted). */
export function sceneCost(root: THREE.Object3D): { triangles: number; calls: number } {
  let triangles = 0, calls = 0;
  root.traverseVisible(node => {
    const mesh = node as THREE.Mesh;
    if (!(mesh.isMesh || (node as THREE.Line).isLine || (node as THREE.Points).isPoints)) return;
    const instances = (mesh as THREE.InstancedMesh).isInstancedMesh ? (mesh as THREE.InstancedMesh).count : 1;
    if (!instances) return;
    calls++;
    if (!mesh.isMesh) return;
    const geometry = mesh.geometry; const count = geometry.index ? geometry.index.count : geometry.getAttribute('position').count;
    triangles += (count / 3) * instances;
  });
  return { triangles, calls };
}

/** The camera's two views: the play view looks down at about 52°, the bird's-eye view straight down like the Scratch grid. */
export const PLAY_PITCH = (52 * Math.PI) / 180, BIRD_PITCH = Math.PI / 2 - 1e-4;
/** How long the camera takes to follow a Run past ACTION out (or back in), in seconds. */
export const FOLLOW_S = 0.6;
/**
 * Owner 31 Oct c0a (a larger grid, so the oasis, stake, flag and gap line grow with it): the camera frames the part of the
 * map L1's programs use, not the whole map. In Scratch steps: every L1 goal, starter stop and likely wrong stop
 * (WRONG_ENDS) with room for Pong round it. A Run that goes past it widens the view to keep Pong in it (framedWith).
 */
export const ACTION = { left: -240, right: 140, bottom: -110, top: 110 } as const;
/**
 * What every view keeps in frame: ACTION's corners (and a character at its far edge), and the camp west of the map, Nana
 * by her tent with room for her line above her (README.md sockets). The camera aims at the middle of it all.
 */
const up = (point: Point, y: number): [number, number, number] => { const m = toM(...point); return [m.x, y, m.z]; };
const corners = ({ left, right, bottom, top }: { left: number; right: number; bottom: number; top: number }) =>
  [up([left, top], 0), up([right, top], 0), up([left, bottom], 0), up([right, bottom], 0), up([left, top], 0.85), up([right, top], 0.85)];
export const FRAMED = [
  ...corners(ACTION), up(NANA_AT, CAST.nana.height + 0.15), up(NANA_AT, 0), up(TENT_AT, 1.0),
].map(([x, y, z]) => new THREE.Vector3(x, y, z));
/** How far past the map's edge a walk is still followed: Pong is not fenced in (x 300 is off the sand), but a typo's
 *  x 5000 must not shrink the scene to a dot (Relief 31 Oct 08:13 S1). */
export const FOLLOW_REACH = { x: 2 * HALF_W, y: 2 * HALF_H } as const;
/** FRAMED and every point of the run's walks past ACTION, where Pong really stands (up to FOLLOW_REACH), each with his
 *  height over it. */
export function framedWith(walks: Walks): THREE.Vector3[] {
  const keep = [...FRAMED];
  for (const walk of walks) for (const [x, y] of walk) {
    if (x >= ACTION.left && x <= ACTION.right && y >= ACTION.bottom && y <= ACTION.top) continue;
    const point: Point = [Math.min(FOLLOW_REACH.x, Math.max(-FOLLOW_REACH.x, x)), Math.min(FOLLOW_REACH.y, Math.max(-FOLLOW_REACH.y, y))];
    keep.push(new THREE.Vector3(...up(point, 0)), new THREE.Vector3(...up(point, 0.85)));
  }
  return keep;
}
/**
 * Where the camera stands over: the middle of L1's goals and stops (Scratch x 50), so Pong stands up straight there and
 * his screen box keeps clear of the oasis. The view slides sideways (a lens shift) to take in the camp, rather than
 * turning to it: a camera over the camp made Pong lean into the oasis at the write step's stops.
 */
export const OVER_X = 50;
/** Where the camera looks, how far back it stands, and how far the view slides sideways (in half-widths of the view). */
export interface Shot { aim: THREE.Vector3; distance: number; shift: number }
/** Puts the camera `distance` m from `aim` at `pitch`, its view slid `shift` half-widths to the right. */
export function placeCamera(camera: THREE.PerspectiveCamera, pitch: number, { aim, distance, shift }: Shot) {
  camera.up.set(0, Math.cos(pitch), -Math.sin(pitch));
  camera.position.set(0, Math.sin(pitch), Math.cos(pitch)).multiplyScalar(distance).add(aim);
  camera.lookAt(aim);
  // three.js slides the view by filmOffset mm on a film filmGauge x min(aspect, 1) mm wide.
  camera.filmOffset = shift * camera.aspect * Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2) * camera.getFilmWidth() / camera.zoom;
  camera.updateMatrixWorld(); camera.updateProjectionMatrix();
}
/** The shot at `pitch` as close as it can be with all of `keep` in view, over OVER_X and the middle of `keep` north to south (moves `camera`). */
export function fitCamera(camera: THREE.PerspectiveCamera, pitch: number, margin = 0.95, keep: readonly THREE.Vector3[] = FRAMED): Shot {
  const aim = new THREE.Vector3(toM(OVER_X, 0).x, 0, (Math.min(...keep.map(p => p.z)) + Math.max(...keep.map(p => p.z))) / 2);
  const point = new THREE.Vector3();
  let shift = 0;
  const fits = (distance: number) => {
    placeCamera(camera, pitch, { aim, distance, shift: 0 });
    let left = Infinity, right = -Infinity;
    for (const corner of keep) {
      point.copy(corner).project(camera);
      if (!(Math.abs(point.y) <= margin && point.z < 1)) return false;
      left = Math.min(left, point.x); right = Math.max(right, point.x);
    }
    shift = (left + right) / 2;
    return (right - left) / 2 <= margin;
  };
  let near = 2, far = 60;
  for (let i = 0; i < 18; i++) { const half = (near + far) / 2; if (fits(half)) far = half; else near = half; }
  fits(far);
  return { aim, distance: far, shift };
}
/**
 * P1 fix 2 (Relief 14 Nov gate, built/s-lesson-new.png): the trail's own shot. Low and side-on (the camera looks north, the
 * trail runs east), close enough that Pong stands TRAIL_PONG of the view's height, a little left of the middle so the path he
 * walks next shows, with the sky and the sun over the dunes behind him. Once he has arrived, `keep` (the trail's place) is
 * taken in too: the camera backs off only as far as it must.
 */
export const TRAIL_PITCH = 0, TRAIL_PONG = 0.5, TRAIL_LEAD = 0.26;
/** Where the trail shot aims, as a share of Pong's height over his feet: his feet low in the view, the sky over him. */
export const TRAIL_AIM = 0.62;
/** Owner 14 Nov: how far the peek may back off (times the close trail shot) to take in a place still far down the trail. */
export const PEEK_BACK_OFF = 4;
export function trailShot(camera: THREE.PerspectiveCamera, feet: THREE.Vector3, height: number, keep: readonly THREE.Vector3[] = [], margin = 0.92, most = 3): Shot {
  const aim = new THREE.Vector3(feet.x, feet.y + height * TRAIL_AIM, feet.z);
  const base = height / (TRAIL_PONG * 2 * Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2));
  if (!keep.length) return { aim, distance: base, shift: TRAIL_LEAD };
  const all = [...keep, feet, new THREE.Vector3(feet.x, feet.y + height, feet.z)];
  const point = new THREE.Vector3();
  let shift = TRAIL_LEAD;
  const fits = (distance: number) => {
    placeCamera(camera, TRAIL_PITCH, { aim, distance, shift: 0 });
    let left = Infinity, right = -Infinity;
    for (const each of all) {
      point.copy(each).project(camera);
      if (!(Math.abs(point.y) <= margin && point.z < 1)) return false;
      left = Math.min(left, point.x); right = Math.max(right, point.x);
    }
    shift = (left + right) / 2;
    return (right - left) / 2 <= margin;
  };
  let near = base, far = base * most;
  if (fits(near)) return { aim, distance: near, shift };
  if (!fits(far)) return { aim, distance: far, shift };
  for (let i = 0; i < 14; i++) { const half = (near + far) / 2; if (fits(half)) far = half; else near = half; }
  fits(far);
  return { aim, distance: far, shift };
}
/**
 * The trail's sun: a disc in the sky at the view's upper right (SUN_AT: where on the view, -1..1 like the screen, and how
 * far off), never fogged and always behind the dunes. Placed on the view, not in the world, so every stage shape shows it.
 */
const SUN = 0xffcf5a, SUN_AT = { x: 0.6, y: 0.74, ahead: 26 } as const;
/** Places the camera at `pitch`, as close as it can be with all of `keep` (FRAMED) in view. */
export function frameCamera(camera: THREE.PerspectiveCamera, pitch: number, margin = 0.95, keep: readonly THREE.Vector3[] = FRAMED) {
  placeCamera(camera, pitch, fitCamera(camera, pitch, margin, keep));
}

/** The screen box of a local box under `object` (its 8 corners projected), CSS px on a `width` x `height` canvas. */
export function screenBox(box: THREE.Box3, object: THREE.Object3D, camera: THREE.Camera, width: number, height: number): Box | null {
  if (box.isEmpty()) return null;
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity; const v = new THREE.Vector3();
  for (const x of [box.min.x, box.max.x]) for (const y of [box.min.y, box.max.y]) for (const z of [box.min.z, box.max.z]) {
    v.set(x, y, z).applyMatrix4(object.matrixWorld).project(camera);
    const sx = ((v.x + 1) / 2) * width, sy = ((1 - v.y) / 2) * height;
    x0 = Math.min(x0, sx); y0 = Math.min(y0, sy); x1 = Math.max(x1, sx); y1 = Math.max(y1, sy);
  }
  const r = (n: number) => Math.round(n * 10) / 10;
  return { x: r(x0), y: r(y0), w: r(x1 - x0), h: r(y1 - y0) };
}

/** The screen box of a flat disc of radius `r` m at `object`'s origin (24 rim points projected: a disc's true extent). */
export function screenDisc(r: number, object: THREE.Object3D, camera: THREE.Camera, width: number, height: number): Box | null {
  if (!(r > 0)) return null;
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity; const v = new THREE.Vector3();
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    v.set(Math.cos(a) * r, 0.006, Math.sin(a) * r).applyMatrix4(object.matrixWorld).project(camera);
    const sx = ((v.x + 1) / 2) * width, sy = ((1 - v.y) / 2) * height;
    x0 = Math.min(x0, sx); y0 = Math.min(y0, sy); x1 = Math.max(x1, sx); y1 = Math.max(y1, sy);
  }
  const k = (n: number) => Math.round(n * 10) / 10;
  return { x: k(x0), y: k(y0), w: k(x1 - x0), h: k(y1 - y0) };
}

/** The screen box of points on the sand (world x and z, m, at height `y`): the cross's bar corners; null for none. */
export function screenSpan(points: readonly { x: number; z: number }[], y: number, camera: THREE.Camera, width: number, height: number): Box | null {
  if (!points.length) return null;
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity; const v = new THREE.Vector3();
  for (const point of points) {
    v.set(point.x, y, point.z).project(camera);
    const sx = ((v.x + 1) / 2) * width, sy = ((1 - v.y) / 2) * height;
    x0 = Math.min(x0, sx); y0 = Math.min(y0, sy); x1 = Math.max(x1, sx); y1 = Math.max(y1, sy);
  }
  // Out to the next 0.1 px, so the box never falls short of the bars.
  const down = (n: number) => Math.floor(n * 10) / 10, up = (n: number) => Math.ceil(n * 10) / 10;
  return { x: down(x0), y: down(y0), w: up(x1 - down(x0)), h: up(y1 - down(y0)) };
}

/** P2-b: Pong's answer reactions, one-shot clips in the safari delivery (art/pong-cheer): right cheers, wrong looks again. */
export const PONG_RIGHT = 'cheer';
export const PONG_WRONG = 'look-again';

/**
 * The one-shot gesture for a new stage mood: a pass on the found oasis ('party') cheers with Nana's wave, a wrong stop looks
 * again, anything else plays nothing. `still` (reduced motion, or a trail shown at once) never plays a gesture.
 */
export function pongGesture(mood: string, still: boolean): { pong?: string; nana?: string; grown?: boolean } {
  if (still) return {};
  if (mood === 'party') return { pong: PONG_RIGHT, nana: 'wave', grown: true };
  if (mood === 'wrong') return { pong: PONG_WRONG };
  return {};
}

export interface DesertView {
  set(state: DesertState): void;
  bird(on: boolean): void;
  /**
   * Q7 G2: Pong acts a run's line on the trail with one of his own clips (trekBeat.ts), once per key. Only while he stands
   * still with no gesture waiting, and never under reduced motion: a walk, a cheer or a point wins.
   */
  act(beat: { key: string; clip: string }): void;
  dispose(): void;
}

/**
 * Draws the desert into `canvas` on the shared loop. `onFrame` gets the overlay points and screen boxes after every drawn
 * frame (the speech bubbles and labels are HTML, Stage3D.tsx). `onLost` means "show the 2D stage": the context was lost,
 * the probe measured Lite, or a model failed to load.
 */
export function mountDesert(canvas: HTMLCanvasElement, options: { onFrame: (frame: DesertFrame) => void; onReady?: () => void; onLost: () => void; reduced?: boolean }): DesertView {
  const reduced = !!options.reduced;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: antialiasFor(), powerPreference: 'default' });
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  const look = pageLook(); lookRenderer(renderer, look);
  const scene = new THREE.Scene(); scene.background = new THREE.Color(SKY); scene.fog = new THREE.Fog(SKY, 14, 34);
  const camera = new THREE.PerspectiveCamera(34, 4 / 3, 0.1, 80);
  let pitch = PLAY_PITCH, pitchFrom = PLAY_PITCH, pitchTo = PLAY_PITCH, swing = 1;
  // c0a: the camera frames ACTION and follows the run: a Run that goes past it eases the view out to keep Pong in it, and
  // the next Run that stays inside eases it back in (FOLLOW_S). A resize or the view's swing places it at once.
  let keep: readonly THREE.Vector3[] = FRAMED, keptFor: Walks | null = null, keptPlace: readonly THREE.Vector3[] = [];
  // G6 r2 (M1): the frame also keeps the trail's place whole (desert.placeFrame), so a landmark past ACTION's east edge
  // (the boat yard, the tent, the oasis at a trail's end) never runs off the stage; it eases out as a Run's walks do.
  let lastWalks: Walks | null = null, lastAt: Point = CAMP_AT;
  const keepWalks = (walks: Walks, at: Point) => {
    if (walks === keptFor && desert.placeFrame === keptPlace) return;
    keptFor = walks; keptPlace = desert.placeFrame;
    keep = [...framedWith([...walks, [at]]), ...keptPlace]; reframe(true);
  };
  let shot: Shot = fitCamera(camera, pitch), from: Shot = shot, to: Shot = shot, follow = 1;
  // P1 fix 2: a trail (state.trail) has its own shot (trailShot), on Pong wherever he stands; once he has arrived at the
  // trail's end and stopped, it eases out to take in the trail's place too.
  // Owner 14 Nov: on each new leg it also looks ahead to the place while the glimpse grows it (desert.peeking: trailLook),
  // backing off as far as PEEK_BACK_OFF times its close shot so a place at the far end of the trail still fits.
  let trailMode = false, trailEnded = false, trailKept = false, trailLook = false;
  const feet = new THREE.Vector3();
  const trailNext = (): Shot => {
    const pose = desert.pose(), m = toM(pose.x, pose.y); feet.set(m.x, 0, m.z);
    if (trailLook && !trailKept) return trailShot(camera, feet, CAST.pong.height, desert.placeFrame, 0.92, PEEK_BACK_OFF);
    return trailShot(camera, feet, CAST.pong.height, trailKept ? desert.placeFrame : []);
  };
  // The sun (trail shot only): opaque, drawn first and under everything, so the dunes and any far art stand in front of it.
  const sunParts: [THREE.CircleGeometry, THREE.MeshBasicMaterial][] = [
    // Not tone-mapped: the page look's grade turned the sun the dunes' tan; it keeps its own warm yellow on the sky.
    [new THREE.CircleGeometry(1.5, 48), new THREE.MeshBasicMaterial({ color: new THREE.Color(SUN).lerp(new THREE.Color(0xffffff), 0.25), fog: false, depthTest: false, depthWrite: false, toneMapped: false })],
  ];
  const sunDisc = new THREE.Group(); sunDisc.name = 'trail-sun'; sunDisc.visible = false;
  sunParts.forEach(([geometry, material], i) => { const disc = new THREE.Mesh(geometry, material); disc.renderOrder = -2 + i; disc.frustumCulled = false; sunDisc.add(disc); });
  scene.add(sunDisc);
  const placeSun = () => {
    sunDisc.visible = trailMode;
    if (!trailMode) return;
    sunDisc.position.set(SUN_AT.x, SUN_AT.y, 0.5).unproject(camera).sub(camera.position).setLength(SUN_AT.ahead).add(camera.position);
    sunDisc.lookAt(camera.position);
  };
  const reframe = (glide: boolean) => {
    if (trailMode) {
      const next = trailNext();
      if (!glide || reduced) { shot = to = next; follow = 1; } else { from = shot; to = next; follow = 0; }
      placeCamera(camera, TRAIL_PITCH, shot); placeSun();
      return;
    }
    const next = fitCamera(camera, pitch, 0.95, keep);
    if (!glide) { shot = to = next; follow = 1; }
    else if (Math.abs(next.distance - to.distance) > 1e-3 || Math.abs(next.shift - to.shift) > 1e-4 || next.aim.distanceTo(to.aim) > 1e-3) { from = shot; to = next; follow = 0; }
    placeCamera(camera, pitch, shot);
  };
  let disposed = false; let cast: { pong?: CastMember; nana?: CastMember } = {};
  let pongClip = ''; let pongScale = 1;
  /** The gestures to play once Pong stops (`grown`: only once the found oasis has grown in), and what they are for. */
  let gesture: { pong?: string; nana?: string; grown?: boolean } = {}; let mood = '';
  const boxes = { pong: new THREE.Box3(), nana: new THREE.Box3() };
  const sun = new THREE.DirectionalLight(0xfff0d0, 1.9); sun.position.set(3, 7, 4);
  scene.add(new THREE.HemisphereLight(0xfff6e2, 0xc9a26a, 1.5), sun);
  const loop = createRenderLoop({
    canvas, renderer, deferProbe: true,
    draw: () => renderer.render(scene, camera),
    resize: (width, height) => { camera.aspect = width / height; reframe(false); },
    onLost: () => { if (!disposed) options.onLost(); },
    onReady: options.onReady,
    onFrame: () => { fitCross(); options.onFrame(frame()); },
  });
  const desert = buildDesert({ tier: loop.tier, look, reduced }); scene.add(desert.root);
  reframe(false);

  const v = new THREE.Vector3();
  const project = (point: THREE.Vector3): Anchor => {
    v.copy(point).project(camera);
    const width = canvas.clientWidth, height = canvas.clientHeight;
    return { x: ((v.x + 1) / 2) * width, y: ((1 - v.y) / 2) * height, on: v.z < 1 && Math.abs(v.x) <= 1.05 && Math.abs(v.y) <= 1.05 };
  };
  // FIX-V (Relief 1 Nov 00:24 item 5): the cross keeps about CROSS_PX across on screen at any size (a phone's stage draws a
  // metre in about 12 px), never under CROSS_M; a changed cross is drawn on the next frame.
  const fitCross = () => {
    const pose = desert.pose(), p = toM(pose.x, pose.y);
    const perM = Math.abs(project(new THREE.Vector3(p.x + 0.5, 0, p.z)).x - project(new THREE.Vector3(p.x - 0.5, 0, p.z)).x);
    if (perM > 0 && desert.setCross(CROSS_PX / perM)) loop.wake();
  };
  const frame = (): DesertFrame => {
    const pose = desert.pose(); const p = toM(pose.x, pose.y);
    const width = canvas.clientWidth, height = canvas.clientHeight;
    const pongTop = boxes.pong.isEmpty() ? CAST.pong.height : boxes.pong.max.y, nanaTop = boxes.nana.isEmpty() ? CAST.nana.height : boxes.nana.max.y;
    return {
      anchors: {
        pong: project(new THREE.Vector3(p.x, pose.lift + pongTop + 0.08, p.z)),
        nana: project(new THREE.Vector3(desert.nana.position.x, nanaTop + 0.08, desert.nana.position.z)),
        camp: project(at(TENT_AT, 1.0)),
        // The miss label's anchor: the cross's near edge, so the label sits below the cross, never over it.
        feet: project(new THREE.Vector3(p.x, 0, p.z + desert.crossNear)),
      },
      boxes: {
        pong: cast.pong ? screenBox(boxes.pong, desert.pongBody, camera, width, height) : null,
        nana: cast.nana ? screenBox(boxes.nana, desert.nana, camera, width, height) : null,
        // G4: a trail to the camp or the supply tent ends at its landmark, so the labels keep clear of that instead.
        oasis: desert.grown <= 0 ? null : desert.oasis.visible ? screenDisc(desert.radius, desert.oasis, camera, width, height)
          : desert.landmark.visible ? screenDisc(0.5, desert.landmark, camera, width, height) : null,
        cross: screenSpan(desert.crossCorners, 0.021, camera, width, height),
      },
      // The live chip: where Pong stands now, walking or not (Owner 19:17 item 3).
      pose: { x: Math.round(pose.x), y: Math.round(pose.y) },
      ruler: desert.marks.map(mark => ({ axis: mark.axis, value: mark.value, at: project(new THREE.Vector3(mark.x, 0, mark.z)) })),
      compass: desert.compassMarks.map(mark => ({ value: mark.value, on: mark.on, at: project(new THREE.Vector3(mark.x, 0.024, mark.z)) })),
      stones: desert.stoneMarks.map(mark => ({ index: mark.index, at: project(new THREE.Vector3(mark.x, 0.024, mark.z)) })),
      prints: desert.prints, settled: desert.settled, miss: desert.miss, cheering: desert.cheering, dressed: !!cast.pong,
    };
  };
  // Between busy frames: the cast breathes (once loaded) and the storm drifts (while it shows). Only now: idle() draws a
  // frame at once, and that frame's onFrame reads frame() (Relief 20:39 B1: above it, the mount threw and showed 2D).
  loop.idle(dt => { cast.pong?.advance(dt); cast.nana?.advance(dt); desert.idle(dt); });

  // The cast, on the tier the loop starts at (Low loads the Low models). A failed load shows the 2D stage.
  const tier = loop.tier;
  const stageFor = { toon: desert.toon, look, tier, scene };
  /**
   * Scales a model to `height` m (or by `by`, when given) with its feet on the sand, inside `holder`; returns its scale and
   * its box in holder space.
   */
  const fit = (member: CastMember, holder: THREE.Group, height: number, box: THREE.Box3, by?: number) => {
    member.root.updateMatrixWorld(true);
    box.setFromObject(member.root); const tall = box.max.y - box.min.y;
    const scale = by !== undefined && by > 0 && Number.isFinite(by) ? by : tall > 0.01 && Number.isFinite(tall) ? height / tall : 1;
    member.root.scale.multiplyScalar(scale); member.root.position.y -= box.min.y * scale;
    box.min.multiplyScalar(scale); box.max.multiplyScalar(scale); box.max.y -= box.min.y; box.min.y = 0;
    holder.add(member.root);
    return scale;
  };
  // The scenery and the cast come in together (one swap from the stand-ins); any failed model shows the 2D stage. FIX-V
  // (Relief 1 Nov 00:22): the skeleton-aware clone, so the oasis's skinned meshes follow the bones dress() sizes and
  // places (a plain clone kept them on the loaded model's bones and drew the pond at the ruler's 0).
  const scenery = (urls: typeof SCENERY.desert) => loadModel(modelFor(urls, tier)).then(gltf => cloneSkinned(gltf.scene));
  void Promise.all([
    loadCast(stageFor, modelFor(CAST.pong, tier)), loadCast(stageFor, modelFor(CAST.nana, tier)),
    scenery(SCENERY.desert), scenery(SCENERY.oasis), scenery(SCENERY.trail),
  ]).then(([pong, nana, desertArt, oasisArt, trailArt]) => {
    if (disposed) { pong.dispose(); nana.dispose(); return; }
    desert.dress({ desert: desertArt, oasis: oasisArt, trail: trailArt });
    cast = { pong, nana };
    // README.md: one uniform scale for both, Pong's (0.70 m), so Nana keeps her proportion to him (1.40 m on Low).
    pongScale = fit(pong, desert.pongBody, CAST.pong.height, boxes.pong); fit(nana, desert.nana, CAST.nana.height, boxes.nana, pongScale);
    // GPT's walk contract: at time scale 1.5 his feet stay planted at 0.34 m/s x his scale x 1.5.
    desert.setPace(walkPace(pongScale, WALK_TIME_SCALE));
    const b = boxes.pong; desert.setReach({ minX: b.min.x, maxX: b.max.x, minZ: b.min.z, maxZ: b.max.z });
    // His reach moves the trail's place out from him: the frame follows it (G6 r2).
    if (lastWalks) keepWalks(lastWalks, lastAt);
    pongClip = ''; animate();
    loop.probe(); loop.wake();
  }, () => { if (!disposed) options.onLost(); });

  const play = (who: 'pong' | 'nana', name: string, opts?: { loop?: boolean; fit?: number; speed?: number }) => {
    const member = cast[who]; if (!member) return 0;
    const ms = member.play(name, { loop: opts?.loop, speed: opts?.speed });
    if (opts?.fit && ms > opts.fit * 1000) return member.play(name, { loop: opts.loop, speed: ms / (opts.fit * 1000) });
    return ms;
  };
  // One tick at a time: a second set() while Pong walks must not add a second tick (he would walk twice as fast).
  let ticking = false;
  const animate = () => { if (ticking) return; ticking = true; loop.animate(tick); };
  const tick = (dt: number) => {
    const going = step(dt);
    if (!going) ticking = false;
    return going;
  };
  const step = (dt: number) => {
    const moving = desert.tick(dt);
    const pose = desert.pose();
    // Pong's clip follows his pose: the walk loop while walking, a hop for a go to, idle once he stops, then the gesture.
    // The clips cross-fade (cast3d.ts), so idle blends into the walk and back on arrival.
    const clip = !pose.moving ? 'idle' : pose.hop ? 'hop' : 'walk';
    const timeScale = walkTimeScale(pongScale, walkPace(pongScale, WALK_TIME_SCALE)) * pose.rate;
    // A found pass's waves wait for the oasis to grow in round Pong (Owner 19:17 item 4); a wrong stop's point plays on arrival.
    const ready = !pose.moving && (!gesture.grown || desert.grown >= 1);
    if (clip !== pongClip && cast.pong) {
      pongClip = clip;
      if (clip === 'walk') { if (!play('pong', 'walk', { loop: true, speed: timeScale })) play('pong', 'hop', { loop: true, speed: timeScale }); }
      // The hop clip fits the jump (hopOf: a long go to jumps longer, Owner 31 Oct 14:30), at the walker's rate.
      else if (clip === 'hop') play('pong', 'hop', { fit: pose.span / Math.max(1e-6, pose.rate) });
      else if (ready && gesture.pong) { play('pong', gesture.pong); gesture.pong = undefined; }
      else play('pong', 'idle', { loop: true });
    } else if (clip === 'walk') cast.pong?.speed?.(timeScale);
    else if (ready && gesture.pong && cast.pong) { play('pong', gesture.pong); gesture.pong = undefined; }
    if (ready && gesture.nana) { play('nana', gesture.nana); gesture.nana = undefined; }
    cast.pong?.advance(dt); cast.nana?.advance(dt);
    if (trailMode) {
      // On Pong as he walks; when he stops at the trail's end, ease out to his place (or back in on a fresh trail).
      const kept = trailEnded && !pose.moving, look = !kept && desert.peeking;
      if (kept !== trailKept || look !== trailLook) { trailKept = kept; trailLook = look; from = shot; follow = reduced ? 1 : 0; }
      to = trailNext();
      if (follow < 1) {
        follow = Math.min(1, follow + dt / FOLLOW_S); const u = ease(follow);
        shot = { aim: from.aim.clone().lerp(to.aim, u), distance: from.distance + (to.distance - from.distance) * u, shift: from.shift + (to.shift - from.shift) * u };
      } else shot = to;
      placeCamera(camera, TRAIL_PITCH, shot); placeSun();
      return moving || follow < 1;
    }
    if (swing < 1) { swing = Math.min(1, swing + dt / 0.45); pitch = pitchFrom + (pitchTo - pitchFrom) * ease(swing); reframe(false); }
    else if (follow < 1) {
      follow = Math.min(1, follow + dt / FOLLOW_S); const u = ease(follow);
      shot = { aim: from.aim.clone().lerp(to.aim, u), distance: from.distance + (to.distance - from.distance) * u, shift: from.shift + (to.shift - from.shift) * u };
      placeCamera(camera, pitch, shot);
    }
    return moving || swing < 1 || follow < 1;
  };
  // Relief 22:14 H2/H3: the loop draws nothing off screen or in a hidden tab, so a walk there would wait, half done, for the
  // child to scroll back. Instead Pong goes straight to where the frame says (the walk, the oasis, the cheer all finished):
  // the stage, the chip and the reading agree the moment it shows again.
  let onScreen = true;
  const away = () => onScreen === false || (typeof document !== 'undefined' && document.hidden);
  const settle = () => {
    if (disposed) return;
    let ticks = 0;
    while (ticks++ < SETTLE_TICKS && step(SETTLE_S)) { /* the walk, then the reveal, then the cheer */ }
  };
  const seen = typeof IntersectionObserver === 'undefined' ? null
    : new IntersectionObserver(entries => { onScreen = entries.some(entry => entry.isIntersecting); if (!onScreen) settle(); }, { threshold: 0 });
  seen?.observe(canvas);
  const onHide = () => { if (away()) settle(); };
  if (typeof document !== 'undefined') document.addEventListener('visibilitychange', onHide);

  // Q7 G2: the last line acted.
  let acted = '';
  return {
    set(state) {
      desert.set(state);
      const wasTrail = trailMode;
      trailMode = !!state.trail; trailEnded = trailMode && !!state.ended;
      if (!trailEnded) trailKept = false;
      if (wasTrail !== trailMode) { placeSun(); if (!trailMode) keptFor = null; }
      lastWalks = state.walks; lastAt = [state.sprite.x, state.sprite.y]; keepWalks(lastWalks, lastAt);
      // P2-b: a pass on the found oasis cheers (Pong hops with his fists up; Nana waves; once it has grown in, never under
      // reduced motion); a wrong stop looks again (a calm paw-to-chin think, then a nod; never a shake).
      const now = desert.state, next = now === 'found' && state.pass ? 'party' : now;
      if (next !== mood) {
        mood = next;
        // A trail shown at once (a lesson opened again, Q7 G1) stands still: no cheer and no look-again plays.
        gesture = pongGesture(next, reduced || !!state.trail?.instant);
        if (!desert.pose().moving) pongClip = '';
      }
      animate();
      if (away()) settle();
    },
    bird(on) { pitchFrom = pitch; pitchTo = on ? BIRD_PITCH : PLAY_PITCH; swing = 0; animate(); },
    act(beat) {
      if (disposed || beat.key === acted) return;
      acted = beat.key;
      if (reduced || !cast.pong || desert.pose().moving || gesture.pong) return;
      // A one-shot clip goes back to idle by itself (cast3d.ts); the idle ticks advance it between busy frames.
      play('pong', beat.clip); loop.wake();
    },
    dispose() {
      if (disposed) return;
      disposed = true;
      seen?.disconnect(); if (typeof document !== 'undefined') document.removeEventListener('visibilitychange', onHide);
      cast.pong?.dispose(); cast.nana?.dispose(); cast = {};
      desert.dispose(); scene.clear();
      for (const [geometry, material] of sunParts) { geometry.dispose(); material.dispose(); }
      loop.dispose();
    },
  };
}
