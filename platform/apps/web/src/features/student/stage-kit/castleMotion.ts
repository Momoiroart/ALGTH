import type * as THREE from 'three';

export const KEY_SIZE = .60;
export const DOOR_HEIGHT = 1.08;
export const KEY_AT = 200;
export const OPEN_AT = 280;
export const CASTLE_BEAT_MS = 680;
export type CastleAction = 'take' | 'unlock';

function ramp(t: number) {
  const v = Math.max(0, Math.min(1, t));
  return v * v * (3 - 2 * v);
}

export function castleFrame(action: CastleAction, ms: number) {
  const pickup = action === 'take';
  const reach = ramp(ms / (pickup ? KEY_AT : OPEN_AT));
  const release = ramp((ms - 480) / 200);
  return {
    action,
    stance: reach * (1 - release) * .87,
    lift: pickup ? ramp((ms - KEY_AT) / 180) * (1 - release) : 0,
    grasp: pickup ? reach : 1,
    show: pickup ? 1 - ramp((ms - 450) / 160) : ramp(ms / 110) * (1 - ramp((ms - OPEN_AT) / 160)),
    swing: pickup ? 0 : ramp((ms - OPEN_AT) / 320),
    clear: pickup ? 0 : ramp((ms - 460) / 200),
  };
}
type Frame = ReturnType<typeof castleFrame>;

// Pivot the door around one edge, keeping the path clear on entry.
export function placeDoor(door: THREE.Group, at: THREE.Vector3, frame?: Frame, stairs = false) {
  const open = frame?.swing ?? 0;
  // A door across a north/south stair is closer to the lens than Kit's
  // hands. Reveal the latch by angling the leaf and swinging away from Kit.
  const closed = stairs ? .64 : -.34;
  const turn = closed + open * (stairs ? .92 : -1.22);
  const width = .37 * DOOR_HEIGHT;
  door.rotation.y = turn;
  door.position.copy(at);
  door.position.x += (stairs ? .14 : 0) + width * (Math.cos(closed) - Math.cos(turn));
  door.position.z += width * (Math.sin(turn) - Math.sin(closed));
  const height = 1 - (frame?.clear ?? 0);
  door.scale.y = height * (stairs ? .72 : 1);
  door.visible = height > .001;
}

/** Star key's loop faces the camera and the handle follows Kit's right hand.
 * Use a separate prop per cell: a replay cannot steal a later key. */
export function showKey(key: THREE.Group, at: THREE.Vector3, actor: THREE.Group, hand: THREE.Object3D, frame?: Frame) {
  key.visible = !frame || frame.show > 0;
  if (!key.visible) return;
  key.scale.setScalar(frame?.show ?? 1);
  key.position.copy(at);
  key.rotation.set(frame ? -.24 * frame.grasp : 0, 0, 0);
  if (!frame) return;
  const alongZ = Math.cos(actor.rotation.y);
  const vertical = Math.abs(alongZ) > .5;
  const outward = vertical ? -1.45 : 0;
  const arm = hand.parent!;
  // Raise the forearm in Kit's own forward direction, including on stairs.
  const parent = arm.parent!.getWorldQuaternion(actor.quaternion.clone()).invert();
  const shoulder = arm.parent!;
  const base = shoulder.parent!.getWorldQuaternion(actor.quaternion.clone()).invert();
  const upper = arm.getWorldPosition(at.clone()).sub(shoulder.getWorldPosition(at.clone())).normalize().applyQuaternion(base);
  const up = at.clone().set(outward, -.23 + 1.08 * frame.lift, 1).normalize().applyQuaternion(actor.quaternion).applyQuaternion(base);
  shoulder.quaternion.slerp(actor.quaternion.clone().setFromUnitVectors(upper, up).multiply(shoulder.quaternion), frame.stance);
  const a = arm.getWorldPosition(at.clone());
  const dir = hand.getWorldPosition(at.clone()).sub(a).normalize().applyQuaternion(parent);
  const target = at.clone().set(outward, .15 + frame.lift * .84, 1).normalize().applyQuaternion(actor.quaternion).applyQuaternion(parent);
  const turn = actor.quaternion.clone().setFromUnitVectors(dir, target);
  arm.quaternion.slerp(turn.multiply(arm.quaternion), frame.stance);
  const held = hand.getWorldPosition(at.clone());
  const right = Math.sin(actor.rotation.y) >= 0 ? 1 : -1;
  if (frame.action === 'take') {
    key.scale.x *= right;
    key.rotation.z = right * frame.grasp * (.58 + frame.lift * .59);
    held.sub(at.clone().set(-.256, .515, 0).multiply(key.scale).applyQuaternion(key.quaternion));
    key.position.lerp(held, frame.grasp);
    key.position.y += .08 * Math.sin(frame.grasp * Math.PI);
  } else {
    key.scale.multiplyScalar(.84);
    key.scale.x *= right;
    key.rotation.z = vertical ? (alongZ > 0 ? .16 : 1.14) : right * (.89 + .3 * frame.swing);
    if (vertical) key.rotateOnWorldAxis(at.clone().set(0, 1, 0), alongZ > 0 ? -.55 : 1.18);
    key.position.copy(held);
    key.position.sub(at.clone().set(-.236, .479, 0).multiply(key.scale).applyQuaternion(key.quaternion));
  }
}
