import { expect, it } from 'vitest';
import * as THREE from 'three';
import { MODEL_NAMES, type JourneyModels } from './models';
import { dressStations } from './stationLife';

it('keeps the traveller aboard, freezes motion, greets once on arrival and returns to idle', () => {
  const models = Object.fromEntries(MODEL_NAMES.map(name => {
    const scene = new THREE.Group();
    const body = new THREE.Mesh(new THREE.BoxGeometry(.5, 2, .4), new THREE.MeshStandardMaterial());
    body.name = 'body'; body.position.y = 1; scene.add(body);
    return [name, { scene, animations: [] }];
  })) as unknown as JourneyModels;
  models.traveller.animations = [
    new THREE.AnimationClip('idle', 1, [new THREE.NumberKeyframeTrack('body.rotation[y]', [0, 1], [0, .1])]),
    new THREE.AnimationClip('wave', 1, [new THREE.NumberKeyframeTrack('body.rotation[y]', [0, 1], [0, 1])]),
  ];
  const boat = new THREE.Group(), materials: THREE.Material[] = [], geometries: THREE.BufferGeometry[] = [];
  const life = dressStations(models, Array.from({ length: 6 }, () => new THREE.Group()), boat,
    g => { geometries.push(g); return g; }, m => materials.push(m));
  const body = life.traveller.getObjectByName('body')!;
  const tick = (delta: number, frozen = false, arrived = false) => life.tick(0, delta, 1, frozen, null, null, [], undefined, arrived);
  expect(life.traveller.parent).toBe(boat);
  expect(new THREE.Box3().setFromObject(life.traveller).min.y).toBeCloseTo(.265, 2);
  tick(.25); expect(body.rotation.y).toBeCloseTo(.025);
  tick(.5, true); expect(body.rotation.y).toBeCloseTo(.025);
  tick(.25, false, true); expect(body.rotation.y).toBeCloseTo(.25);
  tick(.25, false, true); expect(body.rotation.y).toBeCloseTo(.5);
  tick(.6, false, true); tick(.25, false, true); expect(body.rotation.y).toBeCloseTo(.025);
  tick(.1); tick(.25, false, true); expect(body.rotation.y).toBeCloseTo(.25);
  expect(models.traveller.scene.getObjectByName('body')!.rotation.y).toBe(0);
  life.dispose(); materials.forEach(m => m.dispose()); geometries.forEach(g => g.dispose());
});

it('introduces Tumtum standing still and reserves planting for Run, including pause and return to idle', () => {
  const models = Object.fromEntries(MODEL_NAMES.map(name => {
    const scene = new THREE.Group(), body = new THREE.Mesh(new THREE.BoxGeometry(1, 2, 1), new THREE.MeshStandardMaterial());
    body.name = 'body'; scene.add(body); return [name, { scene, animations: [] }];
  })) as unknown as JourneyModels;
  models.tumtum.animations = [
    new THREE.AnimationClip('plant', 1, [new THREE.NumberKeyframeTrack('body.rotation[x]', [0, 1], [0, 1])]),
    new THREE.AnimationClip('idle', 1, [new THREE.NumberKeyframeTrack('body.rotation[x]', [0, 1], [0, 0])]),
  ];
  const life = dressStations(models, Array.from({ length: 6 }, () => new THREE.Group()), new THREE.Group(), g => g, () => {});
  const body = life.actors[2]!.getObjectByName('body')!;
  life.tick(4, .25, 2, false, null, null, []);
  expect(body.rotation.x).toBeCloseTo(0);
  const arrival = life.actors[2]!.position.clone();
  life.tick(20, .25, 2, false, null, null, []);
  expect(life.actors[2]!.position.equals(arrival)).toBe(true);
  const demo = { station: 2, count: 3, completed: 0, running: true, run: 1 };
  life.tick(20.1, .1, 2, false, 2, demo, []);
  expect(body.rotation.x).toBeCloseTo(.2);
  life.tick(20.2, .1, 2, true, 2, demo, []);
  expect(body.rotation.x).toBeCloseTo(.2);
  life.tick(20.3, .1, 2, false, null, { ...demo, running: false }, []);
  expect(body.rotation.x).toBeCloseTo(0);
  expect(life.actors[2]!.position.equals(arrival)).toBe(true);
  life.dispose();
});
