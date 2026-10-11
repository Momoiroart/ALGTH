// A 3D island's cast member (v3 plan §2.3): an Owner-approved model (island-assets/provenance.json), fetched and parsed once
// per page, cloned per mount, painted on the stage's toon ramp, with its clips on one mixer. A one-shot clip returns to
// idle when it ends; a newer clip cuts the older one with a short crossfade. Plain three.js on the full-mode path only.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { clone as cloneSkinned } from 'three/addons/utils/SkeletonUtils.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import type { Stage } from './stage3d.ts';

type Gltf = Awaited<ReturnType<GLTFLoader['loadAsync']>>;
const models = new Map<string, Promise<Gltf>>();
/** One fetch and parse per page (a failed load is forgotten, so a later mount can try again). */
export function loadModel(url: string): Promise<Gltf> {
  let made = models.get(url);
  if (!made) { made = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync(url); made.catch(() => models.delete(url)); models.set(url, made); }
  return made;
}

export interface CastMember {
  root: THREE.Object3D;
  /** Plays a clip (`speed` > 1 fits a longer clip inside a beat); a one-shot returns to idle. Returns its length in ms. */
  play(name: string, options?: { speed?: number; loop?: boolean }): number;
  /** Advances the clips (call once per drawn frame). */
  advance(dt: number): void;
  dispose(): void;
}

export async function loadCast(stage: Stage, url: string): Promise<CastMember> {
  const gltf = await loadModel(url);
  const root = cloneSkinned(gltf.scene);
  // The model's own colours on the toon ramp (flat bands like the 2D cast), its painted texture kept when it has one.
  root.traverse(node => {
    const mesh = node as THREE.Mesh;
    if (!mesh.isMesh) return;
    const before = mesh.material as THREE.MeshStandardMaterial;
    const painted = stage.toon(before.color?.getHex?.() ?? 0xffffff);
    if (before.map) { painted.map = before.map; painted.color.set(0xffffff); }
    mesh.material = painted;
  });
  stage.scene.add(root);
  const mixer = new THREE.AnimationMixer(root);
  const actions = new Map(gltf.animations.map(clip => [clip.name, mixer.clipAction(clip)]));
  let playing: THREE.AnimationAction | null = null;
  const start = (action: THREE.AnimationAction, fade: number) => {
    if (playing && playing !== action) playing.fadeOut(fade);
    action.reset().fadeIn(fade).play(); playing = action;
  };
  const idle = actions.get('idle');
  if (idle) { idle.setLoop(THREE.LoopRepeat, Infinity); start(idle, 0); }
  mixer.addEventListener('finished', event => { if (event.action === playing && idle) start(idle, 0.25); });
  return {
    root,
    play(name, { speed = 1, loop = false } = {}) {
      const action = actions.get(name);
      if (!action) return 0;
      action.setLoop(loop ? THREE.LoopRepeat : THREE.LoopOnce, loop ? Infinity : 1); action.clampWhenFinished = !loop; action.timeScale = speed;
      start(action, 0.12);
      return (action.getClip().duration / speed) * 1000;
    },
    advance(dt) { mixer.update(dt); },
    dispose() { mixer.stopAllAction(); mixer.uncacheRoot(root); stage.scene.remove(root); },
  };
}
