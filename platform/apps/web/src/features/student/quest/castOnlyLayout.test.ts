// Art c238e8e0: over Art's painted layers the live cast must land where Art paints it. Project the cast-only layout with
// the module camera onto the 1800x700 banner canvas: Kit, the guest and the Talk lights stand in the right part (x > 1000,
// clear of the desktop copy panel) and every foot is inside the 1600x600 safe area (y <= 650).
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { CAST_ONLY_LAYOUTS } from './moduleWallpaper';

const W = 1800, H = 700;
const CAMERAS = {
  'ck-m1': { eye: new THREE.Vector3(.4, 1.1, 5.4), target: new THREE.Vector3(.2, .8, -1.6) },
  'ck-m2': { eye: new THREE.Vector3(.4, 1.15, 5.4), target: new THREE.Vector3(.2, .9, -1.6) },
} as const;
function projector(key: keyof typeof CAMERAS) {
  // Same rule as moduleWallpaper resize(): vertical fov = max(30 deg, the one giving a 56 deg horizontal fov).
  const aspect = W / H, tall = THREE.MathUtils.degToRad(30) / 2, wide = THREE.MathUtils.degToRad(56) / 2;
  const camera = new THREE.PerspectiveCamera(THREE.MathUtils.radToDeg(2 * Math.max(tall, Math.atan(Math.tan(wide) / aspect))), aspect, .1, 80);
  camera.position.copy(CAMERAS[key].eye); camera.lookAt(CAMERAS[key].target); camera.updateMatrixWorld(true); camera.updateProjectionMatrix();
  return (p: THREE.Vector3) => { const v = p.clone().project(camera); return [Math.round((v.x + 1) / 2 * W), Math.round((1 - v.y) / 2 * H)] as const; };
}

describe.each(['ck-m1', 'ck-m2'] as const)('cast-only layout %s', key => {
  const layout = CAST_ONLY_LAYOUTS[key];
  const at = projector(key);
  const cast = [layout.kit, layout.guest, ...(layout.guest2 ? [layout.guest2] : [])];

  it('every figure stands right of the copy panel with its feet inside the safe area and its head on the canvas', () => {
    for (const figure of cast) {
      const [fx, fy] = at(new THREE.Vector3(figure.at.x, 0, figure.at.y));
      const [, hy] = at(new THREE.Vector3(figure.at.x, figure.height, figure.at.y));
      expect(fx).toBeGreaterThan(1000);
      expect(fx).toBeLessThan(1700);
      expect(fy).toBeLessThanOrEqual(650);
      expect(hy).toBeGreaterThanOrEqual(50);
    }
  });

  it('Kit stands in front of (lower than) the guest, and the Talk lights run along the right part', () => {
    const [, kitFeet] = at(new THREE.Vector3(layout.kit.at.x, 0, layout.kit.at.y));
    const [, guestFeet] = at(new THREE.Vector3(layout.guest.at.x, 0, layout.guest.at.y));
    expect(kitFeet).toBeGreaterThan(guestFeet);
    expect(layout.lights).toHaveLength(3);
    for (const light of layout.lights) {
      const [x, y] = at(light);
      expect(x).toBeGreaterThan(1000); expect(x).toBeLessThan(1750);
      expect(y).toBeGreaterThanOrEqual(50); expect(y).toBeLessThanOrEqual(650);
    }
  });

  it('matches the pixel points handed to Art (within 3 px)', () => {
    const handed = key === 'ck-m1'
      ? { kit: [1120, 631], guest: [1435, 582], lights: [[1063, 344], [1217, 337], [1352, 332]] }
      : { kit: [1112, 640], guest: [1450, 631], lights: [[1022, 272], [1175, 142], [1297, 103]] };
    const near = (a: readonly number[], b: readonly number[]) => expect(Math.max(Math.abs(a[0]! - b[0]!), Math.abs(a[1]! - b[1]!))).toBeLessThanOrEqual(3);
    near(at(new THREE.Vector3(layout.kit.at.x, 0, layout.kit.at.y)), handed.kit);
    near(at(new THREE.Vector3(layout.guest.at.x, 0, layout.guest.at.y)), handed.guest);
    layout.lights.forEach((light, i) => near(at(light), handed.lights[i]!));
  });
});
