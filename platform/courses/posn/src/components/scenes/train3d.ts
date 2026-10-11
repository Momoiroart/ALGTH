// The Lantern Night Train in real 3D (v3 plan §2.3, P5; motion plan §3 island scenes 2), on the shared island stage.
// A dusk platform beside the rails, GPT's engine and one carriage per element of the array the code prints (both
// Owner-approved models), and Captain Tao (the Owner-approved model) on the platform. The camera eases to the car at the index the child wrote. A
// commit plays Tao's neutral "load" (a ticket flies into that car: the same for any value); the react follows the mark
// only: fits = the car's lantern lights and it couples with a small jolt, look again = Tao checks his timetable and the
// car waits. It reads only the train view TrainScene hands it (the letters the code prints, the child's index, the
// mood the Director already holds): never a value worked out, the run or the answer. Letters stay DOM (onLayout).
import * as THREE from 'three';
import type { BeatPhase } from './beat.ts';
import { loadCast, loadModel } from './cast3d.ts';
import { buildDusk } from './dusk.ts';
import { seeded, softTexture } from './gardenWorld.ts';
import { createStage } from './stage3d.ts';

export interface TrainView {
  /** The array the code prints, one car per element (TrainScene's arrayLiterals). */
  cars: readonly string[];
  /** The car at the child's own index value, or -1. */
  lit: number;
  /** The lit car's mood, as the Director holds it (idle through highlight and act). */
  mood: 'idle' | 'fits' | 'look';
  phase: BeatPhase;
}
/** Where each car's label goes (on the platform edge in front of it), in CSS px from the canvas's top left. */
export interface TrainLayout { cars: { x: number; y: number }[] }
export interface Train3D { update(view: TrainView): void; dispose(): void }

/** A car's length along the track, and the coupling gap. */
const CAR = 1.2, GAP = 0.26;
export const carX = (k: number) => k * (CAR + GAP);
/** The ticket's flight: the act's length for a line (Director ACT_MS.act.work). */
const TICKET_MS = 360;
/** The coupling jolt: the react's length (ACT_MS.react). */
const JOLT_MS = 240;
const LAMP_OFF = 0x6b5a3a, LAMP_ON = 0xffc66b;
/** Tao stands on the platform a little right of the car in focus, turned toward it. */
const TAO_DX = 0.85;

export async function mountTrain3D(canvas: HTMLCanvasElement, urls: { tao: string; engine: string; carriage: string }, onLayout: (layout: TrainLayout) => void, onReady: () => void, onLost: () => void = () => {}): Promise<Train3D> {
  // The device probe waits for the finished scene (the model loads first).
  const stage = createStage(canvas, { onReady, onLost, deferProbe: true });
  const { scene, toon } = stage;
  const low = stage.tier === 'low';
  const owned: { dispose(): void }[] = [];
  const own = <T extends { dispose(): void }>(made: T) => { owned.push(made); return made; };
  const group = new THREE.Group(); scene.add(group);
  const dummy = new THREE.Object3D(); const rich: THREE.Object3D[] = [];
  const soft = own(softTexture());
  buildDusk({ stage, group, own, rand: seeded(20261012), low, rich, soft, dummy });

  // The station island: grass with a foam rim, the platform behind the rails, lantern posts along its back edge.
  const island = new THREE.Mesh(own(new THREE.CylinderGeometry(1, 1.06, 0.6, 48)), toon(0x7db56c)); island.position.set(3, -0.3, -2); island.scale.set(14, 1, 7); group.add(island);
  const foam = new THREE.Mesh(own(new THREE.RingGeometry(1.06, 1.13, 48)), own(new THREE.MeshBasicMaterial({ color: 0xdfe8f5 }))); foam.rotation.x = -Math.PI / 2; foam.position.set(3, -0.3, -2); foam.scale.set(14, 7, 1); group.add(foam);
  const platform = new THREE.Mesh(own(new THREE.BoxGeometry(18, 0.3, 1.4)), toon(0xd8cbb4)); platform.position.set(4, 0.15, 1.25); group.add(platform);
  const edge = new THREE.Mesh(own(new THREE.BoxGeometry(18, 0.04, 0.12)), toon(0xe8c27a)); edge.position.set(4, 0.31, 0.6); group.add(edge);
  // Rails and sleepers along the track (z = 0), instanced.
  for (const z of [-0.32, 0.32]) { const rail = new THREE.Mesh(own(new THREE.BoxGeometry(22, 0.05, 0.05)), toon(0x8a8f9a)); rail.position.set(4, 0.07, z); group.add(rail); }
  const sleeperCount = 44; const sleepers = new THREE.InstancedMesh(own(new THREE.BoxGeometry(0.14, 0.05, 0.9)), toon(0x6b4a2f), sleeperCount);
  for (let i = 0; i < sleeperCount; i++) { dummy.position.set(-7 + i * 0.5, 0.025, 0); dummy.rotation.set(0, 0, 0); dummy.scale.setScalar(1); dummy.updateMatrix(); sleepers.setMatrixAt(i, dummy.matrix); }
  group.add(sleepers);
  const postCount = 8; const posts = new THREE.InstancedMesh(own(new THREE.CylinderGeometry(0.035, 0.045, 1.2, 6)), toon(0x5b4026), postCount);
  const lights = new THREE.InstancedMesh(own(new THREE.SphereGeometry(0.1, 10, 8)), own(new THREE.MeshBasicMaterial({ color: LAMP_ON })), postCount);
  for (let i = 0; i < postCount; i++) {
    dummy.position.set(-3 + i * 2.4, 0.6, -1.1); dummy.updateMatrix(); posts.setMatrixAt(i, dummy.matrix);
    dummy.position.y = 1.22; dummy.updateMatrix(); lights.setMatrixAt(i, dummy.matrix);
  }
  group.add(posts, lights);
  if (!low) for (let i = 0; i < postCount; i++) { const halo = new THREE.Sprite(own(new THREE.SpriteMaterial({ map: soft, color: 0xffb656, transparent: true, opacity: 0.6, depthWrite: false, blending: THREE.AdditiveBlending }))); halo.position.set(-3 + i * 2.4, 1.22, -1.1); halo.scale.setScalar(0.8); group.add(halo); rich.push(halo); }

  // The train: GPT's Owner-approved engine and carriage (island-assets/provenance.json; the Owner chose them for the lesson,
  // 18:09). Each carriage part is one instanced mesh across all cars, and so are the roof lanterns (plan §1.7: Low ≤ 60
  // draw calls); a car's jolt moves its instances. The parsed models are shared, so their geometry is never freed here.
  let taoCast: Awaited<ReturnType<typeof loadCast>>; let engineModel: THREE.Object3D; let carriageModel: THREE.Object3D;
  try { [taoCast, engineModel, carriageModel] = await Promise.all([loadCast(stage, urls.tao), loadModel(urls.engine).then(each => each.scene), loadModel(urls.carriage).then(each => each.scene)]); }
  catch (error) { owned.forEach(each => each.dispose()); stage.dispose(); throw error; }
  // Scales a model so its long side runs along the track at `length`, standing on the ground; returns its height.
  const fit = (model: THREE.Object3D, length: number) => {
    const size = new THREE.Box3().setFromObject(model).getSize(new THREE.Vector3());
    model.scale.setScalar(length / Math.max(size.x, size.z)); if (size.z > size.x) model.rotation.y = Math.PI / 2;
    model.position.set(0, 0, 0); model.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(model); model.position.y = -box.min.y; model.position.x = -(box.min.x + box.max.x) / 2; model.updateMatrixWorld(true);
    return box.max.y - box.min.y;
  };
  const painted = (material: THREE.Material) => { const before = material as THREE.MeshStandardMaterial; const made = toon(before.color?.getHex?.() ?? 0xffffff); if (before.map) { made.map = before.map; made.color.set(0xffffff); } return made; };
  const engine = engineModel.clone(true); fit(engine, 1.6);
  engine.traverse(node => { const mesh = node as THREE.Mesh; if (mesh.isMesh) mesh.material = painted(mesh.material as THREE.Material); });
  const engineSpot = new THREE.Group(); engineSpot.position.x = carX(0) - CAR / 2 - 0.95; engineSpot.add(engine); group.add(engineSpot);
  const template = carriageModel.clone(true); const carHeight = fit(template, CAR);
  const carParts: { geometry: THREE.BufferGeometry; material: THREE.Material; local: THREE.Matrix4 }[] = [];
  template.traverse(node => { const mesh = node as THREE.Mesh; if (mesh.isMesh) carParts.push({ geometry: mesh.geometry, material: painted(mesh.material as THREE.Material), local: mesh.matrixWorld.clone() }); });
  const lampGeo = own(new THREE.SphereGeometry(0.1, 12, 8)); const lampMat = own(new THREE.MeshBasicMaterial({ color: 0xffffff }));
  const lampY = carHeight + 0.08;
  let partMeshes: THREE.InstancedMesh[] = []; let lampMesh: THREE.InstancedMesh | null = null;
  const cars: { x: number; halo: THREE.Sprite | null }[] = [];
  const shift = new THREE.Matrix4(); const placed = new THREE.Matrix4();
  const placeCar = (k: number, x: number) => {
    const car = cars[k]; if (!car) return; car.x = x;
    shift.makeTranslation(x, 0, 0);
    partMeshes.forEach((mesh, part) => { mesh.setMatrixAt(k, placed.multiplyMatrices(shift, carParts[part]!.local)); mesh.instanceMatrix.needsUpdate = true; });
    if (lampMesh) { dummy.position.set(x, lampY, 0); dummy.rotation.set(0, 0, 0); dummy.scale.setScalar(1); dummy.updateMatrix(); lampMesh.setMatrixAt(k, dummy.matrix); lampMesh.instanceMatrix.needsUpdate = true; }
    if (car.halo) car.halo.position.set(x, lampY, 0);
  };
  const build = (count: number) => {
    for (const mesh of [...partMeshes, ...(lampMesh ? [lampMesh] : [])]) { group.remove(mesh); mesh.dispose(); }
    for (const car of cars) if (car.halo) group.remove(car.halo);
    cars.length = 0;
    partMeshes = carParts.map(part => new THREE.InstancedMesh(part.geometry, part.material, Math.max(1, count)));
    lampMesh = new THREE.InstancedMesh(lampGeo, lampMat, Math.max(1, count));
    for (const mesh of [...partMeshes, lampMesh]) { mesh.count = count; group.add(mesh); }
    for (let k = 0; k < count; k++) {
      let halo: THREE.Sprite | null = null;
      if (stage.tier !== 'low') { halo = new THREE.Sprite(own(new THREE.SpriteMaterial({ map: soft, color: 0xffc66b, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending }))); halo.scale.setScalar(0.9); group.add(halo); }
      cars.push({ x: carX(k), halo });
      lampMesh.setColorAt(k, new THREE.Color(LAMP_OFF));
      placeCar(k, carX(k));
    }
    if (lampMesh.instanceColor) lampMesh.instanceColor.needsUpdate = true;
  };

  // Captain Tao on the platform beside the car in focus, facing the camera; the ticket he loads.
  const tao = taoCast;
  tao.root.position.set(carX(0) + TAO_DX, 0.3, 1.05); tao.root.rotation.y = -0.45;
  stage.shadow(tao.root, 0.45);
  const ticket = new THREE.Mesh(own(new THREE.PlaneGeometry(0.24, 0.15)), own(new THREE.MeshBasicMaterial({ color: 0xfff3d0, side: THREE.DoubleSide }))); ticket.visible = false; group.add(ticket);

  // The clips advance once per drawn frame; idle life (24 fps at most) keeps Tao breathing.
  let last = performance.now();
  stage.onFrame(() => { const now = performance.now(); tao.advance(Math.min(0.05, (now - last) / 1000)); last = now; });
  stage.idle(() => undefined);

  // Labels follow the cars on every frame (DOM letters over the canvas).
  let laid = '';
  stage.onFrame(() => {
    const layout: TrainLayout = { cars: cars.map(each => stage.project(new THREE.Vector3(each.x, 0.32, 0.66)) ?? { x: -999, y: -999 }) };
    const key = JSON.stringify(layout); if (key !== laid) { laid = key; onLayout(layout); }
  });

  let view: TrainView | null = null; let focusCar = -1; let taoMove = 0;
  const focus = (k: number) => {
    if (k === focusCar) return;
    focusCar = k; const x = carX(k);
    stage.focus(new THREE.Vector3(x + 0.5, 0.95, 0.2), false, 0.9);
    // Tao walks along the platform to the car (400 ms, eased), outside the beat.
    const from = tao.root.position.x, to = x + TAO_DX, id = ++taoMove, start = performance.now();
    stage.animate((_, now) => { if (id !== taoMove) return false; const t = Math.min(1, (now - start) / 400); tao.root.position.x = from + (to - from) * (t * t * (3 - 2 * t)); return t < 1; });
  };
  const flyTicket = (k: number) => {
    const from = new THREE.Vector3(tao.root.position.x - 0.25, 1.1, 0.85), to = new THREE.Vector3(carX(k), 1.05, 0);
    const start = performance.now(); ticket.visible = true;
    stage.animate((_, now) => {
      const t = Math.min(1, (now - start) / TICKET_MS);
      ticket.position.lerpVectors(from, to, t); ticket.position.y += Math.sin(t * Math.PI) * 0.45; ticket.rotation.set(-0.4, t * 3, 0);
      if (t >= 1) ticket.visible = false;
      return t < 1;
    });
  };
  const jolt = (k: number) => {
    if (!cars[k]) return; const home = carX(k); const start = performance.now();
    stage.animate((_, now) => { const t = Math.min(1, (now - start) / JOLT_MS); placeCar(k, home - Math.sin(t * Math.PI) * 0.1); return t < 1; });
  };
  const paint = () => {
    if (!view) return;
    cars.forEach((each, k) => {
      const on = k === view!.lit && view!.mood === 'fits';
      lampMesh?.setColorAt(k, new THREE.Color(on ? LAMP_ON : LAMP_OFF)); if (each.halo) each.halo.material.opacity = on ? 0.75 : 0;
    });
    if (lampMesh?.instanceColor) lampMesh.instanceColor.needsUpdate = true;
    stage.render();
  };

  // Low after the build (a probe or a step down) drops the halos, as a Low build leaves them out.
  stage.onTier(tier => { if (tier !== 'low') return; for (const each of rich) each.visible = false; for (const each of cars) if (each.halo) each.halo.visible = false; stage.render(); });
  stage.probe();

  return {
    update(next) {
      const before = view; view = next;
      if (!before || before.cars.length !== next.cars.length || before.cars.some((each, k) => each !== next.cars[k])) build(next.cars.length);
      const target = next.lit >= 0 && next.lit < next.cars.length ? next.lit : 0;
      focus(target);
      // The neutral act (the same for any value): Tao loads a ticket into the car in focus.
      if (next.phase === 'act' && before?.phase !== 'act') { tao.play('load', { speed: 2.2 }); flyTicket(target); }
      // The react, by the mark only: fits lights and couples the car; look again: Tao checks his timetable.
      if (next.phase === 'react' && before?.phase !== 'react') {
        if (next.mood === 'fits' && next.lit === target) jolt(target);
        else if (next.mood === 'look') tao.play('timetable', { speed: 2 });
      }
      paint();
    },
    dispose() { tao.dispose(); owned.forEach(each => each.dispose()); stage.dispose(); },
  };
}
