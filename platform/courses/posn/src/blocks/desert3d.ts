// Desert C0 (Owner 30 Oct 20:31, plan 7a): the 3D desert walk to the oasis for HKICO Scratch L1, in plain three.js on the
// lazy 3D path only (Stage3D.tsx loads this file; the lesson chunk never does). The scene is built by buildDesert (no
// renderer, so the tests build it in Node) and drawn by mountDesert on the shared draw-on-demand loop. The oasis follows
// Relief's fixed mock (review/2026-10-30_1450_lesson-3d-plan/mock/desert3d.html, 20:59). The scenery and cast are GPT's
// art (scratchAssets.ts SCENERY and CAST, contract art/desert-oasis/README.md), put in by dress() once loaded; until then,
// and in the Node tests, simple stand-ins drawn in code hold their places.
import * as THREE from 'three';
import { antialiasFor, createRenderLoop, pageLook, type Look, type Tier } from '@algorithmics/stage3d';
import { celShade, lookRenderer, softRamp } from '@algorithmics/stage3d/look';
import { loadCast, loadModel, type CastMember } from '../components/scenes/cast3d.ts';
import { CAST, OASIS_ART, SCENERY, SCENERY_NODES, modelFor } from './scratchAssets.ts';
import {
  CELL, HALF_H, HALF_W, PALMS, POND_SHARE, WRONG_ENDS, createWalker, gapLine, headingY, oasisRadius, oasisState, pathBetween,
  pongSide, reachOf, shortTurn, toM, walkPace, walkTimeScale, type Footprint, type OasisState, type Segment,
} from './scratch3d.ts';
import type { Point } from './sprite.ts';

type Walks = readonly (readonly Point[])[];
/** What the stage shows, from SpriteStage's own props (Stage3D.tsx). */
export interface DesertState {
  sprite: { x: number; y: number; direction: number };
  walks: Walks;
  goal?: { x: number; y: number };
  pass: boolean; notYet: boolean; step?: string;
}
/** A point of the scene on the canvas (CSS px from its top left); `on` is false behind the camera or off the canvas. */
export interface Anchor { x: number; y: number; on: boolean }
export type AnchorName = 'pong' | 'nana' | 'camp' | 'goal' | 'gap';
/** A screen box on the canvas, CSS px from its top left. */
export interface Box { x: number; y: number; w: number; h: number }
/** What the HTML overlay needs after each drawn frame. */
export interface DesertFrame {
  anchors: Record<AnchorName, Anchor>;
  boxes: { pong: Box | null; nana: Box | null; oasis: Box | null };
  /** Footprints shown on the sand. */
  prints: number;
  /** Pong has arrived (the gap marker shows only then). */
  settled: boolean;
  /** The gap marker is on the sand (a wrong stop, Pong arrived). */
  gap: boolean;
  /** Pong cheers on the found oasis (CHEER_S once he arrives; Stage3D's data-acting="cheer"). */
  cheering: boolean;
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
/** The mock's oasis colours: grass, water (brighter once found), the stake and its red pennant, the gap ink and the cross. */
const GRASS = 0x8fbf4a, WATER = 0x4fb6de, WATER_FOUND = 0x2fa8dc, STAKE = 0x4a3313, PENNANT = 0xd8452b, INK = 0x9a3a1c, CROSS = 0xd23a22;
/**
 * Before it is found the oasis stands far off in full view (Owner 31 Oct 14:30: oasis far off, walk toward it; no faded,
 * see-through mirage), only a little hazed: its colours this far toward the sky's. Found, the haze lifts.
 */
const HAZE = 0.2;
/** Pong walks at his walk clip's time scale 1.5 (feet planted, GPT's contract), faster only to keep up with a quick replay. */
export const WALK_TIME_SCALE = 1.5;
/**
 * Owner 31 Oct 14:30 (oasis far off, walk toward it): Pong waits at camp (CAMP_AT, facing the oasis) until a Run, then
 * walks in to the program's start in WALK_IN_S at most (4 m: the walk clip sped up to keep his feet planted), so the
 * walk in never holds the replay up for long; the program's own legs then keep their pace.
 */
export const WALK_IN_S = 2.8;
/**
 * Owner 31 Oct 14:30 (no celebrating motion when the sparkles come): once he stands on the found oasis Pong cheers for
 * CHEER_S, CHEER_UP.length happy hops, each a crouch (squashed) then a jump (stretched as he rises and falls), higher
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

/** The play area's faint grid every 1 m with the axis numbers, on a clear canvas laid over the sand (null without a document). */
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
  ctx.fillStyle = 'rgba(90,62,30,.62)'; ctx.font = `600 ${Math.round(px * 0.2)}px system-ui, sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'top';
  for (let m = -4; m <= 4; m++) if (m) ctx.fillText(String(m * CELL), X(m), Y(0) + px * 0.06);
  ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  for (let m = -3; m <= 3; m++) if (m) ctx.fillText(String(m * CELL), X(0) + px * 0.07, Y(m));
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
  toon(color: number): THREE.MeshToonMaterial;
  /** Applies a new state; returns true when something now animates. */
  set(state: DesertState): boolean;
  /** Advances the animation by dt seconds; true while anything still moves. */
  tick(dt: number): boolean;
  /** Where Pong stands now (Scratch steps), how high he is, how much faster than his pace he walks (rate), and how long
   * the leg he is on lasts at his pace (span, s; 0 at rest). */
  pose(): { x: number; y: number; lift: number; moving: boolean; hop: boolean; rate: number; span: number };
  /** Pong's walking pace in m/s (from the walk clip's contract once his model is scaled). */
  setPace(pace: number): void;
  /** Pong's footprint on the sand (m, in his own frame; one number when he is round), so the grass stops short of him and
   * the gap line runs past him, and how tall he is (m), so a goal just up the map is not hidden behind his head. */
  setReach(reach: number | Footprint, tall?: number): void;
  readonly state: OasisState;
  /** The drawn oasis radius (m). */
  readonly radius: number;
  /** Footprints shown now, whether Pong has arrived, and whether he is cheering on the found oasis now. */
  readonly prints: number; readonly settled: boolean; readonly cheering: boolean;
  /** The gap marker's number spot on the sand (null unless shown). */
  readonly gapAt: { x: number; z: number } | null;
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
 * The scene graph: the sand with its grid, the dunes around it, the camp (tent, Nana's spot, Pong waiting), the oasis at
 * the goal (grass, pond, three palms behind it away from Pong, an exact target stake with a red pennant; in full view but
 * hazed before it is found, sparkles once found), Pong's footprints, and a wrong stop's gap marker (a dashed measure line
 * with end ticks and a red cross under Pong). Every geometry, material and texture it makes is disposed by dispose().
 */
export function buildDesert({ tier = 'medium' as Tier, ground = true, look = 'classic' as Look } = {}): Desert {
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
  if (gridMap) {
    textures.push(gridMap);
    const grid = new THREE.Mesh(flatGeo(new THREE.PlaneGeometry(W, D)), paint(new THREE.MeshBasicMaterial({ map: gridMap, transparent: true, depthWrite: false })));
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

  // The oasis at the goal: a grass ring and the pond inside it (scaled to the radius), the palms behind it, the stake.
  // (Named so it never shadows the art's own `oasis` mesh, README.md.)
  const oasis = new THREE.Group(); oasis.name = 'oasis-spot'; oasis.visible = false; root.add(oasis);
  // Opaque in every state (Owner 31 Oct 14:30: in full view far off); the haze before it is found is a tint (colour()).
  const tints = new Map<{ color: THREE.Color }, THREE.Color>();
  const tinted = <T extends { color: THREE.Color }>(made: T) => { tints.set(made, made.color.clone()); return made; };
  const grassMat = tinted(toon(GRASS)), waterMat = toon(WATER), shineMat = tinted(paint(new THREE.MeshBasicMaterial({ color: 0xbfeeff })));
  const pool = new THREE.Group(); pool.name = 'pool'; oasis.add(pool);
  const grass = new THREE.Mesh(flatGeo(new THREE.RingGeometry(0.558, 1, low ? 28 : 40)), grassMat); grass.position.y = 0.006; grass.name = 'grass';
  const pond = new THREE.Mesh(flatGeo(new THREE.CircleGeometry(POND_SHARE + 0.05, low ? 24 : 32)), waterMat); pond.position.y = 0.01; pond.name = 'pond';
  const shine = new THREE.Mesh(flatGeo(new THREE.RingGeometry(0.14, 0.186, 20)), shineMat); shine.position.set(-0.28, 0.012, 0.19); shine.name = 'shine';
  pool.add(grass, pond, shine);
  // The exact target: a thin stake with a small red pennant (pointing away from Pong) and a dark dot at its foot.
  const stake = new THREE.Mesh(keep(new THREE.CylinderGeometry(0.012, 0.012, 0.64, 6).translate(0, 0.32, 0)), toon(STAKE)); stake.name = 'stake';
  const pennantGeo = keep(new THREE.ShapeGeometry(new THREE.Shape([new THREE.Vector2(0, 0), new THREE.Vector2(0.21, -0.064), new THREE.Vector2(0, -0.128)])));
  const pennantMat = toon(PENNANT); pennantMat.side = THREE.DoubleSide;
  const pennant = new THREE.Mesh(pennantGeo, pennantMat); pennant.position.y = 0.632; pennant.name = 'pennant';
  const dot = new THREE.Mesh(flatGeo(new THREE.CircleGeometry(0.028, 16)), paint(new THREE.MeshBasicMaterial({ color: STAKE }))); dot.position.y = 0.014;
  const target = new THREE.Group(); target.name = 'target'; target.add(stake, pennant, dot); oasis.add(target);
  // Palms (desert3d.html: five trunk pieces leaning back, seven leaves): instanced, so all three are two draw calls.
  const trunkMat = tinted(toon(0xffffff)), leafMat = tinted(toon(0xffffff));
  const trunks = many(keep(new THREE.CylinderGeometry(0.026, 0.032, 1, low ? 5 : 7)), trunkMat, PALMS.length * 5);
  const leaves = many(keep(new THREE.ConeGeometry(0.055, 0.42, 4)), leafMat, PALMS.length * 7);
  trunks.name = 'palm-trunks'; leaves.name = 'palm-leaves'; oasis.add(trunks, leaves);
  const palmScale = 0.8; // the mock's units to metres
  const trunkColour = new THREE.Color(0x8a5a2b), leafColours = [new THREE.Color(0x57a843), new THREE.Color(0x3f8f3a)];
  const palmMatrix = new THREE.Matrix4(), part = new THREE.Object3D();
  const placePalms = (side: number, radius: number) => {
    const k = radius / (9 / CELL);
    PALMS.forEach(([across, back, height], p) => {
      // Height in the mock's units; the lean is the mock's (lx, lz), away from Pong and back.
      const h = height / palmScale, lx = -side * [0.5, 0.2, 0.9][p]!, lz = -[0.85, 1, 0.4][p]!;
      place.position.set(-side * across * k, 0, -back * k); place.rotation.set(0, 0, 0); place.scale.setScalar(palmScale); place.updateMatrix(); palmMatrix.copy(place.matrix);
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
  // Found: a ring of sparkles over the water (instanced, one draw call).
  const SPARKS = 8;
  const sparks = many(keep(new THREE.OctahedronGeometry(0.048)), paint(new THREE.MeshBasicMaterial({ color: 0xfff7b0, transparent: true })), SPARKS); sparks.name = 'sparkles'; oasis.add(sparks);
  // A wrong stop: a dashed measure line with end ticks and faint guides, and a red cross on the sand under Pong.
  const unit = flatGeo(new THREE.PlaneGeometry(1, 1));
  const ink = many(unit, paint(new THREE.MeshBasicMaterial({ color: INK, depthWrite: false })), 160); ink.name = 'gap-line';
  const guides = many(unit, paint(new THREE.MeshBasicMaterial({ color: INK, transparent: true, opacity: 0.45, depthWrite: false })), 2);
  const cross = many(unit, paint(new THREE.MeshBasicMaterial({ color: CROSS, depthWrite: false })), 2); cross.name = 'cross';
  const marker = new THREE.Group(); marker.name = 'gap'; marker.visible = false; marker.add(ink, guides, cross); root.add(marker);
  /** A flat strip on the sand from (ax, az) to (bx, bz), `width` m wide, `y` m up. */
  const strip = (mesh: THREE.InstancedMesh, ax: number, az: number, bx: number, bz: number, width: number, y: number) => {
    const length = Math.hypot(bx - ax, bz - az); if (length < 1e-6 || mesh.count >= mesh.instanceMatrix.count) return;
    place.position.set((ax + bx) / 2, y, (az + bz) / 2); place.rotation.set(0, Math.atan2(-(bz - az), bx - ax), 0); place.scale.set(length, 1, width); place.updateMatrix();
    mesh.setMatrixAt(mesh.count++, place.matrix);
  };
  let reach = 0.2, tall: number = CAST.pong.height, facing = 90;
  let body: Footprint = { minX: -reach, maxX: reach, minZ: -reach, maxZ: reach }; let gapAt: { x: number; z: number } | null = null;
  const drawGap = (goal: Point, end: Point) => {
    ink.count = guides.count = cross.count = 0;
    const line = gapLine(goal, end, reach); gapAt = line?.label ?? null;
    if (line) {
      const { from, to } = line; const length = Math.hypot(to.x - from.x, to.z - from.z); const ux = (to.x - from.x) / length, uz = (to.z - from.z) / length;
      const dash = 0.048;
      for (let s = 0; s < length - 0.004; s += dash * 2) { const e = Math.min(length, s + dash); strip(ink, from.x + ux * s, from.z + uz * s, from.x + ux * e, from.z + uz * e, 0.021, 0.03); }
      for (const end of [from, to]) strip(ink, end.x - uz * 0.072, end.z + ux * 0.072, end.x + uz * 0.072, end.z - ux * 0.072, 0.021, 0.03);
      if (line.guides) {
        const g = toM(goal[0], goal[1]), p = toM(end[0], end[1]);
        strip(guides, g.x, g.z, from.x, from.z, 0.01, 0.027); strip(guides, p.x, p.z, to.x, to.z, 0.01, 0.027);
      }
      const p = toM(end[0], end[1]);
      for (const turn of [Math.PI / 4, -Math.PI / 4]) {
        place.position.set(p.x, 0.021, p.z); place.rotation.set(0, turn, 0); place.scale.set(0.32, 1, 0.048); place.updateMatrix(); cross.setMatrixAt(cross.count++, place.matrix);
      }
    }
    ink.instanceMatrix.needsUpdate = guides.instanceMatrix.needsUpdate = cross.instanceMatrix.needsUpdate = true;
  };

  // Owner 31 Oct 14:30 (oasis far off, walk toward it): every route starts at camp, where Pong waits until a Run.
  const walker = createWalker(CAMP_AT, 90);
  let before: Walks = [[CAMP_AT]];
  let totalWalk = 0; let left = 0; // metres of walking in the target route, and still to go
  let state: OasisState = 'hidden'; let reveal = Infinity; let radius = 9 / CELL; let goal: Point | null = null; let end: Point = [0, 0];
  /** Where Pong comes to rest: the sprite's stop on a run, else camp (the palms and pennant turn away from it). */
  let standAt: Point = CAMP_AT;
  /** Seconds into the found cheer (Infinity unless found; it waits at 0 until Pong arrives). */
  let cheer = Infinity;
  /** The found reveal after Pong arrives: the haze lifts in CLEAR_S, the sparkles rise from SPARK_FROM to REVEAL_S. */
  const REVEAL_S = 1.2, CLEAR_S = 0.5, SPARK_FROM = 0.25;

  /**
   * GPT's oasis once dressed (README.md): one skinned mesh whose joints are the water, the grass, the stake (with its pennant
   * and target ring) and the three palms on the far side (-Z), each scaled about its pivot. The palms swing aside (their
   * pivots turned about the goal) when Pong stands beyond the goal. The joints stay at rest size (Owner 31 Oct 14:30: in
   * view from the start; the art's `oasis-reveal` grow is never played); only the stake hides, under Pong.
   */
  let art: { water: THREE.Object3D; grass: THREE.Object3D; palms: THREE.Object3D[]; rest: THREE.Vector3[]; stake: THREE.Object3D } | null = null;
  let dressed = false;
  /** The stake joint's size: 1, or smaller when even its target ring would reach past a very small oasis. */
  let stakeFit = 1;
  /** The art oasis at the drawn radius: the water and grass shrink to fit the gap (the clarity rule), the palms keep their size. */
  const sizeArt = () => {
    if (!art) return;
    const k = Math.min(1, radius / OASIS_ART.ground);
    art.water.scale.setScalar(Math.max(1e-3, k)); art.grass.scale.setScalar(Math.max(1e-3, k));
    for (const palm of art.palms) palm.scale.setScalar(1);
    stakeFit = Math.min(1, radius / OASIS_ART.ring);
  };
  const Y_AXIS = new THREE.Vector3(0, 1, 0);
  const sky = new THREE.Color(SKY), water = new THREE.Color(WATER), waterFound = new THREE.Color(WATER_FOUND);
  /** The oasis's colours `haze` (0..1) of the way to HAZE toward the sky, its water `bright` (0..1) of the way to the found blue. */
  const colour = (haze: number, bright: number) => {
    for (const [made, base] of tints) made.color.copy(base).lerp(sky, HAZE * haze);
    waterMat.color.copy(water).lerp(waterFound, bright).lerp(sky, HAZE * haze);
  };
  /** Hazed far off before it is found (a mirage), clear at a wrong stop, and found: hazed until Pong arrives, then clearing. */
  const tint = () => {
    if (state === 'found') { const e = ease(Math.min(reveal, REVEAL_S) / CLEAR_S); colour(1 - e, e); }
    else colour(state === 'mirage' ? 1 : 0, 0);
  };
  /** Pong where the walker has him, his body lifted by a hop and moved by the cheer (cheerPose: still outside it). */
  const putPong = () => {
    const now = walker.pose(), m = toM(now.x, now.y), c = cheerPose(cheer);
    pong.position.set(m.x, 0, m.z); pongBody.position.y = now.lift + c.lift; pongBody.rotation.y = c.spin;
    const y = 1 - c.squash, xz = 1 / Math.sqrt(y); pongBody.scale.set(xz, y, xz);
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
  /**
   * The found reveal (u seconds after Pong arrives): the haze lifts and the water brightens, then the sparkles rise. Nothing
   * grows from 0 (Owner 31 Oct 14:30: the oasis was in view all along; finding it is getting there).
   */
  const showFound = (u: number) => {
    tint();
    sparks.count = u < SPARK_FROM ? 0 : SPARKS;
    for (let i = 0; i < SPARKS; i++) {
      const a = (i / SPARKS) * Math.PI * 2, rise = ease((u - SPARK_FROM) / (REVEAL_S - SPARK_FROM));
      place.position.set(Math.cos(a) * 0.36, (0.56 + (i % 3) * 0.12) * rise, Math.sin(a) * 0.36); place.rotation.set(0, a, 0); place.scale.setScalar(Math.max(1e-3, rise)); place.updateMatrix();
      sparks.setMatrixAt(i, place.matrix);
    }
    sparks.instanceMatrix.needsUpdate = true;
  };
  let step = '';
  /** The oasis at the goal for the state now: its size, the palms and pennant away from Pong, hazed far off, the gap. */
  const shape = () => {
    oasis.visible = !!goal;
    if (!goal) { gapAt = null; return; }
    const side = pongSide(goal[0], standAt[0]);
    oasis.position.copy(at(goal));
    const wrongStop = state === 'wrong' ? end : undefined;
    radius = oasisRadius(goal, WRONG_ENDS[step] ?? [], wrongStop, wrongStop ? reachOf(body, facing, goal, wrongStop) : reach, tall / Math.tan(PLAY_PITCH));
    pool.scale.set(radius, 1, radius);
    placePalms(side, radius);
    // The pennant points away from Pong (the art's pennant points +X before it turns).
    pennant.rotation.y = side < 0 ? 0.4 : Math.PI - 0.4;
    tint();
    if (art) {
      sizeArt();
      // The stake joint turns the pennant (along +X in the art) away from Pong; its target ring is round, so only that shows.
      art.stake.rotation.y = side < 0 ? 0.4 : Math.PI - 0.4;
      // The palms stand on the far side (-Z), mostly to +X in the art (7fbaf5a0, clear of x ±0.4 m): mirrored when Pong is right of the goal, and
      // turned aside when he is beyond it, so they are always on the side away from him and he never stands in them.
      const beyond = standAt[1] - goal[1] > Math.abs(standAt[0] - goal[0]);
      const swing = beyond ? (side > 0 ? Math.PI / 2 : -Math.PI / 2) : 0;
      art.palms.forEach((palm, i) => {
        const rest = art!.rest[i]!;
        palm.position.set(side > 0 ? -rest.x : rest.x, rest.y, rest.z).applyAxisAngle(Y_AXIS, swing);
      });
    }
    drawGap(goal, end);
  };
  /** The stake and the gap marker follow Pong: the stake hides once he stands on it, the marker once he stands on the stop. */
  const follow = () => {
    const now = walker.pose();
    const there = !walker.busy;
    target.visible = !(goal && there && now.x === goal[0] && now.y === goal[1]);
    // The art's stake hides by its joint going to 0 (README.md); that hides its outline and target ring too.
    if (art) art.stake.scale.setScalar(target.visible ? stakeFit : 0);
    // Only on the stop it measures: never while he waits at camp (a wrong Check with no Run on screen).
    marker.visible = state === 'wrong' && there && now.x === end[0] && now.y === end[1] && !!gapAt;
  };

  return {
    root, pong, pongBody, nana, oasis, toon,
    get state() { return state; },
    get radius() { return radius; },
    get prints() { return prints.count; },
    get settled() { return !walker.busy; },
    get cheering() { return !walker.busy && cheer < CHEER_S; },
    get gapAt() { return marker.visible ? gapAt : null; },
    set(next) {
      // Owner 31 Oct 14:30 (oasis far off, walk toward it): the route is camp, then the run's walks (sprite.ts: each run
      // starts at 0, 0); with no run on screen Pong waits at camp facing the oasis. The chip, caption and checks keep the
      // sprite's own x and y (Stage3D.tsx); camp is never a Scratch point, only where Pong walks in from.
      const run = next.walks.length > 0 && next.walks[0]!.length > 0;
      const route: Walks = run ? [[CAMP_AT, ...next.walks[0]!], ...next.walks.slice(1)] : [[CAMP_AT]];
      end = [next.sprite.x, next.sprite.y]; facing = next.sprite.direction;
      const stand: Point = run ? end : CAMP_AT, face = run ? facing : 90;
      let prior = before, legs = pathBetween(prior, route);
      // A run's first frame (Pong at its start) that does not carry on from the frame shown walks in from camp again, not a
      // jump to the start: a new Run checked straight from a finished one, a saved run, Back to the first frame.
      if (!legs && run && next.walks.length === 1 && next.walks[0]!.length === 1) { prior = [[CAMP_AT]]; walker.place(CAMP_AT, 90); legs = pathBetween(prior, route); }
      // The walk in (the leg from camp itself) is timed, WALK_IN_S at most, outside the lag rule; the program's legs queue
      // behind it. The fix step (go to x:100 y:0, change x by -30; the answer -50) walks in toward the oasis to 0, 0, jumps
      // its go to high over the oasis to 100, 0 (hopOf, scratch3d.ts: never a trudge through the water), and its last leg walks
      // back toward the oasis: the program is the child's, unchanged; only how Pong travels it is staged.
      const first = legs?.[0];
      if (legs && first && first.from === CAMP_AT && !first.hop) {
        const metres = Math.hypot(first.to[0] - first.from[0], first.to[1] - first.from[1]) / CELL;
        legs = [{ ...first, seconds: Math.min(WALK_IN_S, metres / walker.pace) }, ...legs.slice(1)];
      }
      const lands = legs && legs.length ? legs.at(-1)!.to : prior.at(-1)!.at(-1)!;
      printList = footprints(route, printSpacing, printSway);
      totalWalk = walkingMetres(route.flatMap(walk => walk.slice(1).map((to, k): Segment => ({ from: walk[k]!, to, hop: false }))));
      if (!legs || lands[0] !== stand[0] || lands[1] !== stand[1]) walker.place(stand, face);
      else walker.walk(legs, face);
      left = walker.walkLeft();
      before = route; standAt = stand;
      const was = state;
      state = oasisState({ goal: next.goal, at: next.sprite, pass: next.pass, notYet: next.notYet });
      goal = next.goal ? [next.goal.x, next.goal.y] : null; step = next.step ?? '';
      // Found: the reveal and the cheer start once Pong arrives (tick); any other state stops both, and he stands still.
      if (state === 'found' && was !== 'found') { reveal = 0; cheer = 0; }
      else if (state !== 'found') { reveal = Infinity; cheer = Infinity; sparks.count = 0; }
      shape();
      if (state === 'found') showFound(Math.min(reveal, REVEAL_S));
      putPong(); showPrints(); follow();
      return walker.busy || reveal < REVEAL_S || cheer < CHEER_S;
    },
    tick(dt) {
      if (walker.busy) walker.step(dt);
      left = walker.walkLeft();
      // Owner 31 Oct 14:30 (no celebrating motion when the sparkles come): the cheer plays once he stands on the found oasis.
      if (!walker.busy && cheer < CHEER_S) cheer = Math.min(CHEER_S, cheer + dt);
      const now = putPong();
      // Pong turns the short way round to face where he walks, then the sprite's own direction once he stops.
      const want = shortTurn(pong.rotation.y, headingY(now.facing));
      pong.rotation.y += (want - pong.rotation.y) * Math.min(1, dt * 12);
      const turning = Math.abs(want - pong.rotation.y) > 0.01;
      if (!turning) pong.rotation.y = want;
      showPrints(); follow();
      // The found reveal waits for Pong to arrive (the verdict never waits for it).
      if (reveal < REVEAL_S && !walker.busy) { reveal = Math.min(REVEAL_S, reveal + dt); showFound(reveal); }
      return walker.busy || turning || reveal < REVEAL_S || cheer < CHEER_S;
    },
    pose() { const now = walker.pose(); return { x: now.x, y: now.y, lift: now.lift, moving: now.moving, hop: now.hop, rate: walker.rate, span: now.span }; },
    setPace(pace) { walker.pace = pace; },
    setReach(value, height) {
      const box = typeof value === 'number' ? { minX: -value, maxX: value, minZ: -value, maxZ: value } : value;
      const most = Math.max(-box.minX, box.maxX, -box.minZ, box.maxZ);
      if (!(most > 0 && Number.isFinite(most))) return;
      reach = most; body = box; if (height !== undefined && height > 0 && Number.isFinite(height)) tall = height;
      shape(); follow();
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
      // The oasis, its origin at the goal: one skinned mesh and its baked outline (one opaque material, hazed far off by
      // tint()), driven by its joints. It is never outlined again (the shell is baked) and never culled (its joints move off
      // the bind pose: the palms swing aside, the stake goes to 0 under Pong).
      const o = scenery.oasis; o.updateMatrixWorld(true);
      const find = (name: string) => o.getObjectByName(name);
      const water = find(names.oasis.water), grass = find(names.oasis.grass), stakeArt = find(names.oasis.stake);
      const palms = names.oasis.palms.map(find).filter((each): each is THREE.Object3D => !!each);
      const skins = meshesOf(o);
      if (water && grass && stakeArt && palms.length === names.oasis.palms.length && skins.length) {
        repaint(o, from => tinted(plain(from)));
        for (const skin of skins) skin.frustumCulled = false;
        target.clear();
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

export interface DesertView {
  set(state: DesertState): void;
  bird(on: boolean): void;
  dispose(): void;
}

/**
 * Draws the desert into `canvas` on the shared loop. `onFrame` gets the overlay points and screen boxes after every drawn
 * frame (the speech bubbles and labels are HTML, Stage3D.tsx). `onLost` means "show the 2D stage": the context was lost,
 * the probe measured Lite, or a model failed to load.
 */
export function mountDesert(canvas: HTMLCanvasElement, options: { onFrame: (frame: DesertFrame) => void; onReady?: () => void; onLost: () => void }): DesertView {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: antialiasFor(), powerPreference: 'default' });
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  const look = pageLook(); lookRenderer(renderer, look);
  const scene = new THREE.Scene(); scene.background = new THREE.Color(SKY); scene.fog = new THREE.Fog(SKY, 14, 34);
  const camera = new THREE.PerspectiveCamera(34, 4 / 3, 0.1, 80);
  let pitch = PLAY_PITCH, pitchFrom = PLAY_PITCH, pitchTo = PLAY_PITCH, swing = 1;
  // c0a: the camera frames ACTION and follows the run: a Run that goes past it eases the view out to keep Pong in it, and
  // the next Run that stays inside eases it back in (FOLLOW_S). A resize or the view's swing places it at once.
  let keep: readonly THREE.Vector3[] = FRAMED, keptFor: Walks | null = null;
  let shot: Shot = fitCamera(camera, pitch), from: Shot = shot, to: Shot = shot, follow = 1;
  const reframe = (glide: boolean) => {
    const next = fitCamera(camera, pitch, 0.95, keep);
    if (!glide) { shot = to = next; follow = 1; }
    else if (Math.abs(next.distance - to.distance) > 1e-3 || Math.abs(next.shift - to.shift) > 1e-4 || next.aim.distanceTo(to.aim) > 1e-3) { from = shot; to = next; follow = 0; }
    placeCamera(camera, pitch, shot);
  };
  let disposed = false; let cast: { pong?: CastMember; nana?: CastMember } = {};
  let pongClip = ''; let gesture: { pong?: string; nana?: string } = {}; let pongScale = 1;
  const boxes = { pong: new THREE.Box3(), nana: new THREE.Box3() };
  const sun = new THREE.DirectionalLight(0xfff0d0, 1.9); sun.position.set(3, 7, 4);
  scene.add(new THREE.HemisphereLight(0xfff6e2, 0xc9a26a, 1.5), sun);
  const loop = createRenderLoop({
    canvas, renderer, deferProbe: true,
    draw: () => renderer.render(scene, camera),
    resize: (width, height) => { camera.aspect = width / height; reframe(false); },
    onLost: () => { if (!disposed) options.onLost(); },
    onReady: options.onReady,
    onFrame: () => options.onFrame(frame()),
  });
  const desert = buildDesert({ tier: loop.tier, look }); scene.add(desert.root);
  reframe(false);

  const v = new THREE.Vector3();
  const project = (point: THREE.Vector3): Anchor => {
    v.copy(point).project(camera);
    const width = canvas.clientWidth, height = canvas.clientHeight;
    return { x: ((v.x + 1) / 2) * width, y: ((1 - v.y) / 2) * height, on: v.z < 1 && Math.abs(v.x) <= 1.05 && Math.abs(v.y) <= 1.05 };
  };
  const frame = (): DesertFrame => {
    const pose = desert.pose(); const p = toM(pose.x, pose.y);
    const g = desert.oasis.position; const gap = desert.gapAt;
    const width = canvas.clientWidth, height = canvas.clientHeight;
    const pongTop = boxes.pong.isEmpty() ? CAST.pong.height : boxes.pong.max.y, nanaTop = boxes.nana.isEmpty() ? CAST.nana.height : boxes.nana.max.y;
    return {
      anchors: {
        pong: project(new THREE.Vector3(p.x, pose.lift + pongTop + 0.08, p.z)),
        nana: project(new THREE.Vector3(desert.nana.position.x, nanaTop + 0.08, desert.nana.position.z)),
        camp: project(at(TENT_AT, 1.0)),
        goal: project(new THREE.Vector3(g.x, 0.82, g.z)),
        gap: gap ? project(new THREE.Vector3(gap.x, 0, gap.z)) : { x: 0, y: 0, on: false },
      },
      boxes: {
        pong: cast.pong ? screenBox(boxes.pong, desert.pongBody, camera, width, height) : null,
        nana: cast.nana ? screenBox(boxes.nana, desert.nana, camera, width, height) : null,
        oasis: desert.oasis.visible ? screenDisc(desert.radius, desert.oasis, camera, width, height) : null,
      },
      prints: desert.prints, settled: desert.settled, gap: !!gap, cheering: desert.cheering,
    };
  };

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
  // The scenery and the cast come in together (one swap from the stand-ins); any failed model shows the 2D stage.
  const scenery = (urls: typeof SCENERY.desert) => loadModel(modelFor(urls, tier)).then(gltf => gltf.scene.clone(true));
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
    const b = boxes.pong; desert.setReach({ minX: b.min.x, maxX: b.max.x, minZ: b.min.z, maxZ: b.max.z }, b.max.y);
    loop.idle(dt => { cast.pong?.advance(dt); cast.nana?.advance(dt); });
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
    if (clip !== pongClip && cast.pong) {
      pongClip = clip;
      if (clip === 'walk') { if (!play('pong', 'walk', { loop: true, speed: timeScale })) play('pong', 'hop', { loop: true, speed: timeScale }); }
      // The hop clip fits the jump (hopOf: a long go to jumps longer, Owner 31 Oct 14:30), at the walker's rate.
      else if (clip === 'hop') play('pong', 'hop', { fit: pose.span / Math.max(1e-6, pose.rate) });
      else if (gesture.pong) { play('pong', gesture.pong); gesture.pong = undefined; }
      else play('pong', 'idle', { loop: true });
    } else if (clip === 'walk') cast.pong?.speed?.(timeScale);
    if (!pose.moving && gesture.nana) { play('nana', gesture.nana); gesture.nana = undefined; }
    cast.pong?.advance(dt); cast.nana?.advance(dt);
    if (swing < 1) { swing = Math.min(1, swing + dt / 0.45); pitch = pitchFrom + (pitchTo - pitchFrom) * ease(swing); reframe(false); }
    else if (follow < 1) {
      follow = Math.min(1, follow + dt / FOLLOW_S); const u = ease(follow);
      shot = { aim: from.aim.clone().lerp(to.aim, u), distance: from.distance + (to.distance - from.distance) * u, shift: from.shift + (to.shift - from.shift) * u };
      placeCamera(camera, pitch, shot);
    }
    return moving || swing < 1 || follow < 1;
  };

  return {
    set(state) {
      const was = desert.state;
      desert.set(state);
      if (state.walks !== keptFor) { keptFor = state.walks; keep = framedWith([...state.walks, [[state.sprite.x, state.sprite.y]]]); reframe(true); }
      const now = desert.state;
      if (now !== was) {
        if (now === 'found') gesture = { pong: 'wave', nana: 'wave' };
        else if (now === 'wrong') gesture = { pong: 'pop-point' };
        else gesture = {};
        if (!desert.pose().moving) pongClip = '';
      }
      animate();
    },
    bird(on) { pitchFrom = pitch; pitchTo = on ? BIRD_PITCH : PLAY_PITCH; swing = 0; animate(); },
    dispose() {
      if (disposed) return;
      disposed = true;
      cast.pong?.dispose(); cast.nana?.dispose(); cast = {};
      desert.dispose(); scene.clear();
      loop.dispose();
    },
  };
}
