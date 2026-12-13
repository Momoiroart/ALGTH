import type * as THREE from 'three';

// Authored ck4 routes all push east. Local +Z is Kit's forward axis.
// Tile edge, push face and planted stance share one unit system.
export const BLOCK_SIZE = .96;
export const BRACE_OFFSET = .013;
export const BLOCK_HEIGHT = .55;
// Lowest skinned vertex of Kit 0eefd6ef at each of the 17 sampled stances.
// Avoid a CPU skinning pass every frame. Recheck this curve if the rig changes.
const soleLift = [.007085, .007107, .007211, .00757, .007871, .008214, .00876, .009265, .009729,
  .010151, .010562, .010982, .011352, .011669, .011929, .014608, .018935];
export const IMPACT_MS = 420;
export const PUSH_MS = 600;

export function pushFrame(ms: number) {
  const clamp = (t: number) => Math.max(0, Math.min(1, t));
  const smooth = (t: number) => t * t * (3 - 2 * t);
  const slide = clamp((ms - 140) / 180);
  const drop = clamp((ms - 320) / (IMPACT_MS - 320));
  return {
    reach: smooth(clamp(ms / 140)) * (1 - smooth(clamp((ms - 310) / 280))),
    travel: smooth(slide), depth: drop * drop,
  };
}

/** Capture the idle stance once. The back foot anchors the lunge.
 * Restore the mixer's transforms before the next frame, even on a cancelled push. */
export function pushRig(body: THREE.Object3D) {
  const skeleton: THREE.Bone[] = [];
  body.traverse(node => { if ((node as THREE.Bone).isBone) skeleton.push(node as THREE.Bone); });
  const idle = skeleton.map(joint => ({ p: joint.position.clone(), q: joint.quaternion.clone() }));
  const saved = skeleton.map(joint => ({ p: joint.position.clone(), q: joint.quaternion.clone() }));
  const bone = (name: string) => {
    const joint = skeleton.find(node => node.name === name);
    if (!joint) throw new Error(`Missing Kit push joint: ${name}`);
    return joint;
  };
  const joints = ['Spine02', 'neck', 'Head', 'RightShoulder', 'LeftArm', 'LeftForeArm', 'RightArm', 'RightForeArm'].map(bone);
  const rest = joints.map(joint => joint.quaternion.clone());
  const point = (joint: THREE.Object3D) => joint.getWorldPosition(body.position.clone());
  const aim = (joint: THREE.Object3D, tip: THREE.Object3D, direction: THREE.Vector3) => {
    const parent = joint.parent!.getWorldQuaternion(body.quaternion.clone()).invert();
    const from = point(tip).sub(point(joint)).normalize().applyQuaternion(parent);
    const to = direction.normalize().applyQuaternion(parent);
    joint.quaternion.premultiply(body.quaternion.clone().setFromUnitVectors(from, to));
  };
  // Work in the model's initial (+Z) frame. Keep the visor back above the hands.
  const neck = bone('neck');
  const head = bone('Head');
  const headTurn = head.getWorldQuaternion(body.quaternion.clone());
  aim(joints[0], bone('Spine01'), body.position.clone().set(0, 1, .10));
  aim(neck, head, body.position.clone().set(0, 1, -.32));
  head.quaternion.copy(neck.getWorldQuaternion(body.quaternion.clone()).invert().multiply(headTurn));
  aim(bone('RightShoulder'), bone('RightArm'), body.position.clone().set(-1, .08, .375));
  for (const side of ['Left', 'Right']) {
    const arm = bone(side + 'Arm'), elbow = bone(side + 'ForeArm');
    aim(arm, elbow, body.position.clone().set(0, -.7, 1));
    aim(elbow, bone(side + 'Hand'), body.position.clone().set(0, -.24, 1));
  }
  const press = joints.map(joint => joint.quaternion.clone());
  joints.forEach((joint, i) => joint.quaternion.copy(rest[i]));
  // Bake the bend once. Two bone lengths determine the knee for a fixed rear
  // foot and a short lifted front step. Keep the soles level throughout.
  const hips = bone('Hips');
  const start = point(hips);
  const legs = ['Left', 'Right'].map(side => {
    const hip = bone(side + 'UpLeg'), knee = bone(side + 'Leg'), foot = bone(side + 'Foot');
    return { hip, knee, foot, ankle: point(foot), turn: foot.getWorldQuaternion(body.quaternion.clone()),
      thigh: point(hip).distanceTo(point(knee)), shin: point(knee).distanceTo(point(foot)) };
  });
  const bends = Array.from({ length: soleLift.length }, (_, step) => {
    const t = step / (soleLift.length - 1);
    hips.position.copy(hips.parent!.worldToLocal(start.clone().add(body.position.clone().set(0, -.061 * t, .105 * t))));
    for (const { hip, knee, foot, ankle, turn, thigh, shin } of legs) {
      const end = ankle.clone();
      if (foot === legs[0].foot) { end.z += .207 * t; end.y += Math.sin(t * Math.PI) * .041; }
      const axis = end.sub(point(hip)), d = axis.length();
      const along = (thigh * thigh + d * d - shin * shin) / (2 * d);
      axis.normalize();
      const forward = body.position.clone().set(0, 0, 1).addScaledVector(axis, -axis.z).normalize();
      const upper = forward.multiplyScalar(Math.sqrt(Math.max(0, thigh * thigh - along * along))).addScaledVector(axis, along);
      const lower = axis.multiplyScalar(d).sub(upper);
      aim(hip, knee, upper);
      aim(knee, foot, lower);
      foot.quaternion.copy(knee.getWorldQuaternion(body.quaternion.clone()).invert().multiply(turn));
    }
    return { hips: hips.position.clone(), turns: legs.flatMap(({ hip, knee, foot }) => [hip, knee, foot].map(j => j.quaternion.clone())) };
  });
  skeleton.forEach((joint, i) => { joint.position.copy(idle[i].p); joint.quaternion.copy(idle[i].q); });
  const lowerBody = legs.flatMap(({ hip, knee, foot }) => [hip, knee, foot]);
  let active = false;
  return {
    restore() {
      if (!active) return;
      skeleton.forEach((joint, i) => {
        joint.position.copy(saved[i].p);
        joint.quaternion.copy(saved[i].q);
      });
      active = false;
    },
    apply(weight: number) {
      skeleton.forEach((joint, i) => {
        if (!active) {
          saved[i].p.copy(joint.position);
          saved[i].q.copy(joint.quaternion);
        }
        joint.position.copy(idle[i].p);
        joint.quaternion.copy(idle[i].q);
      });
      active = true;
      const sample = weight * (bends.length - 1);
      const a = bends[Math.floor(sample)], b = bends[Math.ceil(sample)], t = sample % 1;
      hips.position.lerpVectors(a.hips, b.hips, t);
      lowerBody.forEach((joint, i) => joint.quaternion.slerpQuaternions(a.turns[i], b.turns[i], t));
      joints.forEach((joint, i) => joint.quaternion.slerpQuaternions(rest[i], press[i], weight));
      return soleLift[Math.floor(sample)] * (1 - t) + soleLift[Math.ceil(sample)] * t;
    },
  };
}
