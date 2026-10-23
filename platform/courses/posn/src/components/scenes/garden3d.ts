// Garden v3 (v3 plan §2): the Moon Garden close-up in real 3D on IslandStage3D. Depth, not a row: one winding path runs
// away into the haze (gardenLayout.ts), a plot appears only when its row opens, and the camera eases to the plot in focus
// while Tumtum lantern-puffs there (or walks to the neighbouring plot). A commit plays the neutral act (dig + plant, or
// one drip: the same for any value); the react follows the mark only (fits: the sprout grows; look again: a "?" stake;
// cannot check: the seed stays). Mok's fog lies over the unfinished end and lifts when the child's end check fits, with
// lanterns rising one by one. It reads only worldOf and the Director's stage: never a value, the run or the answer. The
// child's own texts, the plot buttons, the explorer and Mok stay DOM, placed from onLayout (as approved for C3). Budgets
// (DPR by tier, 24 fps idle cap, no shadow maps or bloom, render only while something moves) live in stage3d.ts.
import * as THREE from 'three';
import { clone as cloneSkinned } from 'three/addons/utils/SkeletonUtils.js';
import { FRIEND_CLIPS, loadModel, type FriendState } from './cast3d.ts';
import type { World } from '../../stage/world.ts';
import type { DirectorStage } from './beat.ts';
import { gardenWindowStart, windowSpot, windowPlots, windowBeds, GARDEN_WINDOW_SIZE } from './gardenLayout.ts';
import { createStage } from './stage3d.ts';
import { buildGardenWorld, FIELD_CLEAR, pathDistance, softTexture } from './gardenWorld.ts';
import { createMokModel, type MokFace } from './mok3d.ts';
import { CharacterMotion, tumtumMotionClips } from '@algorithmics/stage3d/character-motion';
import { createGardenActivity } from './gardenActivity.ts';

/** Where things land on the canvas, in CSS px from its top left: each clear plot by round, each bed's stake, the cast. */
export interface GardenLayout {
  plots: Record<number, { x: number; y: number }>;
  stakes: { bed: number; x: number; y: number }[];
  tumtum: { x: number; y: number }; fog: { x: number; y: number } | null;
}
export interface Garden3D {
  update(world: World, stage: DirectorStage): void;
  /** "Run my answers" (the Owner 13:35): the run reached this round (null when it stops): Tumtum re-plants it, its mark reacts. */
  replay(row: number | null): void;
  /** The finale after a saved pass (motion plan §3, results 2): the lantern posts light along the path and Tumtum waves. */
  finale(): void;
  /** A round finished right (GameStage's cheer, at that round's react): Tumtum jumps with a spin and waves, Mok and the lantern join. */
  cheer(): void;
  /** The new look's state no beat acts out (Student v2 P2): Tumtum plays the state's first clip the model carries (FRIEND_CLIPS). */
  setFriendState(state: FriendState): void;
  /** Where the child's pointer is across the island (-1 left to 1 right; 0 when it leaves): Tumtum turns a little toward it. */
  gaze(x: number): void;
  /** A tap on Tumtum (the count so far): a hop, and every third a spin. Never tied to an answer; ignored during a beat. */
  poke(count: number): void;
  /** The first-visit tour: a close-up of Tumtum and the fog, then the 1 s pull-back to the play view. */
  tour(step: 'close' | 'pull'): void;
  dispose(): void;
}

const SEED = 0xe8c27a, LEAF = 0x7ad08f, STEM = 0x2f7d45, BUD = 0xfff4c2, SOIL = 0x8a6440, PLOT = 0x6b4a2f, STONE = 0xd8cbb4, SIGN = 0xffffff, ASK = 0xb45309, FOG = 0xd9d8ec, BORDER = 0xb08a5a, LANTERN = 0xffb347, LINE = 0x715348;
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
/** Outgoing and incoming puff only; rapid replay cannot accumulate cosmetic geometry. */
export const MAX_GARDEN_PUFFS = 2;
/** A replayed round's re-plant before its react (the commit's act length). */
const REPLAY_ACT_MS = 480;

/** Tumtum's size on the island: beside the plot, never covering it. */
const SIZE = 1;
/** Where his face features sit from the face's front bone: across (model units) and up (a share of the head's height). */
const CHEEK_X = 0.13, CHEEK_UP = 0.22, EYE_X = 0.085, EYE_UP = 0.42;
/** Mok's fog: thin enough to read as haze over the path's end, not a white patch (review: glare). */
const FOG_OPACITY = 0.6;
/** Wun's lantern floats this high over its plot, a little toward the camera, so it marks that plot, not the one behind. */
const LANTERN_Y = 1.05, LANTERN_DZ = 0.25;

/** The look-again board: cream wood with a dark rim and a big orange "?" (no text from the run: it is the mark's sign). */
function signTexture(): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas'); canvas.width = 128; canvas.height = 104;
  const g = canvas.getContext('2d'); if (!g) return null;
  g.fillStyle = '#7a5434'; g.beginPath(); g.roundRect(0, 0, 128, 104, 18); g.fill();
  g.fillStyle = '#fbefd5'; g.beginPath(); g.roundRect(8, 8, 112, 88, 12); g.fill();
  g.fillStyle = '#d9771f'; g.font = 'bold 76px Nunito, system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('?', 64, 56);
  const tex = new THREE.CanvasTexture(canvas); tex.colorSpace = THREE.SRGBColorSpace; return tex;
}

const toV = (spot: { x: number; z: number }, y = 0) => new THREE.Vector3(spot.x, y, spot.z);
/** The camera looks this far past the plot in focus: the plot sits low in the frame, the path ahead and the horizon above it. */
const AHEAD = 1.4;
const aim = (spot: { x: number; z: number }) => new THREE.Vector3(spot.x * 0.6, 0, spot.z - AHEAD);

export interface GardenModelUrls { tumtum: string; mok: string; /** Set only after the elongated authored environment passes its asset contract. */ environment?: string; /** Configured load/contract failures use the flat fallback. */ activity?: string }

export async function mountGarden3D(canvas: HTMLCanvasElement, urls: GardenModelUrls, onLayout: (layout: GardenLayout) => void, onReady: () => void, onLost: () => void = () => {}): Promise<Garden3D> {
  // A lost WebGL context, or a probe that finds the device too slow (Lite, plan §1.7), hands back to the flat garden.
  // The device probe waits for the finished scene (the model loads first; Relief 14:37 P2 4).
  const stage = createStage(canvas, { onReady, onLost, deferProbe: true });
  // The cel look steps back on the planting (the Owner 13 Oct: "zoom out for planting").
  if (stage.look === 'cel') stage.zoom(1.3);
  // The garden's world (sky, haze, light, path, plants, posts, fireflies): fixed scenery, never from the table.
  let scenery: ReturnType<typeof buildGardenWorld>;
  let living: ReturnType<typeof stage.world> | undefined;
  let activity: ReturnType<typeof createGardenActivity> | undefined;
  let finaleActivity: ReturnType<ReturnType<typeof createGardenActivity>['batch']> | undefined;
  try {
    const [environment, library] = await Promise.all([
      urls.environment ? loadModel(urls.environment) : undefined,
      urls.activity ? loadModel(urls.activity) : undefined,
    ]);
    if (library) activity = createGardenActivity(library.scene);
    scenery = buildGardenWorld(stage, environment);
    // The living world (the Owner 13 Oct): islands across the water, clouds, birds, grass off the path; the sun waits behind
    // Mok's fog ("keep the fog untill finish then you can see the sun on the background").
    if (stage.look === 'cel') {
      const ground = stage.scene.getObjectByName('garden-ground');
      living = stage.world({ centre: new THREE.Vector3(0, 0, -9), radius: 12, seed: 0x9a4de, sunHidden: true, sunAt: [0.2, 6], ground: ground ? [ground] : [], keepClear: (x, z) => pathDistance(x, z) < FIELD_CLEAR });
    }
    if (activity) stage.root.add(activity.root);
  } catch (error) { activity?.dispose(); stage.dispose(); throw error; }
  const { root, toon } = stage;
  const mats = { seed: toon(SEED), leaf: toon(LEAF), stem: toon(STEM), bud: toon(BUD), soil: toon(SOIL), plot: toon(PLOT), stone: toon(STONE), sign: toon(SIGN), ask: toon(ASK), border: toon(BORDER) };
  const soft = softTexture(64, 1.3);
  const lanternMat = new THREE.MeshToonMaterial({ color: LANTERN, emissive: 0xff8a1f, emissiveIntensity: 0.9 });
  const haloMat = new THREE.SpriteMaterial({ map: soft, color: 0xffb656, transparent: true, opacity: 0.75, depthWrite: false, blending: THREE.AdditiveBlending });
  // Filled after the model loads; declared here so a failed load can still dispose everything (review: TDZ in the catch).
  let fogSprites: THREE.Sprite[] = [];
  let mokFace: ReturnType<typeof createMokModel> | undefined; let mokModel: THREE.Object3D;
  // Filled once the model is in: freed on dispose (the parsed GLB is shared by later mounts and is not freed here).
  let mixerRef: THREE.AnimationMixer | undefined; let tumtumRef: THREE.Object3D | undefined; let outlineRef: THREE.Material | undefined;
  // The look-again stake's board: a drawn "?" (the Owner 10:03 saw a blank white plane), wood on the other faces.
  const signFace = signTexture();
  const signMat = new THREE.MeshBasicMaterial({ map: signFace, color: signFace ? 0xffffff : SIGN });
  const cheekMat = new THREE.MeshBasicMaterial({ color: 0xf2a0b4 }); const lidMat = new THREE.MeshBasicMaterial({ color: 0x8a6650 });
  const puffs = new Set<THREE.InstancedMesh>();
  const geo = {
    plot: new THREE.CylinderGeometry(0.55, 0.62, 0.12, 20), seed: new THREE.SphereGeometry(0.1, 10, 8), stem: new THREE.CylinderGeometry(0.03, 0.03, 0.5, 6),
    leaf: new THREE.SphereGeometry(0.14, 8, 6), bud: new THREE.SphereGeometry(0.09, 8, 6), post: new THREE.BoxGeometry(0.05, 0.55, 0.05), sign: new THREE.BoxGeometry(0.3, 0.24, 0.04),
    stone: new THREE.CylinderGeometry(0.22, 0.24, 0.06, 10), cloud: new THREE.SphereGeometry(0.5, 14, 10), eye: new THREE.SphereGeometry(0.055, 8, 6), body: new THREE.CylinderGeometry(0.13, 0.13, 0.26, 12), cap: new THREE.CylinderGeometry(0.09, 0.11, 0.05, 12), cheek: new THREE.SphereGeometry(0.04, 12, 8), lid: new THREE.SphereGeometry(0.05, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), board: new THREE.PlaneGeometry(0.3, 0.24), bed: new THREE.CylinderGeometry(0.85, 0.9, 0.08, 20), lane: new THREE.BoxGeometry(1, 0.08, 1), lantern: new THREE.SphereGeometry(0.16, 10, 8), fx: new THREE.SphereGeometry(0.12, 8, 6),
  };
  const dispose = () => { activity?.dispose(); puffs.forEach(puff => { puff.removeFromParent(); puff.dispose(); }); puffs.clear(); Object.values(geo).forEach(each => each.dispose()); lanternMat.dispose(); soft.dispose(); fogSprites.forEach(each => each.material.dispose()); haloMat.dispose(); mixerRef?.stopAllAction(); if (mixerRef && tumtumRef) mixerRef.uncacheRoot(tumtumRef); outlineRef?.dispose(); mokFace?.dispose(); signFace?.dispose(); cheekMat.dispose(); lidMat.dispose(); signMat.dispose(); scenery.dispose(); stage.dispose(); };

  // Tumtum and Mok from Meshy (the Owner 10:28: "make it cute and have rich animation"; garden-assets/provenance.json):
  // Tumtum from GPT's approved sheet views, one rigged mesh with five clips; Mok's puffy body (his face is drawn in code).
  // Both are GPT's reworked characters-r2 (the Owner 12 Oct: one reworked version everywhere), parsed once per page
  // (cast3d loadModel). Authored-mode cast failure returns the whole scene to its flat fallback.
  let gltf: Awaited<ReturnType<typeof loadModel>>;
  try { [gltf, mokModel] = await Promise.all([loadModel(urls.tumtum), loadModel(urls.mok).then(each => each.scene)]); } catch (error) { dispose(); throw error; }
  // A clone per mount (the phone's pinned copy mounts its own scene): the parsed model and its clips are shared.
  const tumtum = cloneSkinned(gltf.scene); tumtum.scale.setScalar(SIZE); stage.scene.add(tumtum);
  const outline = new THREE.MeshBasicMaterial({ color: LINE, side: THREE.BackSide });
  outline.onBeforeCompile = shader => { shader.vertexShader = shader.vertexShader.replace('#include <project_vertex>', `
    vec4 mvPosition = modelViewMatrix * vec4(transformed, 1.0);
    vec3 viewNormal = normalize(normalMatrix * objectNormal);
    mvPosition.xy += viewNormal.xy * 0.008;
    mvPosition.z -= 0.012;
    gl_Position = projectionMatrix * mvPosition;
  `); };
  const meshes: THREE.Mesh[] = [];
  const hulls: THREE.Mesh[] = [];
  tumtum.traverse(node => { if ((node as THREE.Mesh).isMesh) meshes.push(node as THREE.Mesh); });
  for (const mesh of meshes) {
    // The model's own painted texture on the stage's toon ramp (flat bands like the 2D cast).
    const painted = toon(0xffffff) as THREE.MeshToonMaterial; painted.map = (mesh.material as THREE.MeshStandardMaterial).map ?? null; mesh.material = painted;
    // Its own colours glow a little, so the toon bands and the dusk light never turn him muddy.
    painted.emissiveMap = painted.map; painted.emissive = new THREE.Color(0xffffff); painted.emissiveIntensity = stage.look === 'cel' ? 0.1 : 0.35;
    // Low skips the outline copy (plan §1.7: Low ≤ 60 draw calls).
    if (stage.tier === 'low') continue;
    let hull: THREE.Mesh;
    const skinned = mesh as THREE.SkinnedMesh;
    if (skinned.isSkinnedMesh) { const copy = new THREE.SkinnedMesh(mesh.geometry, outline); copy.bind(skinned.skeleton, skinned.bindMatrix); hull = copy; }
    else hull = new THREE.Mesh(mesh.geometry, outline);
    hulls.push(hull); mesh.parent?.add(hull); hull.position.copy(mesh.position); hull.quaternion.copy(mesh.quaternion); hull.scale.copy(mesh.scale);
  }
  stage.shadow(tumtum, 0.55);
  // Blush on his cheeks, on the head bone so it follows every clip: placed from the face's front point in the rest pose.
  const head = tumtum.getObjectByName('Head'); const front = tumtum.getObjectByName('headfront');
  let lids: THREE.InstancedMesh | null = null;
  if (head && front) {
    tumtum.updateMatrixWorld(true);
    const face = front.getWorldPosition(new THREE.Vector3()); const headScale = head.getWorldScale(new THREE.Vector3()).x;
    // headfront sits low on the face (at the chin): the cheeks and eyes are a share of the head's height above it.
    const top = tumtum.getObjectByName('head_end'); const height = top ? top.getWorldPosition(new THREE.Vector3()).y - face.y : 0.3 * SIZE;
    const place = (mesh: THREE.InstancedMesh, i: number, x: number, up: number, z: number, scale: [number, number, number]) => {
      spot.position.copy(head.worldToLocal(face.clone().add(new THREE.Vector3(x * SIZE, up * height, z * SIZE))));
      spot.scale.set(...scale).multiplyScalar(SIZE / headScale); spot.updateMatrix(); mesh.setMatrixAt(i, spot.matrix);
    };
    const spot = new THREE.Object3D();
    const cheeks = new THREE.InstancedMesh(geo.cheek, cheekMat, 2);
    [-1, 1].forEach((side, i) => place(cheeks, i, side * CHEEK_X, CHEEK_UP, 0.0, [1, 0.62, 0.3]));
    head.add(cheeks);
    // Lids in his fur colour over each eye: closed for a blink, half down for the happy squint after a fitting answer.
    lids = new THREE.InstancedMesh(geo.lid, lidMat, 2);
    [-1, 1].forEach((side, i) => place(lids!, i, side * EYE_X, EYE_UP, 0.02, [1.25, 1, 0.6]));
    lids.visible = false; head.add(lids);
  }
  const motion = new CharacterMotion(tumtum, tumtumMotionClips(gltf.animations));
  mixerRef = motion.mixer; tumtumRef = tumtum; outlineRef = outline;
  const actions = { idle: 'idle', plant: 'plant', fits: 'fits', look: 'look', wave: 'wave' } as const;
  // The celebration clip (GPT's gpt/tumtum-celebrate: arms raised, no root move) when the model carries it; else the wave.
  const hasCelebrate = gltf.animations.some(clip => clip.name === 'celebrate'); const cheerClip = hasCelebrate ? 'celebrate' : actions.wave;
  let playing: string | null = null;
  // His blink every few seconds, and the happy squint for a moment after a fitting answer (set at the react).
  let blinkClock = 0; let happyUntil = 0;
  const blink = (dt: number, now: number) => {
    if (!lids) return;
    blinkClock += dt;
    const happy = now < happyUntil; const closed = blinkClock % 4.2 < 0.12;
    lids.visible = happy || closed; lids.scale.y = happy ? 0.55 : 1;
  };
  // The mark updates immediately. Its gesture waits for the hand to leave the soil, so a checked value
  // never cuts the gardener from the bottom of his crouch straight into the middle of a jump.
  let mokHopAt = 0; const MOK_HOP_MS = 720;
  let pendingReaction: string | null = null; let waveNext = false; let gestureRun = 0; let cheeredUntil = 0;
  const play = (action: string, fade = .28, restart = false) => {
    if (playing === actions.plant && !motion.finished && action !== actions.plant) { pendingReaction = action; return; }
    if (action === playing && !restart) return;
    motion.play(action, { fade, restart, once: action !== actions.idle }); playing = action;
    canvas.dataset.clip = action;
    const run = ++gestureRun;
    if (action !== actions.idle) stage.animate(() => run === gestureRun && !motion.finished);
  };
  const advance = (dt: number) => {
    motion.advance(dt);
    // A queued reaction plays first and the all-correct wave stays queued behind it (it used to be thrown away here, so
    // the happy pose at the finish never played: the Owner 13 Oct).
    if (motion.finished) { const next = pendingReaction ?? (waveNext ? cheerClip : actions.idle); if (!pendingReaction) waveNext = false; pendingReaction = null; play(next, .3); }
  };
  play(actions.idle, 0);
  // The idle clip runs at the stage's 24 fps idle cap.
  // Life between beats (playbook L1, L2): a slow look along the path, and a turn toward the child's pointer over the island.
  let facing = 0, gaze = 0, idleFor = 0;
  // When Mok's "whoa" ends (read by the idle tick, which runs as soon as it is registered).
  let whoaUntil = 0;

  // The field: rebuilt from the world on every update (a few dozen meshes sharing the geometries above).
  const field = new THREE.Group(); root.add(field);
  // Mok's fog (the Owner 09:29): soft layered puffs that roll slowly, low over the unfinished end of the path, thick near
  // the ground and thin above; Mok himself, a 3D cloud with a face, sits in the front of his fog.
  const fogBank = new THREE.Group(); root.add(fogBank);
  // Low keeps the four lowest puffs (plan §1.7: Low ≤ 60 draw calls).
  fogSprites = ([[-1.9, 0.3, 0.2, 2.6], [-0.6, 0.25, 0.5, 2.9], [0.9, 0.3, 0.3, 2.7], [2.1, 0.35, -0.2, 2.4], [-1.2, 0.55, -0.8, 3.2], [0.4, 0.6, -0.9, 3.4], [-2.6, 0.5, -1.6, 3]] as const).slice(0, stage.tier === 'low' ? 4 : 7).map(([x, y, z, size]) => {
    const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: soft, color: FOG, transparent: true, opacity: FOG_OPACITY, depthWrite: false }));
    sprite.position.set(x, y, z); sprite.scale.set(size, size * 0.62, 1); sprite.userData.x = x; sprite.userData.size = size; fogBank.add(sprite); return sprite;
  });
  // Mok (mok3d.ts): a cloud with a face that blinks, smiles, goes "whoa" when a fitting answer blows his fog back.
  // One Mok everywhere: the reworked model (no code-drawn stand-in; a failed load hands back to the flat garden).
  mokFace = createMokModel(mokModel, toon, stage.look === 'cel' ? 0.1 : 0.3); const mok = mokFace.group; mok.position.set(1.45, 0.95, 0.75); fogBank.add(mok);
  stage.shadow(mok, 0.5);
  // Wun's lantern: the one pointer (plan §2.2, G4), a 3D paper lantern floating over the plot in focus.
  const lantern = new THREE.Group(); root.add(lantern);
  if (activity) lantern.add(activity.object('lantern'));
  else {
    const lanternBody = new THREE.Mesh(geo.body, lanternMat); lantern.add(lanternBody);
    for (const y of [-0.15, 0.15]) { const cap = new THREE.Mesh(geo.cap, mats.soil); cap.position.y = y; lantern.add(cap); }
  }
  const halo = new THREE.Sprite(haloMat); halo.scale.setScalar(1.1); lantern.add(halo);
  // Registered once the fog, Mok and the lantern exist (the stage runs the tick at once).
  stage.idle(dt => {
    idleFor += dt;
    if (whoaUntil && performance.now() > whoaUntil && !lifted) { whoaUntil = 0; moodOf('calm'); }
    const want = facing + gaze + Math.sin(idleFor * 0.5) * 0.12;
    tumtum.rotation.y += (want - tumtum.rotation.y) * Math.min(1, dt * 4);
    // The world breathes too: fireflies drift, the fog rolls slowly, Mok bobs in it, Wun's lantern sways.
    scenery.idle(dt);
    fogSprites.forEach((each, k) => { each.position.x = each.userData.x + Math.sin(idleFor * 0.25 + k) * 0.25; });
    // Mok's double hop on a round's cheer (Relief 16:16 P3: a squash alone did not read, far off in the fog).
    const hop = mokHopAt ? Math.min(1, (performance.now() - mokHopAt) / MOK_HOP_MS) : 1; if (hop >= 1) mokHopAt = 0;
    mok.position.y = 0.95 + Math.sin(idleFor * 1.1) * 0.06 + (hop < 1 ? Math.abs(Math.sin(hop * Math.PI * 2)) * 0.45 : 0);
    lantern.position.y = LANTERN_Y + Math.sin(idleFor * 1.6) * 0.05; lantern.rotation.z = Math.sin(idleFor * 1.2) * 0.08;
  });
  const lanterns = new THREE.Group(); root.add(lanterns);
  // Clips, blinks and Mok's face advance once per rendered frame, busy or idle (review: they froze while the fog moved).
  let clipAt = performance.now();
  stage.onFrame(() => { const now = performance.now(); const dt = Math.min(0.1, (now - clipAt) / 1000); clipAt = now; advance(dt); blink(dt, now); mokFace?.tick(dt); });

  let world: World | null = null; let phase = 'idle'; let phaseAt = 0; let act: string | null = null;
  let windowStart = 0;
  let pokeId = 0;
  const localSpot = (k: number) => windowSpot(k, windowStart);
  let focusRow = -1; let dwellRow = -1; let tumtumRow = -1; let moveId = 0; let lanternId = 0; let liftGen = 0; let dwell: ReturnType<typeof setTimeout> | undefined;
  let replayRow = -1; let replayPhase: 'act' | 'react' = 'act'; let replayAt = 0; let replayGen = 0;
  let lastWorld: World | null = null; let lastDirector: DirectorStage | null = null;
  let lifted = false; let thin = 0; let pushes = 0; let fogGen = 0; let shown = ''; let openNext: boolean | null = null;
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
    if (activity) {
      activity.place('plot', at.x, 0, at.z);
      if (state !== 'empty') activity.place('seed', at.x, 0, at.z);
      if (state === 'look') activity.place('look-stake', at.x + .38, 0, at.z);
      if (state === 'sprout') {
        const scale = activity.place('sprout', at.x, .12, at.z);
        if (growFrom !== null) {
          const grow = (now: number) => { const t = Math.max(0, Math.min(1, (now - growFrom) / 240)); return scale(.01 + .99 * (1 - (1 - t) ** 3)) && t < 1; };
          if (grow(performance.now())) stage.animate((_, now) => grow(now));
        }
      }
      return;
    }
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
      put(geo.sign, mats.soil, at.x + 0.38, 0.62, at.z, [1.2, 1.2, 1]); put(geo.board, signMat, at.x + 0.38, 0.62, at.z + 0.026, [1.2, 1.2, 1]);
    }
  };

  // Tumtum's move to a plot (plan §2.2): a lantern-puff (out, then in) for a far plot, a short walk to the neighbour.
  const puffAt = (at: THREE.Vector3) => {
    while (puffs.size >= MAX_GARDEN_PUFFS) { const oldest = puffs.values().next().value!; oldest.removeFromParent(); oldest.dispose(); puffs.delete(oldest); }
    const sparks = new THREE.InstancedMesh(geo.fx, lanternMat, 6); sparks.name = 'garden-puff'; sparks.frustumCulled = false; sparks.position.copy(at); root.add(sparks); puffs.add(sparks);
    const directions = Array.from({ length: 6 }, (_, k) => new THREE.Vector3(Math.cos(k), .6, Math.sin(k)).normalize()), particle = new THREE.Object3D();
    const start = performance.now();
    stage.animate((_, now) => {
      if (!puffs.has(sparks)) return false;
      const t = Math.min(1, (now - start) / PUFF_MS);
      directions.forEach((direction, k) => { particle.position.copy(direction).multiplyScalar(.2 + t * .7); particle.scale.setScalar(1 - t); particle.updateMatrix(); sparks.setMatrixAt(k, particle.matrix); }); sparks.instanceMatrix.needsUpdate = true;
      if (t >= 1) { sparks.removeFromParent(); sparks.dispose(); puffs.delete(sparks); }
      return t < 1;
    });
  };
  const standAt = (row: number) => { const spot = localSpot(row - (world?.given ?? 0)); return new THREE.Vector3(spot.x - 1.1, 0.1, spot.z - 0.3); };
  const moveTumtum = (row: number) => {
    if (row === tumtumRow) return;
    // Only the newest move writes Tumtum (a puff cut off halfway would leave him shrunk).
    const id = ++moveId; tumtum.scale.setScalar(SIZE);
    const from = tumtum.position.clone(); const to = standAt(row);
    const neighbour = tumtumRow >= 0 && Math.abs(row - tumtumRow) === 1;
    tumtumRow = row;
    const start = performance.now();
    // (a) A tap or focus: he walks to the next plot (the rig's own walk clip), not a slide in his idle pose.
    if (neighbour && playing === actions.idle) play('walk', .12, true);
    // (a) Mok peeks at the plot in focus.
    if (!lifted && mok) nudge(mok, 0.05, 240);
    if (neighbour) {
      stage.animate((_, now) => { if (id !== moveId) return false; const t = Math.min(1, (now - start) / PUFF_MS); const eased = t * t * (3 - 2 * t); tumtum.position.lerpVectors(from, to, eased); tumtum.position.y = to.y + Math.sin(t * Math.PI) ** 2 * .035; return t < 1; });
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

  // Mok's expression, also on the canvas for checks (as tier and fps are): data-mok, and the fog's opacity in data-fog.
  const moodOf = (face: MokFace) => { mokFace?.face(face); canvas.dataset.mok = face; };
  // The fog eases to where it rests now; a push first blows the puffs back and out, Mok tumbling with a "whoa" face.
  let fogShown = FOG_OPACITY; let firstFog = true; let fogRest: { x: number; z: number; opacity: number } | null = null; let tumbleId = 0;
  // Mok tumbles back in his fog for a moment (his own run, so the fog's next ease never cuts it).
  const tumble = () => { const id = ++tumbleId; const start = performance.now(); stage.animate((_, now) => { if (id !== tumbleId) return false; const t = Math.min(1, (now - start) / 620); mok.rotation.z = Math.sin(t * Math.PI * 2) * 0.25 * (1 - t); return t < 1; }); };
  // A small squash that returns to rest (A9): Mok leaning in to watch, Wun's lantern answering a beat.
  const nudges = new Map<THREE.Object3D, number>();
  const nudge = (object: THREE.Object3D, amount: number, ms: number) => {
    const id = (nudges.get(object) ?? 0) + 1; nudges.set(object, id); const base = object.scale.x; const start = performance.now();
    stage.animate((_, now) => { if (nudges.get(object) !== id) return false; const t = Math.min(1, (now - start) / ms); const k = Math.sin(t * Math.PI) * amount; object.scale.set(base * (1 + k), base * (1 - k * 0.6), base * (1 + k)); if (t >= 1) object.scale.setScalar(base); return t < 1; });
  };
  // The celebration (the Owner 14 Oct: "when you got sequence right no celebration from character"): Tumtum jumps on the
  // spot, `times` in a row, and lands where he stood (with a full turn only while the model has no celebrate clip, so the
  // clip's raised arms are never turned away). His own run, so a poke or a move ends it cleanly.
  let cheerId = 0;
  const cheerJump = (times: number) => {
    const id = ++cheerId; const start = performance.now(); const turn = tumtum.rotation.y; const ms = 520 * times;
    stage.animate((_, now) => {
      if (id !== cheerId) return false;
      const base = standAt(tumtumRow).y; const t = Math.min(1, (now - start) / ms);
      tumtum.position.y = base + Math.abs(Math.sin(t * Math.PI * times)) * 0.42; if (!hasCelebrate) tumtum.rotation.y = turn + t * Math.PI * 2 * times;
      if (t >= 1) { tumtum.position.y = base; tumtum.rotation.y = turn; }
      return t < 1;
    });
  };
  // The sky clears (goal reached, or a saved pass): the fog drifts down and away, the sun comes up behind the garden (cel
  // look), slower than the fog leaves, and the view looks up to it with Tumtum still in frame. A calm staged finish.
  const liftSky = () => {
    lifted = true; fogGen++; moodOf('away'); const gen = ++liftGen; const start = performance.now();
    stage.animate((_, now) => {
      if (gen !== liftGen) return false;
      const t = Math.min(1, (now - start) / 1200);
      fogSprites.forEach(each => { each.material.opacity = fogShown * (1 - t); each.scale.x = each.userData.size * (1 + t * 0.4); });
      mok.position.x = 1.45 + t * 2.4; mok.scale.setScalar(Math.max(0.01, 1 - t * 0.7)); fogBank.position.y = t * 0.8;
      return t < 1;
    });
    stage.mood(1, 2400);
    if (living) { stage.tilt(0.16, 1800); stage.animate((_, now) => { if (gen !== liftGen) return false; const t = Math.min(1, (now - start - 300) / 2200); living?.revealSun(Math.max(0, t)); return t < 1; }); }
    return { gen, start };
  };
  // A saved pass keeps the garden's finale (the sky stays clear) whatever the table shows afterwards.
  let passed = false; let encore: ReturnType<typeof setTimeout> | undefined;
  const fogTo = (to: { x: number; z: number }, opacity: number, push: boolean) => {
    if (firstFog) { firstFog = false; fogBank.position.set(to.x, 0, to.z); fogShown = opacity; fogRest = { x: to.x, z: to.z, opacity }; fogSprites.forEach(each => { each.material.opacity = opacity; }); return; }
    // The same resting place and no push: let whatever is playing finish (a later update must not cut a push short).
    if (!push && fogRest && fogRest.x === to.x && fogRest.z === to.z && fogRest.opacity === opacity) return;
    fogRest = { x: to.x, z: to.z, opacity };
    if (push) { moodOf('unhappy'); whoaUntil = performance.now() + 900; tumble(); }
    const gen = ++fogGen; const from = fogBank.position.clone(); const fade = fogShown; const start = performance.now(); const length = push ? 620 : 420;
    stage.animate((_, now) => {
      if (gen !== fogGen) return false;
      const t = Math.min(1, (now - start) / length); const e = 1 - (1 - t) ** 3;
      // A push overshoots back along the path then settles (the puff), and the puffs swell for a moment.
      const back = push ? Math.sin(t * Math.PI) * 0.6 : 0;
      fogBank.position.x = from.x + (to.x - from.x) * e; fogBank.position.z = from.z + (to.z - from.z) * e - back;
      fogShown = fade + (opacity - fade) * e; canvas.dataset.fog = fogShown.toFixed(2);
      fogSprites.forEach(each => { each.material.opacity = fogShown; const swell = 1 + (push ? Math.sin(t * Math.PI) * 0.25 : 0); each.scale.set(each.userData.size * swell, each.userData.size * 0.62 * swell, 1); });
      return t < 1;
    });
  };

  // A new beat starts from rest whatever the last react was (Relief 11:36: a fits "whoa" and jump carried into the next act):
  // Mok calm and upright, no squint, no queued wave, and any one-shot clip back to the sway before the act's crouch.
  const freshBeat = () => {
    if (!lifted) moodOf('calm');
    whoaUntil = 0; tumbleId++; mok.rotation.z = 0; happyUntil = 0; waveNext = false; pendingReaction = null;
    if (playing && playing !== actions.idle && playing !== actions.plant) play(actions.idle, 0.1);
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
    const spots = windowPlots(current, windowStart).map(each => ({ row: each.row, at: toV(each.spot, 0.12), z: each.spot.z })).sort((a, b) => b.z - a.z);
    for (const each of spots) {
      const p = stage.project(each.at);
      if (!p || p.x < 0 || p.y < 0 || p.x > canvas.clientWidth || p.y > canvas.clientHeight) continue;
      if (taken.some(other => Math.abs(other.x - p.x) < HIT_PX && Math.abs(other.y - p.y) < HIT_PX)) continue;
      taken.push(p); plots[each.row] = p;
    }
    const stakeBoxes: { x: number; y: number }[] = [];
    const stakes = windowBeds(current, windowStart).flatMap(bed => {
      const first = bed.rows[0]; if (first === undefined) return [];
      const spot = localSpot(first - current.given); const p = stage.project(new THREE.Vector3(spot.x + STAKE_X, 0.84, spot.z + 0.1));
      // A stake's label hangs right of its post's top: one that would leave the canvas is not drawn (the plot tags still show).
      if (!p || p.x < 0 || p.x > canvas.clientWidth - STAKE_PX || p.y < 12 || p.y > canvas.clientHeight - 12) return [];
      // Nor one whose label would sit on another's (far beds crowd together on a phone).
      if (stakeBoxes.some(other => Math.abs(other.x - p.x) < STAKE_PX && Math.abs(other.y - p.y) < 26)) return [];
      stakeBoxes.push(p); return [{ bed: bed.index, ...p }];
    });
    const seen = lifted ? null : stage.project(fogAt.clone().setY(0.9));
    // Mok stays on the canvas (the fog bank can sit near the horizon, above a short field).
    const fog = seen && { x: Math.min(Math.max(seen.x, 28), canvas.clientWidth - 28), y: Math.min(Math.max(seen.y, 64), canvas.clientHeight - 28) };
    onLayout({ plots, stakes, tumtum: stage.project(tumtum.position.clone().setY(0.6)) ?? { x: 0, y: 0 }, fog });
  };
  stage.onFrame(layout);

  const api: Garden3D = {
    update(next, director) {
      lastWorld = next; lastDirector = director;
      // A re-render with the same world and beat changes nothing (and must not restart a growth already playing).
      const key = JSON.stringify([next, director.phase, director.act, director.verdict, director.box ?? null, replayRow, replayPhase]);
      if (key === shown) return;
      shown = key;
      const changed = director.phase !== phase;
      if (changed) { phase = director.phase; phaseAt = performance.now(); act = director.act; canvas.dataset.beat = `${phase}:${director.verdict ?? ''}`; }
      const holding = phase === 'highlight' || phase === 'act';
      // Through the neutral act the open plots stay as they were settled: a fitting end check ends "next" at commit, and
      // the next plot, its stones and the fog must not move before the react (the 2D garden's settledSigns, review P1).
      if (!holding || openNext === null) openNext = next.next;
      const held: World = { ...next, next: openNext };
      world = held;
      const commitRow = director.box ? Number(director.box.split('-')[0]) : next.row;
      const target = replayRow >= 0 ? replayRow : next.row >= next.given ? next.row : next.nextRow;
      // Table/replay identities remain global. A page change rebases the whole stage together.
      const windowRow = replayRow >= 0 ? replayRow : phase !== 'idle' && commitRow >= next.given ? commitRow : focusRow >= next.given ? focusRow : target;
      const nextWindow = gardenWindowStart(windowRow, next.given), rebased = nextWindow !== windowStart;
      if (rebased) {
        windowStart = nextWindow; moveId++; lanternId++; fogGen++; liftGen++; pokeId++; firstFog = true;
        if (dwell) clearTimeout(dwell); dwell = undefined; dwellRow = -1;
        focusRow = windowRow; tumtumRow = windowRow; tumtum.scale.setScalar(SIZE); tumtum.position.copy(standAt(windowRow));
        const at = localSpot(windowRow - next.given); stage.focus(aim(at), true); lantern.position.set(at.x, LANTERN_Y, at.z + LANTERN_DZ);
        finaleActivity?.dispose(); finaleActivity = undefined; lanterns.clear();
      }
      canvas.dataset.gardenWindow = String(windowStart);
      // The per-update instanced stones own GPU buffers: free them before the field is rebuilt.
      for (const child of field.children) if ((child as THREE.InstancedMesh).isInstancedMesh) (child as THREE.InstancedMesh).dispose();
      field.clear();
      activity?.reset();
      const rounds = new Map(next.rounds.map(each => [each.row, each]));
      if (!holding) settledPlots = rounds;
      const open = windowPlots(held, windowStart);
      // The plot the playing commit belongs to (Tab or Enter has often moved the focus on already, as fxRow in 2D).
      // Stepping stones between neighbouring open plots: the path the child has walked so far.
      const stonesAt: [number, number][] = [];
      for (let i = 1; i < open.length; i++) {
        const a = open[i - 1]!.spot, b = open[i]!.spot;
        for (const t of [0.33, 0.66]) stonesAt.push([a.x + (b.x - a.x) * t, a.z + (b.z - a.z) * t]);
      }
      for (const [x, z] of stonesAt) {
        if (activity) activity.place('step', x, 0, z);
        else put(geo.stone, mats.stone, x, 0.03, z);
      }
      for (const { row, spot } of open) {
        // Through the beat every plot shows its settled picture (a commit can change another round's marks, Relief 09:39 P2 1);
        // the commit's own plot keeps its seed; growth is the verdict, shown from the react on.
        // A run's replay holds its own round's seed through the re-plant, then regrows it at its react (marks as written).
        const replaying = replayRow >= 0;
        const round = holding ? settledPlots.get(row) : rounds.get(row);
        const chosen = row === (replaying ? replayRow : commitRow);
        const hold = replaying ? replayPhase === 'act' : holding;
        const state = round ? (hold && chosen ? 'seed' : round.state === 'look' ? 'look' : round.sprout ? 'sprout' : 'seed')
          : next.planted.includes(row) || rounds.has(row) ? 'seed' : 'empty';
        const growing = state === 'sprout' && chosen && (replaying ? replayPhase === 'react' : phase === 'react');
        plantAt(toV(spot), state, growing ? (replaying ? replayAt : phaseAt) : null);
      }
      // Bed groups (only rows whose outer value the child wrote): one raised soil bed under the group's plots, joined along
      // the path, so a bed reads as one patch of ground and a new bed starts a new patch.
      for (const bed of windowBeds(next, windowStart)) {
        bed.rows.forEach((row, i) => {
          const a = localSpot(row - next.given);
          if (activity) activity.place('bed', a.x, 0, a.z);
          else put(geo.bed, mats.border, a.x, 0.02, a.z);
          // The bed's stake: a real post beside its first plot; the child's outer value hangs on its top (DOM, from onLayout).
          if (i === 0) {
            if (activity) activity.place('bed-stake', a.x + STAKE_X, 0, a.z + .1);
            else put(geo.post, mats.soil, a.x + STAKE_X, 0.42, a.z + 0.1, [1, 1.5, 1]);
          }
          const prev = bed.rows[i - 1];
          if (prev === undefined) return;
          const b = localSpot(prev - next.given);
          const length = Math.hypot(b.x - a.x, b.z - a.z), turn = Math.atan2(b.x - a.x, b.z - a.z);
          if (activity) activity.place('link', (a.x + b.x) / 2, 0, (a.z + b.z) / 2, [1, 1, length], turn);
          else put(geo.lane, mats.border, (a.x + b.x) / 2, 0.02, (a.z + b.z) / 2, [1.5, 1, length], turn);
        });
      }
      flush();
      activity?.flush();
      // Mok's fog lies just past the last open plot (the unfinished end), and lifts when the child's end check fits.
      // It thins and backs off as plots grow (the share of grown plots, the flat garden's rule), settled through the act, so
      // it moves only at a react: a fitting answer blows it back with a puff and Mok goes "whoa" (the Owner 10:03); look again
      // and cannot check leave it where it was.
      // Read only when a beat moves on (react, then idle) or on the first draw: a round still being typed counts as unsettled,
      // so reading it mid-typing would thicken the fog for no answer.
      // It only ever thins (review: a look-again round that lowered the share thickened the fog, punishing a wrong value).
      const share = next.rounds.length ? next.rounds.filter(each => each.sprout).length / next.rounds.length : 0;
      if (firstFog || !next.rounds.length) { thin = share; pushes = 0; } else if (changed && (phase === 'react' || phase === 'idle')) thin = Math.max(thin, share);
      // The garden's mood follows the same settled share (the Owner 13 Oct: "start gloomy ... it get more brighter"): the cel
      // dusk at the start, most of the way bright as plots grow, fully bright when the fog lifts (below).
      if (!lifted) stage.mood(thin * 0.75, firstFog ? 0 : 1600);
      const lastK = (open.at(-1)?.row ?? next.given) - next.given;
      const pushed = changed && phase === 'react' && director.verdict === 'fits';
      // Each fitting react also leaves a lasting step back and a little less fog (capped), so a push never just bounces.
      if (pushed) pushes = Math.min(pushes + 1, 4);
      const end = localSpot(Math.min(windowStart + GARDEN_WINDOW_SIZE, Math.max(windowStart, lastK + 2 + 1.6 * thin + 0.35 * pushes))); fogAt.set(end.x, 0, end.z);
      if (!lifted) fogTo(end, FOG_OPACITY * (1 - 0.4 * thin) * (1 - 0.1 * pushes), pushed);
      const goal = holding ? 'held' : next.goal;
      if (goal === 'reached' && !lifted) {
        if (phase === 'react') waveNext = true; else play(cheerClip); cheerJump(2); const { gen, start } = liftSky();
        const grown = open.filter(each => rounds.get(each.row)?.sprout);
        if (activity) { finaleActivity = activity.batch('lantern', grown.length); lanterns.add(finaleActivity.root); }
        grown.forEach((each, k) => {
          const lantern = activity ? null : new THREE.Mesh(geo.lantern, lanternMat);
          if (lantern) { lantern.position.set(each.spot.x, 0.6, each.spot.z); lantern.visible = false; lanterns.add(lantern); }
          const batch = finaleActivity;
          const at = start + 400 + k * 250;
          stage.animate((_, now) => { if (gen !== liftGen) return false; if (now < at) return true; const t = Math.min(1, (now - at) / 900); if (lantern) { lantern.visible = true; lantern.position.y = .6 + t * 1.6; } else batch?.set(k, each.spot.x, .6 + t * 1.6, each.spot.z); return t < 1; });
        });
      } else if (goal !== 'reached' && goal !== 'held' && lifted && !passed) {
        lifted = false; liftGen++; waveNext = false; stage.mood(thin * 0.75, 600); if (living) { living.revealSun(0); stage.tilt(0, 600); } fogBank.position.y = 0; mok.position.x = 1.45; mok.scale.setScalar(1); moodOf('calm');
        fogSprites.forEach(each => { each.material.opacity = fogShown; each.scale.set(each.userData.size, each.userData.size * 0.62, 1); }); finaleActivity?.dispose(); finaleActivity = undefined; lanterns.clear();
      }
      if (rebased && goal === 'reached' && lifted && !finaleActivity) {
        const grown = open.filter(each => rounds.get(each.row)?.sprout);
        if (activity) { finaleActivity = activity.batch('lantern', grown.length); lanterns.add(finaleActivity.root); grown.forEach((each, k) => finaleActivity!.set(k, each.spot.x, 2.2, each.spot.z)); }
        else grown.forEach(each => { const light = new THREE.Mesh(geo.lantern, lanternMat); light.position.set(each.spot.x, 2.2, each.spot.z); lanterns.add(light); });
      }

      // Focus (plan §2.2): resting 250 ms on a row eases the camera there and moves Tumtum, outside the beat: the wait starts
      // only once the beat is idle (Relief 09:39 P2 2: Enter/Tab moves focus during the act), and a newer focus restarts it.
      const spot = localSpot(Math.max(0, focusRow >= next.given ? focusRow - next.given : target - next.given));
      if (focusRow < 0) { focusRow = target; stage.focus(aim(spot), true); tumtumRow = target; tumtum.position.copy(standAt(target)); lantern.position.set(spot.x, LANTERN_Y, spot.z + LANTERN_DZ); }
      else if (phase !== 'idle' || target === focusRow) { if (dwell) clearTimeout(dwell); dwell = undefined; dwellRow = -1; }
      else if (target !== dwellRow) {
        if (dwell) clearTimeout(dwell);
        dwellRow = target;
        dwell = setTimeout(() => {
          dwell = undefined; focusRow = dwellRow; dwellRow = -1;
          if (lastWorld && lastDirector && gardenWindowStart(focusRow, lastWorld.given) !== windowStart) { shown = ''; api.update(lastWorld, lastDirector); return; }
          const to = localSpot(Math.max(0, focusRow - (world?.given ?? 0))); stage.focus(aim(to)); moveTumtum(focusRow); floatLantern(to);
        }, DWELL_MS);
      }
      // Turned a little toward his plot (on his right), along the path's heading.
      facing = spot.heading * 0.3 + 0.35;

      // The Director picks the clip: rest at highlight, dig then plant or one drip in the act, fits / look at react
      // (saved and pattern rest), idle breathing between beats.
      if (!changed) { /* the clip already running for this phase carries on */ }
      else if (phase === 'highlight') freshBeat();
      else if (phase === 'act') {
        // The neutral act: the same crouch-and-plant for any value (a quicker dip for any other line's drip).
        const started = phaseAt;
        freshBeat();
        // The pose phrase keeps its full reach/contact/recovery duration; scoring
        // can complete sooner and its reaction waits for the neutral pose.
        play(actions.plant, .2, true);
        // (b) Mok leans in to watch and the lantern dips over the plot: the same for any value.
        if (!lifted) nudge(mok, 0.08, 320); nudge(lantern, 0.12, 300);
        stage.animate(() => phase === 'act' && performance.now() - started < (act === 'work' ? 360 : 480));
      } else if (phase === 'react') {
        // The react, by the mark only: a happy jump for fits, a head scratch for look again; otherwise he stands back up.
        // (c), (d) the lantern answers the mark: a bright swell for fits, a small flicker for look again.
        if (director.verdict === 'fits') nudge(lantern, 0.3, 420); else if (director.verdict === 'look') nudge(lantern, 0.1, 260);
        if (director.verdict === 'fits') { if (performance.now() >= cheeredUntil) play(actions.fits); happyUntil = phaseAt + 1100; } else if (director.verdict === 'look') { play(actions.look); if (!lifted) { moodOf('happy'); whoaUntil = performance.now() + 900; } } else play(actions.idle, 0.3);
        const started = phaseAt;
        stage.animate(() => phase === 'react' && performance.now() - started < 240);
      }
      stage.render();
    },
    gaze(x) { gaze = Math.max(-1, Math.min(1, x)) * 0.45; },
    poke(count) {
      if (phase === 'highlight' || phase === 'act') return;
      play(actions.wave);
      const start = performance.now(); const base = standAt(tumtumRow).y; const spin = count % 3 === 0;
      const turn = tumtum.rotation.y;
      const id = ++pokeId;
      stage.animate((_, now) => {
        if (id !== pokeId) return false;
        const t = Math.min(1, (now - start) / 420);
        tumtum.position.y = base + Math.sin(t * Math.PI) * 0.35;
        if (spin) tumtum.rotation.y = turn + t * Math.PI * 2;
        if (t >= 1) { tumtum.position.y = base; tumtum.rotation.y = turn; }
        return t < 1;
      });
    },
    finale() {
      // The lesson's end (Relief 15:34: nothing showed 2.8 s after a pass sent from a half-empty table): the sky clears as at
      // the goal, the posts light, and Tumtum celebrates twice with three then two jumps, about 3.5 s in all.
      passed = true; if (!lifted) liftSky();
      scenery.celebrate();
      pendingReaction = null; playing = actions.idle; play(cheerClip, .3, true); waveNext = true; cheerJump(3);
      const id = cheerId; if (encore) clearTimeout(encore); encore = setTimeout(() => { if (id === cheerId) cheerJump(2); }, 2100);
    },
    setFriendState(state) {
      const name = FRIEND_CLIPS.tumtum[state].find(each => gltf.animations.some(clip => clip.name === each));
      if (name) play(name, .25, true);
    },
    cheer() {
      // The round's cheer starts now, within the 900 ms beat (Relief 07:48: it came 1.5 s late behind the planting and the
      // box's own happy jump): it cuts the plant short with a soft fade and drops the queued fits, which it replaces.
      pendingReaction = null; waveNext = false; playing = actions.idle; play(cheerClip, .25, true); cheeredUntil = performance.now() + 900;
      cheerJump(1); nudge(lantern, 0.3, 420);
      if (!lifted) { moodOf('happy'); nudge(mok, 0.14, 420); whoaUntil = performance.now() + 900; const at = mokHopAt = performance.now(); stage.animate(() => mokHopAt === at && performance.now() - at < MOK_HOP_MS); }
    },
    replay(row) {
      const redraw = () => { if (lastWorld && lastDirector) api.update(lastWorld, lastDirector); };
      // Stop: the garden is back to the child's own state at once (a pending react never fires).
      if (row === null) { replayGen++; pendingReaction = null; if (replayRow >= 0) { motion.play(actions.idle); playing = actions.idle; canvas.dataset.clip = actions.idle; gestureRun++; replayRow = -1; replayPhase = 'act'; redraw(); } return; }
      // A later box of the same round plays nothing new.
      if (row === replayRow || !lastWorld) return;
      const gen = ++replayGen;
      // A new round of the run: Tumtum goes there now (puff, or a walk to the neighbour), the camera and the lantern follow,
      // and he re-plants it with the same act as a commit (identical for any value).
      freshBeat();
      replayRow = row; replayPhase = 'act'; redraw();
      const to = localSpot(Math.max(0, row - lastWorld.given)); stage.focus(aim(to)); moveTumtum(row); floatLantern(to);
      play(actions.plant, .2, true);
      // The stage runs a new tick at once, so the start time is set before it.
      const replayAtStart = performance.now();
      stage.animate((_, now) => gen === replayGen && now - replayAtStart < REPLAY_ACT_MS);
      setTimeout(() => {
        if (gen !== replayGen || !lastWorld) return;
        // Its react, by the round's existing mark only: fits regrows the sprout, jumps and blows the fog back (Mok unhappy);
        // look again scratches his head (Mok happy); anything else leaves the seed and Tumtum back in his sway.
        const round = lastWorld.rounds.find(each => each.row === row);
        replayPhase = 'react'; replayAt = performance.now(); redraw();
        if (round?.sprout) { play(actions.fits); happyUntil = replayAt + 900; if (fogRest && !lifted) fogTo({ x: fogRest.x, z: fogRest.z }, fogRest.opacity, true); }
        else if (round?.state === 'look') { play(actions.look); if (!lifted) { moodOf('happy'); whoaUntil = performance.now() + 900; } }
        else play(actions.idle, 0.3);
      }, REPLAY_ACT_MS);
    },
    tour(step) {
      const play = aim(localSpot(Math.max(0, focusRow - (world?.given ?? 0))));
      if (step === 'pull') { stage.focus(play, false, 1, 1000); return; }
      // Nearer Tumtum than the fog, close: no plots counted out, only the gardener and what is still to do.
      const t = tumtum.position;
      stage.focus(new THREE.Vector3(t.x * 0.6 + fogAt.x * 0.4, 0.3, t.z * 0.6 + fogAt.z * 0.4), true, 0.7);
    },
    dispose() { if (dwell) clearTimeout(dwell); if (encore) clearTimeout(encore); replayGen++; cheerId++; dispose(); },
  };
  // A probe or a step down that lands on Low after the build drops the outline copies, three fog puffs and the world's
  // extras, as a Low build leaves them out (Relief 14:37 P3).
  stage.onTier(tier => { if (tier !== 'low') return; for (const hull of hulls) hull.visible = false; fogSprites.slice(4).forEach(each => { each.visible = false; }); scenery.lower(); stage.render(); });
  stage.probe();
  return api;
}
