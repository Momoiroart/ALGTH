import type * as THREE from 'three';

export const FLARE_MS = 420;
export const TORCH_MS = 1300;
export const TORCH_SIZE = .84;
export const DRAGON_SIZE = 1.42;
export const TOWER_SIZE = 1.52;
export const TOWER_BASE = -.56;
export const ROOF = TOWER_BASE + TOWER_SIZE * (1.513 / 1.653);
const ease = (n: number) => {
  const x = Math.min(1, Math.max(n, 0));
  return x * x * (3 - 2 * x);
};
export function torchFrame(ms: number) {
  const prepare = ease(ms / 190);
  const cast = ease((ms - 190) / (FLARE_MS - 190));
  const relax = ease((ms - 680) / 530);
  const retreat = ease((ms - FLARE_MS - 130) / 690);
  return {
    stance: (.73 * prepare + .17 * cast) * (1 - relax),
    raise: prepare * (1 - cast),
    angle: .32 + .22 * cast - .42 * ease((ms - 550) / 340),
    shine: ease(ms / 150) * (1 - ease((ms - 890) / 300)),
    retreat, flash: Math.sin(Math.PI * ease((ms - FLARE_MS + 80) / 400)),
  };
}

// Brace on the existing Kit rig. Keep the flame clear of the visor and the
// grip aligned to the wrist regardless of which side the target is on.
export function holdTorch(actor: THREE.Group, hand: THREE.Object3D, prop: THREE.Group, frame: ReturnType<typeof torchFrame>) {
  const point = (joint: THREE.Object3D) => joint.getWorldPosition(actor.position.clone());
  const elbow = hand.parent!, shoulder = elbow.parent!;
  const aim = (joint: THREE.Object3D, tip: THREE.Object3D, y: number) => {
    const local = joint.parent!.getWorldQuaternion(actor.quaternion.clone()).invert();
    const start = point(tip).sub(point(joint)).normalize().applyQuaternion(local);
    const end = actor.position.clone().set(0, y, 1).normalize().applyQuaternion(actor.quaternion).applyQuaternion(local);
    const turn = actor.quaternion.clone().setFromUnitVectors(start, end);
    joint.quaternion.slerp(turn.multiply(joint.quaternion), frame.shine);
  };
  aim(shoulder, elbow, -.48 + frame.raise * .95);
  aim(elbow, hand, .12 + frame.raise * .65);
  prop.visible = frame.shine > 0;
  prop.scale.setScalar(frame.shine);
  prop.quaternion.copy(actor.quaternion);
  prop.rotateX(frame.angle);
  prop.rotateY(-Math.PI / 2);
  prop.position.copy(point(hand)).sub(actor.position.clone().set(0, .25 * frame.shine, 0).applyQuaternion(prop.quaternion));
}

// Sample the original clips with deterministic time. The baby dragon perches
// on its feet, so omit only the swaying root rotation, preserving wings, tail
// and head. Clip timing and the source GLB stay unchanged.
export function towerAnimation(mixer: THREE.AnimationMixer, clips: THREE.AnimationClip[]) {
  const tracks = new Map(clips.map(source => {
    const clip = source.clone();
    clip.tracks = clip.tracks.filter(track => track.name !== 'body.quaternion');
    return [clip.name, mixer.clipAction(clip)];
  }));
  const keys = ['idle', 'wing', 'breath'];
  for (const key of keys) if (!tracks.has(key)) throw new Error('Missing tower animation: ' + key);
  let last: THREE.AnimationAction | undefined;
  return (name: string, seconds: number) => {
    const next = tracks.get(name)!;
    if (next !== last) { last?.stop(); last = next.reset().play(); }
    const duration = next.getClip().duration;
    next.time = seconds % duration;
    mixer.update(0);
  };
}

// The Meshy celebration shifts the feet as well as the hands. Preserve
// the grounded lower-body snapshot while the upper body cheers.
export function victoryPose(body: THREE.Object3D) {
  const joints = ['Hips', 'RightUpLeg', 'RightLeg', 'RightFoot', 'RightToeBase',
    'LeftUpLeg', 'LeftLeg', 'LeftFoot', 'LeftToeBase'].map(name => body.getObjectByName(name)!);
  const idle = joints.map(j => ({ position: j.position.clone(), rotation: j.quaternion.clone() }));
  const arms = ['Left', 'Right'].map(side => ({
    arm: body.getObjectByName(side + 'Arm')!, elbow: body.getObjectByName(side + 'ForeArm')!,
    hand: body.getObjectByName(side + 'Hand')!, sign: side === 'Left' ? 1 : -1,
  }));
  return (ms: number) => {
    joints.forEach((joint, i) => {
      joint.position.copy(idle[i].position);
      joint.quaternion.copy(idle[i].rotation);
    });
    const wave = ease((ms - 100) / 330) * (1 - ease((ms - 1030) / 690));
    for (const { arm, elbow, hand, sign } of arms) {
      for (const [joint, tip] of [[arm, elbow], [elbow, hand]]) {
        const q = joint.parent!.getWorldQuaternion(body.quaternion.clone()).invert();
        const from = tip.getWorldPosition(body.position.clone()).sub(joint.getWorldPosition(body.position.clone())).normalize().applyQuaternion(q);
        const to = body.position.clone().set(sign, .87, .17).normalize().applyQuaternion(q);
        const rotation = body.quaternion.clone().setFromUnitVectors(from, to);
        joint.quaternion.slerp(rotation.multiply(joint.quaternion), wave);
      }
    }
    return .00704362;
  };
}

export function goalFrame(elapsed: number, view: number, aspect: number) {
  const progress = ease(elapsed / .65);
  const zoom = Math.max(1, Math.min(view / 4.4, view * aspect / 4.4));
  return { progress, zoom: 1 + progress * (zoom - 1) };
}

// Keep three visible tongues above the cup at phone scale, using the
// authored flame meshes. The freestanding lamp foot is not carried.
export function fitFlame(root: THREE.Group) {
  root.traverse(node => {
    if (node.name === 'Foot001') node.visible = false;
    if (!node.name.startsWith('Flame')) return;
    node.scale.x *= 1.55; node.scale.z *= 1.55;
    if (node.name === 'Flame') { node.scale.y *= 1.35; node.position.y += .075; }
    else if (node.name !== 'Flame_core') {
      const side = Math.sign(node.position.x);
      node.position.x = side * .188;
      node.rotation.z = -side * .52;
      node.position.y -= .055;
    }
  });
}

// The authored wing clip has a subtle flutter. Amplify the two shoulder
// rotations for one welcoming hop, leaving the tips, head and tail animated.
export function dragonGreeting(root: THREE.Group) {
  const wings = ['wing_L', 'wing_R'].map((name, index) => {
    const joint = root.getObjectByName(name)!;
    return { joint, sign: index ? 1 : -1, rest: joint.quaternion.clone() };
  });
  return (seconds: number) => {
    const t = Math.min(1, Math.max(0, (seconds - .35) / 1.4));
    const flap = Math.sin(t * Math.PI * 2) * .92;
    root.position.y = ROOF + Math.sin(t * Math.PI) * .37;
    for (const { joint, sign, rest } of wings) {
      const axis = root.position.clone().set(0, 0, 1).applyQuaternion(joint.parent!.getWorldQuaternion(root.quaternion.clone()).invert());
      joint.quaternion.copy(rest).premultiply(root.quaternion.clone().setFromAxisAngle(axis, sign * flap));
    }
  };
}
