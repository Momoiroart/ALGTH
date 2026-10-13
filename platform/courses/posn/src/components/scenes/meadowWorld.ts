import * as THREE from 'three';
import type { Stage } from './stage3d.ts';
import { SKY_MID, FOG } from './dusk.ts';

export interface MeadowEnvironment { scene: THREE.Object3D; animations: readonly THREE.AnimationClip[] }

/** Authored lesson coordinates, not a fitted or stretched copy of the guest island. */
export function mountMeadowEnvironment(stage: Stage, asset: MeadowEnvironment) {
  const node = (name: string) => {
    const matches: THREE.Object3D[] = [];
    asset.scene.traverse(each => { if (each.name === name) matches.push(each); });
    if (matches.length !== 1) throw new Error(`meadow-environment-node:${name}`);
    return matches[0]!;
  };
  asset.scene.updateMatrixWorld(true);
  const environment = node('meadow-environment'), ground = node('meadow-ground'), sourceTag = node('meadow-message-tag');
  const identity = new THREE.Matrix4();
  for (const root of [environment, sourceTag]) {
    if (!root.matrixWorld.elements.every((value, index) => Number.isFinite(value) && Math.abs(value - identity.elements[index]!) < 1e-6)) {
      throw new Error(`meadow-environment-transform:${root.name}`);
    }
  }
  if (!environment.getObjectById(ground.id) || environment.getObjectById(sourceTag.id)) throw new Error('meadow-environment-hierarchy');
  const bounds = new THREE.Box3().setFromObject(ground);
  const tagBounds = new THREE.Box3().setFromObject(sourceTag);
  if (tagBounds.isEmpty() || ![...tagBounds.min, ...tagBounds.max].every(Number.isFinite)) throw new Error('meadow-environment-empty-tag');
  if (bounds.isEmpty() || ![...bounds.min, ...bounds.max].every(Number.isFinite)
    || bounds.min.x > -8.97 || bounds.max.x < 8.97 || bounds.min.z > -7.97 || bounds.max.z < 5.97 || Math.abs(bounds.max.y) > .03) {
    throw new Error('meadow-environment-ground-does-not-cover-lesson');
  }
  const materials = new Map<THREE.Material, THREE.Material>();
  const copy = (root: THREE.Object3D) => {
    const made = root.clone(true);
    made.traverse(node => {
      const mesh = node as THREE.Mesh;
      if (!mesh.isMesh) return;
      const privateMaterial = (source: THREE.Material) => {
        let material = materials.get(source);
        if (!material) { material = source.clone(); materials.set(source, material); }
        return material;
      };
      mesh.material = Array.isArray(mesh.material) ? mesh.material.map(privateMaterial) : privateMaterial(mesh.material);
    });
    return made;
  };
  const root = copy(environment), tag = copy(sourceTag);
  tag.visible = false;
  const rich = root.getObjectByName('meadow-rich');
  const lower = () => { if (rich) rich.visible = false; };
  if (stage.tier === 'low') lower();
  const background = stage.scene.background, fog = stage.scene.fog;
  stage.scene.background = new THREE.Color(SKY_MID); stage.scene.fog = new THREE.FogExp2(FOG, .042);
  // Preserve the lesson's dusk lighting while all solid scenery comes from the authored file.
  const lights = new THREE.Group(); lights.add(new THREE.HemisphereLight(0xbcc6f4, 0x4f5f44, 1.1));
  const sun = new THREE.DirectionalLight(0xffbf8f, 1.15); sun.position.set(-8, 6, -6); lights.add(sun);
  const moon = new THREE.DirectionalLight(0xa9bcff, .85); moon.position.set(7, 9, 5); lights.add(moon);
  stage.scene.add(root, tag, lights);
  const mixer = new THREE.AnimationMixer(root), idle = asset.animations.find(clip => clip.name === 'meadow-idle');
  if (idle) mixer.clipAction(idle).play();
  let disposed = false;
  return {
    root, tag, lower,
    idle(dt: number) { if (!disposed && idle) mixer.update(Math.max(0, dt)); },
    dispose() {
      if (disposed) return;
      disposed = true; mixer.stopAllAction(); mixer.uncacheRoot(root);
      root.removeFromParent(); tag.removeFromParent(); lights.removeFromParent();
      materials.forEach(material => material.dispose());
      stage.scene.background = background; stage.scene.fog = fog;
    },
  };
}
