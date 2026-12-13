import * as THREE from 'three';

export const KEY_SIZE = 0.6;
export const DOOR_HEIGHT = 1.18;
export const GATE_OPEN_RAD = THREE.MathUtils.degToRad(105);
export const KEY_AT = 200;
export const OPEN_AT = 280;
export const KEY_BEAT_MS = 850;
export const OPEN_BEAT_MS = 1050;
export const CASTLE_BEAT_MS = OPEN_BEAT_MS;
export type CastleAction = 'take' | 'unlock';

export function castleBeatMs(action: CastleAction) {
  return action === 'take' ? KEY_BEAT_MS : OPEN_BEAT_MS;
}

function ramp(t: number) {
  const v = Math.max(0, Math.min(1, t));
  return v * v * (3 - 2 * v);
}

export function castleFrame(action: CastleAction, ms: number) {
  const pickup = action === 'take';
  const reach = ramp(ms / (pickup ? KEY_AT : OPEN_AT));
  const release = ramp((ms - (pickup ? 650 : 780)) / 200);
  const swing = pickup ? 0 : ramp((ms - OPEN_AT) / 360);
  const glow = pickup ? 0 : Math.sin(Math.PI * ramp((ms - 80) / 420));
  return {
    action,
    stance: reach * (1 - release) * 0.87,
    lift: pickup ? ramp((ms - KEY_AT) / 180) * (1 - release) : 0,
    arc: pickup ? ramp((ms - KEY_AT) / 480) : 0,
    grasp: pickup ? reach : 1,
    show: pickup ? 1 - ramp((ms - 650) / 200) : ramp(ms / 110) * (1 - ramp((ms - OPEN_AT) / 160)),
    swing,
    glow,
    clear: pickup ? 0 : ramp((ms - 780) / 270),
  };
}
type Frame = ReturnType<typeof castleFrame>;

/** Drive #18 ck-castle-twin-gate (ArchFrame static, hide Lock, Hinge_L +105 deg / Hinge_R -105 deg).
 * Reduced-motion / already-open states snap directly to the unlocked pose. */
export function placeDoor(door: THREE.Group, at: THREE.Vector3, frame?: Frame, stairs = false, open = false) {
  const hingeL = door.getObjectByName('Hinge_L');
  const hingeR = door.getObjectByName('Hinge_R');
  const lock = door.getObjectByName('Lock');
  if (hingeL && hingeR) {
    const swing = frame ? frame.swing : open ? 1 : 0;
    door.position.copy(at);
    door.rotation.set(0, 0, 0);
    door.scale.set(1, stairs ? 0.78 : 1, 1);
    door.visible = true;
    if (lock) lock.visible = !open && (!frame || frame.swing <= 0.001);
    hingeL.rotation.y = swing * GATE_OPEN_RAD;
    hingeR.rotation.y = -swing * GATE_OPEN_RAD;
    return;
  }
  const progress = frame?.swing ?? (open ? 1 : 0);
  const closed = stairs ? 0.64 : -0.34;
  const turn = closed + progress * (stairs ? 0.92 : -1.22);
  const width = 0.37 * DOOR_HEIGHT;
  door.rotation.y = turn;
  door.position.copy(at);
  door.position.x += width * (Math.cos(closed) - Math.cos(turn));
  door.position.z += width * (Math.sin(turn) - Math.sin(closed));
  const height = 1 - (frame?.clear ?? (open ? 1 : 0));
  door.scale.y = height * (stairs ? 0.72 : 1);
  door.visible = height > 0.001;
}

/** Star key's loop faces the camera and the handle follows Kit's right hand.
 * Use a separate prop per cell: a replay cannot steal a later key. */
export function showKey(key: THREE.Group, at: THREE.Vector3, actor: THREE.Group, hand: THREE.Object3D, frame?: Frame) {
  key.visible = !frame || frame.show > 0;
  if (!key.visible) return;
  key.scale.setScalar(frame?.show ?? 1);
  key.position.copy(at);
  key.rotation.set(frame ? -0.24 * frame.grasp : 0, 0, 0);
  if (!frame) return;
  const alongZ = Math.cos(actor.rotation.y);
  const vertical = Math.abs(alongZ) > 0.5;
  const outward = vertical ? -1.45 : 0;
  const arm = hand.parent!;
  const parent = arm.parent!.getWorldQuaternion(actor.quaternion.clone()).invert();
  const shoulder = arm.parent!;
  const base = shoulder.parent!.getWorldQuaternion(actor.quaternion.clone()).invert();
  const upper = arm.getWorldPosition(at.clone()).sub(shoulder.getWorldPosition(at.clone())).normalize().applyQuaternion(base);
  const up = at.clone().set(outward, -0.23 + 1.08 * frame.lift, 1).normalize().applyQuaternion(actor.quaternion).applyQuaternion(base);
  shoulder.quaternion.slerp(actor.quaternion.clone().setFromUnitVectors(upper, up).multiply(shoulder.quaternion), frame.stance);
  const a = arm.getWorldPosition(at.clone());
  const dir = hand.getWorldPosition(at.clone()).sub(a).normalize().applyQuaternion(parent);
  const target = at.clone().set(outward, 0.15 + frame.lift * 0.84, 1).normalize().applyQuaternion(actor.quaternion).applyQuaternion(parent);
  const turn = actor.quaternion.clone().setFromUnitVectors(dir, target);
  arm.quaternion.slerp(turn.multiply(arm.quaternion), frame.stance);
  const held = hand.getWorldPosition(at.clone());
  const right = Math.sin(actor.rotation.y) >= 0 ? 1 : -1;
  if (frame.action === 'take') {
    key.scale.x *= right;
    key.rotation.z = right * frame.grasp * (0.58 + frame.lift * 0.59);
    held.sub(at.clone().set(0, 0.28, 0).multiply(key.scale).applyQuaternion(key.quaternion));
    key.position.lerp(held, frame.grasp);
    key.position.y += 0.08 * Math.sin(frame.grasp * Math.PI) + 0.42 * Math.sin(frame.arc * Math.PI);
  } else {
    key.scale.multiplyScalar(0.84);
    key.scale.x *= right;
    key.rotation.z = vertical ? (alongZ > 0 ? 0.16 : 1.14) : right * (0.89 + 0.3 * frame.swing);
    if (vertical) key.rotateOnWorldAxis(at.clone().set(0, 1, 0), alongZ > 0 ? -0.55 : 1.18);
    key.position.copy(held);
    key.position.sub(at.clone().set(0, 0.26, 0).multiply(key.scale).applyQuaternion(key.quaternion));
  }
}
