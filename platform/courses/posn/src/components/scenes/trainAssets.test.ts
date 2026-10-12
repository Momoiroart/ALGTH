import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { afterAll, beforeAll, expect, it } from 'vitest';
import * as THREE from 'three';
import { GLTFLoader, type GLTF } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { mountTrainEnvironment } from './trainWorld.ts';
import type { Stage } from './stage3d.ts';

const live = new URL('./island-assets/', import.meta.url);
const art = new URL('../../../../../art/island-world-r12/', import.meta.url);
function read(name: string, root = live) {
  const bytes = readFileSync(new URL(name, root)), length = bytes.readUInt32LE(12);
  return { bytes, doc: JSON.parse(bytes.subarray(20, 20 + length).toString()), binary: bytes.subarray(28 + length) };
}
const sha = (bytes: Buffer) => createHash('sha256').update(bytes).digest('hex');
function cost(root: THREE.Object3D) {
  let triangles = 0, calls = 0;
  root.traverse(node => {
    if (!(node instanceof THREE.Mesh)) return;
    triangles += (node.geometry.index?.count ?? node.geometry.getAttribute('position').count) / 3;
    calls += Array.isArray(node.material) ? Math.max(1, node.geometry.groups.length) : 1;
  });
  return { triangles, calls };
}
function modelCost(doc: ReturnType<typeof read>['doc']) {
  let triangles = 0, calls = 0;
  const walk = (index: number) => {
    const node = doc.nodes[index];
    if (node.mesh !== undefined) for (const primitive of doc.meshes[node.mesh].primitives) {
      triangles += doc.accessors[primitive.indices ?? primitive.attributes.POSITION].count / 3; calls++;
    }
    for (const child of node.children ?? []) walk(child);
  };
  doc.scenes[doc.scene ?? 0].nodes.forEach(walk); return { triangles, calls };
}
function textureBytes(asset: ReturnType<typeof read>) {
  return (asset.doc.images ?? []).reduce((sum: number, image: { bufferView: number; mimeType: string }) => {
    // Count full RGBA fallback with mip levels, including the train parts' WebP atlases.
    const view = asset.doc.bufferViews[image.bufferView], offset = view.byteOffset ?? 0;
    const bytes = asset.binary.subarray(offset, offset + view.byteLength);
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
let asset: GLTF;
beforeAll(async () => {
  const { bytes } = read('train-environment-r12.glb');
  asset = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength), '');
});
afterAll(() => {
  const geometries = new Set<THREE.BufferGeometry>(), materials = new Set<THREE.Material>();
  asset?.scene.traverse(node => {
    if (!(node instanceof THREE.Mesh)) return;
    geometries.add(node.geometry); (Array.isArray(node.material) ? node.material : [node.material]).forEach(material => materials.add(material));
  });
  geometries.forEach(geometry => geometry.dispose()); materials.forEach(material => material.dispose());
});

it('ships the qualified native pin and accounts for each downloaded model and atlas once', () => {
  const environment = read('train-environment-r12.glb');
  expect(sha(environment.bytes)).toBe('575d7d37028f70ed9e80f25e526a1a997037a833bd96620a642360feb3e15366');
  expect(sha(environment.bytes)).toBe(sha(read('posn-train-packed.glb', art).bytes));
  expect(environment.bytes.length).toBe(209484);
  expect(environment.doc.images ?? []).toEqual([]);
  const models = ['tao.glb', 'train-engine.glb', 'train-cart.glb'].map(name => read(name));
  // Four instanced carts share one download/atlas; authored scenery bypasses both legacy station URLs.
  const transfer = models.reduce((sum, model) => sum + model.bytes.length, environment.bytes.length);
  expect(transfer).toBe(1270848); // GLBs only; not a whole-route JS/decoder/network claim.
  expect(transfer).toBeLessThan(2.5 * 1024 * 1024);
  // Four128x96 learner text maps plus a conservative256KiB for soft/blob/ramp textures.
  const textures = models.reduce((sum, model) => sum + textureBytes(model), 4 * 128 * 96 * 4 * 4 / 3 + 256 * 1024);
  expect(textures).toBe(16.5 * 1024 * 1024);
  expect(textures).toBeLessThan(24 * 1024 * 1024);
});

it('mounts the actual packed templates and keeps the complete four-car cast within Low', () => {
  const scene = new THREE.Scene(), environment = mountTrainEnvironment({ scene, tier: 'low' } as Stage, asset);
  const fixed = cost(environment.root);
  expect(fixed).toEqual({ triangles: 12872, calls: 3 });
  expect(environment.root.getObjectByName('train-cargo')).toBeUndefined();
  expect(environment.root.getObjectByName('train-detector-lamp')).toBeUndefined();
  const crate = environment.crateGeometry, lamp = environment.lampGeometry;
  expect(crate.getAttribute('uv')).toBeDefined();
  expect(crate.index!.count / 3).toBe(44); expect(lamp.index!.count / 3).toBe(44);
  crate.computeBoundingBox(); lamp.computeBoundingBox();
  expect(crate.boundingBox!.getCenter(new THREE.Vector3()).length()).toBeLessThan(.02);
  expect(lamp.boundingBox!.getCenter(new THREE.Vector3()).length()).toBeLessThan(.02);
  const tao = modelCost(read('tao.glb').doc), engine = modelCost(read('train-engine.glb').doc), cart = modelCost(read('train-cart.glb').doc);
  const total = fixed.triangles + tao.triangles + engine.triangles + 4 * cart.triangles + 4 * 44 + 44 + 1000;
  expect(total).toBe(58187); expect(total).toBeLessThanOrEqual(60000);
  // Count four carts separately as a conservative upper bound; runtime instances their parts in one draw each.
  const calls = fixed.calls + tao.calls + engine.calls + 4 * cart.calls + 4 + 1 + 10;
  expect(calls).toBe(24); expect(calls).toBeLessThanOrEqual(60);
  environment.dispose(); expect(scene.children).toEqual([]);
});

it('keeps Tao grounded throughout his standing disc without canopy, paving or props intersecting him', () => {
  const scene = new THREE.Scene(), environment = mountTrainEnvironment({ scene, tier: 'low' } as Stage, asset);
  environment.root.updateMatrixWorld(true);
  // Match train3d: gate centre + half frame width + .55; retain the authored ground and actor coordinates.
  const taoX = (environment.frame.max.x - environment.frame.min.x) / 2 + .55;
  const ray = new THREE.Raycaster();
  for (let dx = -3; dx <= 3; dx++) for (let dz = -3; dz <= 3; dz++) {
    const x = taoX + dx * .15, z = -.95 + dz * .15;
    ray.set(new THREE.Vector3(x, 5, z), new THREE.Vector3(0, -1, 0));
    const hit = ray.intersectObject(environment.root, true)[0];
    expect(hit, `Tao contact ${x},${z}`).toBeDefined();
    expect(hit!.point.y).toBeGreaterThanOrEqual(-.03);
    expect(hit!.point.y).toBeLessThanOrEqual(.08);
  }
  environment.dispose();
});
