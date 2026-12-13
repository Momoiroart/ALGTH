import type * as THREE from 'three';

// Shared by the program clock, renderer and CPU pose proof.
export const CHIME_MS = 260;
export const CLEAR_MS = 700;
export const GUARDIAN_SIZE = 1.08;
export const TOKEN_SIZE = .535;
export const GUARD_TURN = -1.04;
export const RECOIL = .21;
const ease = (value: number) => {
  const x = Math.min(1, Math.max(0, value));
  return x * x * (3 - 2 * x);
};

// Lowest vertices of the fitted G7 ck-stone-guardian rig sampled every 20 ms through recovery
// and across a full idle cycle so min.y remains grounded without per-frame CPU skinning.
const floor = [0, -0.00029, 0.0047, 0.01744, 0.0317, 0.04447, 0.05307, 0.05544, 0.05395, 0.051,
  0.04733, 0.04372, 0.04095, 0, -0.00306, -0.01211, -0.02314, -0.00945, 0.02389, 0.04352, 0.0542,
  0.06102, 0.06692, 0.07666, 0.0879, 0.09209, 0.13457, 0.15508, 0.15811, 0.1265, 0.06951, 0.27805];
const idleFloor = [0, -0.00007, -0.00066, -0.0019, -0.00363, -0.0057, -0.00787, -0.00996, -0.01181,
  -0.01315, -0.01386, -0.01379, -0.01296, -0.01145, -0.00955, -0.00743, -0.00527, -0.00327, -0.00161, -0.00047, 0];

function sampleCurve(curve: readonly number[], t: number) {
  const idx = Math.max(0, Math.min(curve.length - 1, t * (curve.length - 1)));
  const i0 = Math.floor(idx);
  const i1 = Math.min(curve.length - 1, i0 + 1);
  const blend = idx - i0;
  return curve[i0] * (1 - blend) + curve[i1] * blend;
}

export function guardianFrame(ms: number) {
  const sample = Math.max(0, Math.min(floor.length - 1, ms / 20));
  const lift = ease(ms / 140);
  const sweep = ease((ms - 140) / (CHIME_MS - 140));
  const settle = ease((ms - CHIME_MS) / 180);
  const clear = ease((ms - 420) / 200);
  const recover = ease((ms - 440) / 250);
  return {
    ground: floor[Math.floor(sample)] * (1 - sample % 1) + floor[Math.ceil(sample)] * (sample % 1),
    stance: (.63 * lift + .10 * sweep) * (1 - recover),
    raise: lift * (1 - sweep),
    tilt: .65 - .205 * lift + .354 * sweep + 1.05 * settle,
    show: ease(ms / 80) * (1 - ease((ms - 510) / 130)),
    recoil: settle * (1 - clear),
    lean: settle * (.34 + .83 * clear),
    clear,
    clip: ms < CHIME_MS ? 'prepare' : ms < 420 ? 'react' : 'clear',
    phase: ms < CHIME_MS ? ms / CHIME_MS : ms < 420 ? (ms - CHIME_MS) / 160 : clear,
  };
}

// All points are local to Kit, with +Z forward. The prop follows the posed
// wrist in world space so each of the four board headings works identically.
export function makeSwordGesture(body: THREE.Object3D, root: THREE.Group, token: THREE.Group) {
  const arm = body.getObjectByName('RightArm')!;
  const elbow = body.getObjectByName('RightForeArm')!;
  const hand = body.getObjectByName('RightHand')!;
  const point = (joint: THREE.Object3D) => joint.getWorldPosition(root.position.clone());
  const aim = (joint: THREE.Object3D, child: THREE.Object3D, y: number, weight: number) => {
    const parent = joint.parent!.getWorldQuaternion(root.quaternion.clone()).invert();
    const from = point(child).sub(point(joint)).normalize().applyQuaternion(parent);
    const to = root.position.clone().set(0, y, 1).normalize().applyQuaternion(root.quaternion).applyQuaternion(parent);
    const turn = root.quaternion.clone().setFromUnitVectors(from, to);
    joint.quaternion.slerp(turn.multiply(joint.quaternion), weight);
  };
  return (frame: ReturnType<typeof guardianFrame>) => {
    aim(arm, elbow, -.17 + frame.raise * .37, frame.show);
    aim(elbow, hand, .29 + frame.raise * .26, frame.show);
    token.scale.setScalar(frame.show);
    token.quaternion.copy(root.quaternion);
    token.rotateX(frame.tilt);
    token.rotateY(Math.PI / 2);
    token.position.copy(point(hand)).add(root.position.clone().set(0, 0, .065).applyQuaternion(root.quaternion));
    token.position.add(root.position.clone().set(0, -TOKEN_SIZE * .17 * frame.show, 0).applyQuaternion(token.quaternion));
  };
}

// One clock per skinned guardian. Sampling the named clips also makes an
// interrupted run and a still render deterministic, without queued fades.
export function guardianActor(root: THREE.Group, mixer: THREE.AnimationMixer, clips: THREE.AnimationClip[]) {
  const actions = new Map(clips.map(clip => [clip.name, mixer.clipAction(clip)]));
  for (const key of ['idle', 'prepare', 'react', 'clear']) {
    if (!actions.has(key)) throw new Error('Missing guardian clip ' + key);
  }
  let current: THREE.AnimationAction | undefined;
  return (elapsed: number, frame?: ReturnType<typeof guardianFrame>) => {
    const action = actions.get(frame?.clip ?? 'idle')!;
    if (current !== action) {
      current?.stop();
      current = action.reset().play();
    }
    const duration = action.getClip().duration;
    const phase = frame?.phase ?? (elapsed / duration) % 1;
    action.time = phase * duration;
    mixer.update(0);
    const scale = 1 - (frame?.clear ?? 0);
    root.visible = scale > 0;
    const width = Math.sqrt(scale);
    root.scale.set(width || 1, scale * scale || 1, width || 1);
    root.rotation.order = 'YXZ';
    root.rotation.x = -(frame?.lean ?? 0);
    // Compensate vertical root dip in the G7 clips without CPU skinning.
    root.position.y = frame ? frame.ground : sampleCurve(idleFloor, phase);
    root.updateMatrixWorld(true);
  };
}
