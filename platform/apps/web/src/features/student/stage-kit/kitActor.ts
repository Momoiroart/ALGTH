// Kit on a stage (Meshy 7.1 rig, 24 joints, clips kit_idle/walk/plant/torch/cheer). Built from the same model every
// course stage loads; poses cross-fade, one-shot clips hold their last frame.
import * as THREE from 'three';

const clips = ['idle', 'walk', 'plant', 'torch', 'cheer'] as const;
export type KitClip = typeof clips[number];

export function buildKitActor(model: { holder: THREE.Group; object: THREE.Object3D; clips: THREE.AnimationClip[] }, instant = false) {
  const mixer = new THREE.AnimationMixer(model.object);
  const rightHand = model.object.getObjectByName('RightHand') ?? model.object;
  // The baked-metal texture was lit against Blender's studio environment: give the armour a diffuse answer to stage light.
  model.object.traverse(node => {
    if (!(node instanceof THREE.Mesh)) return;
    for (const material of Array.isArray(node.material) ? node.material : [node.material]) {
      if (material instanceof THREE.MeshStandardMaterial) material.metalness *= .45;
    }
  });
  const actions = new Map<KitClip, THREE.AnimationAction>();
  for (const name of clips) {
    const clip = model.clips.find(asset => asset.name === `kit_${name}`);
    if (!clip) throw new Error(`Missing Kit animation: ${name}`);
    const action = mixer.clipAction(clip);
    if (name !== 'idle' && name !== 'walk') { action.setLoop(THREE.LoopOnce, 1); action.clampWhenFinished = true; }
    actions.set(name, action);
  }
  let current: KitClip = 'idle';
  actions.get('idle')!.play();
  mixer.update(0);
  const play = (clip: KitClip, restart = false) => {
    if (clip === current && !restart) return;
    const next = actions.get(clip)!;
    // A still is drawn just once at time zero. A fade would leave the requested pose at zero weight.
    if (instant) actions.get(current)!.stop();
    else if (clip !== current) actions.get(current)!.fadeOut(.1);
    next.reset().setEffectiveWeight(1).setEffectiveTimeScale(clip === 'torch' ? 1.6 : 1);
    if (clip === 'walk') next.setDuration(.5);
    if (!instant) next.fadeIn(.1);
    next.play();
    current = clip;
  };
  const walkLength = actions.get('walk')!.getClip().duration;
  /** Runs the walk clip at `cyclesPerSecond` steps cycles (a feet-locked walk sets it every frame from Kit's speed). */
  const walkRate = (cyclesPerSecond: number) => { actions.get('walk')!.setEffectiveTimeScale(cyclesPerSecond * walkLength); };
  return { root: model.holder, body: model.object, mixer, rightHand, play, walkRate, get clip() { return current; } };
}
export type KitActor = ReturnType<typeof buildKitActor>;
