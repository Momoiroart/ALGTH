import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { afterAll, beforeAll, expect, it } from 'vitest';
import * as THREE from 'three';
import { GLTFLoader, type GLTF } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { mountMeadowEnvironment } from './meadowWorld.ts';
import { ringSpot } from './meadow3d.ts';
import type { Stage } from './stage3d.ts';

const live = new URL('./island-assets/', import.meta.url);
const art = new URL('../../../../../art/island-world-r12/', import.meta.url);
function read(name: string, root = live) {
  const bytes = readFileSync(new URL(name, root)), length = bytes.readUInt32LE(12);
  return { bytes, doc: JSON.parse(bytes.subarray(20, 20 + length).toString()), binary: bytes.subarray(28 + length) };
}
const hash = (bytes: Buffer) => createHash('sha256').update(bytes).digest('hex');
function cost(doc: ReturnType<typeof read>['doc'], low: boolean) {
  let triangles = 0, calls = 0;
  const walk = (index: number) => {
    const node = doc.nodes[index]; if (low && node.name === 'meadow-rich') return;
    if (node.mesh !== undefined) for (const primitive of doc.meshes[node.mesh].primitives) {
      triangles += doc.accessors[primitive.indices ?? primitive.attributes.POSITION].count / 3; calls++;
    }
    for (const child of node.children ?? []) walk(child);
  };
  doc.scenes[doc.scene ?? 0].nodes.forEach(walk); return { triangles, calls };
}
function textureBytes(asset: ReturnType<typeof read>) {
  return (asset.doc.images ?? []).reduce((sum: number, image: { bufferView: number; mimeType: string }) => {
    const view = asset.doc.bufferViews[image.bufferView];
    const bytes = asset.binary.subarray(view.byteOffset ?? 0, (view.byteOffset ?? 0) + view.byteLength);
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
  const { bytes } = read('environment-r12.glb');
  asset = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength), '');
});
afterAll(() => {
  const geometries = new Set<THREE.BufferGeometry>(), materials = new Set<THREE.Material>();
  asset?.scene.traverse(node => {
    const mesh = node as THREE.Mesh; if (!mesh.isMesh) return;
    geometries.add(mesh.geometry); (Array.isArray(mesh.material) ? mesh.material : [mesh.material]).forEach(material => materials.add(material));
  });
  geometries.forEach(geometry => geometry.dispose()); materials.forEach(material => material.dispose());
});

it('ships the exact qualified packed lesson environment with no extra texture atlas', () => {
  const environment = read('environment-r12.glb');
  expect(hash(environment.bytes)).toBe(hash(read('posn-meadow-packed.glb', art).bytes));
  expect(environment.doc.images ?? []).toEqual([]);
  // Cast clones share the cached atlases; reserve covers blob, halo and toon ramp textures.
  expect(['wun.glb', 'young.glb'].reduce((sum, name) => sum + textureBytes(read(name)), 256 * 1024)).toBeLessThan(24 * 1024 * 1024);
});

it('keeps four slimes, Wun, authored delivery tag and FX within the unchanged tier ceilings', () => {
  for (const low of [true, false]) {
    const environment = cost(read('environment-r12.glb').doc, low);
    const wun = cost(read('wun.glb').doc, low), slime = cost(read('young.glb').doc, low);
    // 3000 triangles/10 calls conservatively reserve all five contact discs, four halos and transient effects.
    expect(environment.triangles + wun.triangles + 4 * slime.triangles + 3000).toBeLessThanOrEqual(low ? 60000 : 120000);
    expect(environment.calls + wun.calls + 4 * slime.calls + 10).toBeLessThanOrEqual(low ? 60 : 90);
  }
});

it('mounts the actual packed hierarchy and leaves every actor contact disc clear in rest and verdict lanes', () => {
  const scene = new THREE.Scene();
  const environment = mountMeadowEnvironment({ scene, tier: 'low' } as Stage, asset);
  expect(environment.tag.visible).toBe(false);
  expect(environment.root.getObjectByName('meadow-message-tag')).toBeUndefined();
  environment.root.updateMatrixWorld(true);
  const ray = new THREE.Raycaster();
  const check = (x: number, z: number, radius: number) => {
    for (let sample = -1; sample < 16; sample++) {
      const angle = sample * Math.PI / 8, r = sample < 0 ? 0 : radius;
      ray.set(new THREE.Vector3(x + Math.cos(angle) * r, 5, z + Math.sin(angle) * r), new THREE.Vector3(0, -1, 0));
      const hit = ray.intersectObject(environment.root, true)[0];
      expect(hit, `contact ${x},${z}, sample ${sample}`).toBeDefined();
      expect(Math.abs(hit!.point.y)).toBeLessThan(.015);
    }
  };
  check(0, -1.6, .5);
  for (let count = 1; count <= 4; count++) for (let k = 0; k < count; k++) for (const inside of [false, true]) {
    const at = ringSpot(k, count, inside); check(at.x, at.z, .32);
  }
  environment.dispose(); expect(scene.children).toEqual([]);
});
