// The Longan Meadow in real 3D (v3 plan §2.3, P5; motion plan §3 island scenes 2), on the shared island stage. Wun (the
// Owner-approved model) stands in the middle of a dusk meadow; one young slime per variable stands in a ring in front of
// her, each at a place set by its position in the variable list alone. A commit makes that variable's slime hop (the same
// for any value); the react follows the mark only: fits = it glows and steps into the ring while Wun counts, look again =
// it wobbles. It reads only the meadow view SlimeScene hands it (how many slimes, which one acts, the Director-held
// moods): never a value, the run or the answer. The slots (tags, names, buttons) stay DOM, placed from onLayout.
import * as THREE from 'three';
import type { BeatPhase } from './beat.ts';
import { FRIEND_CLIPS, loadCast, loadModel, type CastMember, type FriendState } from './cast3d.ts';
import { buildDusk } from './dusk.ts';
import { seeded, softTexture } from './gardenWorld.ts';
import { createStage } from './stage3d.ts';
import { mountMeadowEnvironment } from './meadowWorld.ts';

export interface MeadowView {
  /** How many slimes (one per variable). */
  count: number;
  /** The slime whose box the beat belongs to (the target, or the committed one at react), or -1. */
  actor: number;
  /** Copy source from the printed recipe, never from a reference solution. */
  source?: number;
  operation?: 'copy' | 'update' | 'remember' | 'output';
  /** Each slime's mood as the Director holds it (idle through highlight and act). */
  moods: readonly ('idle' | 'fits' | 'look')[];
  phase: BeatPhase;
  /** The lesson is finished (every round right): the cast celebrates once. */
  ended?: boolean;
  /** Rounds finished right so far (GameStage raises it at the round's react): Wun and the slimes cheer for each. */
  cheer?: number;
  /** The goal is reached: the big celebration, as for `ended`. */
  won?: boolean;
  /** Each cheer is the full celebration (the Python step player, Relief 16 Oct 09:53: a right step's cheer must read for
   * 1.5-2 s), not a round's beat-fitted one: nothing waits on it, the child reads the verdict meanwhile. */
  longCheer?: boolean;
  /** The Python step player's stepped line (the Owner 20 Oct P1): a new key acts it out and holds until the next. var: that
   * slime hops and holds the tag up; test: Wun nods (ok) or looks puzzled; round: the slime in focus perks up; print: Wun
   * speaks; error: Wun looks puzzled and the slimes wobble. */
  line?: { key: string; kind: 'var' | 'test' | 'round' | 'print' | 'error' | 'idle'; actor: number; ok?: boolean; round?: { n: number; slime: number }; value?: string; alt?: boolean };
  /** Wun's shared state, sent under the new look only (Student v2 P2). */
  friend?: FriendState;
}
/** Where each slime's slot goes (over its head), and Wun's head (the print bubble's anchor), in CSS px from the canvas's top left. */
export interface MeadowLayout { slimes: { x: number; y: number }[]; wun?: { x: number; y: number } }
export interface Meadow3D { update(view: MeadowView): void; dispose(): void }
export interface MeadowModelUrls { wun: string; slime: string; environment?: string }

/** Separate viewing lanes leave Wun's face and each slime's tag clear, including during a verdict step. */
export function ringSpot(k: number, count: number, inside: boolean): { x: number; z: number } {
  const left = Math.ceil(count / 2);
  const lane = k < left ? k - left : k - left + 1;
  // Reserve the middle for Wun. A fit moves towards her in depth, never into another character's lane.
  return { x: lane * 1.6, z: WUN_Z + (inside ? 0.85 : 1.45) };
}
const HOP_MS = 420, WOBBLE_MS = 360, STEP_MS = 240;
/** A round's cheer: the celebrate clip fitted to the beat's cap, so the next box is never held. */
export const ROUND_CHEER_MS = 900;
/** A Python step's cheer (Relief 16 Oct 10:23: readable from the verdict for about 2 s at this camera): three big hops of
 * 0.6 s, the slimes' wave starting after the first one. */
export const LONG_CHEER = { height: 0.9, hop: 600, hops: 3, wave: 180 } as const;
/** Wun stands here, toward the back of the meadow. */
const WUN_Z = -1.6;

export async function mountMeadow3D(canvas: HTMLCanvasElement, urls: MeadowModelUrls, onLayout: (layout: MeadowLayout) => void, onReady: () => void, onLost: () => void = () => {}): Promise<Meadow3D> {
  const stage = createStage(canvas, { onReady, onLost, deferProbe: true });
  const { scene, toon } = stage;
  const low = stage.tier === 'low';
  const owned: { dispose(): void }[] = [];
  const own = <T extends { dispose(): void }>(made: T) => { owned.push(made); return made; };
  const group = new THREE.Group(); scene.add(group);
  const dummy = new THREE.Object3D(); const rich: THREE.Object3D[] = [];
  const soft = own(softTexture());
  let environment: ReturnType<typeof mountMeadowEnvironment> | undefined;
  if (urls.environment) {
    try { environment = mountMeadowEnvironment(stage, await loadModel(urls.environment)); }
    catch (error) { owned.forEach(each => each.dispose()); stage.dispose(); throw error; }
  }
  if (!environment) {
  const rand = seeded(20261013);
  buildDusk({ stage, group, own, rand, low, rich, soft, dummy });

  // The meadow island: grass with a foam rim, longan trees around the edge, grass tufts and flowers (instanced).
  const island = new THREE.Mesh(own(new THREE.CylinderGeometry(1, 1.06, 0.6, 48)), toon(0x84bf6a)); island.position.set(0, -0.3, -1); island.scale.set(9, 1, 7); group.add(island);
  const foam = new THREE.Mesh(own(new THREE.RingGeometry(1.06, 1.13, 48)), own(new THREE.MeshBasicMaterial({ color: 0xdfe8f5 }))); foam.rotation.x = -Math.PI / 2; foam.position.set(0, -0.3, -1); foam.scale.set(9, 7, 1); group.add(foam);
  const scatter = (geo: THREE.BufferGeometry, mat: THREE.Material, count: number, place: (i: number) => { x: number; z: number; y: number; s: number }) => {
    const mesh = new THREE.InstancedMesh(geo, mat, count);
    for (let i = 0; i < count; i++) { const p = place(i); dummy.position.set(p.x, p.y, p.z); dummy.scale.setScalar(p.s); dummy.rotation.set(0, rand() * Math.PI * 2, 0); dummy.updateMatrix(); mesh.setMatrixAt(i, dummy.matrix); }
    group.add(mesh); return mesh;
  };
  // Scatter keeps clear of the ring (radius 2.6 around Wun) and inside the island's oval.
  const spot = (): [number, number] => {
    for (let tries = 0; tries < 30; tries++) { const x = (rand() - 0.5) * 16, z = -1 + (rand() - 0.5) * 12; if ((x / 8.6) ** 2 + ((z + 1) / 6.6) ** 2 > 1) continue; if (Math.hypot(x, z - WUN_Z) > 2.6) return [x, z]; }
    return [6, -4];
  };
  scatter(own(new THREE.ConeGeometry(0.06, 0.22, 3)), toon(0x6caa62), low ? 200 : 420, () => { const [x, z] = spot(); return { x, z, y: 0.08, s: 0.7 + rand() * 0.6 }; });
  if (!low) rich.push(scatter(own(new THREE.IcosahedronGeometry(0.07, 0)), toon(0xfff1a8), 90, () => { const [x, z] = spot(); return { x, z, y: 0.09, s: 0.8 + rand() * 0.6 }; }));
  const trees = [[-4.6, -3.2, 1.1], [4.4, -3.8, 1.2], [-6, 0.6, 1], [6.2, 0.2, 1.1], [-2.6, -5.4, 1.2], [2.8, -5.6, 1]] as const;
  scatter(own(new THREE.CylinderGeometry(0.1, 0.14, 1.3, 6)), toon(0x6b4a2f), trees.length, i => ({ x: trees[i]![0], z: trees[i]![1], y: 0.6 * trees[i]![2], s: trees[i]![2] }));
  scatter(own(new THREE.IcosahedronGeometry(0.85, 1)), toon(0x5f9f5a), trees.length, i => ({ x: trees[i]![0], z: trees[i]![1], y: 1.75 * trees[i]![2], s: trees[i]![2] }));
  // Longan clusters on the crowns (warm brown fruit; the meadow's name).
  if (!low) rich.push(scatter(own(new THREE.SphereGeometry(0.11, 8, 6)), toon(0xc8a060), trees.length * 5, i => { const t = trees[Math.floor(i / 5)]!; const a = (i % 5) * 1.3; return { x: t[0] + Math.cos(a) * 0.7 * t[2], z: t[1] + Math.sin(a) * 0.7 * t[2] + 0.2, y: (1.5 + (i % 2) * 0.3) * t[2], s: 1 }; }));
  }

  // Wun in the middle, facing the camera; the slimes come per view (one per variable).
  let wun: CastMember;
  try {
    await Promise.all([loadModel(urls.wun), loadModel(urls.slime)]);
    wun = await loadCast(stage, urls.wun);
  } catch (error) { environment?.dispose(); owned.forEach(each => each.dispose()); stage.dispose(); throw error; }
  wun.root.position.set(0, 0, WUN_Z); stage.shadow(wun.root, 0.5);
  // A cream message tag physically travels with every entry, before its verdict is known.
  const tag = environment?.tag ?? new THREE.Group();
  if (!environment) {
  const paper = new THREE.Mesh(own(new THREE.BoxGeometry(0.3, 0.22, 0.045)), toon(0xfff1cd)); tag.add(paper);
  const stem = new THREE.Mesh(own(new THREE.CylinderGeometry(0.014, 0.014, 0.1, 6)), toon(0x547c43)); stem.position.set(0, 0.15, 0); tag.add(stem);
  // Two ink strokes make this read as a tag rather than another piece of fruit.
  for (const y of [-0.04, 0.04]) { const ink = new THREE.Mesh(own(new THREE.BoxGeometry(0.18, 0.018, 0.01)), toon(0x547c43)); ink.position.set(0, y, 0.03); tag.add(ink); }
  }
  tag.visible = false; scene.add(tag);
  const slimes: { cast: CastMember; halo: THREE.Sprite | null; inside: number; tween: number }[] = [];
  let disposed = false, buildGeneration = 0;
  const build = async (count: number) => {
    const generation = ++buildGeneration, pending: typeof slimes = [];
    try {
    for (let k = 0; k < count; k++) {
      const cast = await loadCast(stage, urls.slime);
      if (disposed || generation !== buildGeneration) { cast.dispose(); pending.forEach(each => each.cast.dispose()); return false; }
      const at = ringSpot(k, count, false); cast.root.position.set(at.x, 0, at.z); cast.root.scale.setScalar(0.72);
      cast.root.lookAt(0, 0, 6);
      let halo: THREE.Sprite | null = null;
      if (!low) { halo = new THREE.Sprite(own(new THREE.SpriteMaterial({ map: soft, color: 0xfff0a0, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending }))); halo.scale.setScalar(1.6); halo.position.y = 0.45; cast.root.add(halo); }
      pending.push({ cast, halo, inside: 0, tween: 0 });
    }
    } catch (error) { pending.forEach(each => each.cast.dispose()); throw error; }
    for (const each of slimes) each.cast.dispose();
    slimes.splice(0, slimes.length, ...pending);
    for (const each of slimes) stage.shadow(each.cast.root, 0.32);
    return true;
  };

  let last = performance.now();
  stage.onFrame(() => { const now = performance.now(); const dt = Math.min(0.05, (now - last) / 1000); last = now; environment?.idle(dt); wun.advance(dt); for (const each of slimes) each.cast.advance(dt); });
  stage.idle(() => undefined);
  let laid = '';
  // Relief 31 Oct 19:32 gate hook, nothing visible: Wun's whole body as a screen box, canvas.dataset.wunBox = "x y w h" in
  // CSS px from the canvas's top left (to 0.1 px), not clamped, so a cut head or foot shows; written only when it changes.
  const wunBounds = new THREE.Box3(), corner = new THREE.Vector3(); let boxed = '';
  const tenth = (value: number) => Math.round(value * 10) / 10;
  stage.onFrame(() => {
    if (canvas.dataset && !wunBounds.setFromObject(wun.root).isEmpty()) {
      let left = Infinity, top = Infinity, right = -Infinity, bottom = -Infinity;
      for (let i = 0; i < 8; i++) {
        const at = stage.project(corner.set(i & 1 ? wunBounds.max.x : wunBounds.min.x, i & 2 ? wunBounds.max.y : wunBounds.min.y, i & 4 ? wunBounds.max.z : wunBounds.min.z));
        if (at) { left = Math.min(left, at.x); right = Math.max(right, at.x); top = Math.min(top, at.y); bottom = Math.max(bottom, at.y); }
      }
      const box = left <= right ? `${tenth(left)} ${tenth(top)} ${tenth(right - left)} ${tenth(bottom - top)}` : '';
      if (box && box !== boxed) { boxed = box; canvas.dataset.wunBox = box; }
    }
    const layout: MeadowLayout = { slimes: slimes.map(each => stage.project(new THREE.Vector3(each.cast.root.position.x, 1.0, each.cast.root.position.z)) ?? { x: -999, y: -999 }), wun: stage.project(new THREE.Vector3(0, 1.7, WUN_Z)) ?? undefined };
    // No layout before the slimes are in (Relief 18:24 P2 3): the flat slimes stay until the ring is drawn.
    if (!layout.slimes.length) return;
    const key = JSON.stringify(layout); if (key !== laid) { laid = key; onLayout(layout); }
  });
  // The cel look comes closer on the slimes (the Owner 13 Oct: "more zoomed in for slime").
  if (stage.look === 'cel') stage.zoom(0.78);
  stage.focus(new THREE.Vector3(0, 0.35, -1.0), true, 0.92);
  // The cel look floats the round stones over the grass at the bottom (trace.css), so the cast stands a little higher.
  if (stage.look === 'cel') { stage.focus(new THREE.Vector3(0, 0.35, 0.45), true, 0.92); stage.fit(2); }
  // The living world (the Owner 13 Oct: "it look empty in bg just blue"): the meadow becomes an island in a sea of islands,
  // with grass and flowers off the slimes' ring.
  if (stage.look === 'cel') {
    const ground = environment?.root.getObjectByName('meadow-ground');
    stage.world({ centre: new THREE.Vector3(0, 0, -1), radius: 10, sea: -0.35, seed: 0x3ead0, ground: ground ? [ground] : [], keepClear: (x, z) => Math.abs(x) < 5.5 && z > -3 && z < 2.5 });
  }

  let delivery = 0;
  const deliver = (next: MeadowView) => {
    const id = ++delivery; const receiver = slimes[next.actor];
    const sender = next.operation === 'copy' ? slimes[next.source ?? -1] : undefined;
    const from = (sender?.cast.root.position ?? wun.root.position).clone().add(new THREE.Vector3(0, 0.85, 0));
    // A held slime is lifted: the tag lands on its raised head (Relief 06:28 P3: it never landed).
    const to = receiver ? receiver.cast.root.position.clone().setY(0).add(new THREE.Vector3(0, 0.85 + (held.slime === next.actor ? HOLD.lift : 0), 0)) : new THREE.Vector3(0.65, 0.85, WUN_Z + 0.45);
    // Reading the start/end of a round keeps the tag with that slime; it is not an assignment from Wun.
    if (next.operation === 'remember' && receiver) from.copy(to).add(new THREE.Vector3(0, 0.3, 0));
    tag.position.copy(from); tag.visible = true;
    wun.play('count', { speed: 2.5 });
    receiver?.cast.play('hop', { speed: (0.8 * 1000) / HOP_MS });
    let elapsed = 0;
    stage.animate(dt => {
      if (id !== delivery) return false;
      elapsed += dt * 1000; const t = Math.min(1, elapsed / 340); const e = t * t * (3 - 2 * t);
      tag.position.lerpVectors(from, to, e); tag.position.y += Math.sin(t * Math.PI) * 0.45;
      tag.quaternion.copy(stage.camera.quaternion);
      // Hold it over the receiving tag through react; it disappears when this beat ends.
      return t < 1;
    });
  };
  const wobble = (k: number, amount = 0.18, ms = WOBBLE_MS) => {
    const each = slimes[k]; if (!each) return; const start = performance.now(); const turns = ms > WOBBLE_MS ? 6 : 3;
    stage.animate((_, now) => { const t = Math.min(1, (now - start) / ms); each.cast.root.rotation.z = Math.sin(t * Math.PI * turns) * amount * (1 - t); return t < 1; });
  };
  // A slime steps into the ring (fits) or back out (any other mood), eased over 240 ms.
  const step = (k: number, count: number, inside: boolean) => {
    const each = slimes[k]; if (!each || each.inside === Number(inside)) return;
    each.inside = Number(inside); const from = each.cast.root.position.clone(); const to = ringSpot(k, count, inside); const id = ++each.tween; const start = performance.now();
    stage.animate((_, now) => { if (id !== each.tween) return false; const t = Math.min(1, (now - start) / STEP_MS); const e = t * t * (3 - 2 * t); each.cast.root.position.set(from.x + (to.x - from.x) * e, Math.sin(t * Math.PI) * 0.15, from.z + (to.z - from.z) * e); return t < 1; });
  };

  // The five moments (the Owner 13 Oct: "all of them need animation and action on user action user input code user getit
  // worng user get it right"). A named reaction clip plays when the model carries it (GPT's A1: look, fits, celebrate);
  // until then the nearest clip or a coded squash stands in. Each is short and returns to rest.
  const playFirst = (cast: CastMember, names: readonly string[], speed = 1) => { for (const name of names) { const ms = cast.play(name, { speed }); if (ms) return ms; } return 0; };
  // The rest scale is kept per root, and a new pop takes over from one still running: reading the scale mid-pop as the
  // base grew a slime a little on every overlapping pop until the camera sat inside it (Relief 18:14 P1: a brown screen
  // from the outline's inside on the recursion lesson, where slot 0 pops every line).
  const pops = new WeakMap<THREE.Object3D, { base: number; id: number }>();
  const pop = (root: THREE.Object3D, amount = 0.22, ms = 260) => {
    const start = performance.now(); const mine = pops.get(root) ?? { base: root.scale.x, id: 0 }; const id = ++mine.id; pops.set(root, mine); const base = mine.base;
    stage.animate((_, now) => { if (mine.id !== id) return false; const t = Math.min(1, (now - start) / ms); const s = Math.sin(t * Math.PI) * amount * (1 - t * 0.4); root.scale.set(base * (1 + s * 0.6), base * (1 - s), base * (1 + s * 0.6)); if (t >= 1) root.scale.setScalar(base); return t < 1; });
  };
  // A clip fitted under `cap` ms (a round's cheer follows the react and must not hold the next box); 0 when the model lacks it.
  const fitted = (cast: CastMember, name: string, cap: number) => { const ms = cast.play(name); return ms > cap ? cast.play(name, { speed: ms / cap }) : ms; };
  // A jump on the spot, `times` in a row, back to rest: big enough to read at the lesson's camera.
  let leapId = 0; let wunRest: number | null = null;
  const leap = (height: number, ms: number, times = 1) => {
    wunRest ??= wun.root.position.y; const base = wunRest; const id = ++leapId; const start = performance.now();
    stage.animate((_, now) => { if (id !== leapId) return false; const t = Math.min(1, (now - start) / (ms * times)); wun.root.position.y = base + Math.abs(Math.sin(t * Math.PI * times)) * height * (1 - t * 0.35); if (t >= 1) wun.root.position.y = base; return t < 1; });
  };
  // Held poses (Relief 06:28 P1: two stills in a row must show what the line did): the line's slime stays lifted with its
  // tag, Wun stays tilted (puzzled) or bigger (cheer, speak) until the next line or the verdict. Eased every frame; written
  // only while moving or held, so the other moves (steps into the ring, leaps, pops) own the rest of the time.
  // alt (every other line): the same beat twice in a row takes the other pose, so a repeat still reads as new (Relief 07:48 P1 1).
  const HOLD = { lift: 0.42, liftAlt: 0.26, lean: 0.22, tilt: 0.34, nod: 0.14, cheer: 0.16, speak: 0.08, shaken: 0.45, ease: 0.2 } as const;
  const held = { slime: -1, wun: 'rest' as 'rest' | 'cheer' | 'puzzled' | 'speak', alt: false, shaken: false };
  const lifts: number[] = [], leans: number[] = []; let tilt = 0, grow = 0; const wunScale = wun.root.scale.x; pops.set(wun.root, { base: wunScale, id: 0 });
  stage.onFrame(() => {
    slimes.forEach((each, i) => {
      const mine = held.slime === i;
      const goal = mine ? (held.alt ? HOLD.liftAlt : HOLD.lift) : 0; const was = lifts[i] ?? 0;
      // An error leaves every slime tilted (alternate ways) until the next line (Relief 07:48 P2 6: no wobble in any still).
      const leanGoal = held.shaken ? (i % 2 ? -HOLD.shaken : HOLD.shaken) : mine && held.alt ? HOLD.lean : 0; const leaned = leans[i] ?? 0;
      if (leanGoal || Math.abs(leaned) > 0.002) { leans[i] = leaned + (leanGoal - leaned) * HOLD.ease; each.cast.root.rotation.z = leans[i]!; } else leans[i] = 0;
      if (!goal && was < 0.002) { lifts[i] = 0; return; }
      lifts[i] = was + (goal - was) * HOLD.ease; each.cast.root.position.y = lifts[i]!;
    });
    const tiltGoal = held.wun === 'puzzled' ? (held.alt ? -HOLD.tilt : HOLD.tilt) : held.wun === 'speak' ? (held.alt ? -HOLD.nod : HOLD.nod) : 0, growGoal = held.wun === 'cheer' ? HOLD.cheer : held.wun === 'speak' ? HOLD.speak : 0;
    if (tiltGoal || Math.abs(tilt) > 0.002) { tilt += (tiltGoal - tilt) * HOLD.ease; wun.root.rotation.z = tilt; }
    if (growGoal || Math.abs(grow) > 0.002) { grow += (growGoal - grow) * HOLD.ease; wun.root.scale.setScalar(wunScale * (1 + grow)); }
  });
  const slimeWave = (gap: number) => slimes.forEach((each, k) => setTimeout(() => { if (!disposed && !playFirst(each.cast, ['celebrate', 'fits', 'hop'])) pop(each.cast.root, 0.3, 320); }, gap * k));
  let lastRound = 0;
  const actLine = (line: NonNullable<MeadowView['line']>) => {
    held.slime = line.kind === 'var' || line.kind === 'round' || line.kind === 'error' ? line.actor : -1;
    held.wun = line.kind === 'test' ? (line.ok ? 'cheer' : 'puzzled') : line.kind === 'error' ? 'puzzled' : line.kind === 'print' ? 'speak' : 'rest';
    held.alt = !!line.alt; held.shaken = line.kind === 'error';
    // The line's box sign is DOM over the scene (SceneBeat), placed at this slime from the layout and kept inside the scene.
    if (line.kind === 'var') { const slime = slimes[line.actor]; if (slime) { slime.cast.play('hop', { speed: (0.8 * 1000) / HOP_MS }); pop(slime.cast.root, 0.34, 380); } }
    else if (line.kind === 'test' && line.ok) { playFirst(wun, ['fits', 'celebrate']); leap(0.22, 360, 2); }
    else if (line.kind === 'test' || line.kind === 'error') { playFirst(wun, ['look']); if (line.kind === 'error') slimes.forEach((_, k) => wobble(k, 0.3, 900)); }
    else if (line.kind === 'print') { playFirst(wun, ['speak', 'talk', 'count'], 2.5); leap(0.12, 220); }
    // One pop per round, when the line opens a new one (any kind of line, Relief 06:28 P2 4).
    const round = line.round?.n ?? 0;
    if (round && round !== lastRound) { const slime = slimes[line.round!.slime]; if (slime && line.round!.slime !== held.slime) pop(slime.cast.root, 0.38, 420); }
    lastRound = round;
    if (canvas.dataset) canvas.dataset.actorBeat = line.key;
  };
  // The new look's states no beat acts out (a hint, Show me how, the 2nd wrong try, a Run starting): Wun plays the state's
  // clip (FRIEND_CLIPS), or a small pop when the model has none.
  const setFriendState = (state: FriendState) => { if (!playFirst(wun, FRIEND_CLIPS.wun[state])) pop(wun.root, 0.16, 220); };
  const rest = () => { held.slime = -1; held.wun = 'rest'; held.alt = false; held.shaken = false; lastRound = 0; };
  let celebrated = false;
  let view: MeadowView | null = null; let building: Promise<void> | null = null;
  const apply = (next: MeadowView, before: MeadowView | null) => {
    const newLine = !!next.line && next.line.key !== before?.line?.key;
    // A var line's tag stays held up over its slime until the next line; no line (or the verdict) clears the tag and the
    // held poses (Relief 06:28 P3: the tag stayed after a verdict).
    if ((next.phase === 'highlight' || next.phase === 'idle') && (newLine || next.line?.kind !== 'var')) { delivery++; tag.visible = false; }
    // Only the step player sends lines; GameStage's tag still rides through its react as before.
    if ((before?.line && !next.line) || (next.line && next.phase === 'react' && before?.phase !== 'react')) { delivery++; tag.visible = false; rest(); }
    if (newLine && next.line) actLine(next.line);
    // GameStage's watching rides its neutral act (deliver acts it), so only an idle-phase watching plays here.
    else if (next.friend !== before?.friend && (next.friend === 'encouraging' || (next.friend === 'watching' && next.phase === 'idle'))) setFriendState(next.friend);
    if (next.phase === 'act' && before?.phase !== 'act') deliver(next);
    if (next.phase === 'react' && before?.phase !== 'react' && next.actor >= 0) {
      const mood = next.moods[next.actor];
      // (d) right: Wun cheers and the slime bounces; (c) wrong: Wun thinks and the slime wobbles. By the mark only.
      const slime = slimes[next.actor];
      if (mood === 'fits') { if (!playFirst(wun, ['fits'])) wun.play('count', { speed: 2.5 }); if (slime && !playFirst(slime.cast, ['fits'])) pop(slime.cast.root, 0.3, 320); }
      else if (mood === 'look') { playFirst(wun, ['look']); if (!slime || !playFirst(slime.cast, ['look'])) wobble(next.actor); }
    }
    // (a) focus: the slime in focus perks up (a small squash), the same for any box.
    if ((next.phase === 'idle' || next.phase === 'highlight') && before && before.actor !== next.actor && next.actor >= 0 && slimes[next.actor]) pop(slimes[next.actor]!.cast.root, 0.16, 220);
    // (e) all correct: Wun celebrates and the slimes hop one after another, once.
    // The lesson won or its loop ended: the full celebrate clip with two jumps (nothing follows it). A round finished right
    // (the Owner 14 Oct: "when you got sequence right no celebration from character"): the same clip fitted to a beat, one jump.
    const finished = !!next.ended || !!next.won;
    if (finished && !celebrated) { celebrated = true; if (!playFirst(wun, ['celebrate', 'wave', 'hop'])) pop(wun.root, 0.3, 420); leap(0.42, 460, 2); slimeWave(140); }
    else if (!finished && before && (next.cheer ?? 0) > (before.cheer ?? 0) && next.longCheer) { if (canvas.dataset) canvas.dataset.cheerPlayed = 'long'; if (!playFirst(wun, ['celebrate', 'wave', 'hop'])) pop(wun.root, 0.3, 420); leap(LONG_CHEER.height, LONG_CHEER.hop, LONG_CHEER.hops); setTimeout(() => { if (!disposed) slimeWave(LONG_CHEER.wave); }, LONG_CHEER.hop); }
    else if (!finished && before && (next.cheer ?? 0) > (before.cheer ?? 0)) { if (canvas.dataset) canvas.dataset.cheerPlayed = 'round'; if (!fitted(wun, 'celebrate', ROUND_CHEER_MS) && !fitted(wun, 'wave', ROUND_CHEER_MS)) pop(wun.root, 0.3, 420); leap(0.3, 420); slimeWave(70); }
    // Probe hooks (Relief 10:05): the beat, the cheer count this scene has applied, and which cheer branch ran last.
    if (canvas.dataset) { canvas.dataset.phase = next.phase; canvas.dataset.cheer = String(next.cheer ?? 0); }
    if (!finished) celebrated = false;
    next.moods.forEach((mood, k) => { step(k, next.count, mood === 'fits'); const halo = slimes[k]?.halo; if (halo) halo.material.opacity = mood === 'fits' ? 0.7 : 0; });
    stage.render();
  };

  stage.onTier(tier => { if (tier !== 'low') return; environment?.lower(); for (const each of rich) each.visible = false; for (const each of slimes) if (each.halo) each.halo.visible = false; stage.render(); });
  stage.probe();

  return {
    update(next) {
      if (disposed) return;
      const before = view; view = next;
      if (!before || before.count !== next.count) {
        const pending = build(next.count).then(current => { if (current && !disposed && view) apply(view, null); })
          .catch(() => { if (!disposed && building === pending) onLost(); }).finally(() => { if (building === pending) building = null; });
        building = pending; return;
      }
      // The pending build consumes the latest view once; old queued beats must not replay after it resolves.
      if (!building) apply(next, before);
    },
    dispose() { if (disposed) return; disposed = true; buildGeneration++; delivery++; wun.dispose(); for (const each of slimes) each.cast.dispose(); environment?.dispose(); owned.forEach(each => each.dispose()); stage.dispose(); },
  };
}
