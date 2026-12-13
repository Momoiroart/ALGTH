import type * as THREE from 'three';

export const ICE_WIDTH = .61;
export const ICE_HEIGHT = .92;
export const ICE_FRACTURE_MS = 260;
export const ICE_CLEAR_MS = 620;

// The clock comes from the same step as Kit's gesture. A resumed picture
// can go straight to the settled state, without replaying the burst.
export function iceFrame(ms: number) {
  const cracked = ms >= ICE_FRACTURE_MS;
  const progress = Math.max(0, Math.min(1, (ms - 340) / (ICE_CLEAR_MS - 340)));
  const burst = 1 - progress ** 1.45;
  return {
    stage: progress > 0 ? 'broken' : cracked ? 'cracked' : 'intact',
    burst,
    spread: 1 - (1 - progress) ** 3,
    shrink: 1 - progress * progress,
  };
}

export function placeIce(models: THREE.Group[], position: THREE.Vector3, ms: number) {
  const [intact, cracked, broken] = models;
  const frame = iceFrame(ms);
  intact.visible = frame.stage === 'intact';
  cracked.visible = frame.stage === 'cracked';
  broken.visible = frame.stage === 'broken';
  if (broken.visible) {
    broken.position.copy(position);
    const activeBurst = frame.burst > 0.01;
    const width = activeBurst ? 1 + 0.16 * frame.burst : 1;
    broken.scale.set(width, activeBurst ? 1 + 0.35 * frame.burst : 1, width);
    broken.rotation.y = frame.spread * 0.35;
    const burstGroup = broken.getObjectByName('ice-burst-group');
    if (burstGroup) {
      burstGroup.visible = activeBurst;
      burstGroup.scale.setScalar(activeBurst ? 1 : 0.001);
      burstGroup.children.forEach((part, index) => {
        const { restX = 0, restY = 0.12, restZ = 0 } = part.userData as {
          restX?: number;
          restY?: number;
          restZ?: number;
        };
        part.position.x = restX * (1 + frame.spread * 1.4);
        part.position.z = restZ * (1 + frame.spread * 1.4);
        part.position.y = restY + (activeBurst ? [0.38, 1.24, 0.68, 1.58][index % 4] * frame.burst : 0);
        part.rotation.set(frame.spread * (index + 1), frame.spread * 1.7, 0);
      });
    }
  }
  return frame.stage;
}
