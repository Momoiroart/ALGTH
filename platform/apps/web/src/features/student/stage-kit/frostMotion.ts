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
    broken.position.y += .12 * frame.burst;
    const width = 1.03 + .26 * frame.spread + .17 * frame.burst;
    broken.scale.set(width, .68 + .46 * frame.shrink, width);
    broken.rotation.y = frame.spread * .35;
    // Each fragment follows its own arc. Always return to the authored transform.
    broken.children[0].children.forEach((part, index) => {
      const rest = part.userData.restY ??= part.position.y;
      part.position.y = rest + [.26, 1.16, .56, 1.54][index % 4] * frame.burst;
    });
  }
  return frame.stage;
}
