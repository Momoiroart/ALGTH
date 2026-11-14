// Desert sandstorm (Owner 31 Oct 19:17, relayed by Relief): a procedural three.js storm that hides the oasis until the
// program stops Pong on the right spot, then blows away from him. Three draw calls, no textures and no downloads: soft
// dust puffs (flat discs that fade to their rims, one instanced mesh), wind streaks (one instanced mesh) and a soft veil
// (one sheet, its alpha per vertex). It is built without a renderer, so the tests build it in Node; the wiring into the
// desert (where it covers, the ruler, the reveal) is Claude's, in desert3d.ts.
import * as THREE from 'three';
import type { Tier } from '@algorithmics/stage3d';

/** Instances per tier (Low draws about half the dust) and the veil's grid step in m (Low a coarser sheet). */
export const STORM_COUNTS: Record<Tier, { puffs: number; streaks: number; veilStep: number }> = {
  high: { puffs: 180, streaks: 80, veilStep: 0.16 },
  medium: { puffs: 140, streaks: 60, veilStep: 0.16 },
  low: { puffs: 70, streaks: 24, veilStep: 0.25 },
  lite: { puffs: 70, streaks: 24, veilStep: 0.25 },
};
/** The veil's height (m): over the oasis art, under Pong's head. */
export const VEIL_Y = 0.45;
/**
 * How far toward the camera (+z) the clear zone leans per metre of height: the play view looks down at 52°, so dust h m up
 * hides the sand h / tan 52° nearer the camera. The bird's-eye view needs no lean; it does no harm there.
 */
export const PARALLAX = 1 / Math.tan((52 * Math.PI) / 180);
/** Warm sand: the puffs' tints, the streaks and the veil. */
export const STORM_COLOURS = { puffs: [0xe8cd96, 0xd9b77c, 0xc9a46a, 0xf0d9a8], streak: 0xf6e6c0, veil: 0xe2c28a } as const;
/** The soft edge inside the cover box (m), and how far the dust blows out on clearFrom (m). */
export const EDGE = 0.6, SPREAD = 3;
const PUFF_R = [0.35, 0.7] as const, PUFF_Y = [0.06, 1.0] as const, PUFF_V = [0.25, 0.55] as const;
const STREAK_LEN = [0.5, 1.1] as const, STREAK_W = 0.035, STREAK_Y = [0.08, 0.8] as const, STREAK_V = [1.2, 2.2] as const;
const OPACITY = { puffs: 0.55, streaks: 0.6, veil: 0.78, still: 0.86 } as const;
const BOB = 0.04, BOB_RATE = 0.9, MAX_SEGMENTS = 160;

export interface SandstormOptions { tier?: Tier; reduced?: boolean }
export interface Sandstorm {
  /** The storm's meshes (puffs, streaks, veil); add it to the scene. Its `visible` is the caller's (Claude 19:24). */
  group: THREE.Group;
  /** False after cover() and reset(); true once a clearFrom() has finished (at once under reduced motion). */
  readonly cleared: boolean;
  /** Full cover of the box minX..maxX by minZ..maxZ (world m), the dust scattered in it afresh. */
  cover(minX: number, maxX: number, minZ: number, maxZ: number): void;
  /** Thins the dust in a zone of radius r m round (x, z), leaning toward the camera (PARALLAX); r <= 0 removes it. Cheap
   *  to call every frame: it redraws only when the zone moves. */
  keepClear(x: number, z: number, r: number): void;
  /** Blows the storm away from (x, z) over `seconds`, then hides its meshes; a cut under reduced motion or for seconds <= 0. */
  clearFrom(x: number, z: number, seconds: number): void;
  /** Full cover again at once (no blow-in), the dust where it started; the clear zone stays. */
  reset(): void;
  /** Moves the storm on `dt` s; true while it still moves (draw another frame), false when still or gone. */
  update(dt: number): boolean;
  dispose(): void;
}

interface Mote { x: number; y: number; z: number; size: number; speed: number; phase: number }

const clamp01 = (u: number) => Math.min(1, Math.max(0, u));
const smooth = (from: number, to: number, x: number) => { const u = clamp01((x - from) / (to - from || 1e-6)); return u * u * (3 - 2 * u); };
const ease = (u: number) => 1 - (1 - clamp01(u)) ** 3;
/** A small seeded random (mulberry32): the same storm every time, so a replay or a screenshot looks the same. */
const seeded = (seed: number) => () => {
  seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
/** Gives `geometry` an RGBA colour per vertex, white, with the alpha `alpha(i)` gives (vertex alpha: soft with no texture). */
function withAlpha(geometry: THREE.BufferGeometry, alpha: (i: number) => number) {
  const n = geometry.getAttribute('position').count, rgba = new Float32Array(n * 4).fill(1);
  for (let i = 0; i < n; i++) rgba[i * 4 + 3] = alpha(i);
  geometry.setAttribute('color', new THREE.BufferAttribute(rgba, 4));
  return geometry;
}
const basic = (color: number, opacity: number) =>
  new THREE.MeshBasicMaterial({ color, vertexColors: true, transparent: true, opacity, depthWrite: false });

/** Builds the storm (see Sandstorm); it covers the play area (9.6 x 7.2 m round the origin) until cover() says otherwise. Its
 *  draw calls: the veil, the puffs, the streaks (none under reduced motion), so at most 3. */
export function createSandstorm({ tier = 'medium', reduced = false }: SandstormOptions = {}): Sandstorm {
  const counts = STORM_COUNTS[tier] ?? STORM_COUNTS.medium;
  const group = new THREE.Group(); group.name = 'sandstorm';
  // A flat disc facing up, opaque at its centre (vertex 0) and clear at its rim; a streak clear at both ends.
  const puffGeo = withAlpha(new THREE.CircleGeometry(1, 16).rotateX(-Math.PI / 2), i => (i === 0 ? 1 : 0));
  const streakGeo = withAlpha(new THREE.PlaneGeometry(1, 1, 2, 1).rotateX(-Math.PI / 2), i => (i % 3 === 1 ? 1 : 0));
  const puffMat = basic(0xffffff, OPACITY.puffs), streakMat = basic(STORM_COLOURS.streak, OPACITY.streaks);
  const veilMat = basic(STORM_COLOURS.veil, reduced ? OPACITY.still : OPACITY.veil);
  // Reduced motion: a still veil and still puffs; the streaks read as wind, so they are not drawn (show() keeps them off).
  const puffMesh = new THREE.InstancedMesh(puffGeo, puffMat, counts.puffs), streakMesh = new THREE.InstancedMesh(streakGeo, streakMat, counts.streaks);
  let box = { minX: -4.8, maxX: 4.8, minZ: -3.6, maxZ: 3.6 };
  /** The veil: one sheet over the box, VEIL_STEP m a square, its alpha soft at the edges, round Pong and on the blow-away. */
  const sheet = () => {
    const w = Math.max(0.01, box.maxX - box.minX), d = Math.max(0.01, box.maxZ - box.minZ);
    const across = Math.min(MAX_SEGMENTS, Math.max(1, Math.ceil(w / counts.veilStep))), deep = Math.min(MAX_SEGMENTS, Math.max(1, Math.ceil(d / counts.veilStep)));
    return withAlpha(new THREE.PlaneGeometry(w, d, across, deep).rotateX(-Math.PI / 2), () => 1);
  };
  const veil = new THREE.Mesh(sheet(), veilMat);
  puffMesh.name = 'storm-puffs'; streakMesh.name = 'storm-streaks'; veil.name = 'storm-veil';
  // The veil first, then the dust over it (transparent, none writes depth); renderOrder at most 1, so the ruler (10) draws
  // over the storm (Claude 19:24).
  veil.renderOrder = 0; puffMesh.renderOrder = 1; streakMesh.renderOrder = 1;
  for (const mesh of [veil, puffMesh, streakMesh]) { mesh.frustumCulled = false; group.add(mesh); }

  const puffs: Mote[] = [], streaks: Mote[] = [];
  let keep: { x: number; z: number; r: number } | null = null;
  let clearing: { x: number; z: number; t: number; seconds: number; reach: number } | null = null;
  let time = 0, shaded = false, cleared = false, disposed = false;
  const place = new THREE.Object3D(), tint = new THREE.Color();

  const scatter = () => {
    const rand = seeded(19), between = ([a, b]: readonly [number, number]) => a + (b - a) * rand();
    const w = box.maxX - box.minX, d = box.maxZ - box.minZ;
    puffs.length = 0; streaks.length = 0;
    for (let i = 0; i < counts.puffs; i++) {
      puffs.push({ x: box.minX + w * rand(), z: box.minZ + d * rand(), y: between(PUFF_Y), size: between(PUFF_R), speed: between(PUFF_V), phase: rand() * Math.PI * 2 });
      puffMesh.setColorAt(i, tint.setHex(STORM_COLOURS.puffs[i % STORM_COLOURS.puffs.length]!).multiplyScalar(0.94 + 0.06 * rand()));
    }
    for (let i = 0; i < counts.streaks; i++) {
      streaks.push({ x: box.minX + w * rand(), z: box.minZ + d * rand(), y: between(STREAK_Y), size: between(STREAK_LEN), speed: between(STREAK_V), phase: rand() * Math.PI * 2 });
    }
    if (puffMesh.instanceColor) puffMesh.instanceColor.needsUpdate = true;
  };
  /** The wind blows east (+x); dust that leaves the box comes back in at its west edge. */
  const wrap = (x: number) => { const w = box.maxX - box.minX; return w > 0 ? box.minX + ((((x - box.minX) % w) + w) % w) : box.minX; };
  /** How far (x, z) is from the clear zone's line: from Pong's spot toward the camera by y x PARALLAX (dust y m up). */
  const sight = (x: number, z: number, y: number) => {
    if (!keep) return Infinity;
    const along = Math.min(y * PARALLAX, Math.max(0, z - keep.z));
    return Math.hypot(x - keep.x, z - keep.z - along);
  };
  const shadeVeil = (u: number) => {
    const position = veil.geometry.getAttribute('position'), color = veil.geometry.getAttribute('color') as THREE.BufferAttribute;
    const ring = clearing ? u * clearing.reach : 0;
    for (let i = 0; i < position.count; i++) {
      const x = veil.position.x + position.getX(i), z = veil.position.z + position.getZ(i);
      let a = smooth(0, EDGE, Math.min(x - box.minX, box.maxX - x, z - box.minZ, box.maxZ - z));
      if (keep) a *= smooth(keep.r * 0.6, keep.r * 1.4, sight(x, z, VEIL_Y));
      if (clearing) a *= smooth(ring, ring + 1, Math.hypot(x - clearing.x, z - clearing.z));
      color.setW(i, a);
    }
    color.needsUpdate = true;
  };
  /**
   * Places every mote. A mote shrinks (k) near the box's east and west edges, as it blows away, and near the clear zone: k
   * is at most (distance - r) / its largest reach, so no dust ever reaches into the zone (the tests check it).
   */
  const lay = (mesh: THREE.InstancedMesh, motes: Mote[], reach: number, u: number, shape: (mote: Mote, k: number) => void) => {
    motes.forEach((mote, i) => {
      let x = mote.x, z = mote.z; const y = mote.y + (reduced ? 0 : Math.sin(time * BOB_RATE + mote.phase) * BOB);
      let k = smooth(0, EDGE, Math.min(x - box.minX, box.maxX - x));
      if (clearing) {
        const dx = x - clearing.x, dz = z - clearing.z, d = Math.hypot(dx, dz) || 1;
        x += (dx / d) * SPREAD * u; z += (dz / d) * SPREAD * u; k *= 1 - u;
      }
      if (keep) k = Math.min(k, clamp01((sight(x, z, y) - keep.r) / reach));
      place.position.set(x, y, z); shape(mote, k); place.updateMatrix(); mesh.setMatrixAt(i, place.matrix);
    });
    mesh.instanceMatrix.needsUpdate = true;
  };
  const draw = () => {
    const u = clearing ? ease(clearing.t / clearing.seconds) : 0, fade = 1 - u;
    puffMat.opacity = OPACITY.puffs * fade; streakMat.opacity = OPACITY.streaks * fade;
    veilMat.opacity = (reduced ? OPACITY.still : OPACITY.veil) * fade;
    lay(puffMesh, puffs, PUFF_R[1], u, (mote, k) => place.scale.set(mote.size * k, 1, mote.size * k));
    if (!reduced) lay(streakMesh, streaks, Math.hypot(STREAK_LEN[1] / 2, STREAK_W / 2), u, (mote, k) => place.scale.set(mote.size * k, 1, STREAK_W * k));
    if (!shaded || clearing) { shadeVeil(u); shaded = true; }
  };
  /** Shows or hides the three meshes (never the group: its `visible` is the caller's); the streaks stay off when reduced. */
  const show = (on: boolean) => { veil.visible = puffMesh.visible = on; streakMesh.visible = on && !reduced; };
  const finish = () => { clearing = null; cleared = true; show(false); };
  /** Full cover at once: the dust where it started, nothing blowing. */
  const restore = () => { clearing = null; cleared = false; time = 0; show(true); scatter(); shaded = false; draw(); };
  const place0 = () => veil.position.set((box.minX + box.maxX) / 2, VEIL_Y, (box.minZ + box.maxZ) / 2);
  place0(); restore();

  return {
    group,
    get cleared() { return cleared; },
    cover(minX, maxX, minZ, maxZ) {
      if (disposed || ![minX, maxX, minZ, maxZ].every(Number.isFinite)) return;
      box = { minX: Math.min(minX, maxX), maxX: Math.max(minX, maxX), minZ: Math.min(minZ, maxZ), maxZ: Math.max(minZ, maxZ) };
      veil.geometry.dispose(); veil.geometry = sheet(); place0();
      restore();
    },
    keepClear(x, z, r) {
      if (disposed) return;
      const next = Number.isFinite(x) && Number.isFinite(z) && r > 0 ? { x, z, r } : null;
      if (next === keep || (next && keep && Math.abs(next.x - keep.x) < 1e-4 && Math.abs(next.z - keep.z) < 1e-4 && Math.abs(next.r - keep.r) < 1e-4)) return;
      keep = next; shaded = false; if (!cleared) draw();
    },
    clearFrom(x, z, seconds) {
      if (disposed || cleared || clearing) return;
      if (reduced || !(seconds > 0) || !Number.isFinite(x) || !Number.isFinite(z)) { finish(); return; }
      const reach = Math.max(...[[box.minX, box.minZ], [box.minX, box.maxZ], [box.maxX, box.minZ], [box.maxX, box.maxZ]].map(([cx, cz]) => Math.hypot(cx! - x, cz! - z)));
      clearing = { x, z, t: 0, seconds, reach }; draw();
    },
    reset() { if (!disposed) restore(); },
    update(dt) {
      if (disposed || cleared || reduced) return false;
      const live = Number.isFinite(dt) && dt > 0 ? dt : 0, step = Math.min(live, 0.1); // a long gap must not jump the dust
      time += step;
      for (const mote of puffs) mote.x = wrap(mote.x + mote.speed * step);
      for (const mote of streaks) mote.x = wrap(mote.x + mote.speed * step);
      if (clearing && (clearing.t += live) >= clearing.seconds) { finish(); return false; }
      draw();
      return true;
    },
    dispose() {
      if (disposed) return;
      disposed = true; group.removeFromParent();
      puffMesh.dispose(); streakMesh.dispose();
      for (const geometry of [puffGeo, streakGeo, veil.geometry]) geometry.dispose();
      for (const material of [puffMat, streakMat, veilMat]) material.dispose();
    },
  };
}
