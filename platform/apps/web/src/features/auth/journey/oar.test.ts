import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { describe, expect, it } from 'vitest';
import { splitOar } from './stationLife';

/** A boat baked into one mesh, like runtime/boat.glb: a hull, a lantern pole inside it, and an oar out over the right side. */
function bakedBoat(withOar = true) {
  const hull = new THREE.BoxGeometry(1.2, .5, 2.4).translate(0, .25, 0);
  const pole = new THREE.BoxGeometry(.06, 1.2, .06).translate(0, 1, -1);
  const oar = new THREE.BoxGeometry(1.4, .05, .08).translate(.9, .5, .2);
  const merged = mergeGeometries(withOar ? [hull, pole, oar] : [hull, pole])!;
  const root = new THREE.Group(); root.add(new THREE.Mesh(merged, new THREE.MeshStandardMaterial())); return { root, merged };
}

describe('the boat\'s oar (the Owner 13 Oct: "the pole for the boat is not animated")', () => {
  it('splits the oar out of the baked mesh onto a hinge at the gunwale, sharing the vertex buffers', () => {
    const { root, merged } = bakedBoat(); const owned: THREE.BufferGeometry[] = [];
    const found = splitOar(root, g => { owned.push(g); return g; })!;
    expect(found).not.toBeNull();
    const hullMesh = root.children[0] as THREE.Mesh;
    expect(hullMesh.geometry.attributes.position).toBe(merged.attributes.position);
    expect(found.oar.geometry.index!.count + hullMesh.geometry.index!.count).toBe(merged.index!.count);
    expect(found.oar.geometry.index!.count).toBe(36);
    expect(found.oar.parent!.position.x).toBeCloseTo(.6);
    expect(owned).toHaveLength(2);
  });

  it('rows while under way and comes back level at a stop', () => {
    const found = splitOar(bakedBoat().root, g => g)!; const hinge = found.oar.parent!;
    for (let t = 0; t < 40; t++) found.row(t * .05, true, .05);
    expect(Math.abs(hinge.rotation.y)).toBeGreaterThan(.05);
    for (let t = 0; t < 120; t++) found.row(2 + t * .05, false, .05);
    expect(Math.abs(hinge.rotation.y)).toBeLessThan(.01); expect(Math.abs(hinge.rotation.z)).toBeLessThan(.01);
  });

  it('leaves a boat without an oar as it was', () => {
    const { root, merged } = bakedBoat(false);
    expect(splitOar(root, g => g)).toBeNull();
    expect((root.children[0] as THREE.Mesh).geometry).toBe(merged);
  });
});
