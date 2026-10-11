// The Lantern Night Train in real 3D (v3 plan §2.3, P5; motion plan §3 island scenes 2), on the shared island stage.
// A dusk platform beside a curve of rails, a rounded engine and one car per element of the array the code prints, and
// Captain Tao (the Owner-approved model) on the platform. The camera eases to the car at the index the child wrote. A
// commit plays Tao's neutral "load" (a ticket flies into that car: the same for any value); the react follows the mark
// only: fits = the car's lantern lights and it couples with a small jolt, look again = Tao checks his timetable and the
// car waits. It reads only the train view TrainScene hands it (the letters the code prints, the child's index, the
// mood the Director already holds): never a value worked out, the run or the answer. Letters stay DOM (onLayout).
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import type { BeatPhase } from './beat.ts';
import { loadCast } from './cast3d.ts';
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
/** Where each car's label goes (on its side, facing the camera), in CSS px from the canvas's top left. */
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

export async function mountTrain3D(canvas: HTMLCanvasElement, taoUrl: string, onLayout: (layout: TrainLayout) => void, onReady: () => void, onLost: () => void = () => {}): Promise<Train3D> {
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

  // The engine (leading, at the left) and the cars: rounded shapes in the train's colours, wheels in code.
  const wheelGeo = own(new THREE.CylinderGeometry(0.17, 0.17, 0.08, 16)); const wheelMat = toon(0x141a2b);
  // Wheels and windows are one instanced mesh each (plan §1.7: Low ≤ 60 draw calls); a car's jolt moves its instances too.
  let wheelMesh: THREE.InstancedMesh | null = null; let windowMesh: THREE.InstancedMesh | null = null;
  const ENGINE_WHEELS = [-0.45, 0.05, 0.5], CAR_WHEELS = [-0.38, 0.38], CAR_WINDOWS = [-0.28, 0.28];
  const placeCar = (k: number, x: number) => {
    const car = cars[k]; if (car) car.group.position.x = x;
    if (wheelMesh) CAR_WHEELS.forEach((dx, w) => [-0.38, 0.38].forEach((z, side) => { dummy.position.set(x + dx, 0.2, z); dummy.rotation.set(Math.PI / 2, 0, 0); dummy.scale.setScalar(1); dummy.updateMatrix(); wheelMesh!.setMatrixAt(ENGINE_WHEELS.length * 2 + k * 4 + w * 2 + side, dummy.matrix); }));
    if (windowMesh) CAR_WINDOWS.forEach((dx, w) => { dummy.position.set(x + dx, 0.62, 0.41); dummy.rotation.set(0, 0, 0); dummy.scale.setScalar(1); dummy.updateMatrix(); windowMesh!.setMatrixAt(k * 2 + w, dummy.matrix); });
    if (wheelMesh) wheelMesh.instanceMatrix.needsUpdate = true; if (windowMesh) windowMesh.instanceMatrix.needsUpdate = true;
  };
  const engine = new THREE.Group(); engine.position.x = carX(0) - CAR - 0.35; group.add(engine);
  { const boiler = new THREE.Mesh(own(new THREE.CapsuleGeometry(0.34, 0.75, 6, 16)), toon(0x8fc4ff)); boiler.rotation.z = Math.PI / 2; boiler.position.set(-0.15, 0.6, 0); engine.add(boiler);
    const cab = new THREE.Mesh(own(new RoundedBoxGeometry(0.62, 0.82, 0.82, 3, 0.1)), toon(0x3a4768)); cab.position.set(0.5, 0.72, 0); engine.add(cab);
    const chimney = new THREE.Mesh(own(new THREE.CylinderGeometry(0.1, 0.13, 0.36, 12)), toon(0x141a2b)); chimney.position.set(-0.45, 1.05, 0); engine.add(chimney);
    const lamp = new THREE.Mesh(own(new THREE.SphereGeometry(0.1, 12, 8)), own(new THREE.MeshBasicMaterial({ color: LAMP_ON }))); lamp.position.set(-0.68, 0.62, 0); engine.add(lamp);
  }
  const carGeo = own(new RoundedBoxGeometry(CAR, 0.62, 0.8, 3, 0.1)); const roofGeo = own(new RoundedBoxGeometry(CAR + 0.1, 0.1, 0.9, 2, 0.04));
  const windowGeo = own(new THREE.BoxGeometry(0.3, 0.22, 0.02)); const windowMat = toon(0x27386b); const lampGeo = own(new THREE.SphereGeometry(0.1, 12, 8));
  const cars: { group: THREE.Group; lamp: THREE.Mesh<THREE.SphereGeometry, THREE.MeshBasicMaterial>; halo: THREE.Sprite | null }[] = [];
  const build = (count: number) => {
    for (const each of cars) group.remove(each.group);
    cars.length = 0;
    if (wheelMesh) group.remove(wheelMesh); if (windowMesh) group.remove(windowMesh);
    wheelMesh = new THREE.InstancedMesh(wheelGeo, wheelMat, ENGINE_WHEELS.length * 2 + count * 4); windowMesh = new THREE.InstancedMesh(windowGeo, windowMat, Math.max(1, count * 2)); windowMesh.count = count * 2;
    ENGINE_WHEELS.forEach((dx, w) => [-0.38, 0.38].forEach((z, side) => { dummy.position.set(engine.position.x + dx, 0.2, z); dummy.rotation.set(Math.PI / 2, 0, 0); dummy.scale.setScalar(1); dummy.updateMatrix(); wheelMesh!.setMatrixAt(w * 2 + side, dummy.matrix); }));
    group.add(wheelMesh, windowMesh);
    for (let k = 0; k < count; k++) {
      const car = new THREE.Group(); car.position.x = carX(k); group.add(car);
      const body = new THREE.Mesh(carGeo, toon(0xf3e6c8)); body.position.y = 0.55; car.add(body);
      const roof = new THREE.Mesh(roofGeo, toon(0x6f5a8a)); roof.position.y = 0.9; car.add(roof);
      const lamp = new THREE.Mesh(lampGeo, own(new THREE.MeshBasicMaterial({ color: LAMP_OFF }))); lamp.position.y = 1.02; car.add(lamp);
      let halo: THREE.Sprite | null = null;
      if (!low) { halo = new THREE.Sprite(own(new THREE.SpriteMaterial({ map: soft, color: 0xffc66b, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending }))); halo.position.y = 1.02; halo.scale.setScalar(0.9); car.add(halo); }
      cars.push({ group: car, lamp, halo });
      placeCar(k, carX(k));
    }
  };

  // Captain Tao on the platform, behind the car in focus, facing the camera; the ticket he loads.
  let tao: Awaited<ReturnType<typeof loadCast>>;
  try { tao = await loadCast(stage, taoUrl); } catch (error) { owned.forEach(each => each.dispose()); stage.dispose(); throw error; }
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
    const layout: TrainLayout = { cars: cars.map(each => stage.project(new THREE.Vector3(each.group.position.x, 0.58, 0.42)) ?? { x: -999, y: -999 }) };
    const key = JSON.stringify(layout); if (key !== laid) { laid = key; onLayout(layout); }
  });

  let view: TrainView | null = null; let focusCar = -1; let taoMove = 0;
  const focus = (k: number) => {
    if (k === focusCar) return;
    focusCar = k; const x = carX(k);
    stage.focus(new THREE.Vector3(x + 0.5, 0.85, 0.2), false, 0.95);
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
    const car = cars[k]; if (!car) return; const home = carX(k); const start = performance.now();
    stage.animate((_, now) => { const t = Math.min(1, (now - start) / JOLT_MS); placeCar(k, home - Math.sin(t * Math.PI) * 0.1); return t < 1; });
  };
  const paint = () => {
    if (!view) return;
    cars.forEach((each, k) => {
      const on = k === view!.lit && view!.mood === 'fits';
      each.lamp.material.color.set(on ? LAMP_ON : LAMP_OFF); if (each.halo) each.halo.material.opacity = on ? 0.75 : 0;
    });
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
        if (next.mood === 'fits') jolt(target);
        else if (next.mood === 'look') tao.play('timetable', { speed: 2 });
      }
      paint();
    },
    dispose() { tao.dispose(); owned.forEach(each => each.dispose()); stage.dispose(); },
  };
}
