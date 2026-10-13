import * as THREE from 'three';
import type { Stage } from './stage3d.ts';
import { SKY_MID, FOG } from './dusk.ts';

export interface TrainEnvironment { scene: THREE.Object3D; animations: readonly THREE.AnimationClip[] }

/** Separate templates keep cargo learner-owned; scenery never contains prefilled answers or duplicate vehicles. */
export function mountTrainEnvironment(stage: Stage, asset: TrainEnvironment) {
  asset.scene.updateMatrixWorld(true);
  const node = (name: string) => {
    const found: THREE.Object3D[] = []; asset.scene.traverse(each => { if (each.name === name) found.push(each); });
    if (found.length !== 1) throw new Error(`train-environment-node:${name}`);
    return found[0]!;
  };
  const environment = node('train-environment'), ground = node('train-ground'), detector = node('train-detector');
  const cargo = node('train-cargo'), lamp = node('train-detector-lamp'), identity = new THREE.Matrix4();
  for (const root of [environment, cargo, lamp]) {
    if (!root.matrixWorld.elements.every((value, index) => Number.isFinite(value) && Math.abs(value - identity.elements[index]!) < 1e-6)) throw new Error(`train-environment-transform:${root.name}`);
  }
  if (!environment.getObjectById(ground.id) || !environment.getObjectById(detector.id)
    || environment.getObjectById(cargo.id) || environment.getObjectById(lamp.id)) throw new Error('train-environment-hierarchy');
  const box = (root: THREE.Object3D) => {
    const bounds = new THREE.Box3().setFromObject(root);
    if (bounds.isEmpty() || ![...bounds.min, ...bounds.max].every(Number.isFinite)) throw new Error(`train-environment-bounds:${root.name}`);
    return bounds;
  };
  const land = box(ground), frame = box(detector), centre = frame.getCenter(new THREE.Vector3());
  if (land.min.x > -10.97 || land.max.x < 16.97 || land.min.z > -8.97 || land.max.z < 4.97 || Math.abs(land.max.y) > .03) throw new Error('train-environment-ground-does-not-cover-station');
  if (Math.abs(centre.x) > .03 || Math.abs(centre.z + .62) > .03 || Math.abs(frame.max.x - frame.min.x - 2.1) > .03 || Math.abs(frame.min.y) > .03 || frame.max.y < 1) throw new Error('train-environment-detector-placement');
  for (const [root, size] of [[cargo, [.36, .26, .30]], [lamp, [.26, .26, .26]]] as const) {
    const bounds = box(root), actual = bounds.getSize(new THREE.Vector3()), centre = bounds.getCenter(new THREE.Vector3());
    if (centre.length() > .02 || actual.toArray().some((value, i) => Math.abs(value - size[i]!) > .03)) throw new Error(`train-environment-template-pivot:${root.name}`);
  }
  // Packed template transforms are baked into private float buffers; cached, often quantized geometry stays untouched.
  const template = (root: THREE.Object3D) => {
    const meshes: THREE.Mesh[] = []; root.traverse(each => { if ((each as THREE.Mesh).isMesh) meshes.push(each as THREE.Mesh); });
    if (meshes.length !== 1 || (meshes[0] as THREE.SkinnedMesh).isSkinnedMesh) throw new Error(`train-environment-template:${root.name}`);
    const mesh = meshes[0]!, source = mesh.geometry;
    if (!source.getAttribute('position') || (root === cargo && !source.getAttribute('uv')) || source.groups.length > 1 && Array.isArray(mesh.material)) throw new Error(`train-environment-template-layout:${root.name}`);
    const result = new THREE.BufferGeometry();
    for (const name of ['position', 'normal', 'uv', 'color']) {
      const attribute = source.getAttribute(name); if (!attribute) continue;
      const values = new Float32Array(attribute.count * attribute.itemSize);
      for (let i = 0; i < attribute.count; i++) for (let j = 0; j < attribute.itemSize; j++) values[i * attribute.itemSize + j] = attribute.getComponent(i, j);
      result.setAttribute(name, new THREE.BufferAttribute(values, attribute.itemSize));
    }
    if (source.index) result.setIndex(source.index.clone());
    result.applyMatrix4(mesh.matrixWorld); result.computeBoundingSphere(); return result;
  };
  let crateGeometry: THREE.BufferGeometry, lampGeometry: THREE.BufferGeometry;
  crateGeometry = template(cargo);
  try { lampGeometry = template(lamp); } catch (error) { crateGeometry.dispose(); throw error; }
  const root = environment.clone(true), materials = new Map<THREE.Material, THREE.Material>();
  root.traverse(node => {
    const mesh = node as THREE.Mesh; if (!mesh.isMesh) return;
    const copy = (source: THREE.Material) => { let made = materials.get(source); if (!made) { made = source.clone(); materials.set(source, made); } return made; };
    mesh.material = Array.isArray(mesh.material) ? mesh.material.map(copy) : copy(mesh.material);
  });
  const rich = root.getObjectByName('train-rich'), lower = () => { if (rich) rich.visible = false; };
  if (stage.tier === 'low') lower();
  const background = stage.scene.background, fog = stage.scene.fog;
  stage.scene.background = new THREE.Color(SKY_MID); stage.scene.fog = new THREE.FogExp2(FOG, .042);
  const lights = new THREE.Group(); lights.add(new THREE.HemisphereLight(0xbcc6f4, 0x4f5f44, 1.1));
  const sun = new THREE.DirectionalLight(0xffbf8f, 1.15); sun.position.set(-8, 6, -6); lights.add(sun);
  const moon = new THREE.DirectionalLight(0xa9bcff, .85); moon.position.set(7, 9, 5); lights.add(moon);
  stage.scene.add(root, lights);
  const mixer = new THREE.AnimationMixer(root), idle = asset.animations.find(clip => clip.name === 'train-idle');
  if (idle) mixer.clipAction(idle).play();
  let disposed = false;
  return { root, frame, crateGeometry, lampGeometry, lower,
    idle(dt: number) { if (!disposed && idle) mixer.update(Math.max(0, dt)); },
    dispose() {
      if (disposed) return; disposed = true; mixer.stopAllAction(); mixer.uncacheRoot(root);
      root.removeFromParent(); lights.removeFromParent(); materials.forEach(material => material.dispose());
      crateGeometry.dispose(); lampGeometry.dispose(); stage.scene.background = background; stage.scene.fog = fog;
    },
  };
}
