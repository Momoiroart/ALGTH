import * as THREE from 'three';
import { clone } from 'three/addons/utils/SkeletonUtils.js';
import type { GLTF } from 'three/addons/loaders/GLTFLoader.js';
import { outlineCharacter, type JourneyModels } from './models';
import { demoStepMs, demoTotal, GARDEN_TRAVEL_SECONDS, GARDEN_PLANT_SECONDS, GARDEN_CELEBRATE_SECONDS, type DemoFrame } from './demo';
import { CharacterMotion, tumtumMotionClips } from '@algorithmics/stage3d/character-motion';

import { STOP_MODELS, type StopAssets, type CoreModels, type StopIndex } from './assetManager';
type Tick = (seconds: number, delta: number, frozen: boolean, focus: number | null, demo: DemoFrame | null, taps: number[], pointer?: THREE.Vector2) => void;
export type StopLife = { actor?: THREE.Group; slimes: THREE.Group[]; tick: Tick; readonly gardenActive: boolean; setOutlines: (visible: boolean) => void; dispose: () => void };
export type VoyageLife = ReturnType<typeof dressVoyage>;
/** Fixed foreground staging: every small face remains separate from Wun. Shared with contact shadows. */
export const MEADOW_SLIME_SPOTS = [[-2, 1.9], [-.35, 2.7], [1.25, 1.85]] as const;
/** Fit in metres without editing a GLB, its skeleton or its animation tracks. */
export function fitHeight(object: THREE.Object3D, height: number) {
  // SkeletonUtils clones retain cached bounds before their new bones are posed.
  // Refresh the whole hierarchy first, then both bounds (size and frustum culling).
  object.updateMatrixWorld(true);
  object.traverse(node => {
    const skin = node as THREE.SkinnedMesh;
    if (skin.isSkinnedMesh) { skin.computeBoundingBox(); skin.computeBoundingSphere(); }
  });
  const box = new THREE.Box3().setFromObject(object), size = box.getSize(new THREE.Vector3());
  object.scale.multiplyScalar(height / Math.max(.001, size.y));
  object.position.y -= box.min.y * height / Math.max(.001, size.y);
}

// A controller owns only its clones and effects. Asset buffers/textures belong to the loader.
function lifeScope(parent: THREE.Group) {
  const roots: THREE.Object3D[] = [], skeletons = new Set<THREE.Skeleton>();
  const geometries = new Set<THREE.BufferGeometry>(), materials = new Set<THREE.Material>(), outlines: THREE.Mesh[] = [];
  const ownGeometry = <T extends THREE.BufferGeometry>(g: T) => { geometries.add(g); return g; };
  const ownMaterial = (m: THREE.Material) => { materials.add(m); };
  const add = <T extends THREE.Object3D>(root: T): T => { parent.add(root); roots.push(root); return root; };
  const copy = (source: THREE.Object3D) => {
    const object = clone(source);
    object.traverse(node => { if ((node as THREE.SkinnedMesh).isSkinnedMesh) skeletons.add((node as THREE.SkinnedMesh).skeleton); });
    return object;
  };
  const outline = (object: THREE.Object3D) => {
    for (const hull of outlineCharacter(object)) { outlines.push(hull); ownMaterial(hull.material as THREE.Material); }
  };
  const addActor = (asset: GLTF, height: number, x: number, z: number) => {
    const object = copy(asset.scene); fitHeight(object, height); outline(object);
    const root = add(new THREE.Group()); root.position.set(x, .27, z); root.add(object); return root;
  };
  let disposed = false;
  return { add, copy, outline, addActor, ownGeometry, ownMaterial,
    setOutlines: (visible: boolean) => outlines.forEach(hull => { hull.visible = visible; }),
    dispose() { if (disposed) return; disposed = true; roots.forEach(root => { root.traverse(node => { if ((node as THREE.InstancedMesh).isInstancedMesh) (node as THREE.InstancedMesh).dispose(); }); root.removeFromParent(); }); skeletons.forEach(s => s.dispose()); geometries.forEach(g => g.dispose()); materials.forEach(m => m.dispose()); },
  };
}
function motion(asset: GLTF, actor: THREE.Group) {
  const mixer = new THREE.AnimationMixer(actor.children[0]!); let last = '', action: THREE.AnimationAction | undefined;
  return { update(name: string, delta: number, frozen: boolean, restart = false, duration?: number) {
    if (frozen) return;
    if (name !== last || restart) {
      last = name; const clip = asset.animations.find(c => c.name === name) ?? asset.animations[0];
      if (clip) { const previous = action; action = mixer.clipAction(clip).reset().setEffectiveWeight(1).play(); action.setEffectiveTimeScale(duration ? clip.duration / duration : 1);
        if (previous && previous !== action) { previous.fadeOut(.22); action.fadeIn(.22); }
      }
    }
    mixer.update(delta);
  }, dispose() { mixer.stopAllAction(); mixer.uncacheRoot(mixer.getRoot()); } };
}
/**
 * The boat's oar is baked into its one mesh (runtime/boat.glb). This finds it (the parts that stick out past the hull's
 * side, welded by position) and moves its triangles into their own mesh on a hinge at the gunwale, so it can row while the
 * boat travels (the Owner 13 Oct: "the pole for the boat is not animated"). Shares the boat's vertex buffers (only new
 * index buffers); null when the model has no such part, and the boat stays as it was.
 */
export function splitOar(model: THREE.Object3D, own: <T extends THREE.BufferGeometry>(g: T) => T) {
  // Authored craft names its hinge explicitly: ropes and fenders are never mistaken for the oar.
  const authored = model.getObjectByName('BoatOarPivot');
  if (authored) {
    let oar: THREE.Mesh | undefined;
    authored.traverse(node => { if (!oar && (node as THREE.Mesh).isMesh) oar = node as THREE.Mesh; });
    if (!oar) return null;
    const baseY = authored.rotation.y, baseZ = authored.rotation.z, side = authored.position.x < 0 ? -1 : 1;
    return { oar, row(seconds: number, rowing: boolean, delta: number) {
      const phase = seconds * Math.PI * 2 / 1.4, k = 1 - Math.exp(-delta * 8);
      authored.rotation.y += (baseY + (rowing ? Math.sin(phase) * .42 : 0) - authored.rotation.y) * k;
      authored.rotation.z += (baseZ + (rowing ? Math.max(0, Math.cos(phase)) * .16 * side : 0) - authored.rotation.z) * k;
    } };
  }
  let mesh: THREE.Mesh | undefined; model.traverse(node => { if (!mesh && (node as THREE.Mesh).isMesh) mesh = node as THREE.Mesh; });
  const source = mesh?.geometry; const position = source?.attributes.position;
  if (!mesh || !source || !position || Array.isArray(mesh.material)) return null;
  const index = source.index ? Array.from(source.index.array as ArrayLike<number>) : Array.from({ length: position.count }, (_, i) => i);
  // Weld by position (UV seams split vertices), then join every triangle's corners.
  const weld = new Map<string, number>(), id = new Int32Array(position.count), parent: number[] = [];
  for (let i = 0; i < position.count; i++) {
    const key = `${position.getX(i).toFixed(4)},${position.getY(i).toFixed(4)},${position.getZ(i).toFixed(4)}`;
    let at = weld.get(key); if (at === undefined) { at = parent.length; parent.push(at); weld.set(key, at); } id[i] = at;
  }
  const root = (a: number): number => { while (parent[a] !== a) { parent[a] = parent[parent[a]!]!; a = parent[a]!; } return a; };
  for (let t = 0; t < index.length; t += 3) { const a = root(id[index[t]!]!); parent[root(id[index[t + 1]!]!)] = a; parent[root(id[index[t + 2]!]!)] = a; }
  const parts = new Map<number, { tris: number[]; box: THREE.Box3 }>(); const point = new THREE.Vector3();
  for (let t = 0; t < index.length; t += 3) {
    const key = root(id[index[t]!]!); let part = parts.get(key); if (!part) parts.set(key, part = { tris: [], box: new THREE.Box3() });
    part.tris.push(t); for (let k = 0; k < 3; k++) part.box.expandByPoint(point.fromBufferAttribute(position, index[t + k]!));
  }
  const ranked = [...parts.values()].sort((a, b) => b.tris.length - a.tris.length); const hull = ranked[0]?.box; if (!hull) return null;
  const reach = (hull.max.x - hull.min.x) * .04;
  const oars = ranked.slice(1).filter(part => part.box.max.x > hull.max.x + reach || part.box.min.x < hull.min.x - reach);
  if (!oars.length) return null;
  const oarTris = new Set(oars.flatMap(part => part.tris)); const keep: number[] = [], move: number[] = [];
  for (let t = 0; t < index.length; t += 3) (oarTris.has(t) ? move : keep).push(index[t]!, index[t + 1]!, index[t + 2]!);
  const share = (list: number[]) => { const made = own(new THREE.BufferGeometry()); for (const [name, attribute] of Object.entries(source.attributes)) made.setAttribute(name, attribute); made.setIndex(list); made.computeBoundingSphere(); return made; };
  mesh.geometry = share(keep);
  const box = new THREE.Box3(); oars.forEach(part => box.union(part.box)); const side = box.max.x > hull.max.x + reach ? 1 : -1;
  // The hinge: where the oar crosses the hull's side, at the gunwale's height, halfway along the oar.
  const hinge = new THREE.Vector3(side > 0 ? hull.max.x : hull.min.x, hull.max.y, (box.min.z + box.max.z) / 2);
  const pivot = new THREE.Group(); pivot.position.copy(hinge); mesh.add(pivot);
  const oar = new THREE.Mesh(share(move), mesh.material); oar.position.copy(hinge).negate(); oar.name = 'boat-oar'; pivot.add(oar);
  return {
    oar,
    /** One stroke per `stroke` seconds while rowing (sweep back and forth, blade lifted on the return); at rest it eases level. */
    row(seconds: number, rowing: boolean, delta: number) {
      const phase = seconds * Math.PI * 2 / 1.4;
      const sweep = rowing ? Math.sin(phase) * .42 : 0, lift = rowing ? Math.max(0, Math.cos(phase)) * .16 * side : 0;
      const k = 1 - Math.exp(-delta * 8);
      pivot.rotation.y += (sweep - pivot.rotation.y) * k; pivot.rotation.z += (lift - pivot.rotation.z) * k;
    },
  };
}

export function dressVoyage(models: CoreModels, boat: THREE.Group) {
  const scope = lifeScope(boat), boatModel = scope.add(scope.copy(models.boat.scene)); boatModel.rotation.y = Math.PI;
  const oar = splitOar(boatModel, scope.ownGeometry); let rowFor = 0;
  const traveller = scope.add(new THREE.Group()); traveller.name = 'boat-traveller';
  const explorer = scope.copy(models.traveller.scene); fitHeight(explorer, 1.15);
  traveller.position.set(0, .265, -.12); traveller.rotation.y = Math.PI; traveller.add(explorer); scope.outline(explorer);
  const travellerMixer = new THREE.AnimationMixer(explorer);
  const idleClip = models.traveller.animations.find(clip => clip.name === 'idle');
  const waveClip = models.traveller.animations.find(clip => clip.name === 'wave');
  const idle = idleClip ? travellerMixer.clipAction(idleClip).play() : undefined;
  const wave = waveClip ? travellerMixer.clipAction(waveClip).setLoop(THREE.LoopOnce, 1) : undefined;
  let lastArrival = -1;
  return { traveller, setOutlines: scope.setOutlines,
    tick(delta: number, station: number, frozen: boolean, arrived: boolean) {
    if (!arrived) lastArrival = -1;
    if (arrived && lastArrival !== station) {
      lastArrival = station;
      if (!frozen && wave) { idle?.stop(); wave.reset().play(); }
    }
    if (!frozen) {
      // The oar rows while the boat is under way and rests level at a stop.
      rowFor += delta; oar?.row(rowFor, !arrived, delta);
      travellerMixer.update(delta);
      if (wave && !wave.isRunning() && !idle?.isRunning()) idle?.reset().play();
    }
    }, dispose() { travellerMixer.stopAllAction(); travellerMixer.uncacheRoot(explorer); scope.dispose(); },
  };
}
function meadowLife(models: Extract<StopAssets, {index: 1}>['models'], scope: ReturnType<typeof lifeScope>): StopLife {
  const actor = scope.addActor(models.wun, 2.05, -.8, 1.2); actor.name = 'wun-friend';
  const slimes = MEADOW_SLIME_SPOTS.map(([x, z]) => scope.addActor(models.young, .78, x, z));
  const main = motion(models.wun, actor), young = slimes.map(slime => motion(models.young, slime));
  let previousRun = -1, previousStep = -1;
  return { actor, slimes, gardenActive: false, setOutlines: scope.setOutlines,
    tick(seconds, delta, frozen, focus, demo, taps, pointer = new THREE.Vector2()) {
      const running = demo?.station === 1 && demo.running, step = demo?.completed ?? 0;
      const newStep = demo?.run !== previousRun || step !== previousStep;
      const action = !running && focus === 1 && (taps[1] ?? 0) > 1 ? 'wave' : running ? 'hop' : 'count';
      main.update(action, delta, frozen, !!running && newStep, running ? .5 : undefined);
      young.forEach(m => m.update('idle', delta, frozen));
      if (!frozen && focus === null) {
        slimes.forEach((slime, i) => { const hop = Math.max(0, Math.sin(seconds * 2.2 - i * .7)); slime.position.y = .27 + hop * .18; });
        actor.rotation.y = Math.sin(seconds * .5) * .08 + pointer.x * .12;
      }
      previousRun = demo?.run ?? -1; previousStep = step;
    }, dispose() { main.dispose(); young.forEach(m => m.dispose()); scope.dispose(); },
  };
}
function gardenLife(models: Extract<StopAssets, {index: 2}>['models'], scope: ReturnType<typeof lifeScope>): StopLife {
  const actor = scope.addActor(models.tumtum, 2.1, -.7, 1.7); actor.name = 'tumtum-friend';
  const gardener = new CharacterMotion(actor.children[0]!, tumtumMotionClips(models.tumtum.animations, 2.5)); gardener.play('idle', {fade: 0});
  const {ownGeometry, ownMaterial} = scope;
  // The same authored leaf/stem/bud as the lesson, extracted without rebuilding its geometry.
  models.sprout.scene.updateMatrixWorld(true);
  let template: THREE.Mesh | undefined;
  models.sprout.scene.traverse(node => { if (!template && (node as THREE.Mesh).isMesh) template = node as THREE.Mesh; });
  if (!template || Array.isArray(template.material)) throw new Error('garden-sprout-template');
  const leafMaterial = template.material.clone(); ownMaterial(leafMaterial);
  const leafGeometry = ownGeometry(template.geometry.clone().applyMatrix4(template.matrixWorld));
  const leaf = new THREE.InstancedMesh(leafGeometry, leafMaterial, 10);
  leaf.frustumCulled = false; scope.add(leaf);
  const puffMaterial = new THREE.MeshBasicMaterial({ color: '#fff0c1', transparent: true, opacity: .45, depthWrite: false }); ownMaterial(puffMaterial);
  const puff = new THREE.InstancedMesh(ownGeometry(new THREE.SphereGeometry(.12, 7, 5)), puffMaterial, 6); puff.frustumCulled = false; scope.add(puff);
  const dummy = new THREE.Object3D();
  let previousRun = -1, previousStep = -1, gardenAge = 0, wasGardening = false;
  let celebrationAge = 0, celebrating = false, gardenReturning = false;
  const gardenHome = actor.position.clone(), gardenFrom = gardenHome.clone(), gardenTo = gardenHome.clone();
  // environment.py soil terraces, converted from Blender Z-up to glTF Y-up.
  const seedAt = (index: number, count: number) => new THREE.Vector3(count === 1 ? 0 : -1.2 + index % count * 2.4 / (count - 1), .45 + Math.floor(index / count) * .09, .95 - Math.floor(index / count) * 1.2);
  leaf.name = 'planted-seeds';
  const tick: Tick = (_seconds, delta, frozen, focus, demo, taps) => {
    const step = demo?.completed ?? 0, newStep = demo?.run !== previousRun || step !== previousStep;
    const gardening = demo?.station === 2 && demo.running;
    const gardenDone = demo?.station === 2 && !demo.running && step === demoTotal(2, demo.count);
    if (gardening && (newStep || !wasGardening)) {
      celebrating = false; gardenReturning = false;
      gardenFrom.copy(actor.position); gardenAge = 0;
      gardenTo.copy(seedAt(step, demo.count)); gardenTo.y = .27; gardenTo.x += .25; gardenTo.z -= .65;
    }
    if (!frozen && gardenDone && wasGardening) { celebrating = true; celebrationAge = 0; }
    if (celebrating && !frozen) celebrationAge += delta;
    const goHome = !gardening && (!gardenDone || celebrating && celebrationAge >= GARDEN_CELEBRATE_SECONDS);
    if (goHome && !gardenReturning) {
      celebrating = false; gardenReturning = true; gardenFrom.copy(actor.position); gardenTo.copy(gardenHome); gardenAge = 0;
    }
    if (!frozen) gardenAge += delta;
    const travel = Math.min(1, gardenAge / GARDEN_TRAVEL_SECONDS), ease = travel * travel * (3 - 2 * travel);
    const movingGarden = !celebrating && travel < 1 && gardenFrom.distanceToSquared(gardenTo) > .001;
    if (!frozen) {
      actor.position.lerpVectors(gardenFrom, gardenTo, ease);
      const angle = movingGarden ? Math.atan2(gardenTo.x - gardenFrom.x, gardenTo.z - gardenFrom.z) : gardening ? -.35 : 0;
      actor.rotation.y += Math.atan2(Math.sin(angle - actor.rotation.y), Math.cos(angle - actor.rotation.y)) * (1 - Math.exp(-delta * 9));
    }
    let action = movingGarden ? 'walk' : gardening ? 'plant' : 'idle';
    if (focus === 2 && taps[2] === 1 && !demo?.running && !movingGarden) action = 'look';
    else if (focus === 2 && !demo?.running && !movingGarden && (taps[2] ?? 0) > 1) action = 'wave';
    if (!frozen) {
      const name = celebrating ? 'fits' : movingGarden ? 'walk' : gardening ? 'plant' : action;
      gardener.play(name, { once: name === 'plant' || name === 'fits', duration: name === 'plant' ? GARDEN_PLANT_SECONDS : undefined });
      gardener.advance(delta);
      actor.userData.motion = name;
    }
    const garden = demo?.station === 2;
    leaf.count = garden ? step : 0;
    for (let i = 0; i < leaf.count; i++) {
      dummy.position.copy(seedAt(i, demo!.count));
      dummy.rotation.set(0, 0, 0); dummy.scale.set(.65, .8, .65); dummy.updateMatrix(); leaf.setMatrixAt(i, dummy.matrix);
    }
    leaf.instanceMatrix.needsUpdate = true;
    // Planting feedback belongs to Run, not to the idle introduction.
    const phase = gardenAge - (GARDEN_TRAVEL_SECONDS + 1.1), puffing = !frozen && gardening && phase >= 0 && phase < .5;
    puff.visible = puffing;
    if (puffing) for (let i = 0; i < 6; i++) {
      const angle = i * Math.PI / 3; dummy.position.copy(seedAt(step, demo!.count)).add(new THREE.Vector3(Math.cos(angle) * phase, .1 + phase * .8, Math.sin(angle) * phase));
      dummy.scale.setScalar(1 - phase); dummy.rotation.set(0, 0, 0); dummy.updateMatrix(); puff.setMatrixAt(i, dummy.matrix);
    }
    if (puffing) puff.instanceMatrix.needsUpdate = true;
    previousRun = demo?.run ?? -1; previousStep = step; wasGardening = !!gardening;
  };
  return { actor, slimes: [], tick, setOutlines: scope.setOutlines,
    get gardenActive() { return wasGardening || celebrating || gardenReturning && gardenAge < GARDEN_TRAVEL_SECONDS && gardenFrom.distanceToSquared(gardenTo) > .001; },
    dispose() { gardener.dispose(); scope.dispose(); },
  };
}
function trainLife(models: Extract<StopAssets, {index: 3}>['models'], island: THREE.Group, scope: ReturnType<typeof lifeScope>): StopLife {
  const actor = scope.addActor(models.tao, 2, -.45, 2.7); actor.name = 'tao-friend';
  const tao = motion(models.tao, actor), engine = scope.copy(models.engine.scene), carriage = scope.copy(models.carriage.scene);
  const {ownMaterial} = scope;
  const train = new THREE.Group(); train.name = 'inspection-train'; scope.add(train); train.position.set(-2.7, .48, .45); train.scale.setScalar(.65);
  // Revised Meshy vehicles have different authoring axes and units. Fit the
  // long side to the existing track instead of assuming the old blockout size.
  const fitVehicle = (object: THREE.Object3D, length: number) => {
    const size = new THREE.Box3().setFromObject(object).getSize(new THREE.Vector3());
    object.scale.setScalar(length / Math.max(size.x, size.z));
    if (size.z > size.x) object.rotation.y = Math.PI / 2;
    object.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(object);
    object.position.set(-(box.min.x + box.max.x) / 2, -box.min.y, -(box.min.z + box.max.z) / 2);
    object.updateMatrixWorld(true);
  };
  fitVehicle(engine, 2.6); fitVehicle(carriage, 1.85);
  // Vehicles enter and exit at the track ends instead of floating over the sea.
  const trackX = island.position.x;
  const trackPlanes = [new THREE.Plane(new THREE.Vector3(1, 0, 0), 4.6 - trackX), new THREE.Plane(new THREE.Vector3(-1, 0, 0), 4.6 + trackX)];
  const trainMaterials = new Map<THREE.Material, THREE.Material>();
  const trackMaterial = (source: THREE.Material) => {
    let result = trainMaterials.get(source);
    if (!result) { result = source.clone(); result.clippingPlanes = trackPlanes; trainMaterials.set(source, result); ownMaterial(result); }
    return result;
  };
  for (const vehicle of [engine, carriage]) vehicle.traverse(node => {
    if (node instanceof THREE.Mesh) node.material = Array.isArray(node.material) ? node.material.map(trackMaterial) : trackMaterial(node.material);
  });
  engine.position.x = -1.6; train.add(engine);
  // Repeated cars are instanced by primitive (including independently pivoted
  // wheels), so changing the toy array does not multiply draw calls by car count.
  const cars: { mesh: THREE.InstancedMesh; local: THREE.Matrix4; wheel: boolean }[] = [];
  carriage.updateMatrixWorld(true);
  carriage.traverse(node => {
    const source = node as THREE.Mesh;
    if (!source.isMesh) return;
    const mesh = new THREE.InstancedMesh(source.geometry, source.material, 5); mesh.frustumCulled = false;
    train.add(mesh); cars.push({ mesh, local: source.matrixWorld.clone(), wheel: node.name.startsWith('wheel') });
  });
  const offset = new THREE.Matrix4(), wheelTurn = new THREE.Matrix4();
  let previousRun = -1, previousStep = -1, trainAge = 0;
  return { actor, slimes: [], gardenActive: false, setOutlines: scope.setOutlines,
    tick(seconds, delta, frozen, focus, demo, taps, pointer = new THREE.Vector2()) {
    const step = demo?.completed ?? 0, newStep = demo?.run !== previousRun || step !== previousStep;
    const inspecting = demo?.station === 3 && demo.running;
    if (newStep) trainAge = 0;
    if (inspecting && !frozen) trainAge += delta;
    const trainPhase = Math.min(1, trainAge / (demoStepMs(3) / 1000));
    const checkingCar = inspecting && trainPhase >= .3 && trainPhase < .65;
    if (demo?.station === 3 && !frozen) {
      const angle = checkingCar ? -2.2 : inspecting ? -1.1 : 0;
      actor.rotation.y += (angle - actor.rotation.y) * (1 - Math.exp(-delta * 7));
    }
    const action = focus === 3 && !demo?.running && (taps[3] ?? 0) > 1 ? 'wave' : checkingCar ? 'load' : 'timetable';
    tao.update(action, delta, frozen, !!inspecting && newStep, checkingCar ? .98 : undefined);
    if (!frozen && focus === null) actor.rotation.y = Math.sin(seconds * .35) * .08 + pointer.x * .12;
    const carCount = demo?.station === 3 ? demo.count : 3;
    for (const car of cars) {
      car.mesh.count = carCount;
      for (let i = 0; i < carCount; i++) {
        offset.makeTranslation(i * 2.1 + .9, 0, 0);
        wheelTurn.makeRotationZ(car.wheel && inspecting && !checkingCar ? -trainAge * 2 : 0);
        const local = car.local.clone(); if (car.wheel) local.multiply(wheelTurn);
        car.mesh.setMatrixAt(i, offset.multiply(local));
      }
      car.mesh.instanceMatrix.needsUpdate = true;
    }
    // The connected train advances half a carriage, stops beside Tao to check,
    // then advances the other half. The last check releases the whole train.
    const pitch = 2.1 * .65, checkpoint = -.45 - (.9 + step * 2.1) * .65;
    const easeTrain = (n: number) => { const t = Math.max(0, Math.min(1, n)); return t * t * (3 - 2 * t); };
    train.visible = !(demo?.station === 3 && step >= demo.count);
    if (!frozen || newStep) {
      train.position.x = demo?.station !== 3 ? -2.7 : !inspecting ? -.45 - .9 * .65 + pitch / 2
        : trainPhase < .3 ? checkpoint + pitch / 2 * (1 - easeTrain(trainPhase / .3))
        : trainPhase < .65 ? checkpoint
        : checkpoint - (step === demo.count - 1 ? 9 : pitch / 2) * easeTrain((trainPhase - .65) / .35);
    }
    train.userData.checkingCar = checkingCar ? step : null;
    train.userData.completed = step;
    previousRun = demo?.run ?? -1; previousStep = step;
    }, dispose() { tao.dispose(); scope.dispose(); },
  };
}
export function dressStop(assets: StopAssets, island: THREE.Group): StopLife {
  const scope = lifeScope(island);
  try {
  const environment = assets.models[STOP_MODELS[assets.index][0] as keyof typeof assets.models] as GLTF;
  scope.add(scope.copy(environment.scene));
  switch (assets.index) {
    case 1: return meadowLife(assets.models, scope);
    case 2: return gardenLife(assets.models, scope);
    case 3: return trainLife(assets.models, island, scope);
    case 4: {
      const actor = scope.addActor(assets.models.mok, 1.75, 0, 1.2); actor.name = 'mok-friend'; actor.position.y = .75;
      return { actor, slimes: [], gardenActive: false, setOutlines: scope.setOutlines, dispose: scope.dispose,
        tick(seconds, _delta, frozen, focus, _demo, _taps, pointer = new THREE.Vector2()) {
          // Mok floats in the mist and looks around (gate S #6: visibly alive at the sign-in stop, not a still).
          if (!frozen && focus === null) { actor.position.y = .75 + Math.sin(seconds * 1.1) * .17; actor.rotation.y = Math.sin(seconds * .45) * .22 + pointer.x * .12; actor.rotation.z = Math.sin(seconds * .9) * .05; }
        },
      };
    }
    default: return {slimes: [], gardenActive: false, tick() {}, setOutlines: scope.setOutlines, dispose: scope.dispose};
  }
  } catch (error) { scope.dispose(); throw error; }
}
/** Offline whole-tour inspection uses the same per-stop controllers as the staged runtime. */
export function dressStations(models: JourneyModels, islands: THREE.Group[], boat: THREE.Group,
  _ownGeometry: <T extends THREE.BufferGeometry>(g: T) => T, _ownMaterial: (m: THREE.Material) => void) {
  const voyage = dressVoyage(models, boat);
  const stops = STOP_MODELS.map((names, index) => dressStop({index: index as StopIndex, models: Object.fromEntries(names.map(name => [name, models[name]]))} as StopAssets, islands[index]!));
  const actors = stops.map(stop => stop.actor ?? new THREE.Group()), slimes = stops[1]!.slimes;
  return {actors, slimes, traveller: voyage.traveller,
    get gardenActive() { return stops[2]!.gardenActive; },
    tick(seconds: number, delta: number, station: number, frozen: boolean, focus: number | null, demo: DemoFrame | null, taps: number[], pointer = new THREE.Vector2(), arrived = false) {
      voyage.tick(delta, station, frozen, arrived);
      actors.forEach((actor, i) => { actor.visible = station === i; }); slimes.forEach(slime => { slime.visible = station === 1; });
      stops[station]?.tick(seconds, delta, frozen, focus, demo, taps, pointer);
    },
    setOutlines(visible: boolean) { voyage.setOutlines(visible); stops.forEach(stop => stop.setOutlines(visible)); },
    dispose() { stops.forEach(stop => stop.dispose()); voyage.dispose(); },
  };
}
