import { AnimationMixer, LoopOnce, Mesh, MeshStandardMaterial, type AnimationAction, type AnimationClip, type Group, type Object3D } from 'three';

const clips = ['idle', 'walk', 'plant', 'torch', 'cheer'] as const;
export type StageKitClip = typeof clips[number];

export function buildStageKit(model: { holder: Group; object: Object3D; clips: AnimationClip[] }) {
  const mixer = new AnimationMixer(model.object);
  const rightHand = model.object.getObjectByName('RightHand');
  if (!rightHand) throw new Error('Missing Kit hand anchor');

  // The baked-metal texture was lit against Blender's studio environment.
  // Give the armor a diffuse response under the stage's direct lights.
  model.object.traverse(node => {
    if (!(node instanceof Mesh)) return;
    const materials = Array.isArray(node.material) ? node.material : [node.material];
    materials.forEach(material => {
      if (material instanceof MeshStandardMaterial) material.metalness *= .45;
    });
  });

  const actions = new Map<StageKitClip, AnimationAction>();
  for (const name of clips) {
    const clip = model.clips.find(asset => asset.name === `kit_${name}`);
    if (!clip) throw new Error(`Missing Kit animation: ${name}`);
    const action = mixer.clipAction(clip);
    if (name !== 'idle' && name !== 'walk') {
      action.setLoop(LoopOnce, 1);
      action.clampWhenFinished = true;
    }
    actions.set(name, action);
  }
  let current = 'idle' as StageKitClip;
  actions.get('idle')!.play();
  mixer.update(0);
  const switchTo = (clip: StageKitClip, restart: boolean) => {
    if (clip === current && !restart) return;
    const next = actions.get(clip)!;
    if (clip !== current) actions.get(current)!.fadeOut(.09);
    next.reset().setEffectiveWeight(1).setEffectiveTimeScale(1);
    if (clip === 'walk') next.setDuration(.52);
    // At the existing 10th-frame contact deadline, the authored right hand reaches forward.
    if (clip === 'torch') next.setEffectiveTimeScale(2);
    next.fadeIn(.09).play();
    current = clip;
  };
  return { root: model.holder, mixer, rightHand, switchTo };
}
