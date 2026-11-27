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

it('walks to both soil beds, finishes planting, celebrates once, freezes on pause, and walks home', () => {
  const models = Object.fromEntries(MODEL_NAMES.map(name => {
    const scene = new THREE.Group(), body = new THREE.Mesh(new THREE.BoxGeometry(1, 2, 1), new THREE.MeshStandardMaterial());
    body.name = 'body'; scene.add(body); return [name, { scene, animations: [] }];
  })) as unknown as JourneyModels;
  const islands = Array.from({ length: 6 }, () => new THREE.Group());
  const life = dressStations(models, islands, new THREE.Group(), g => g, () => {});
  const actor = life.actors[2]!;
  life.tick(0, .1, 2, false, null, null, []);
  const home = actor.position.clone();
  let demo = { station: 2, count: 3, completed: 0, running: true, run: 1 };
  life.tick(.1, .1, 2, false, 2, demo, []);
  expect(actor.position.distanceTo(home)).toBeGreaterThan(0);
  expect(actor.position.distanceTo(home)).toBeLessThan(.15);
  const during = actor.position.clone();
  life.tick(.2, 1, 2, true, 2, demo, []);
  expect(actor.position.equals(during)).toBe(true);
  for (let step = 0; step < 6; step++) {
    demo = { ...demo, completed: step };
    for (let frame = 0; frame < 26; frame++) life.tick(frame / 10, .1, 2, false, 2, demo, []);
    expect(actor.position.x).toBeCloseTo(-.95 + step % 3 * 1.2);
    // Stand on the camera-facing side of each seed rather than behind its raised bed.
    expect(actor.position.z).toBeCloseTo(1.60 - Math.floor(step / 3) * 1.2);
  }
  demo = { ...demo, completed: 6, running: false };
  const lastPlant = actor.position.clone();
  life.tick(3, .1, 2, false, 2, demo, []);
  expect(actor.userData.motion).toBe('fits');
  expect(life.gardenActive).toBe(true);
  expect(actor.position.equals(lastPlant)).toBe(true);
  life.tick(3, 8, 2, true, 2, demo, []);
  expect(actor.userData.motion).toBe('fits');
  expect(actor.position.equals(home)).toBe(false);
  for (let n = 0; n < 26; n++) life.tick(3 + n / 10, .1, 2, false, 2, demo, []);
  expect(actor.position.distanceTo(home)).toBeLessThan(.001);
  expect(actor.userData.motion).toBe('idle');
  expect(life.gardenActive).toBe(false);
  const seeds = islands[2]!.getObjectByName('planted-seeds') as THREE.InstancedMesh;
  expect(seeds.count).toBe(6);
  for (let i = 0; i < 6; i++) {
    const matrix = new THREE.Matrix4(); seeds.getMatrixAt(i, matrix); const seed = new THREE.Vector3().setFromMatrixPosition(matrix);
    expect(Math.abs(seed.x)).toBeLessThan(1.95);
    expect(seed.z).toBeCloseTo(i < 3 ? .95 : -.25);
    expect(seed.y).toBeCloseTo(i < 3 ? .45 : .54);
  }
  life.dispose();
});

it('checks each connected carriage at Tao, departs, pauses and resets for replay', () => {
  const models = Object.fromEntries(MODEL_NAMES.map(name => {
    const scene = new THREE.Group(); scene.add(new THREE.Mesh(new THREE.BoxGeometry(1, 2, 1), new THREE.MeshStandardMaterial()));
    return [name, { scene, animations: [] }];
  })) as unknown as JourneyModels;
  const islands = Array.from({ length: 6 }, () => new THREE.Group());
  const life = dressStations(models, islands, new THREE.Group(), g => g, () => {});
  const train = islands[3]!.getObjectByName('inspection-train')!;
  let demo = { station: 3, count: 3, completed: 0, running: true, run: 1 };
  for (let step = 0; step < 3; step++) {
    demo = { ...demo, completed: step };
    life.tick(0, 0, 3, false, 3, demo, []);
    const arrival = train.position.x;
    life.tick(0, 1, 3, false, 3, demo, []);
    expect(train.userData.checkingCar).toBe(step);
    expect(life.actors[3]!.rotation.y).toBeLessThan(-2);
    expect(train.position.x).toBeLessThan(arrival);
    // The selected carriage centre stops directly behind Tao, not another car.
    expect(train.position.x + (.9 + step * 2.1) * .65).toBeCloseTo(life.actors[3]!.position.x);
    const checked = train.position.x;
    life.tick(0, 8, 3, true, 3, demo, []);
    expect(train.position.x).toBe(checked);
    life.tick(0, 1.7, 3, false, 3, demo, []);
    expect(train.userData.checkingCar).toBeNull();
    expect(train.position.x).toBeLessThan(checked);
  }
  life.tick(0, 0, 3, false, 3, { ...demo, completed: 3, running: false }, []);
  expect(train.visible).toBe(false);
  train.traverse(node => {
    if (!(node instanceof THREE.Mesh)) return;
    const materials = Array.isArray(node.material) ? node.material : [node.material];
    for (const material of materials) {
      expect(material.clippingPlanes).toHaveLength(2);
      expect(material.clippingPlanes![0]!.distanceToPoint(new THREE.Vector3(-5, 0, 0))).toBeLessThan(0);
      expect(material.clippingPlanes![1]!.distanceToPoint(new THREE.Vector3(5, 0, 0))).toBeLessThan(0);
    }
  });
  life.tick(0, 0, 3, false, 3, { ...demo, completed: 0, run: 2 }, []);
  expect(train.visible).toBe(true);
  expect(train.position.x).toBeCloseTo(-.45 - .9 * .65 + 2.1 * .65 / 2);
  expect((models.engine.scene.children[0] as THREE.Mesh<THREE.BufferGeometry, THREE.MeshStandardMaterial>).material.clippingPlanes).toBeNull();
  expect(models.engine.scene.position.x).toBe(0); // borrowed GLB stays reusable on return trips
  life.dispose();
});
