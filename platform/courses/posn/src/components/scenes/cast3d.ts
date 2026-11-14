// A 3D island's cast member (v3 plan §2.3): an Owner-approved model (island-assets/provenance.json), fetched and parsed once
// per page, cloned per mount, painted on the stage's toon ramp, with its clips on one mixer. A one-shot clip returns to
// idle when it ends; a newer clip cuts the older one with a short crossfade. Plain three.js on the full-mode path only.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { clone as cloneSkinned } from 'three/addons/utils/SkeletonUtils.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import type { Stage } from './stage3d.ts';
import { outline } from '@algorithmics/stage3d/look';
import type { FriendState } from '@algorithmics/lantern-art/friendState';
export type { FriendState };

/**
 * Each friend's clips for the five shared states (Student v2 P2), tried in order with playFirst: a clip the model may
 * gain later first, then the clip it ships today (provenance.json), so the last name always plays. The coded moves
 * (held tilt, nod, wobble, pop) stay with each scene.
 */
export const FRIEND_CLIPS: Record<'wun' | 'young' | 'tumtum' | 'tao', Record<FriendState, readonly string[]>> = {
  wun: { idle: ['idle'], watching: ['count'], cheering: ['celebrate', 'wave', 'hop'], puzzled: ['look', 'idle'], encouraging: ['nod', 'wave'] },
  young: { idle: ['idle'], watching: ['hop'], cheering: ['hop', 'wave'], puzzled: ['look', 'idle'], encouraging: ['wave'] },
  tumtum: { idle: ['idle'], watching: ['plant'], cheering: ['celebrate', 'wave'], puzzled: ['look'], encouraging: ['wave'] },
  tao: { idle: ['idle'], watching: ['focus', 'load'], cheering: ['celebrate', 'wave'], puzzled: ['timetable'], encouraging: ['wave'] },
};

type Gltf = Awaited<ReturnType<GLTFLoader['loadAsync']>>;
const models = new Map<string, Promise<Gltf>>();
/**
 * One fetch and parse per page (a failed load is forgotten, so a later mount can try again). Every model's textures are
 * WebP or PNG, so no transcoder worker is needed.
 */
export function loadModel(url: string): Promise<Gltf> {
  let made = models.get(url);
  if (!made) {
    made = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync(url); made.catch(() => models.delete(url)); models.set(url, made);
  }
  return made;
}

export interface CastMember {
  root: THREE.Object3D;
  /** Plays a clip (`speed` > 1 fits a longer clip inside a beat); a one-shot returns to idle. Returns its length in ms. */
  play(name: string, options?: { speed?: number; loop?: boolean }): number;
  /** Advances the clips (call once per drawn frame). */
  advance(dt: number): void;
  /** Changes the playing clip's time scale without restarting it (a walk loop keeping pace with its root). */
  speed?(value: number): void;
  dispose(): void;
}

/** `stage` needs only its toon ramp, look, tier and scene (the desert stage, blocks/desert3d.ts, has its own camera). */
export async function loadCast(stage: Pick<Stage, 'toon' | 'look' | 'tier' | 'scene'>, url: string): Promise<CastMember> {
  const gltf = await loadModel(url);
  const root = cloneSkinned(gltf.scene);
  // The model's own colours on the toon ramp (flat bands like the 2D cast), its painted texture kept when it has one.
  root.traverse(node => {
    const mesh = node as THREE.Mesh;
    if (!mesh.isMesh) return;
    // A skinned model's bounds are its rest pose: a lifted, hopping slime at the edge of a narrow scene was culled while
    // still on screen (Relief 14:56 #1). Four characters, so drawing them always costs nothing that matters.
    mesh.frustumCulled = false;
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
    // The same clip again (a hop each stepped line) restarts at full weight: fading it in from 0 left nothing posed when
    // lines came faster than the fade.
    if (playing === action) { action.reset().setEffectiveWeight(1).play(); return; }
    if (playing) playing.fadeOut(fade);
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
    speed(value) { if (playing && value > 0) playing.timeScale = value; },
    dispose() { mixer.stopAllAction(); mixer.uncacheRoot(root); stage.scene.remove(root); lines.forEach(each => each.dispose()); },
  };
}
