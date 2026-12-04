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

describe('the overhead sea chart (Part 2 fix pass 7, Impeccable A r10: green lily pads cut at the edges, over the letters)', () => {
  it('keeps every islet inside the middle of the view, clear of the chart margins', () => {
    const camera = new THREE.PerspectiveCamera(38, 1.6, 0.1, 240); camera.position.set(0, 30, 6); camera.lookAt(0, 0, 0); camera.updateMatrixWorld();
    const world = livingWorld({ centre: new THREE.Vector3(0, 0, 0), radius: 10, tier: 'high', camera, sea: -0.3, overhead: true, keepClear: (x, z) => Math.hypot(x, z) < 4 });
    const isles = world.group.children.find(child => (child as THREE.Mesh).isMesh && (child as THREE.Mesh).geometry.boundingBox !== undefined && child.name === 'world-isles') as THREE.Mesh | undefined;
    expect(isles, 'the islets mesh is named').toBeTruthy();
    const position = isles!.geometry.getAttribute('position'); const point = new THREE.Vector3();
    let outside = 0;
    for (let i = 0; i < position.count; i += 7) { point.fromBufferAttribute(position, i).project(camera); if (Math.abs(point.x) > 0.84 || Math.abs(point.y) > 0.8) outside++; }
    expect(outside, 'islet vertices in the chart margins').toBe(0);
    world.dispose();
  });
});

describe('an overhead view with no room for islets (Part 2 fix pass 7 regression)', () => {
  it('builds the world without islets instead of failing', () => {
    const camera = new THREE.PerspectiveCamera(38, 1.6, 0.1, 240); camera.position.set(0, 30, 6); camera.lookAt(0, 0, 0); camera.updateMatrixWorld();
    const world = livingWorld({ centre: new THREE.Vector3(0, 0, 0), radius: 10, tier: 'high', camera, sea: -0.3, overhead: true, keepClear: () => true });
    expect(world.group.getObjectByName('world-isles')).toBeUndefined();
    world.dispose();
  });
});

describe('overhead islets are scenery, not courses (Part 2 fix pass 9, Impeccable A r11: the green chain read as courses)', () => {
  it('draws them as low sand bars: no green dome, no trees', () => {
    const camera = new THREE.PerspectiveCamera(38, 1.6, 0.1, 240); camera.position.set(0, 30, 6); camera.lookAt(0, 0, 0); camera.updateMatrixWorld();
    const world = livingWorld({ centre: new THREE.Vector3(0, 0, 0), radius: 10, tier: 'high', camera, sea: -0.3, overhead: true, keepClear: (x, z) => Math.hypot(x, z) < 4 });
    const isles = world.group.getObjectByName('world-isles') as THREE.Mesh | undefined;
    expect(isles).toBeTruthy();
    const color = isles!.geometry.getAttribute('color'); const c = new THREE.Color(); let green = 0;
    for (let i = 0; i < color.count; i++) { c.fromBufferAttribute(color as THREE.BufferAttribute, i); if (c.g > c.r + 0.08 && c.g > c.b + 0.08) green++; }
    expect(green, 'green islet vertices').toBe(0);
    world.dispose();
  });
});

describe('the sea chart draws its islets in the page, not in 3D (fix pass 12, r13 defect 4)', () => {
  it('builds no 3D islets when islets is false', () => {
    const camera = new THREE.PerspectiveCamera(38, 1.6, 0.1, 240); camera.position.set(0, 30, 6); camera.lookAt(0, 0, 0); camera.updateMatrixWorld();
    const world = livingWorld({ centre: new THREE.Vector3(0, 0, 0), radius: 10, tier: 'high', camera, sea: -0.3, overhead: true, islets: false });
    expect(world.group.getObjectByName('world-isles')).toBeUndefined();
    world.dispose();
  });
});

describe('the sea chart keeps its 3D clouds off (fix pass 12, r13 defect 4: paper clouds cut at the frame, over the letters)', () => {
  it('builds no cloud when clouds is false', () => {
    const camera = new THREE.PerspectiveCamera(38, 1.6, 0.1, 240); camera.position.set(0, 30, 6); camera.lookAt(0, 0, 0); camera.updateMatrixWorld();
    const world = livingWorld({ centre: new THREE.Vector3(0, 0, 0), radius: 10, tier: 'high', camera, sea: -0.3, overhead: true, islets: false, clouds: false });
    const clouds = world.group.getObjectByName('world-clouds') as THREE.InstancedMesh | undefined;
    expect(clouds?.count ?? 0).toBe(0);
    world.dispose();
  });
  it('keeps its clouds by default', () => {
    const camera = new THREE.PerspectiveCamera(38, 1.6, 0.1, 240); camera.position.set(0, 30, 6); camera.lookAt(0, 0, 0); camera.updateMatrixWorld();
    const world = livingWorld({ centre: new THREE.Vector3(0, 0, 0), radius: 10, tier: 'high', camera, sea: -0.3, overhead: true });
    expect((world.group.getObjectByName('world-clouds') as THREE.InstancedMesh).count).toBeGreaterThan(0);
    world.dispose();
  });
});

describe('the sea takes the page\'s colour when asked (S1 Harbor, Director S1-COURSE-SEA-0303)', () => {
  const seaColour = (seaColor?: string) => {
    const camera = new THREE.PerspectiveCamera(38, 2, 0.1, 240); camera.position.set(0, 3, 8); camera.lookAt(0, 0, -2);
    const world = livingWorld({ centre: new THREE.Vector3(0, 0, 0), radius: 10, tier: 'low', camera, sea: -0.3, islets: false, clouds: false, ...(seaColor ? { seaColor } : {}) });
    let sea: THREE.Mesh | undefined; world.group.traverse(node => { if ((node as THREE.Mesh).isMesh && (node as THREE.Mesh).geometry.type !== 'BufferGeometry' || (node as THREE.Mesh).isMesh && !sea) sea = node as THREE.Mesh; });
    const c = sea!.geometry.attributes.color!; return new THREE.Color(c.getX(0), c.getY(0), c.getZ(0)).getHex();
  };
  it('keeps its own blue by default and paints the given colour when one is passed', () => {
    expect(seaColour()).toBe(new THREE.Color(0x63c3d6).getHex());
    expect(seaColour('#19525a')).toBe(new THREE.Color('#19525a').getHex());
  });
});
