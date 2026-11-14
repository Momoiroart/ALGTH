// Desert sandstorm (sandstorm.ts, Owner 31 Oct 19:17): built in Node with no renderer: at most 3 draw calls, fewer
// instances on Low, warm sand colours and no textures, the cover box, the clear zone round Pong, the blow-away and
// `cleared`, reset, reduced motion (a still veil, a cut), and the clean-up.
import { describe, expect, it, vi } from 'vitest';
import * as THREE from 'three';
import { EDGE, PARALLAX, STORM_COLOURS, STORM_COUNTS, VEIL_Y, createSandstorm, type Sandstorm } from './sandstorm.ts';
import { sceneCost } from './desert3d.ts';

const mesh = <T extends THREE.Mesh = THREE.InstancedMesh>(storm: Sandstorm, name: string) => storm.group.getObjectByName(name) as T;
const puffs = (storm: Sandstorm) => mesh(storm, 'storm-puffs'), streaks = (storm: Sandstorm) => mesh(storm, 'storm-streaks');
const veil = (storm: Sandstorm) => mesh<THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>>(storm, 'storm-veil');
/** Each drawn mote: its centre and its reach (half its scaled size on x and z, as a radius). */
function motes(instanced: THREE.InstancedMesh) {
  const m = new THREE.Matrix4();
  return Array.from({ length: instanced.count }, (_, i) => {
    // Read the scale off the columns: decompose() calls a zero scale (a hidden mote) 1.
    instanced.getMatrixAt(i, m); const e = m.elements, sx = Math.hypot(e[0]!, e[1]!, e[2]!), sz = Math.hypot(e[8]!, e[9]!, e[10]!);
    // Puffs are discs of radius 1 (reach = scale), streaks unit quads (reach = half the diagonal).
    const reach = instanced.name === 'storm-puffs' ? Math.max(sx, sz) : Math.hypot(sx, sz) / 2;
    return { x: e[12]!, y: e[13]!, z: e[14]!, reach };
  });
}
const drawn = (storm: Sandstorm) => [...motes(puffs(storm)), ...motes(streaks(storm))].filter(mote => mote.reach > 1e-6);
const run = (storm: Sandstorm, seconds: number, dt = 1 / 30) => { let moving = true; for (let t = 0; t < seconds - 1e-9; t += dt) moving = storm.update(dt); return moving; };
const alphas = (storm: Sandstorm) => {
  const v = veil(storm), position = v.geometry.getAttribute('position'), color = v.geometry.getAttribute('color');
  return Array.from({ length: position.count }, (_, i) => ({ x: v.position.x + position.getX(i), z: v.position.z + position.getZ(i), a: color.getW(i) }));
};

describe('the storm is cheap and plain', () => {
  it('draws at most 3 calls on every tier, with no texture anywhere', () => {
    for (const tier of ['high', 'medium', 'low', 'lite'] as const) {
      const storm = createSandstorm({ tier });
      expect(sceneCost(storm.group).calls).toBeLessThanOrEqual(3);
      storm.group.traverse(node => {
        const material = (node as THREE.Mesh).material as THREE.MeshBasicMaterial | undefined;
        if (!material) return;
        expect(material.map).toBeNull(); expect(material.alphaMap).toBeNull();
        expect(material.transparent).toBe(true); expect(material.depthWrite).toBe(false);
        expect((node as THREE.Mesh).renderOrder).toBeLessThanOrEqual(1); // Claude's ruler draws at 10, over the storm
      });
      storm.dispose();
    }
  });
  it('draws fewer instances on Low and Lite than on Medium and High', () => {
    const low = createSandstorm({ tier: 'low' }), medium = createSandstorm({ tier: 'medium' }), high = createSandstorm({ tier: 'high' });
    expect(puffs(low).count).toBe(STORM_COUNTS.low.puffs); expect(puffs(medium).count).toBe(STORM_COUNTS.medium.puffs);
    expect(puffs(low).count).toBeLessThan(puffs(medium).count); expect(streaks(low).count).toBeLessThan(streaks(medium).count);
    expect(puffs(medium).count).toBeLessThanOrEqual(puffs(high).count);
    expect(STORM_COUNTS.lite).toEqual(STORM_COUNTS.low);
    expect(veil(low).geometry.getAttribute('position').count).toBeLessThan(veil(medium).geometry.getAttribute('position').count);
    for (const storm of [low, medium, high]) storm.dispose();
  });
  it('uses warm sand colours: the veil, the streaks and every puff are sandy (red over green over blue)', () => {
    const storm = createSandstorm(), colour = new THREE.Color();
    const warm = (c: THREE.Color) => { expect(c.r).toBeGreaterThan(c.g); expect(c.g).toBeGreaterThan(c.b); };
    warm(veil(storm).material.color); warm((streaks(storm).material as THREE.MeshBasicMaterial).color);
    for (let i = 0; i < puffs(storm).count; i++) { puffs(storm).getColorAt(i, colour); warm(colour); }
    for (const hex of STORM_COLOURS.puffs) warm(new THREE.Color(hex));
    storm.dispose();
  });
});

describe('cover', () => {
  it('covers the box asked for, the veil over it at VEIL_Y, and is the same storm every time', () => {
    const storm = createSandstorm(); storm.cover(0, 6, -1.5, 1.5);
    for (const mote of drawn(storm)) {
      expect(mote.x).toBeGreaterThanOrEqual(0); expect(mote.x).toBeLessThanOrEqual(6);
      expect(mote.z).toBeGreaterThanOrEqual(-1.5); expect(mote.z).toBeLessThanOrEqual(1.5);
    }
    // The dust fills the box: some in each third of it, east to west.
    for (const [from, to] of [[0, 2], [2, 4], [4, 6]] as const) expect(drawn(storm).some(m => m.x > from && m.x < to)).toBe(true);
    const v = veil(storm); v.geometry.computeBoundingBox(); const b = v.geometry.boundingBox!;
    expect(v.position.x + b.min.x).toBeCloseTo(0); expect(v.position.x + b.max.x).toBeCloseTo(6);
    expect(v.position.z + b.min.z).toBeCloseTo(-1.5); expect(v.position.z + b.max.z).toBeCloseTo(1.5); expect(v.position.y).toBe(VEIL_Y);
    const again = createSandstorm(); again.cover(0, 6, -1.5, 1.5);
    expect(drawn(again)).toEqual(drawn(storm));
    storm.dispose(); again.dispose();
  });
  it('is thick inside and soft at its edges (veil alpha 1 in the middle, 0 on the rim)', () => {
    const storm = createSandstorm(); storm.cover(0, 6, -1.5, 1.5);
    const sheet = alphas(storm);
    for (const { x, z, a } of sheet) {
      const inside = Math.min(x, 6 - x, z + 1.5, 1.5 - z);
      if (inside < 1e-6) expect(a).toBeCloseTo(0);
      else if (inside >= EDGE) expect(a).toBeCloseTo(1);
    }
    storm.dispose();
  });
  it('takes the box either way round and ignores a box that is not a number', () => {
    const storm = createSandstorm(); storm.cover(6, 0, 1.5, -1.5);
    const before = drawn(storm);
    for (const mote of before) { expect(mote.x).toBeGreaterThanOrEqual(0); expect(mote.x).toBeLessThanOrEqual(6); }
    storm.cover(Number.NaN, 4, 0, 1);
    expect(drawn(storm)).toEqual(before);
    storm.dispose();
  });
});

describe('keepClear: the dust thins round Pong', () => {
  it('no dust reaches into the zone, also leaning toward the camera, and the veil is clear there', () => {
    const storm = createSandstorm(); storm.cover(0, 6, -2, 2); storm.keepClear(2, 0, 0.9);
    const lean = (y: number, z: number) => Math.min(y * PARALLAX, Math.max(0, z));
    for (const mote of drawn(storm)) expect(Math.hypot(mote.x - 2, mote.z - lean(mote.y, mote.z))).toBeGreaterThanOrEqual(0.9 + mote.reach - 1e-6);
    // Moving with the dust keeps it clear.
    run(storm, 1.2);
    for (const mote of drawn(storm)) expect(Math.hypot(mote.x - 2, mote.z - lean(mote.y, mote.z))).toBeGreaterThanOrEqual(0.9 + mote.reach - 1e-6);
    const near = alphas(storm).filter(p => Math.hypot(p.x - 2, p.z - Math.min(VEIL_Y * PARALLAX, Math.max(0, p.z))) < 0.9 * 0.6);
    expect(near.length).toBeGreaterThan(0); for (const p of near) expect(p.a).toBeCloseTo(0);
    // Far from Pong the storm is still whole.
    expect(alphas(storm).some(p => Math.hypot(p.x - 5, p.z) < 0.3 && p.a > 0.99)).toBe(true);
    storm.dispose();
  });
  it('follows Pong, redraws only when the zone moves, and r <= 0 takes the zone away', () => {
    const storm = createSandstorm(); storm.cover(0, 6, -2, 2);
    const full = drawn(storm).length;
    storm.keepClear(1, 0, 0.9); const at1 = drawn(storm);
    const spy = vi.spyOn(puffs(storm), 'setMatrixAt');
    storm.keepClear(1, 0, 0.9); expect(spy).not.toHaveBeenCalled(); // the same spot every frame costs nothing
    storm.keepClear(4, 0, 0.9); expect(spy).toHaveBeenCalled();
    for (const mote of drawn(storm)) expect(Math.hypot(mote.x - 4, mote.z)).toBeGreaterThanOrEqual(0.9 + mote.reach - 1e-6);
    expect(drawn(storm)).not.toEqual(at1);
    storm.keepClear(4, 0, 0); expect(drawn(storm).length).toBe(full);
    storm.dispose();
  });
});

describe('clearFrom: the storm blows away from Pong', () => {
  it('blows outward and fades over `seconds`, then is cleared and its meshes hidden (the group is left to the caller)', () => {
    const storm = createSandstorm(); storm.cover(0, 6, -2, 2);
    expect(storm.cleared).toBe(false);
    const start = motes(puffs(storm));
    storm.clearFrom(3, 0, 0.8);
    expect(storm.update(0.4)).toBe(true); expect(storm.cleared).toBe(false);
    const mid = motes(puffs(storm));
    // Halfway, every puff is further from Pong than it started (allowing for the wind's sideways drift), and the dust is
    // less than a quarter of its size (ease-out: most of the clear is in its first half).
    mid.forEach((mote, i) => { const was = start[i]!; expect(Math.hypot(mote.x - 3, mote.z)).toBeGreaterThan(Math.hypot(was.x - 3, was.z) - 0.25); });
    const size = (list: { reach: number }[]) => list.reduce((sum, mote) => sum + mote.reach, 0);
    expect(size(mid)).toBeLessThan(size(start) / 4);
    expect(veil(storm).material.opacity).toBeLessThan(0.78);
    // The veil clears from Pong outward: halfway, the sheet round him is clear.
    for (const p of alphas(storm).filter(p => Math.hypot(p.x - 3, p.z) < 1)) expect(p.a).toBeCloseTo(0);
    expect(storm.update(0.41)).toBe(false); expect(storm.cleared).toBe(true);
    expect(sceneCost(storm.group).calls).toBe(0); expect(storm.group.visible).toBe(true);
    expect(storm.update(1 / 30)).toBe(false); // nothing left to move
    storm.dispose();
  });
  it('keeps Pong clear while it blows away', () => {
    const storm = createSandstorm(); storm.cover(0, 6, -2, 2); storm.keepClear(3, 0, 0.9); storm.clearFrom(3, 0, 0.8);
    for (let t = 0; t < 0.7; t += 0.1) {
      storm.update(0.1);
      for (const mote of drawn(storm)) expect(Math.hypot(mote.x - 3, mote.z - Math.min(mote.y * PARALLAX, Math.max(0, mote.z)))).toBeGreaterThanOrEqual(0.9 + mote.reach - 1e-6);
    }
    storm.dispose();
  });
  it('a second clearFrom while blowing does not restart it; seconds <= 0 cuts at once', () => {
    const storm = createSandstorm(); storm.cover(0, 6, -2, 2);
    storm.clearFrom(3, 0, 0.8); storm.update(0.5); storm.clearFrom(3, 0, 0.8); storm.update(0.31);
    expect(storm.cleared).toBe(true);
    const cut = createSandstorm(); cut.clearFrom(3, 0, 0); expect(cut.cleared).toBe(true); expect(sceneCost(cut.group).calls).toBe(0);
    storm.dispose(); cut.dispose();
  });
  it('the caller\'s group.visible survives a clear and a reset', () => {
    const storm = createSandstorm(); storm.group.visible = false;
    storm.clearFrom(0, 0, 0.8); run(storm, 1); storm.reset();
    expect(storm.group.visible).toBe(false);
    storm.dispose();
  });
});

describe('reset and a new cover', () => {
  it('reset brings the full cover back at once, the dust where it started, and cleared false', () => {
    const storm = createSandstorm(); storm.cover(0, 6, -2, 2);
    const start = drawn(storm);
    run(storm, 0.5); storm.clearFrom(3, 0, 0.8); run(storm, 1);
    expect(storm.cleared).toBe(true);
    storm.reset();
    expect(storm.cleared).toBe(false); expect(drawn(storm)).toEqual(start);
    expect(veil(storm).material.opacity).toBeCloseTo(0.78); expect(sceneCost(storm.group).calls).toBe(3);
    storm.dispose();
  });
  it('a new cover after a clear covers again', () => {
    const storm = createSandstorm(); storm.clearFrom(0, 0, 0); expect(storm.cleared).toBe(true);
    storm.cover(-1, 5, -2, 2); expect(storm.cleared).toBe(false); expect(sceneCost(storm.group).calls).toBe(3);
    storm.dispose();
  });
});

describe('the dust drifts', () => {
  it('moves with the wind, wraps round the box, and a long frame does not jump it', () => {
    const storm = createSandstorm(); storm.cover(0, 6, -2, 2);
    const start = motes(puffs(storm));
    expect(storm.update(1 / 30)).toBe(true);
    expect(motes(puffs(storm))).not.toEqual(start);
    run(storm, 30);
    for (const mote of motes(puffs(storm))) { expect(mote.x).toBeGreaterThanOrEqual(0); expect(mote.x).toBeLessThanOrEqual(6); }
    const one = createSandstorm(), two = createSandstorm();
    one.update(5); two.update(0.1);
    expect(motes(puffs(one))).toEqual(motes(puffs(two)));
    for (const s of [storm, one, two]) s.dispose();
  });
});

describe('reduced motion: a still veil, and the reveal is a cut', () => {
  it('draws the veil and still puffs, no streaks, nothing moves, and clearFrom cuts', () => {
    const storm = createSandstorm({ reduced: true }); storm.cover(0, 6, -2, 2);
    expect(sceneCost(storm.group).calls).toBe(2); expect(streaks(storm).visible).toBe(false);
    expect(veil(storm).material.opacity).toBeGreaterThan(0.78); // a thicker still veil stands in for the moving dust
    const start = motes(puffs(storm));
    expect(storm.update(1)).toBe(false); expect(motes(puffs(storm))).toEqual(start);
    storm.keepClear(3, 0, 0.9);
    for (const mote of motes(puffs(storm)).filter(m => m.reach > 1e-6)) expect(Math.hypot(mote.x - 3, mote.z - Math.min(mote.y * PARALLAX, Math.max(0, mote.z)))).toBeGreaterThanOrEqual(0.9 + mote.reach - 1e-6);
    storm.clearFrom(3, 0, 0.8);
    expect(storm.cleared).toBe(true); expect(sceneCost(storm.group).calls).toBe(0);
    storm.reset(); expect(storm.cleared).toBe(false); expect(streaks(storm).visible).toBe(false); expect(sceneCost(storm.group).calls).toBe(2);
    storm.dispose();
  });
});

describe('clean-up', () => {
  it('dispose frees every geometry and material, leaves its parent, and later calls do nothing', () => {
    const storm = createSandstorm(), parent = new THREE.Group(); parent.add(storm.group);
    const freed = vi.fn();
    storm.group.traverse(node => {
      const m = node as THREE.Mesh; if (!m.isMesh) return;
      m.geometry.addEventListener('dispose', freed); (m.material as THREE.Material).addEventListener('dispose', freed);
    });
    storm.cover(0, 4, -1, 1); // a new sheet: the old one is freed at once
    expect(freed).toHaveBeenCalledTimes(1);
    veil(storm).geometry.addEventListener('dispose', freed);
    storm.dispose();
    expect(freed).toHaveBeenCalledTimes(1 + 6); expect(storm.group.parent).toBeNull();
    storm.dispose(); storm.cover(0, 1, 0, 1); storm.keepClear(0, 0, 1); storm.clearFrom(0, 0, 1); storm.reset();
    expect(storm.update(1)).toBe(false); expect(freed).toHaveBeenCalledTimes(7);
  });
});
