import * as THREE from 'three';
import { clone } from 'three/addons/utils/SkeletonUtils.js';
import type { GLTF } from 'three/addons/loaders/GLTFLoader.js';
import { outlineCharacter, type JourneyModels } from './models';
import { demoStepMs, demoTotal, GARDEN_TRAVEL_SECONDS, GARDEN_PLANT_SECONDS, GARDEN_CELEBRATE_SECONDS, type DemoFrame } from './demo';
import { CharacterMotion, tumtumMotionClips } from '@algorithmics/stage3d/character-motion';

export type StationLife = ReturnType<typeof dressStations>;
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

export function dressStations(models: JourneyModels, islands: THREE.Group[], boat: THREE.Group,
  ownGeometry: <T extends THREE.BufferGeometry>(g: T) => T, ownMaterial: (m: THREE.Material) => void) {
  const actors: THREE.Group[] = islands.map(() => new THREE.Group());
  const clips: { mixer: THREE.AnimationMixer; clips: THREE.AnimationClip[]; action?: THREE.AnimationAction; last: string }[] = [];
  const slimes: THREE.Group[] = [];
  const skeletons = new Set<THREE.Skeleton>();
  const outlines: THREE.Mesh[] = [];
  const outline = (object: THREE.Object3D) => {
    for (const hull of outlineCharacter(object)) { outlines.push(hull); ownMaterial(hull.material as THREE.Material); }
  };
  ['dock', 'meadow', 'garden', 'train', 'fog', 'beacon'].forEach((name, i) => islands[i]!.add(models[name as keyof JourneyModels].scene));
  boat.add(models.boat.scene); models.boat.scene.rotation.y = Math.PI;
  // The pre-login traveller is our default explorer, not an authenticated learner's saved avatar.
  const traveller = new THREE.Group(); traveller.name = 'boat-traveller';
  const explorer = clone(models.traveller.scene); fitHeight(explorer, 1.15);
  explorer.traverse(node => { if ((node as THREE.SkinnedMesh).isSkinnedMesh) skeletons.add((node as THREE.SkinnedMesh).skeleton); });
  traveller.position.set(0, .265, -.12); traveller.rotation.y = Math.PI;
  traveller.add(explorer); boat.add(traveller);
  outline(explorer);
  const travellerMixer = new THREE.AnimationMixer(explorer);
  const idleClip = models.traveller.animations.find(clip => clip.name === 'idle');
  const waveClip = models.traveller.animations.find(clip => clip.name === 'wave');
  const idle = idleClip ? travellerMixer.clipAction(idleClip).play() : undefined;
  const wave = waveClip ? travellerMixer.clipAction(waveClip).setLoop(THREE.LoopOnce, 1) : undefined;
  let lastArrival = -1;
  const addActor = (asset: GLTF, index: number, height: number, x = 0, z = .9) => {
    const object = clone(asset.scene); fitHeight(object, height);
    object.traverse(node => { if ((node as THREE.SkinnedMesh).isSkinnedMesh) skeletons.add((node as THREE.SkinnedMesh).skeleton); });
    const root = new THREE.Group(); root.position.set(x, .27, z); root.add(object); islands[index]!.add(root);
    outline(object);
    clips.push({ mixer: new THREE.AnimationMixer(object), clips: asset.animations, last: '' });
    return root;
  };
  actors[1] = addActor(models.wun, 1, 2.05, -.8, 1.2);
  actors[2] = addActor(models.tumtum, 2, 2.1, -.7, 1.7);
  const gardener = new CharacterMotion(actors[2]!.children[0]!, tumtumMotionClips(models.tumtum.animations));
  gardener.play('idle', { fade: 0 });
  actors[3] = addActor(models.tao, 3, 2, -.45, 2.7);
  for (const [index, name] of [[1, 'wun'], [2, 'tumtum'], [3, 'tao']] as const) actors[index]!.name = `${name}-friend`;
  // Full-volume cloud, sharing the same abort/disposal path as every friend.
  // The revised sculpt has a painted face; no billboard or separate image request.
  const mok = clone(models.mok.scene); fitHeight(mok, 1.75);
  actors[4]!.name = 'mok-friend'; actors[4]!.position.set(0, .75, 1.2);
  actors[4]!.add(mok); islands[4]!.add(actors[4]!);
  outline(mok);
  // Three individuals form a depth ring around Wun, never a horizontal row.
  for (let i = 0; i < 3; i++) {
    const angle = i * Math.PI * 2 / 3;
    const slime = addActor(models.young, 1, .78, -.8 + Math.cos(angle) * 1.6, 1.2 + Math.sin(angle) * 1.25);
    slimes.push(slime);
  }
  const train = new THREE.Group(); train.name = 'inspection-train'; islands[3]!.add(train); train.position.set(-2.7, .48, .45); train.scale.setScalar(.65);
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
  fitVehicle(models.engine.scene, 2.6); fitVehicle(models.carriage.scene, 1.85);
  // Vehicles enter and exit at the track ends instead of floating over the sea.
  const trackX = islands[3]!.position.x;
  const trackPlanes = [new THREE.Plane(new THREE.Vector3(1, 0, 0), 4.6 - trackX), new THREE.Plane(new THREE.Vector3(-1, 0, 0), 4.6 + trackX)];
  const trainMaterials = new Map<THREE.Material, THREE.Material>();
  const trackMaterial = (source: THREE.Material) => {
    let result = trainMaterials.get(source);
    if (!result) { result = source.clone(); result.clippingPlanes = trackPlanes; trainMaterials.set(source, result); ownMaterial(result); }
    return result;
  };
  for (const vehicle of [models.engine.scene, models.carriage.scene]) vehicle.traverse(node => {
    if (node instanceof THREE.Mesh) node.material = Array.isArray(node.material) ? node.material.map(trackMaterial) : trackMaterial(node.material);
  });
  models.engine.scene.position.x = -1.6; train.add(models.engine.scene);
  // Repeated cars are instanced by primitive (including independently pivoted
  // wheels), so changing the toy array does not multiply draw calls by car count.
  const cars: { mesh: THREE.InstancedMesh; local: THREE.Matrix4; wheel: boolean }[] = [];
  models.carriage.scene.updateMatrixWorld(true);
  models.carriage.scene.traverse(node => {
    const source = node as THREE.Mesh;
    if (!source.isMesh) return;
    const mesh = new THREE.InstancedMesh(source.geometry, source.material, 5); mesh.frustumCulled = false;
    train.add(mesh); cars.push({ mesh, local: source.matrixWorld.clone(), wheel: node.name.startsWith('wheel') });
  });
  const leafMaterial = new THREE.MeshStandardMaterial({ color: '#66a78a', roughness: .85 }); ownMaterial(leafMaterial);
  const leaf = new THREE.InstancedMesh(ownGeometry(new THREE.SphereGeometry(.15, 8, 5)), leafMaterial, 10);
  leaf.frustumCulled = false; islands[2]!.add(leaf);
  const puffMaterial = new THREE.MeshBasicMaterial({ color: '#fff0c1', transparent: true, opacity: .45, depthWrite: false }); ownMaterial(puffMaterial);
  const puff = new THREE.InstancedMesh(ownGeometry(new THREE.SphereGeometry(.12, 7, 5)), puffMaterial, 6); puff.frustumCulled = false; islands[2]!.add(puff);
  const dummy = new THREE.Object3D(), offset = new THREE.Matrix4(), wheelTurn = new THREE.Matrix4();
  let previousRun = -1, previousStep = -1, gardenAge = 0, trainAge = 0, wasGardening = false;
  let celebrationAge = 0, celebrating = false, gardenReturning = false;
  const gardenHome = actors[2]!.position.clone(), gardenFrom = gardenHome.clone(), gardenTo = gardenHome.clone();
  // environment.py soil terraces, converted from Blender Z-up to glTF Y-up.
  const seedAt = (index: number, count: number) => new THREE.Vector3(count === 1 ? 0 : -1.2 + index % count * 2.4 / (count - 1), .45 + Math.floor(index / count) * .09, .95 - Math.floor(index / count) * 1.2);
  leaf.name = 'planted-seeds';
  function tick(seconds: number, delta: number, station: number, frozen: boolean, focus: number | null, demo: DemoFrame | null, taps: number[], pointer = new THREE.Vector2(), arrived = false) {
    if (!arrived) lastArrival = -1;
    if (arrived && lastArrival !== station) {
      lastArrival = station;
      if (!frozen && wave) { idle?.stop(); wave.reset().play(); }
    }
    if (!frozen) {
      travellerMixer.update(delta);
      if (wave && !wave.isRunning() && !idle?.isRunning()) idle?.reset().play();
    }
    actors.forEach((actor, i) => { actor.visible = i === station; }); slimes.forEach(slime => { slime.visible = station === 1; });
    const step = demo?.completed ?? 0, newStep = demo?.run !== previousRun || step !== previousStep;
    const inspecting = demo?.station === 3 && demo.running;
    if (newStep) trainAge = 0;
    if (inspecting && !frozen) trainAge += delta;
    const trainPhase = Math.min(1, trainAge / (demoStepMs(3) / 1000));
    const checkingCar = inspecting && trainPhase >= .3 && trainPhase < .65;
    if (demo?.station === 3 && !frozen) {
      const angle = checkingCar ? -2.2 : inspecting ? -1.1 : 0;
      actors[3]!.rotation.y += (angle - actors[3]!.rotation.y) * (1 - Math.exp(-delta * 7));
    }
    const gardening = demo?.station === 2 && demo.running;
    const gardenDone = demo?.station === 2 && !demo.running && step === demoTotal(2, demo.count);
    if (gardening && (newStep || !wasGardening)) {
      celebrating = false; gardenReturning = false;
      gardenFrom.copy(actors[2]!.position); gardenAge = 0;
      gardenTo.copy(seedAt(step, demo.count)); gardenTo.y = .27; gardenTo.x += .25; gardenTo.z -= .65;
    }
    if (!frozen && gardenDone && wasGardening) { celebrating = true; celebrationAge = 0; }
    if (celebrating && !frozen) celebrationAge += delta;
    const goHome = !gardening && (!gardenDone || celebrating && celebrationAge >= GARDEN_CELEBRATE_SECONDS);
    if (goHome && !gardenReturning) {
      celebrating = false; gardenReturning = true; gardenFrom.copy(actors[2]!.position); gardenTo.copy(gardenHome); gardenAge = 0;
    }
    if (!frozen) gardenAge += delta;
    const travel = Math.min(1, gardenAge / GARDEN_TRAVEL_SECONDS), ease = travel * travel * (3 - 2 * travel);
    const movingGarden = !celebrating && travel < 1 && gardenFrom.distanceToSquared(gardenTo) > .001;
    if (!frozen) {
      actors[2]!.position.lerpVectors(gardenFrom, gardenTo, ease);
      const angle = movingGarden ? Math.atan2(gardenTo.x - gardenFrom.x, gardenTo.z - gardenFrom.z) : gardening ? -.35 : 0;
      actors[2]!.rotation.y += Math.atan2(Math.sin(angle - actors[2]!.rotation.y), Math.cos(angle - actors[2]!.rotation.y)) * (1 - Math.exp(-delta * 9));
    }
    const actions = [demo?.station === 1 && demo.running ? 'hop' : 'count', movingGarden ? 'walk' : gardening ? 'plant' : 'idle', checkingCar ? 'load' : 'timetable', 'idle', 'idle', 'idle'];
    if (focus === 2 && taps[2] === 1 && !demo?.running && !movingGarden) actions[1] = 'look';
    else if (focus !== null && !demo?.running && !movingGarden && (taps[focus] ?? 0) > 1) actions[Math.max(0, focus - 1)] = 'wave';
    clips.forEach((entry, i) => {
      if (i === 1) return; // Tumtum's complete planting/celebration phrases share one interruption-safe controller.
      const name = actions[i]!, cut = name !== entry.last || i !== 1 && newStep && demo?.running && i === demo.station - 1;
      if (cut && !frozen) {
        const clip = entry.clips.find(c => c.name === name) ?? entry.clips[0];
        const previous = entry.action; entry.last = name;
        if (clip) {
          entry.action = entry.mixer.clipAction(clip).reset().setEffectiveWeight(1).play();
          entry.action.setEffectiveTimeScale(name === 'plant' ? clip.duration / (demoStepMs(2) / 1000 - .85) : i === 2 && checkingCar ? clip.duration / .98 : i === 0 && demo?.running ? clip.duration / .5 : 1);
          if (previous && previous !== entry.action) { previous.fadeOut(.22); entry.action.fadeIn(.22); }
        }
      }
      if (!frozen && (i < 3 ? station === i + 1 : station === 1)) entry.mixer.update(delta);
    });
    if (!frozen && station === 2) {
      const name = celebrating ? 'fits' : movingGarden ? 'walk' : gardening ? 'plant' : actions[1]!;
      gardener.play(name, { once: name === 'plant' || name === 'fits', duration: name === 'plant' ? GARDEN_PLANT_SECONDS : undefined });
      gardener.advance(delta);
      actors[2]!.userData.motion = name;
    }
    if (!frozen && focus === null) {
      slimes.forEach((slime, i) => { const hop = Math.max(0, Math.sin(seconds * 2.2 - i * .7)); slime.position.y = .27 + hop * .18; });
      actors[1]!.rotation.y = Math.sin(seconds * .5) * .08 + pointer.x * .12;
      actors[3]!.rotation.y = Math.sin(seconds * .35) * .08 + pointer.x * .12;
      actors[4]!.position.y = .75 + Math.sin(seconds * .7) * .09;
      actors[4]!.rotation.y = Math.sin(seconds * .35) * .08 + pointer.x * .12;
    }
    const garden = demo?.station === 2;
    leaf.count = garden ? step : 0;
    for (let i = 0; i < leaf.count; i++) {
      dummy.position.copy(seedAt(i, demo!.count));
      dummy.rotation.set(0, 0, -.45); dummy.scale.set(.8, 1.7, .6); dummy.updateMatrix(); leaf.setMatrixAt(i, dummy.matrix);
    }
    leaf.instanceMatrix.needsUpdate = true;
    // Planting feedback belongs to Run, not to the idle introduction.
    const phase = gardenAge - (GARDEN_TRAVEL_SECONDS + 1.1), puffing = !frozen && gardening && phase >= 0 && phase < .5 && station === 2;
    puff.visible = puffing;
    if (puffing) for (let i = 0; i < 6; i++) {
      const angle = i * Math.PI / 3; dummy.position.copy(seedAt(step, demo!.count)).add(new THREE.Vector3(Math.cos(angle) * phase, .1 + phase * .8, Math.sin(angle) * phase));
      dummy.scale.setScalar(1 - phase); dummy.rotation.set(0, 0, 0); dummy.updateMatrix(); puff.setMatrixAt(i, dummy.matrix);
    }
    if (puffing) puff.instanceMatrix.needsUpdate = true;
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
    previousRun = demo?.run ?? -1; previousStep = step; wasGardening = !!gardening;
  }
  return { actors, slimes, traveller, tick,
    get gardenActive() { return wasGardening || celebrating || gardenReturning && gardenAge < GARDEN_TRAVEL_SECONDS && gardenFrom.distanceToSquared(gardenTo) > .001; },
    setOutlines: (visible: boolean) => { outlines.forEach(hull => { hull.visible = visible; }); }, dispose: () => {
    gardener.dispose();
    travellerMixer.stopAllAction(); travellerMixer.uncacheRoot(explorer);
    clips.forEach(c => { c.mixer.stopAllAction(); c.mixer.uncacheRoot(c.mixer.getRoot()); });
    skeletons.forEach(s => s.dispose()); skeletons.clear();
  } };
}
