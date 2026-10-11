// Garden v3 (v3 plan §2): the Moon Garden close-up in real 3D on IslandStage3D. Depth, not a row: one winding path runs
// away into the haze (gardenLayout.ts), a plot appears only when its row opens, and the camera eases to the plot in focus
// while Tumtum lantern-puffs there (or walks to the neighbouring plot). A commit plays the neutral act (dig + plant, or
// one drip: the same for any value); the react follows the mark only (fits: the sprout grows; look again: a "?" stake;
// cannot check: the seed stays). Mok's fog lies over the unfinished end and lifts when the child's end check fits, with
// lanterns rising one by one. It reads only worldOf and the Director's stage: never a value, the run or the answer. The
// child's own texts, the plot buttons, the explorer and Mok stay DOM, placed from onLayout (as approved for C3). Budgets
// (DPR by tier, 24 fps idle cap, no shadow maps or bloom, render only while something moves) live in stage3d.ts.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { clone as cloneSkinned } from 'three/addons/utils/SkeletonUtils.js';
import type { World } from '../../stage/world.ts';
import type { DirectorStage } from './beat.ts';
import { bedGroups, plotLayout, plotSpot } from './gardenLayout.ts';
import { createStage } from './stage3d.ts';
import { buildGardenWorld, softTexture } from './gardenWorld.ts';

/** Where things land on the canvas, in CSS px from its top left: each clear plot by round, each bed's stake, the cast. */
export interface GardenLayout {
  plots: Record<number, { x: number; y: number }>;
  stakes: { bed: number; x: number; y: number }[];
  tumtum: { x: number; y: number }; fog: { x: number; y: number } | null;
}
export interface Garden3D {
  update(world: World, stage: DirectorStage): void;
  /** Where the child's pointer is across the island (-1 left to 1 right; 0 when it leaves): Tumtum turns a little toward it. */
  gaze(x: number): void;
  /** A tap on Tumtum (the count so far): a hop, and every third a spin. Never tied to an answer; ignored during a beat. */
  poke(count: number): void;
  /** The first-visit tour: a close-up of Tumtum and the fog, then the 1 s pull-back to the play view. */
  tour(step: 'close' | 'pull'): void;
  dispose(): void;
}

const SEED = 0xe8c27a, LEAF = 0x7ad08f, STEM = 0x2f7d45, BUD = 0xfff4c2, SOIL = 0x8a6440, PLOT = 0x6b4a2f, STONE = 0xd8cbb4, SIGN = 0xffffff, ASK = 0xb45309, FOG = 0xd9d8ec, MOK = 0xf3f4fb, BORDER = 0xb08a5a, LANTERN = 0xffb347, LINE = 0x715348;
/** The plots' hit areas (44 px) plus a hair: a farther plot this close to a nearer one gets no button (the table reaches it). */
const HIT_PX = 46;
/** Room a stake's label needs to the right of its post ("y = 10" in the chip font). */
const STAKE_PX = 64;
/** A bed's stake post stands this far right of its first plot, clear of the plot tags; its label hangs right of its top. */
const STAKE_X = 1.5;
/** Focus rests this long before the camera and Tumtum move (plan §2.2). */
export const DWELL_MS = 250;
/** Tumtum's lantern-puff (out, then in) and his walk to the neighbouring plot. */
export const PUFF_MS = 400;

/** Tumtum's size on the island: beside the plot, never covering it. */
const SIZE = 0.85;
/** Mok's fog: thin enough to read as haze over the path's end, not a white patch (review: glare). */
const FOG_OPACITY = 0.6;
/** Wun's lantern floats this high over its plot, a little toward the camera, so it marks that plot, not the one behind. */
const LANTERN_Y = 0.9, LANTERN_DZ = 0.35;
/** Tumtum's model, fetched and parsed once per page (a failed load is forgotten, so a later mount can try again). */
const models = new Map<string, Promise<Awaited<ReturnType<GLTFLoader['loadAsync']>>>>();
function loadOnce(url: string) {
  let made = models.get(url);
  if (!made) { made = new GLTFLoader().loadAsync(url); made.catch(() => models.delete(url)); models.set(url, made); }
  return made;
}

const toV = (spot: { x: number; z: number }, y = 0) => new THREE.Vector3(spot.x, y, spot.z);
/** The camera looks this far past the plot in focus: the plot sits low in the frame, the path ahead and the horizon above it. */
const AHEAD = 1.4;
const aim = (spot: { x: number; z: number }) => new THREE.Vector3(spot.x * 0.6, 0, spot.z - AHEAD);

export async function mountGarden3D(canvas: HTMLCanvasElement, glbUrl: string, onLayout: (layout: GardenLayout) => void, onReady: () => void): Promise<Garden3D> {
  const stage = createStage(canvas, { onReady });
  const { root, toon } = stage;
  const mats = { seed: toon(SEED), leaf: toon(LEAF), stem: toon(STEM), bud: toon(BUD), soil: toon(SOIL), plot: toon(PLOT), stone: toon(STONE), sign: toon(SIGN), ask: toon(ASK), border: toon(BORDER) };
  // The garden's world (sky, haze, light, path, plants, posts, fireflies): fixed scenery, never from the table.
  const scenery = buildGardenWorld(stage);
  const soft = softTexture(64, 1.3);
  const lanternMat = new THREE.MeshToonMaterial({ color: LANTERN, emissive: 0xff8a1f, emissiveIntensity: 0.9 });
  const haloMat = new THREE.SpriteMaterial({ map: soft, color: 0xffb656, transparent: true, opacity: 0.75, depthWrite: false, blending: THREE.AdditiveBlending });
  // Filled after the model loads; declared here so a failed load can still dispose everything (review: TDZ in the catch).
  let fogSprites: THREE.Sprite[] = [];
  const geo = {
    plot: new THREE.CylinderGeometry(0.55, 0.62, 0.12, 20), seed: new THREE.SphereGeometry(0.1, 10, 8), stem: new THREE.CylinderGeometry(0.03, 0.03, 0.5, 6),
    leaf: new THREE.SphereGeometry(0.14, 8, 6), bud: new THREE.SphereGeometry(0.09, 8, 6), post: new THREE.BoxGeometry(0.05, 0.55, 0.05), sign: new THREE.BoxGeometry(0.3, 0.24, 0.04),
    stone: new THREE.CylinderGeometry(0.22, 0.24, 0.06, 10), cloud: new THREE.SphereGeometry(0.5, 14, 10), eye: new THREE.SphereGeometry(0.055, 8, 6), body: new THREE.CylinderGeometry(0.13, 0.13, 0.26, 12), cap: new THREE.CylinderGeometry(0.09, 0.11, 0.05, 12), bed: new THREE.CylinderGeometry(0.85, 0.9, 0.08, 20), lane: new THREE.BoxGeometry(1, 0.08, 1), lantern: new THREE.SphereGeometry(0.16, 10, 8), fx: new THREE.SphereGeometry(0.12, 8, 6),
  };
  const dispose = () => { Object.values(geo).forEach(each => each.dispose()); lanternMat.dispose(); soft.dispose(); fogSprites.forEach(each => each.material.dispose()); haloMat.dispose(); scenery.dispose(); stage.dispose(); };

  // Tumtum: GPT's toon GLB (G1), one rig, in-place clips, with an inverted hull in the master's line colour.
  let gltf: Awaited<ReturnType<GLTFLoader['loadAsync']>>;
  try { gltf = await loadOnce(glbUrl); } catch (error) { dispose(); throw error; }
  // A clone per mount (the phone's pinned copy mounts its own scene): the parsed model and its clips are shared.
  const tumtum = cloneSkinned(gltf.scene); tumtum.scale.setScalar(SIZE); stage.scene.add(tumtum);
  const outline = new THREE.MeshBasicMaterial({ color: LINE, side: THREE.BackSide });
  outline.onBeforeCompile = shader => { shader.vertexShader = shader.vertexShader.replace('#include <project_vertex>', 'transformed += normalize(objectNormal) * 0.012;\n#include <project_vertex>'); };
  const meshes: THREE.Mesh[] = [];
  tumtum.traverse(node => { if ((node as THREE.Mesh).isMesh) meshes.push(node as THREE.Mesh); });
  for (const mesh of meshes) {
    mesh.material = toon(((mesh.material as THREE.MeshStandardMaterial).color ?? new THREE.Color(0xffffff)).getHex());
    let hull: THREE.Mesh;
    const skinned = mesh as THREE.SkinnedMesh;
    if (skinned.isSkinnedMesh) { const copy = new THREE.SkinnedMesh(mesh.geometry, outline); copy.bind(skinned.skeleton, skinned.bindMatrix); hull = copy; }
    else hull = new THREE.Mesh(mesh.geometry, outline);
    mesh.parent?.add(hull); hull.position.copy(mesh.position); hull.quaternion.copy(mesh.quaternion); hull.scale.copy(mesh.scale);
  }
  stage.shadow(tumtum, 0.55);
  const mixer = new THREE.AnimationMixer(tumtum);
  const clip = (name: string) => { const found = THREE.AnimationClip.findByName(gltf.animations, name); return found ? mixer.clipAction(found) : null; };
  const actions = { idle: clip('idle'), dig: clip('dig'), plant: clip('plant'), drip: clip('drip'), fits: clip('fits'), look: clip('look') };
  for (const [name, action] of Object.entries(actions)) if (action && name !== 'idle') { action.setLoop(THREE.LoopOnce, 1); action.clampWhenFinished = true; }
  let playing: THREE.AnimationAction | null = null;
  const play = (action: THREE.AnimationAction | null) => { if (!action || action === playing) return; playing?.stop(); action.reset().play(); playing = action; };
  // The idle clip runs at the stage's 24 fps idle cap.
  // Life between beats (playbook L1, L2): a slow look along the path, and a turn toward the child's pointer over the island.
  let facing = 0, gaze = 0, idleFor = 0;

  // The field: rebuilt from the world on every update (a few dozen meshes sharing the geometries above).
  const field = new THREE.Group(); root.add(field);
  // Mok's fog (the Owner 09:29): soft layered puffs that roll slowly, low over the unfinished end of the path, thick near
  // the ground and thin above; Mok himself, a 3D cloud with a face, sits in the front of his fog.
  const fogBank = new THREE.Group(); root.add(fogBank);
  fogSprites = ([[-1.9, 0.3, 0.2, 2.6], [-0.6, 0.25, 0.5, 2.9], [0.9, 0.3, 0.3, 2.7], [2.1, 0.35, -0.2, 2.4], [-1.2, 0.55, -0.8, 3.2], [0.4, 0.6, -0.9, 3.4], [-2.6, 0.5, -1.6, 3]] as const).map(([x, y, z, size]) => {
    const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: soft, color: FOG, transparent: true, opacity: FOG_OPACITY, depthWrite: false }));
    sprite.position.set(x, y, z); sprite.scale.set(size, size * 0.62, 1); sprite.userData.x = x; fogBank.add(sprite); return sprite;
  });
  const mok = new THREE.Group(); mok.position.set(1.45, 0.95, 0.75); fogBank.add(mok);
  const mokMat = toon(MOK);
  // Two draw calls (plan §1.7): the five body puffs in one instanced mesh, the eyes and cheeks in another.
  const place = new THREE.Object3D();
  const puffs = [[0, 0, 0, 1], [-0.42, -0.06, -0.05, 0.72], [0.42, -0.05, -0.05, 0.74], [0.12, 0.3, -0.1, 0.7], [-0.2, 0.26, -0.12, 0.6]] as const;
  const body = new THREE.InstancedMesh(geo.cloud, mokMat, puffs.length);
  puffs.forEach(([x, y, z, r], i) => { place.position.set(x, y, z); place.scale.set(r, r * 0.85, r); place.updateMatrix(); body.setMatrixAt(i, place.matrix); });
  mok.add(body);
  const dots = new THREE.InstancedMesh(geo.eye, toon(0xffffff), 4);
  ([[-0.14, 0.04, 0.47, 1, 1, 1, 0x3b2a40], [0.14, 0.04, 0.47, 1, 1, 1, 0x3b2a40], [-0.27, -0.07, 0.43, 1.3, 0.7, 0.5, 0xf6b6c8], [0.27, -0.07, 0.43, 1.3, 0.7, 0.5, 0xf6b6c8]] as const).forEach(([x, y, z, sx, sy, sz, color], i) => {
    place.position.set(x, y, z); place.scale.set(sx, sy, sz); place.updateMatrix(); dots.setMatrixAt(i, place.matrix); dots.setColorAt(i, new THREE.Color(color));
  });
  mok.add(dots);
  stage.shadow(mok, 0.5);
  // Wun's lantern: the one pointer (plan §2.2, G4), a 3D paper lantern floating over the plot in focus.
  const lantern = new THREE.Group(); root.add(lantern);
  const lanternBody = new THREE.Mesh(geo.body, lanternMat); lantern.add(lanternBody);
  for (const y of [-0.15, 0.15]) { const cap = new THREE.Mesh(geo.cap, mats.soil); cap.position.y = y; lantern.add(cap); }
  const halo = new THREE.Sprite(haloMat); halo.scale.setScalar(1.1); lantern.add(halo);
  // Registered once the fog, Mok and the lantern exist (the stage runs the tick at once).
  stage.idle(dt => {
    mixer.update(dt); idleFor += dt;
    const want = facing + gaze + Math.sin(idleFor * 0.5) * 0.12;
    tumtum.rotation.y += (want - tumtum.rotation.y) * Math.min(1, dt * 4);
    // The world breathes too: fireflies drift, the fog rolls slowly, Mok bobs in it, Wun's lantern sways.
    scenery.idle(dt);
    fogSprites.forEach((each, k) => { each.position.x = each.userData.x + Math.sin(idleFor * 0.25 + k) * 0.25; });
    mok.position.y = 0.95 + Math.sin(idleFor * 1.1) * 0.06;
    lantern.position.y = LANTERN_Y + Math.sin(idleFor * 1.6) * 0.05; lantern.rotation.z = Math.sin(idleFor * 1.2) * 0.08;
  });
  const lanterns = new THREE.Group(); root.add(lanterns);

  let world: World | null = null; let phase = 'idle'; let phaseAt = 0; let act: string | null = null;
  let focusRow = -1; let dwellRow = -1; let tumtumRow = -1; let moveId = 0; let lanternId = 0; let liftGen = 0; let dwell: ReturnType<typeof setTimeout> | undefined;
  let lifted = false; let shown = ''; let openNext: boolean | null = null;
  let settledPlots = new Map<number, World['rounds'][number]>();
  const fogAt = new THREE.Vector3();

  // The field is drawn as one instanced mesh per part (plan §1.7: Low ≤ 60 draw calls whatever the row count): put()
  // collects each part's matrix during a rebuild, flush() makes the meshes. Only a sprout growing in the react is its own group.
  const parts = new Map<THREE.BufferGeometry, Map<THREE.Material, THREE.Matrix4[]>>();
  const slot = new THREE.Object3D();
  const put = (g: THREE.BufferGeometry, m: THREE.Material, x: number, y: number, z: number, scale: readonly [number, number, number] = [1, 1, 1], turn = 0) => {
    slot.position.set(x, y, z); slot.rotation.set(0, turn, 0); slot.scale.set(scale[0], scale[1], scale[2]); slot.updateMatrix();
    let byMat = parts.get(g); if (!byMat) parts.set(g, byMat = new Map());
    let list = byMat.get(m); if (!list) byMat.set(m, list = []);
    list.push(slot.matrix.clone());
  };
  const flush = () => {
    for (const [g, byMat] of parts) for (const [m, list] of byMat) {
      const mesh = new THREE.InstancedMesh(g, m, list.length); list.forEach((matrix, i) => mesh.setMatrixAt(i, matrix)); field.add(mesh);
    }
    parts.clear();
  };
  const sproutAt = (x: number, z: number, into: (g: THREE.BufferGeometry, m: THREE.Material, x: number, y: number, z: number, scale?: readonly [number, number, number]) => void) => {
    into(geo.stem, mats.stem, x, 0.37, z);
    for (const side of [-1, 1]) into(geo.leaf, mats.leaf, x + side * 0.13, 0.48, z, [1, 0.45, 0.6]);
    into(geo.bud, mats.bud, x, 0.67, z);
  };
  const plantAt = (at: THREE.Vector3, state: 'seed' | 'sprout' | 'look' | 'empty', growFrom: number | null) => {
    put(geo.plot, mats.plot, at.x, 0.06, at.z);
    if (state === 'empty') return;
    put(geo.seed, mats.seed, at.x, 0.18, at.z);
    if (state === 'sprout' && growFrom !== null) {
      // The react's growth (plan §2.2: fits = the sprout grows, 240 ms): caused by the checked mark, shown from the react on.
      // Timed from the react's start, so a rebuild inside the react carries the growth on instead of restarting it.
      const sprout = new THREE.Group(); sprout.position.set(at.x, 0.12, at.z); field.add(sprout);
      sproutAt(0, 0, (g, m, x, y, z, scale = [1, 1, 1]) => { const part = new THREE.Mesh(g, m); part.position.set(x, y - 0.12, z); part.scale.set(scale[0], scale[1], scale[2]); sprout.add(part); });
      const grow = (now: number) => { const t = Math.min(1, (now - growFrom) / 240); sprout.scale.setScalar(0.01 + 0.99 * (1 - (1 - t) ** 3)); return t < 1; };
      if (grow(performance.now())) stage.animate((_, now) => grow(now));
    } else if (state === 'sprout') sproutAt(at.x, at.z, put);
    else if (state === 'look') {
      put(geo.post, mats.soil, at.x + 0.38, 0.32, at.z);
      put(geo.sign, mats.sign, at.x + 0.38, 0.6, at.z);
      put(geo.bud, mats.ask, at.x + 0.38, 0.6, at.z + 0.04, [0.55, 0.55, 0.55]);
    }
  };

  // Tumtum's move to a plot (plan §2.2): a lantern-puff (out, then in) for a far plot, a short walk to the neighbour.
  const puffAt = (at: THREE.Vector3) => {
    const sparks = new THREE.Group(); sparks.position.copy(at); root.add(sparks);
    for (let k = 0; k < 6; k++) { const spark = new THREE.Mesh(geo.fx, lanternMat); spark.userData.dir = new THREE.Vector3(Math.cos(k), 0.6, Math.sin(k)).normalize(); sparks.add(spark); }
    const start = performance.now();
    stage.animate((_, now) => {
      const t = Math.min(1, (now - start) / PUFF_MS);
      for (const spark of sparks.children) { spark.position.copy((spark.userData.dir as THREE.Vector3).clone().multiplyScalar(0.2 + t * 0.7)); spark.scale.setScalar(1 - t); }
      if (t >= 1) root.remove(sparks);
      return t < 1;
    });
  };
  const standAt = (row: number) => { const spot = plotSpot(row - (world?.given ?? 0)); return new THREE.Vector3(spot.x - 1.1, 0.1, spot.z - 0.3); };
  const moveTumtum = (row: number) => {
    if (row === tumtumRow) return;
    // Only the newest move writes Tumtum (a puff cut off halfway would leave him shrunk).
    const id = ++moveId; tumtum.scale.setScalar(SIZE);
    const from = tumtum.position.clone(); const to = standAt(row);
    const neighbour = tumtumRow >= 0 && Math.abs(row - tumtumRow) === 1;
    tumtumRow = row;
    const start = performance.now();
    if (neighbour) {
      stage.animate((_, now) => { if (id !== moveId) return false; const t = Math.min(1, (now - start) / PUFF_MS); tumtum.position.lerpVectors(from, to, t); tumtum.position.y = to.y + Math.sin(t * Math.PI * 3) * 0.05; return t < 1; });
    } else {
      puffAt(from);
      let arrived = false;
      stage.animate((_, now) => {
        if (id !== moveId) return false;
        const t = Math.min(1, (now - start) / PUFF_MS);
        if (t < 0.5) tumtum.scale.setScalar(SIZE * (1 - t * 2));
        else { if (!arrived) { arrived = true; tumtum.position.copy(to); puffAt(to); } tumtum.scale.setScalar(SIZE * (t - 0.5) * 2); }
        if (t >= 1) tumtum.scale.setScalar(SIZE);
        return t < 1;
      });
    }
  };

  // The lantern floats to the plot in focus (with the camera's move, outside the beat).
  const floatLantern = (to: { x: number; z: number }) => {
    // Only the newest float writes the lantern (review: overlapping floats fought, then it jumped).
    const id = ++lanternId; const from = lantern.position.clone(); const start = performance.now(); const toZ = to.z + LANTERN_DZ;
    stage.animate((_, now) => { if (id !== lanternId) return false; const t = Math.min(1, (now - start) / 600); const e = 1 - (1 - t) ** 3; lantern.position.x = from.x + (to.x - from.x) * e; lantern.position.z = from.z + (toZ - from.z) * e; return t < 1; });
  };

  // The layout the DOM overlay follows: plots nearest first, a farther plot whose button would meet a nearer one gets none.
  const layout = () => {
    const current = world;
    if (!current) return;
    const plots: GardenLayout['plots'] = {}; const taken: { x: number; y: number }[] = [];
    const spots = plotLayout(current).map(each => ({ row: each.row, at: toV(each.spot, 0.12), z: each.spot.z })).sort((a, b) => b.z - a.z);
    for (const each of spots) {
      const p = stage.project(each.at);
      if (!p || p.x < 0 || p.y < 0 || p.x > canvas.clientWidth || p.y > canvas.clientHeight) continue;
      if (taken.some(other => Math.abs(other.x - p.x) < HIT_PX && Math.abs(other.y - p.y) < HIT_PX)) continue;
      taken.push(p); plots[each.row] = p;
    }
    const stakeBoxes: { x: number; y: number }[] = [];
    const stakes = bedGroups(current).flatMap((bed, index) => {
      const first = bed.rows[0]; if (first === undefined) return [];
      const spot = plotSpot(first - current.given); const p = stage.project(new THREE.Vector3(spot.x + STAKE_X, 0.84, spot.z + 0.1));
      // A stake's label hangs right of its post's top: one that would leave the canvas is not drawn (the plot tags still show).
      if (!p || p.x < 0 || p.x > canvas.clientWidth - STAKE_PX || p.y < 12 || p.y > canvas.clientHeight - 12) return [];
      // Nor one whose label would sit on another's (far beds crowd together on a phone).
      if (stakeBoxes.some(other => Math.abs(other.x - p.x) < STAKE_PX && Math.abs(other.y - p.y) < 26)) return [];
      stakeBoxes.push(p); return [{ bed: index, ...p }];
    });
    const seen = lifted ? null : stage.project(fogAt.clone().setY(0.9));
    // Mok stays on the canvas (the fog bank can sit near the horizon, above a short field).
    const fog = seen && { x: Math.min(Math.max(seen.x, 28), canvas.clientWidth - 28), y: Math.min(Math.max(seen.y, 64), canvas.clientHeight - 28) };
    onLayout({ plots, stakes, tumtum: stage.project(tumtum.position.clone().setY(0.6)) ?? { x: 0, y: 0 }, fog });
  };
  stage.onFrame(layout);

  return {
    update(next, director) {
      // A re-render with the same world and beat changes nothing (and must not restart a growth already playing).
      const key = JSON.stringify([next, director.phase, director.act, director.verdict, director.box ?? null]);
      if (key === shown) return;
      shown = key;
      const changed = director.phase !== phase;
      if (changed) { phase = director.phase; phaseAt = performance.now(); act = director.act; }
      const holding = phase === 'highlight' || phase === 'act';
      // Through the neutral act the open plots stay as they were settled: a fitting end check ends "next" at commit, and
      // the next plot, its stones and the fog must not move before the react (the 2D garden's settledSigns, review P1).
      if (!holding || openNext === null) openNext = next.next;
      const held: World = { ...next, next: openNext };
      world = held;
      // The per-update instanced stones own GPU buffers: free them before the field is rebuilt.
      for (const child of field.children) if ((child as THREE.InstancedMesh).isInstancedMesh) (child as THREE.InstancedMesh).dispose();
      field.clear();
      const rounds = new Map(next.rounds.map(each => [each.row, each]));
      if (!holding) settledPlots = rounds;
      const open = plotLayout(held);
      // The plot the playing commit belongs to (Tab or Enter has often moved the focus on already, as fxRow in 2D).
      const commitRow = director.box ? Number(director.box.split('-')[0]) : next.row;
      // Stepping stones between neighbouring open plots: the path the child has walked so far.
      const stonesAt: [number, number][] = [];
      for (let i = 1; i < open.length; i++) {
        const a = open[i - 1]!.spot, b = open[i]!.spot;
        for (const t of [0.33, 0.66]) stonesAt.push([a.x + (b.x - a.x) * t, a.z + (b.z - a.z) * t]);
      }
      for (const [x, z] of stonesAt) put(geo.stone, mats.stone, x, 0.03, z);
      for (const { row, spot } of open) {
        // Through the beat every plot shows its settled picture (a commit can change another round's marks, Relief 09:39 P2 1);
        // the commit's own plot keeps its seed; growth is the verdict, shown from the react on.
        const round = holding ? settledPlots.get(row) : rounds.get(row);
        const chosen = row === commitRow;
        const state = round ? (holding && chosen ? 'seed' : round.state === 'look' ? 'look' : round.sprout ? 'sprout' : 'seed')
          : next.planted.includes(row) || rounds.has(row) ? 'seed' : 'empty';
        plantAt(toV(spot), state, state === 'sprout' && chosen && phase === 'react' ? phaseAt : null);
      }
      // Bed groups (only rows whose outer value the child wrote): one raised soil bed under the group's plots, joined along
      // the path, so a bed reads as one patch of ground and a new bed starts a new patch.
      for (const bed of bedGroups(next)) {
        bed.rows.forEach((row, i) => {
          const a = plotSpot(row - next.given);
          put(geo.bed, mats.border, a.x, 0.02, a.z);
          // The bed's stake: a real post beside its first plot; the child's outer value hangs on its top (DOM, from onLayout).
          if (i === 0) put(geo.post, mats.soil, a.x + STAKE_X, 0.42, a.z + 0.1, [1, 1.5, 1]);
          const prev = bed.rows[i - 1];
          if (prev === undefined) return;
          const b = plotSpot(prev - next.given);
          put(geo.lane, mats.border, (a.x + b.x) / 2, 0.02, (a.z + b.z) / 2, [1.5, 1, Math.hypot(b.x - a.x, b.z - a.z)], Math.atan2(b.x - a.x, b.z - a.z));
        });
      }
      flush();
      // Mok's fog lies just past the last open plot (the unfinished end), and lifts when the child's end check fits.
      const lastK = (open.at(-1)?.row ?? next.given) - next.given;
      const end = plotSpot(lastK + 2); fogAt.set(end.x, 0, end.z); fogBank.position.set(end.x, fogBank.position.y, end.z);
      const goal = holding ? 'held' : next.goal;
      if (goal === 'reached' && !lifted) {
        lifted = true; const gen = ++liftGen; const start = performance.now();
        // The fog drifts down and away, then the lanterns rise one by one from the grown plots (a calm staged finish, no counter).
        stage.animate((_, now) => {
          if (gen !== liftGen) return false;
          const t = Math.min(1, (now - start) / 1200);
          fogSprites.forEach(each => { each.material.opacity = FOG_OPACITY * (1 - t); each.scale.x = each.scale.y / 0.62 * (1 + t * 0.4); });
          mok.position.x = 1.45 + t * 2.4; mok.scale.setScalar(Math.max(0.01, 1 - t * 0.7)); fogBank.position.y = t * 0.8;
          return t < 1;
        });
        open.filter(each => rounds.get(each.row)?.sprout).forEach((each, k) => {
          const lantern = new THREE.Mesh(geo.lantern, lanternMat); lantern.position.set(each.spot.x, 0.6, each.spot.z); lantern.visible = false; lanterns.add(lantern);
          const at = start + 400 + k * 250;
          stage.animate((_, now) => { if (gen !== liftGen) return false; if (now < at) return true; lantern.visible = true; const t = Math.min(1, (now - at) / 900); lantern.position.y = 0.6 + t * 1.6; return t < 1; });
        });
      } else if (goal !== 'reached' && goal !== 'held' && lifted) {
        lifted = false; liftGen++; fogBank.position.y = 0; mok.position.x = 1.45; mok.scale.setScalar(1); fogSprites.forEach(each => { each.material.opacity = FOG_OPACITY; each.scale.x = each.scale.y / 0.62; }); lanterns.clear();
      }

      // Focus (plan §2.2): resting 250 ms on a row eases the camera there and moves Tumtum, outside the beat: the wait starts
      // only once the beat is idle (Relief 09:39 P2 2: Enter/Tab moves focus during the act), and a newer focus restarts it.
      const target = next.row >= next.given ? next.row : next.nextRow;
      const spot = plotSpot(Math.max(0, target - next.given));
      if (focusRow < 0) { focusRow = target; stage.focus(aim(spot), true); tumtumRow = target; tumtum.position.copy(standAt(target)); lantern.position.set(spot.x, LANTERN_Y, spot.z + LANTERN_DZ); }
      else if (phase !== 'idle' || target === focusRow) { if (dwell) clearTimeout(dwell); dwell = undefined; dwellRow = -1; }
      else if (target !== dwellRow) {
        if (dwell) clearTimeout(dwell);
        dwellRow = target;
        dwell = setTimeout(() => {
          dwell = undefined; focusRow = dwellRow; dwellRow = -1;
          const to = plotSpot(Math.max(0, focusRow - (world?.given ?? 0))); stage.focus(aim(to)); moveTumtum(focusRow); floatLantern(to);
        }, DWELL_MS);
      }
      // Turned a little toward his plot (on his right), along the path's heading.
      facing = spot.heading * 0.3 + 0.35;

      // The Director picks the clip: rest at highlight, dig then plant or one drip in the act, fits / look at react
      // (saved and pattern rest), idle breathing between beats.
      if (!changed) { /* the clip already running for this phase carries on */ }
      else if (phase === 'highlight') { playing?.stop(); playing = null; }
      else if (phase === 'act') {
        const started = phaseAt;
        play(act === 'work' ? actions.drip : actions.dig);
        stage.animate((dt, now) => {
          mixer.update(dt);
          if (act !== 'work' && now - started >= 260 && phase === 'act') play(actions.plant);
          return phase === 'act' && now - started < (act === 'work' ? 360 : 480);
        });
      } else if (phase === 'react') {
        if (director.verdict === 'fits') play(actions.fits); else if (director.verdict === 'look') play(actions.look); else { playing?.stop(); playing = null; }
        const started = phaseAt;
        stage.animate((dt, now) => { mixer.update(dt); return phase === 'react' && now - started < 240; });
      } else play(actions.idle);
      stage.render();
    },
    gaze(x) { gaze = Math.max(-1, Math.min(1, x)) * 0.45; },
    poke(count) {
      if (phase === 'highlight' || phase === 'act') return;
      const start = performance.now(); const base = standAt(tumtumRow).y; const spin = count % 3 === 0;
      const turn = tumtum.rotation.y;
      stage.animate((_, now) => {
        const t = Math.min(1, (now - start) / 420);
        tumtum.position.y = base + Math.sin(t * Math.PI) * 0.35;
        if (spin) tumtum.rotation.y = turn + t * Math.PI * 2;
        if (t >= 1) { tumtum.position.y = base; tumtum.rotation.y = turn; }
        return t < 1;
      });
    },
    tour(step) {
      const play = aim(plotSpot(Math.max(0, focusRow - (world?.given ?? 0))));
      if (step === 'pull') { stage.focus(play, false, 1, 1000); return; }
      // Nearer Tumtum than the fog, close: no plots counted out, only the gardener and what is still to do.
      const t = tumtum.position;
      stage.focus(new THREE.Vector3(t.x * 0.6 + fogAt.x * 0.4, 0.3, t.z * 0.6 + fogAt.z * 0.4), true, 0.7);
    },
    dispose() { if (dwell) clearTimeout(dwell); dispose(); },
  };
}
