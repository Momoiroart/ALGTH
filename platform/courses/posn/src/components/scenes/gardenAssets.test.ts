import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { expect, it } from 'vitest';
import * as THREE from 'three';
import { MAX_GARDEN_PUFFS } from './garden3d.ts';

const art = new URL('../../../../../art/island-world-r12/', import.meta.url);
const live = new URL('./garden-assets/', import.meta.url);
function read(name: string, root = live) {
  const bytes = readFileSync(new URL(name, root)), length = bytes.readUInt32LE(12);
  return { bytes, doc: JSON.parse(bytes.subarray(20, 20 + length).toString()), binary: bytes.subarray(28 + length) };
}
const hash = (bytes: Buffer) => createHash('sha256').update(bytes).digest('hex');
function count(doc: ReturnType<typeof read>['doc'], roots: number[], low = false): { triangles: number; calls: number } {
  let triangles = 0, calls = 0;
  const walk = (index: number) => {
    const node = doc.nodes[index]; if (low && node.name === 'garden-rich') return;
    if (node.mesh !== undefined) for (const primitive of doc.meshes[node.mesh].primitives) {
      triangles += doc.accessors[primitive.indices ?? primitive.attributes.POSITION].count / 3; calls++;
    }
    for (const child of node.children ?? []) walk(child);
  };
  roots.forEach(walk); return { triangles, calls };
}
function textureBytes(asset: ReturnType<typeof read>) {
  return (asset.doc.images ?? []).reduce((sum: number, image: { bufferView: number; mimeType: string }) => {
    const view = asset.doc.bufferViews[image.bufferView], bytes = asset.binary.subarray(view.byteOffset ?? 0, (view.byteOffset ?? 0) + view.byteLength);
    let width: number, height: number;
    if (image.mimeType === 'image/ktx2') { width = bytes.readUInt32LE(20); height = bytes.readUInt32LE(24); }
    else {
      expect(image.mimeType).toBe('image/webp'); const tag = bytes.toString('ascii', 12, 16);
      if (tag === 'VP8X') { width = 1 + bytes.readUIntLE(24, 3); height = 1 + bytes.readUIntLE(27, 3); }
      else if (tag === 'VP8L') { const bits = bytes.readUInt32LE(21); width = 1 + (bits & 0x3fff); height = 1 + ((bits >>> 14) & 0x3fff); }
      else { expect(tag).toBe('VP8 '); width = bytes.readUInt16LE(26) & 0x3fff; height = bytes.readUInt16LE(28) & 0x3fff; }
    }
    return sum + width * height * 4 * 4 / 3;
  }, 0);
}

it('uses exact authored delivery bytes in the live lesson without hidden extra texture memory', () => {
  for (const [runtime, source] of [['environment-r12.glb', 'posn-garden-seams-packed.glb'], ['activity-r12.glb', 'garden-activity-packed.glb']]) {
    expect(hash(read(runtime).bytes)).toBe(hash(read(source, art).bytes));
  }
  const assets = ['environment-r12.glb', 'activity-r12.glb', 'tumtum.glb', 'mok.glb'].map(name => read(name));
  expect(assets.reduce((sum, asset) => sum + textureBytes(asset), 256 * 1024)).toBeLessThan(24 * 1024 * 1024);
  expect(assets[1]!.doc.images ?? []).toEqual([]);
});

it('keeps a fully populated 16-slot authored section and finale inside existing geometry/draw limits', () => {
  const environment = read('environment-r12.glb').doc, kit = read('activity-r12.glb').doc;
  const actors = ['tumtum.glb', 'mok.glb'].map(name => { const doc = read(name).doc; return count(doc, doc.scenes[doc.scene ?? 0].nodes); });
  const triangles: Record<string, number> = {};
  for (const name of ['plot', 'seed', 'sprout', 'look-stake', 'bed-stake', 'bed', 'link', 'step', 'lantern']) {
    const nodes = kit.nodes.map((node: { name?: string }, index: number) => node.name === `activity-${name}` ? index : -1).filter((index: number) => index >= 0);
    expect(nodes, name).toHaveLength(1); const stats = count(kit, nodes);
    expect(stats.calls, name).toBe(1); triangles[name] = stats.triangles;
  }
  // Each nonempty plot is either a sprout or a look sign, never both. G groups have G stakes and16−G links.
  // Retain all17 focus/finale lamps even while editing or replay temporarily changes a grown plot's state.
  let activityTriangles = 0;
  for (let sprouts = 0; sprouts <= 16; sprouts++) for (let groups = 1; groups <= 16; groups++) {
    const instances: Record<string, number> = { plot: 16, seed: 16, sprout: sprouts, 'look-stake': 16 - sprouts, 'bed-stake': groups, bed: 16, link: 16 - groups, step: 30, lantern: 17 };
    activityTriangles = Math.max(activityTriangles, Object.entries(instances).reduce((sum, [name, copies]) => sum + triangles[name]! * copies, 0));
  }
  for (const low of [true, false]) {
    const env = count(environment, environment.scenes[environment.scene ?? 0].nodes, low);
    const cast = actors.reduce((sum, actor) => sum + actor.triangles, 0) * (low ? 1 : 2);
    // Unchanged3000 reserve covers blink/blush, contact discs, fog, halo and two bounded six-particle puffs.
    expect(env.triangles + cast + activityTriangles + 3000).toBeLessThanOrEqual(low ? 60000 : 120000);
    expect(env.calls + actors.reduce((sum, actor) => sum + actor.calls, 0) * (low ? 1 : 2) + 10 + (low ? 16 : 19)).toBeLessThanOrEqual(low ? 60 : 90);
  }
});

it('keeps actual face and bounded transient geometry below the unchanged3000-triangle FX reserve', () => {
  const cheek = new THREE.SphereGeometry(.04, 12, 8), lid = new THREE.SphereGeometry(.05, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), puff = new THREE.SphereGeometry(.12, 8, 6);
  const triangles = (geometry: THREE.BufferGeometry) => geometry.index!.count / 3;
  // Two cheeks, two lids, both six-particle puffs, two plane shadows, seven fog sprites and one halo.
  const total = 2 * triangles(cheek) + 2 * triangles(lid) + MAX_GARDEN_PUFFS * 6 * triangles(puff) + 4 + 14 + 2;
  expect(total).toBe(1676); expect(total).toBeLessThan(3000);
  [cheek, lid, puff].forEach(geometry => geometry.dispose());
});
