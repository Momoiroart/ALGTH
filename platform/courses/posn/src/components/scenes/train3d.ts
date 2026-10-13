// The Lantern Night Train in real 3D (v3 plan §2.3, P5; the Owner 18:40: "the planting treatment ... make it have action and
// story"), on the shared island stage. Each round is a stop on the line and each box of the round is one car (box k = car
// k, by the table's layout only). The camera comes close on the car in play and Captain Tao (the Owner-approved model)
// walks to it. A commit plays the neutral act, the same for any value: Tao's load, and a crate with the child's own text
// swings into that car and stays for the stop. The car in play rolls into a detector gate at the station, whose lamp
// blinks amber while it checks; the react follows the mark only: fits = green blinks with a beep and a small couple jolt;
// look again = coral, the train rolls back a little and brakes while Tao checks his timetable (no cargo lost). A box the checker cannot mark gets the act only. When a written round has no look again, the
// train pulls on to the next stop (the world slides by). It reads only the train view TrainScene hands it; GPT's engine
// and carriage are Owner-approved models; the letters stay DOM (onLayout).
import * as THREE from 'three';
import type { BeatPhase } from './beat.ts';
import { loadCast, loadModel } from './cast3d.ts';
import { buildDusk } from './dusk.ts';
import { seeded, softTexture } from './gardenWorld.ts';
import { createStage } from './stage3d.ts';
import { DETECTOR_AT, buildGround, mergeStationArt } from './trainStation.ts';
import { mountTrainEnvironment } from './trainWorld.ts';

export interface TrainView {
  /** The array the code prints, one car per element (TrainScene's arrayLiterals). */
  cars: readonly string[];
  /** The car in play: the committed box's car during a beat, else the box in focus (box k = car k, by layout only). */
  slot: number;
  /** The mood of the box the beat belongs to, as the Director holds it (idle through highlight and act). */
  mood: 'idle' | 'fits' | 'look';
  phase: BeatPhase;
  /** The round on show (the table's position): a new round starts with empty cars. */
  round: number;
  /** Stops reached: the child's written rounds with no look again (every checkable box fits). */
  stops: number;
  /** The child's own text in the box being committed (written on its crate), '' for none. */
  ticket: string;
  /** The stop's cargo from the table: each car's settled box text ('' for none), held through a beat. */
  cargo: readonly string[];
  /** Each car's lantern from the table: its box's mark (fits green, look again coral, '' none), held through a beat. */
  lanterns: readonly ('fits' | 'look' | '')[];
  /** The lesson is finished (every round right): Captain Tao celebrates once. */
  ended?: boolean;
}
/** Where each car's label goes (low on its side, facing the camera), in CSS px from the canvas's top left. */
export interface TrainLayout { cars: { x: number; y: number }[] }
/** Plain presentation state handed between the main and pinned canvas; no Three resources. */
export interface TrainSnapshot {
  view: TrainView; cargo: string[]; lanterns: ('fits' | 'look' | '')[];
  align: number; departed: number; arrived: boolean; pullElapsed: number | null;
}
export interface Train3D { update(view: TrainView): void; snapshot(): TrainSnapshot | null; dispose(): void }
export interface TrainModelUrls { tao: string; engine: string; carriage: string; station: string; stationLow: string; environment?: string }

/** A car's length along the track, and the coupling gap. */
const CAR = 1.2, GAP = 0.26;
export const carX = (k: number) => k * (CAR + GAP);
/** The authored roof and four initial car labels share the short lesson viewport; legacy scenery keeps its close rig. */
export const TRAIN_ENVIRONMENT_DISTANCE = 1.12;
/** The ticket's flight: the act's length for a line (Director ACT_MS.act.work). */
const TICKET_MS = 360;
/** The pull to the next stop (outside the beat), how far the world slides, and the look again roll-back. */
const PULL_MS = 1600, STOP = 2.5, BACK = 0.35, BACK_MS = 380, LEAVE = 12;
/** The coupling jolt: the react's length (ACT_MS.react). */
const JOLT_MS = 240;
const LAMP_OFF = 0x6b5a3a, LAMP_ON = 0xffc66b;
/** The lanterns by the mark (the Owner 20:2x: "if right green not right red"): a soft green and a soft coral, never alarm red. */
const LAMP_FITS = 0x7ee2a0, LAMP_LOOK = 0xff8a7a;
/** The detector's scan while Tao checks a box (amber blinks), and its blink rate. */
const LAMP_SCAN = 0xffc66b, BLINK_MS = 90;
/** The detector gate stands over the track here; the train rolls so the car in play is inside it (the Owner 22:1x). */
const GATE_X = 0, ALIGN_MS = 450;
/** How long the gate keeps showing a checked car's result before the next car rolls in (outside the beat). */
const HOLD_MS = 700;
export async function mountTrain3D(canvas: HTMLCanvasElement, urls: TrainModelUrls, onLayout: (layout: TrainLayout) => void, onReady: () => void, onLost: () => void = () => {}, resume: () => TrainSnapshot | null = () => null): Promise<Train3D> {
  // The device probe waits for the finished scene (the model loads first).
  const stage = createStage(canvas, { onReady, onLost, deferProbe: true });
  const { scene, toon } = stage;
  const low = stage.tier === 'low';
  const owned: { dispose(): void }[] = [];
  const own = <T extends { dispose(): void }>(made: T) => { owned.push(made); return made; };
  const group = new THREE.Group(); scene.add(group);
  const dummy = new THREE.Object3D(); const rich: THREE.Object3D[] = [];
  const soft = own(softTexture());
  let environment: ReturnType<typeof mountTrainEnvironment> | undefined;
  if (urls.environment) {
    try { environment = mountTrainEnvironment(stage, await loadModel(urls.environment, stage.renderer)); }
    catch (error) { owned.forEach(each => each.dispose()); stage.dispose(); throw error; }
  }
  if (!environment) {
  buildDusk({ stage, group, own, rand: seeded(20261012), low, rich, soft, dummy });

  // The station island: grass with a foam rim, the platform behind the rails, lantern posts along its back edge.
  const island = new THREE.Mesh(own(new THREE.CylinderGeometry(1, 1.06, 0.6, 48)), toon(0x7db56c)); island.position.set(3, -0.3, -2); island.scale.set(14, 1, 7); group.add(island);
  const foam = new THREE.Mesh(own(new THREE.RingGeometry(1.06, 1.13, 48)), own(new THREE.MeshBasicMaterial({ color: 0xdfe8f5 }))); foam.rotation.x = -Math.PI / 2; foam.position.set(3, -0.3, -2); foam.scale.set(14, 7, 1); group.add(foam);
  const platform = new THREE.Mesh(own(new THREE.BoxGeometry(18, 0.3, 1.4)), toon(0xd8cbb4)); platform.position.set(4, 0.15, 1.25); group.add(platform);
  const edge = new THREE.Mesh(own(new THREE.BoxGeometry(18, 0.04, 0.12)), toon(0xe8c27a)); edge.position.set(4, 0.31, 0.6); group.add(edge);
  // Rails and sleepers along the track (z = 0), instanced.
  for (const z of [-0.32, 0.32]) { const rail = new THREE.Mesh(own(new THREE.BoxGeometry(44, 0.05, 0.05)), toon(0x8a8f9a)); rail.position.set(2, 0.07, z); group.add(rail); }
  // What slides by when the train pulls on: sleepers and lantern posts, both on the stop's spacing (the slide wraps unseen).
  const world = new THREE.Group(); group.add(world);
  const sleeperCount = 88; const sleepers = new THREE.InstancedMesh(own(new THREE.BoxGeometry(0.14, 0.05, 0.9)), toon(0x6b4a2f), sleeperCount);
  for (let i = 0; i < sleeperCount; i++) { dummy.position.set(-20 + i * 0.5, 0.025, 0); dummy.rotation.set(0, 0, 0); dummy.scale.setScalar(1); dummy.updateMatrix(); sleepers.setMatrixAt(i, dummy.matrix); }
  world.add(sleepers);
  const postCount = 10; const posts = new THREE.InstancedMesh(own(new THREE.CylinderGeometry(0.035, 0.045, 1.2, 6)), toon(0x5b4026), postCount);
  const lights = new THREE.InstancedMesh(own(new THREE.SphereGeometry(0.1, 10, 8)), own(new THREE.MeshBasicMaterial({ color: LAMP_ON })), postCount);
  for (let i = 0; i < postCount; i++) {
    dummy.position.set(-6 + i * STOP, 0.6, -1.1); dummy.updateMatrix(); posts.setMatrixAt(i, dummy.matrix);
    dummy.position.y = 1.22; dummy.updateMatrix(); lights.setMatrixAt(i, dummy.matrix);
  }
  world.add(posts, lights);
  if (!low) for (let i = 0; i < postCount; i++) { const halo = new THREE.Sprite(own(new THREE.SpriteMaterial({ map: soft, color: 0xffb656, transparent: true, opacity: 0.6, depthWrite: false, blending: THREE.AdditiveBlending }))); halo.position.set(-6 + i * STOP, 1.22, -1.1); halo.scale.setScalar(0.8); world.add(halo); rich.push(halo); }
  }

  // The train: GPT's overnight engine and open cart (Meshy, island-assets/provenance.json; the Owner 00:55: "make prob that
  // have problem revision ... using meshy"). The cart is one instanced mesh across all cars (plan §1.7: Low ≤ 60 draw calls);
  // a car's jolt moves its instance. The station's buildings come from GPT's shared-atlas library (the Low one on Low).
  // The parsed models are shared, so their geometry is never freed here.
  let taoCast: Awaited<ReturnType<typeof loadCast>>; let engineModel: THREE.Object3D; let carriageModel: THREE.Object3D; let library: THREE.Object3D | undefined;
  try {
    const [engine, carriage, station] = await Promise.all([loadModel(urls.engine, stage.renderer), loadModel(urls.carriage, stage.renderer), environment ? Promise.resolve(undefined) : loadModel(low ? urls.stationLow : urls.station, stage.renderer), loadModel(urls.tao, stage.renderer)]);
    engineModel = engine.scene; carriageModel = carriage.scene; library = station?.scene;
    taoCast = await loadCast(stage, urls.tao);
  } catch (error) { environment?.dispose(); owned.forEach(each => each.dispose()); stage.dispose(); throw error; }
  // Scales a model so its long side runs along the track at `length`, standing on the ground; returns its height.
  const fit = (model: THREE.Object3D, length: number) => {
    const size = new THREE.Box3().setFromObject(model).getSize(new THREE.Vector3());
    model.scale.setScalar(length / Math.max(size.x, size.z)); if (size.z > size.x) model.rotation.y = Math.PI / 2;
    model.position.set(0, 0, 0); model.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(model); model.position.y = -box.min.y; model.position.x = -(box.min.x + box.max.x) / 2; model.updateMatrixWorld(true);
    return box.max.y - box.min.y;
  };
  const painted = (material: THREE.Material) => { const before = material as THREE.MeshStandardMaterial; const made = toon(before.color?.getHex?.() ?? 0xffffff); made.vertexColors = before.vertexColors; if (before.map) { made.map = before.map; made.color.set(0xffffff); } return made; };
  const engine = engineModel.clone(true); fit(engine, 1.6);
  engine.traverse(node => { const mesh = node as THREE.Mesh; if (mesh.isMesh) mesh.material = painted(mesh.material as THREE.Material); });
  const ENGINE_X = carX(0) - CAR / 2 - 0.95;
  const engineSpot = new THREE.Group(); engineSpot.position.x = ENGINE_X; engineSpot.add(engine); group.add(engineSpot);
  // The train's place: `align` puts the car in play inside the gate; `shift` adds the small moves (the look again roll-back,
  // the departure). Every car and the engine move together.
  let shift = 0, backId = 0, align = GATE_X - carX(0), alignTo = align, alignId = 0, waitId = 0;
  // The crates of this stop, one per car (the child's own text on each).
  const crates: (THREE.Mesh | null)[] = [];
  const template = carriageModel.clone(true); const carHeight = fit(template, CAR);
  const carParts: { geometry: THREE.BufferGeometry; material: THREE.Material; local: THREE.Matrix4 }[] = [];
  template.traverse(node => { const mesh = node as THREE.Mesh; if (mesh.isMesh) carParts.push({ geometry: mesh.geometry, material: painted(mesh.material as THREE.Material), local: mesh.matrixWorld.clone() }); });
  let partMeshes: THREE.InstancedMesh[] = [];
  const cars: { x: number }[] = [];
  const along = new THREE.Matrix4(); const placed = new THREE.Matrix4();
  const placeCar = (k: number, x: number) => {
    const car = cars[k]; if (!car) return; car.x = x;
    along.makeTranslation(x, 0, 0);
    partMeshes.forEach((mesh, part) => { mesh.setMatrixAt(k, placed.multiplyMatrices(along, carParts[part]!.local)); mesh.instanceMatrix.needsUpdate = true; });
    const crate = crates[k]; if (crate && !crate.userData.flying) crate.position.x = x;
  };
  const build = (count: number) => {
    for (const mesh of partMeshes) { group.remove(mesh); mesh.dispose(); }
    cars.length = 0;
    partMeshes = carParts.map(part => new THREE.InstancedMesh(part.geometry, part.material, Math.max(1, count)));
    for (const mesh of partMeshes) { mesh.count = count; group.add(mesh); }
    for (let k = 0; k < count; k++) { cars.push({ x: carX(k) }); placeCar(k, carX(k) + align + shift); }
  };

  // 2. The station and the detector gate (the Owner 22:1x: "make it like iron detector"; 00:53: "not lazy model"): GPT's
  // station building, canopy, detector frame, plants and signal, placed and merged into one mesh (trainStation.ts), on our
  // paved platform. The detector's lamp on top and the light strips down the inside of its frame stay code, all lit
  // together: amber blinks while it checks, green blinks with the beep when the box fits, coral for a look again. The
  // strips and the halo are left out on Low (plan §1.7).
  let frame: THREE.Box3;
  if (environment) frame = environment.frame;
  else {
    const art = mergeStationArt(library!); owned.push(art.geometry);
    const ground = buildGround(toon); owned.push(ground.geometry);
    group.add(ground, new THREE.Mesh(art.geometry, painted(art.material))); frame = art.boxes.detector!;
  }
  const frameW = frame.max.x - frame.min.x, frameH = frame.max.y;
  const GATE_Z = DETECTOR_AT.z, GATE_W = frameW / 2, FACE = frame.max.z + 0.01;
  const gateLampMat = own(new THREE.MeshBasicMaterial({ color: LAMP_OFF }));
  const gateLamp = new THREE.Mesh(environment?.lampGeometry ?? own(new THREE.SphereGeometry(0.13, 16, 12)), gateLampMat); gateLamp.position.set(GATE_X, frameH + 0.06, GATE_Z);
  // Light strips down the inner edges of the frame's posts and under its beam (the detector's glow), facing the camera.
  const STRIP_X = GATE_W * 0.68, STRIP_H = frameH * 0.62;
  const gateStrips = new THREE.InstancedMesh(own(new THREE.BoxGeometry(0.035, STRIP_H, 0.03)), gateLampMat, 3);
  [-STRIP_X, STRIP_X].forEach((dx, i) => { dummy.position.set(GATE_X + dx, 0.08 + STRIP_H / 2, FACE); dummy.rotation.set(0, 0, 0); dummy.scale.setScalar(1); dummy.updateMatrix(); gateStrips.setMatrixAt(i, dummy.matrix); });
  dummy.position.set(GATE_X, 0.08 + STRIP_H, FACE); dummy.rotation.set(0, 0, Math.PI / 2); dummy.scale.set(1, (STRIP_X * 2) / STRIP_H, 1); dummy.updateMatrix(); gateStrips.setMatrixAt(2, dummy.matrix); dummy.scale.setScalar(1); dummy.rotation.set(0, 0, 0);
  const gateHalo = new THREE.Sprite(own(new THREE.SpriteMaterial({ map: soft, color: LAMP_SCAN, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending })));
  gateHalo.position.copy(gateLamp.position); gateHalo.scale.setScalar(1.4);
  group.add(gateLamp);
  if (!low) { group.add(gateStrips, gateHalo); rich.push(gateStrips, gateHalo); }

  // 3. Soft clouds over the far hills (the trees and the signal are GPT's, in the station art above). Above Low only.
  if (!low) {
    // Soft clouds drifting low over the far hills.
    for (const [x, y, z, sc] of [[-6, 4.2, -14, 6], [3, 5.2, -18, 8], [12, 4.6, -15, 6]] as const) {
      const cloud = new THREE.Sprite(own(new THREE.SpriteMaterial({ map: soft, color: 0xf4f1ff, transparent: true, opacity: 0.55, depthWrite: false })));
      cloud.position.set(x, y, z); cloud.scale.set(sc, sc * 0.4, 1); group.add(cloud); rich.push(cloud);
    }
  }

  // Captain Tao on the far side of the low cars, facing the camera and turned toward the car in play: he shows over the
  // train without covering it.
  const tao = taoCast;
  tao.root.position.set(GATE_X + GATE_W + 0.55, 0, -0.95); tao.root.rotation.y = -0.55;
  // The cel look comes closer on the train (the Owner 13 Oct: "more zoomed in for ... train").
  if (stage.look === 'cel') stage.zoom(0.8);
  stage.focus(new THREE.Vector3(GATE_X + 0.4, 0.95, 0.2), true, environment ? TRAIN_ENVIRONMENT_DISTANCE : 0.72);
  // The cel look lays the round stops over the field's bottom edge (trace.css), so the cars ride a little higher in view.
  if (stage.look === 'cel') stage.focus(new THREE.Vector3(GATE_X + 0.4, 0.55, 0.6), true, environment ? TRAIN_ENVIRONMENT_DISTANCE : 0.72);
  // The living world (the Owner 13 Oct: "it look empty in bg just blue"): a sea of islands around the station, grass off the
  // rails and the platform.
  if (stage.look === 'cel') {
    const ground = environment?.root.getObjectByName('train-ground');
    stage.world({ centre: new THREE.Vector3(3, 0, -2), radius: 13, sea: -0.35, seed: 0x7a1e, ground: ground ? [ground] : [], keepClear: (_, z) => z > -4.5 && z < 2.5 });
  }
  stage.shadow(tao.root, 0.45);

  // A crate carries the child's own text (a short printable value; anything else leaves it plain: no script drawn in 3D).
  const crateGeo = environment?.crateGeometry ?? own(new THREE.BoxGeometry(0.36, 0.26, 0.3));
  const crateLook = (text: string): THREE.MeshBasicMaterial => {
    const canvas = typeof document === 'undefined' ? null : document.createElement('canvas');
    const g = canvas?.getContext('2d');
    if (!canvas || !g) return new THREE.MeshBasicMaterial({ color: 0xe8c27a, vertexColors: crateGeo.hasAttribute('color') });
    canvas.width = 128; canvas.height = 96;
    g.fillStyle = '#e8c27a'; g.fillRect(0, 0, 128, 96); g.strokeStyle = '#8a6440'; g.lineWidth = 8; g.strokeRect(4, 4, 120, 88);
    const shown = /^[\x20-\x7e]{1,8}$/.test(text) ? text : '';
    g.fillStyle = '#1b2440'; g.font = `bold ${shown.length > 4 ? 30 : 46}px ui-monospace, Consolas, monospace`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(shown, 64, 50);
    const map = new THREE.CanvasTexture(canvas); map.colorSpace = THREE.SRGBColorSpace;
    return new THREE.MeshBasicMaterial({ map, vertexColors: crateGeo.hasAttribute('color') });
  };
  const dropCrate = (k: number) => { const crate = crates[k]; if (!crate) return; group.remove(crate); const mat = crate.material as THREE.MeshBasicMaterial; mat.map?.dispose(); mat.dispose(); crates[k] = null; };
  const clearCrates = () => { crates.forEach((_, k) => dropCrate(k)); crates.length = 0; };

  // The clips advance once per drawn frame; idle life (24 fps at most) keeps Tao breathing.
  let last = performance.now();
  stage.onFrame(() => { const now = performance.now(); const dt = Math.min(0.05, (now - last) / 1000); environment?.idle(dt); tao.advance(dt); last = now; });
  stage.idle(() => undefined);

  // Labels follow the cars on every frame (DOM letters over the canvas; TrainScene shows only the ones in play).
  let laid = '';
  stage.onFrame(() => {
    const layout: TrainLayout = { cars: cars.map(each => stage.project(new THREE.Vector3(each.x, carHeight * 0.3, 0.46)) ?? { x: -999, y: -999 }) };
    const key = JSON.stringify(layout); if (key !== laid) { laid = key; onLayout(layout); }
  });

  let view: TrainView | null = null;
  // The act: the crate swings from Tao's hands into the car (360 ms) and stays there for the stop.
  const loadCrate = (k: number, text: string) => {
    if (!cars[k]) return;
    dropCrate(k);
    const crate = new THREE.Mesh(crateGeo, crateLook(text)); crate.userData.flying = true; crate.userData.text = text; group.add(crate); crates[k] = crate;
    const from = new THREE.Vector3(tao.root.position.x - 0.25, 0.95, -0.6), seat = new THREE.Vector3(cars[k]!.x, carHeight * 0.62, 0);
    const start = performance.now();
    stage.animate((_, now) => {
      if (crates[k] !== crate) return false;
      const t = Math.min(1, (now - start) / TICKET_MS); const e = t * t * (3 - 2 * t);
      crate.position.lerpVectors(from, seat.setX(cars[k]?.x ?? seat.x), e); crate.position.y += Math.sin(t * Math.PI) * 0.4; crate.rotation.set(0, (1 - e) * 0.8, 0);
      if (t >= 1) crate.userData.flying = false;
      return t < 1;
    });
  };
  const placeTrain = () => { engineSpot.position.x = ENGINE_X + align + shift; cars.forEach((_, k) => placeCar(k, carX(k) + align + shift)); };
  // Each box rolls its car into the gate (450 ms, eased, outside the beat): line by line the train moves on.
  const rollTo = (k: number) => {
    const to = GATE_X - carX(k); if (to === alignTo) return;
    alignTo = to; const from = align, id = ++alignId, start = performance.now();
    stage.animate((_, now) => { if (id !== alignId) return false; const t = Math.min(1, (now - start) / ALIGN_MS); align = from + (to - from) * (t * t * (3 - 2 * t)); placeTrain(); return t < 1; });
  };
  const jolt = (k: number) => {
    if (!cars[k]) return; const start = performance.now();
    stage.animate((_, now) => { const t = Math.min(1, (now - start) / JOLT_MS); placeCar(k, carX(k) + align + shift - Math.sin(t * Math.PI) * 0.1); return t < 1; });
  };
  // Look again: the whole train rolls back a little and brakes (eased out and back), nothing unloaded.
  const rollBack = () => {
    const id = ++backId, start = performance.now(); hooks.roll = true;
    stage.animate((_, now) => { if (id !== backId) return false; const t = Math.min(1, (now - start) / BACK_MS); shift = Math.sin(t * Math.PI) * BACK * (1 - t * 0.3); placeTrain(); if (t >= 1) { shift = 0; placeTrain(); hooks.roll = false; } return t < 1; });
  };
  // A stop reached: the world slides past (the train pulls on), Tao waves it off, and the cars come in empty.
  // The round whose stop the train has left: its cargo stays behind even while focus stays on it.
  // arrived: the new train is in for the departed round (its old marks no longer light anything).
  let pullId = 0; let pulling = false; let departed = -1; let arrived = false; let pullStarted = 0;
  const pullOn = (elapsed = 0) => {
    const id = ++pullId, start = performance.now() - elapsed; pullStarted = start; playTao('wave', 1.4); hooks.pull = true; pulling = true; backId++; hooks.roll = false;
    const leaving = crates.slice(); let swapped = elapsed >= PULL_MS / 2;
    stage.animate((_, now) => {
      if (id !== pullId) return false;
      const t = Math.min(1, (now - start) / PULL_MS);
      if (t < 0.5) { const e = t / 0.5; shift = -LEAVE * e * e; }
      else {
        // Out of sight: the old cargo and lanterns go with it, and the new train comes in from the far end.
        if (!swapped) { swapped = true; arrived = true; leaving.forEach(crate => { const k = crate ? crates.indexOf(crate) : -1; if (k >= 0) dropCrate(k); }); lit = new Map(); paint(); }
        const e = (t - 0.5) / 0.5; shift = LEAVE * (1 - e) * (1 - e);
      }
      placeTrain();
      if (t >= 1) { shift = 0; if (view) { alignId++; align = alignTo = GATE_X - carX(Math.min(view.slot, Math.max(0, cars.length - 1))); } placeTrain(); hooks.pull = false; pulling = false; if (view) { sync(view); paint(); } }
      return t < 1;
    });
  };
  // Lanterns this stop, by the mark: green where the car's box fits, coral where it is a look again (none where unchecked).
  let lit = new Map<number, 'fits' | 'look'>();
  // The table's cargo and lanterns, at idle (outside a pull): crates where the table has text, none where it has not.
  const sync = (next: TrainView) => {
    if (next.phase !== 'idle' || pulling) return;
    const gone = next.round === departed;
    next.cargo.forEach((raw, k) => {
      const text = gone ? '' : raw;
      const crate = crates[k];
      if (!text) { if (crate) dropCrate(k); return; }
      if (crate && crate.userData.text === text) return;
      dropCrate(k);
      const placed = new THREE.Mesh(crateGeo, crateLook(text)); placed.userData.text = text; placed.position.set(cars[k]?.x ?? carX(k), carHeight * 0.62, 0); group.add(placed); crates[k] = placed;
    });
    lit = gone ? new Map() : new Map(next.lanterns.flatMap((mark, k) => (mark ? [[k, mark] as const] : [])));
  };
  // Test hooks (Relief 19:06): the round's state on the canvas for the review deck to read; no behaviour depends on them.
  const hooks = { pull: false, roll: false, clip: 'idle', cue: '' };
  let clipUntil = 0;
  const playTao = (name: string, speed: number) => { const ms = tao.play(name, { speed }); hooks.clip = name; clipUntil = performance.now() + ms; return ms; };
  // The five moments: a named reaction clip plays when the model carries it (GPT's A1: focus, fits, celebrate); until then
  // a coded nod or the nearest clip stands in. Short, and back to rest.
  const taoNod = (amount = 0.14, ms = 380) => {
    const start = performance.now(); const base = tao.root.position.y; hooks.clip = 'nod';
    stage.animate((_, now) => { const t = Math.min(1, (now - start) / ms); tao.root.position.y = base + Math.sin(t * Math.PI) * amount; tao.root.scale.y = tao.root.scale.x * (1 + Math.sin(t * Math.PI * 2) * 0.06); if (t >= 1) { tao.root.position.y = base; tao.root.scale.y = tao.root.scale.x; } return t < 1; });
  };
  let celebrated = false;
  const writeHooks = () => {
    const data = canvas.dataset;
    if (hooks.clip !== 'idle' && performance.now() > clipUntil) hooks.clip = 'idle';
    data.stops = String(view?.stops ?? 0);
    data.crates = cars.map((_, k) => (crates[k]?.userData.text as string | undefined) ?? '').join(',');
    const live = view && !(view.round === departed && arrived) ? view : null;
    data.lanterns = cars.map((_, k) => k).filter(k => lit.get(k) === 'fits' || (live && k === live.slot && live.mood === 'fits')).join(',');
    data.looks = cars.map((_, k) => k).filter(k => lit.get(k) === 'look' || (live && k === live.slot && live.mood === 'look')).join(',');
    data.detector = gateState;
    data.pull = hooks.pull ? '1' : '0'; data.roll = hooks.roll ? '1' : '0'; data.clip3d = hooks.clip; data.cue = hooks.cue;
  };
  stage.onFrame(writeHooks);
  // The detector: amber blinks while Tao checks the box (the act, the same for any value), quick green blinks with the beep
  // when it fits (the react); a look again simply turns coral. Outside a blink the lamp shows the mark (paint).
  let blink: { car: number; color: number; on: boolean } | null = null; let blinkId = 0;
  const blinkLamp = (car: number, color: number, ms: number) => {
    const id = ++blinkId, start = performance.now();
    stage.animate((_, now) => {
      if (id !== blinkId) return false;
      const t = now - start; if (t >= ms) { blink = null; paint(); return false; }
      blink = { car, color, on: Math.floor(t / BLINK_MS) % 2 === 0 }; paint(); return true;
    });
  };
  // The gate shows the car inside it: a blink while it checks or beeps, else that car's mark (none for a departed round).
  let gateState = '';
  // The last result, held on the gate a moment after the react so the child sees it before the train moves on.
  let hold: { mark: 'fits' | 'look'; until: number } | null = null;
  const paint = () => {
    if (!view) return;
    const k = view.slot; const gone = view.round === departed && arrived;
    const held = hold && performance.now() < hold.until ? hold.mark : undefined;
    const mark = gone ? undefined : view.mood !== 'idle' ? view.mood : held ?? lit.get(k);
    const color = blink ? (blink.on ? blink.color : LAMP_OFF) : mark === 'fits' ? LAMP_FITS : mark === 'look' ? LAMP_LOOK : LAMP_OFF;
    const glow = blink ? blink.on : !!mark;
    gateLampMat.color.set(color); gateHalo.material.opacity = glow ? 0.8 : 0; gateHalo.material.color.set(glow ? color : LAMP_SCAN);
    gateState = blink ? (blink.color === LAMP_SCAN ? 'scan' : 'beep') : mark ?? '';
    stage.render();
  };

  // Low after the build (a probe or a step down) drops the halos, as a Low build leaves them out.
  stage.onTier(tier => { if (tier !== 'low') return; environment?.lower(); for (const each of rich) each.visible = false; stage.render(); });
  stage.probe();

  let disposed = false;
  return {
    update(next) {
      if (disposed) return;
      const first = !view, saved = first ? resume() : null, before = view ?? saved?.view; view = next;
      if (first || !before || before.cars.length !== next.cars.length || before.cars.some((each, k) => each !== next.cars[k])) { clearCrates(); build(next.cars.length); }
      if (saved) {
        align = alignTo = saved.align;
        // Restore visible cargo before reinstating the departed-round suppression.
        sync({ ...saved.view, phase: 'idle', cargo: saved.cargo, lanterns: saved.lanterns });
        departed = saved.departed; arrived = saved.arrived; placeTrain();
        // Loading the replacement canvas does not consume the remaining visible departure.
        if (saved.pullElapsed !== null) pullOn(saved.pullElapsed);
      }
      const slot = next.cars.length ? Math.min(next.slot, next.cars.length - 1) : 0;
      // A stop reached pulls the train on; another round (or fewer stops) starts the cars empty at once.
      if (before && next.stops > before.stops) { departed = before.round; arrived = false; pullOn(); }
      // Line by line: the next car rolls into the gate once the last result has shown (HOLD_MS after its react).
      const wait = hold ? hold.until - performance.now() : 0;
      if (wait > 0) { const id = ++waitId; stage.animate((_, now) => { if (id !== waitId) return false; if (hold && now < hold.until) return true; hold = null; paint(); if (view) rollTo(Math.min(view.slot, Math.max(0, view.cars.length - 1))); return false; }); }
      else rollTo(slot);
      // The neutral act (the same for any value): Tao loads the crate with the child's text into the car in play.
      if (next.phase === 'act' && before?.phase !== 'act') { playTao('load', 2.2); loadCrate(slot, next.ticket); blinkLamp(slot, LAMP_SCAN, TICKET_MS); }
      // The react, by the mark only: fits lights and couples the car; look again rolls the train back and Tao checks.
      if (next.phase === 'react' && before?.phase !== 'react') {
        if (next.mood === 'fits') { if (!playTao('fits', 1)) taoNod(); if (!pulling) jolt(slot); lit.set(slot, 'fits'); hooks.cue = 'beep'; blinkLamp(slot, LAMP_FITS, JOLT_MS); hold = { mark: 'fits', until: performance.now() + JOLT_MS + HOLD_MS }; }
        else if (next.mood === 'look') { lit.set(slot, 'look'); if (!pulling) rollBack(); playTao('timetable', 2); hooks.cue = 'look'; hold = { mark: 'look', until: performance.now() + JOLT_MS + HOLD_MS }; }
      }
      // (a) focus: Tao looks to the car in play (a small nod until his focus clip lands), the same for any box.
      if (next.phase === 'idle' && before && before.slot !== next.slot && performance.now() > clipUntil) { if (!playTao('focus', 1)) taoNod(0.06, 240); }
      // (e) all correct: Tao celebrates once.
      if (next.ended && !celebrated) { celebrated = true; if (!playTao('celebrate', 1)) playTao('wave', 1.2); } else if (!next.ended) celebrated = false;
      sync(next);
      paint();
    },
    snapshot() {
      return view ? { view: { ...view, cars: [...view.cars], cargo: [...view.cargo], lanterns: [...view.lanterns] },
        cargo: cars.map((_, k) => String(crates[k]?.userData.text ?? '')), lanterns: cars.map((_, k) => lit.get(k) ?? ''),
        align, departed, arrived, pullElapsed: pulling ? Math.min(PULL_MS, performance.now() - pullStarted) : null } : null;
    },
    dispose() { if (disposed) return; disposed = true; clearCrates(); tao.dispose(); for (const mesh of partMeshes) mesh.dispose(); gateStrips.dispose(); environment?.dispose(); owned.forEach(each => each.dispose()); stage.dispose(); },
  };
}
