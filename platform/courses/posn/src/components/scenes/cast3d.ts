// A 3D island's cast member (v3 plan §2.3): an Owner-approved model (island-assets/provenance.json), fetched and parsed once
// per page, cloned per mount, painted on the stage's toon ramp, with its clips on one mixer. A one-shot clip returns to
// idle when it ends; a newer clip cuts the older one with a short crossfade. Plain three.js on the full-mode path only.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { KTX2Loader } from 'three/addons/loaders/KTX2Loader.js';
import { clone as cloneSkinned } from 'three/addons/utils/SkeletonUtils.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import basisJS from 'three/addons/libs/basis/basis_transcoder.js?url';
import basisWasm from 'three/addons/libs/basis/basis_transcoder.wasm?url';
import type { Stage } from './stage3d.ts';
import { outline } from '@algorithmics/stage3d/look';

type Gltf = Awaited<ReturnType<GLTFLoader['loadAsync']>>;
const models = new Map<string, Promise<Gltf>>();
/**
 * GPT's reworked characters (characters-r2) carry KTX2 textures: one transcoder per page, its files bundled by Vite (as
 * the login journey's models.ts does), set up with the first stage's renderer and kept for the page's life.
 */
let ktx: KTX2Loader | null = null;
const ktxFor = (renderer: THREE.WebGLRenderer) => {
  if (!ktx) {
    const manager = new THREE.LoadingManager();
    manager.setURLModifier(url => (url.endsWith('basis_transcoder.js') ? basisJS : url.endsWith('basis_transcoder.wasm') ? basisWasm : url));
    ktx = new KTX2Loader(manager).setTranscoderPath('lesson-basis/').setWorkerLimit(1).detectSupport(renderer);
  }
  return ktx;
};
/**
 * One fetch and parse per page (a failed load is forgotten, so a later mount can try again). With a renderer the loader
 * also reads KTX2 textures; a model that needs them must be loaded with one.
 */
export function loadModel(url: string, renderer?: THREE.WebGLRenderer): Promise<Gltf> {
  let made = models.get(url);
  if (!made) {
    const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
    if (renderer) loader.setKTX2Loader(ktxFor(renderer));
    made = loader.loadAsync(url); made.catch(() => models.delete(url)); models.set(url, made);
  }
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
  const gltf = await loadModel(url, stage.renderer);
  const root = cloneSkinned(gltf.scene);
  // The model's own colours on the toon ramp (flat bands like the 2D cast), its painted texture kept when it has one.
  root.traverse(node => {
    const mesh = node as THREE.Mesh;
    if (!mesh.isMesh) return;
    const before = mesh.material as THREE.MeshStandardMaterial;
    const painted = stage.toon(before.color?.getHex?.() ?? 0xffffff);
    if (before.map) { painted.map = before.map; painted.color.set(0xffffff); }
    // The cel look keeps the model's normal map (its sculpted detail), which today's flat bands drop.
    if (stage.look === 'cel' && before.normalMap) { painted.normalMap = before.normalMap; painted.normalScale.copy(before.normalScale); }
    mesh.material = painted;
  });
  // The cel look outlines the characters (a warm dark line, not black); Low skips it (plan §1.7: Low ≤ 60 draw calls).
  const lines = stage.look === 'cel' && stage.tier !== 'low' ? outline(root, 0x3a2622, 0.012) : [];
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
    dispose() { mixer.stopAllAction(); mixer.uncacheRoot(root); stage.scene.remove(root); lines.forEach(each => each.dispose()); },
  };
}
