import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { livingWorld } from './world.ts';

/** Draws the world adds: every mesh and sprite under its group (each kind is one instanced or merged mesh). */
function draws(tier: 'low' | 'medium' | 'high', sea: boolean, ground = true) {
  const camera = new THREE.PerspectiveCamera(38, 2, 0.1, 240); camera.position.set(0, 3, 8); camera.lookAt(0, 0, -2);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(40, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial());
  const world = livingWorld({ centre: new THREE.Vector3(0, 0, -1), radius: 10, tier, camera, ...(sea ? { sea: -0.35 } : {}), ...(ground ? { ground: [floor] } : {}), keepClear: x => Math.abs(x) < 2 });
  let count = 0; world.group.traverse(node => { if ((node as THREE.Mesh).isMesh || (node as THREE.Sprite).isSprite) count++; });
  return { count, world };
}

describe('the living world (the Owner 13 Oct: "it look empty in bg just blue")', () => {
  it('stays inside each tier\'s draw budget: Low ≤ 4, Medium ≤ 7, High ≤ 9 extra draws', () => {
    expect(draws('low', true).count).toBeLessThanOrEqual(4);
    expect(draws('medium', true).count).toBeLessThanOrEqual(7);
    expect(draws('high', true).count).toBeLessThanOrEqual(9);
    // An island with its own water (the garden) gets no second sea.
    expect(draws('low', false).count).toBe(draws('low', true).count - 1);
  });

  it('marks everything as plain scenery (no ground detail, no shadow frustum over the sea) and frees what it made', () => {
    const { world } = draws('high', true);
    world.group.traverse(node => expect(node.userData.plain).toBe(true));
    const scene = new THREE.Scene(); scene.add(world.group);
    world.tick(0.5); world.revealSun(0); world.revealSun(1);
    world.dispose();
    expect(world.group.parent).toBeNull();
  });

  it('keeps grass off the play area', () => {
    const { world } = draws('high', true);
    const m = new THREE.Matrix4(), p = new THREE.Vector3(), q = new THREE.Quaternion(), s = new THREE.Vector3();
    let checked = 0;
    world.group.traverse(node => {
      const mesh = node as THREE.InstancedMesh; if (!mesh.isInstancedMesh || mesh.count > 200) return;
      for (let i = 0; i < mesh.count; i++) { mesh.getMatrixAt(i, m); m.decompose(p, q, s); if (Math.abs(p.y) < 0.05) { expect(Math.abs(p.x)).toBeGreaterThanOrEqual(2); checked++; } }
    });
    expect(checked).toBeGreaterThan(10);
  });
});
