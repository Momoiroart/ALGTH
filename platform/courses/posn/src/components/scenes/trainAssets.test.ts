import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { afterAll, beforeAll, expect, it } from 'vitest';
import * as THREE from 'three';
import { GLTFLoader, type GLTF } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { mountTrainEnvironment } from './trainWorld.ts';
import type { Stage } from './stage3d.ts';
import { carX, TRAIN_ENVIRONMENT_DISTANCE } from './train3d.ts';

const live = new URL('./island-assets/', import.meta.url);
const art = new URL('../../../../../art/island-world-r12/', import.meta.url);
function read(name: string, root = live) {
  const shared = name === 'train-engine.glb' ? 'engine.glb' : name === 'train-cart.glb' ? 'cart.glb' : null;
  const bytes = readFileSync(shared && root === live ? new URL('../../../../../packages/lantern-art/assets/models/' + shared, import.meta.url) : new URL(name, root)), length = bytes.readUInt32LE(12);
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
async function geometryOnly(name: string) {
  const { doc, binary } = read(name);
  delete doc.images; delete doc.textures; delete doc.samplers; doc.materials = [];
  for (const mesh of doc.meshes) for (const primitive of mesh.primitives) delete primitive.material;
  doc.extensionsRequired = (doc.extensionsRequired ?? []).filter((extension: string) => !['KHR_texture_basisu', 'EXT_texture_webp'].includes(extension));
  const json = Buffer.from(JSON.stringify(doc)), padded = Buffer.alloc(Math.ceil(json.length / 4) * 4, 32); padded.set(json);
  const packed = Buffer.alloc(28 + padded.length + binary.length);
  packed.write('glTF'); packed.writeUInt32LE(2, 4); packed.writeUInt32LE(packed.length, 8);
  packed.writeUInt32LE(padded.length, 12); packed.write('JSON', 16); padded.copy(packed, 20);
  packed.writeUInt32LE(binary.length, 20 + padded.length); packed.write('BIN\0', 24 + padded.length); binary.copy(packed, 28 + padded.length);
  return new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(packed.buffer.slice(packed.byteOffset, packed.byteOffset + packed.byteLength), '');
}
let asset: GLTF, taoAsset: GLTF, cartAsset: GLTF;
beforeAll(async () => {
  const { bytes } = read('train-environment-r12.glb');
  asset = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength), '');
  [taoAsset, cartAsset] = await Promise.all([geometryOnly('tao.glb'), geometryOnly('train-cart.glb')]);
});
afterAll(() => {
  const geometries = new Set<THREE.BufferGeometry>(), materials = new Set<THREE.Material>();
  for (const model of [asset, taoAsset, cartAsset]) model?.scene.traverse(node => {
    if (!(node instanceof THREE.Mesh)) return;
    geometries.add(node.geometry); (Array.isArray(node.material) ? node.material : [node.material]).forEach(material => materials.add(material));
  });
  geometries.forEach(geometry => geometry.dispose()); materials.forEach(material => material.dispose());
});

it.each([[627, 190], [360, 168]])('frames the packed roof, Tao and four car labels at %ix%i without changing the inspection target', (width, height) => {
  const stageSource = readFileSync(new URL('./stage3d.ts', import.meta.url), 'utf8');
  expect(stageSource).toContain('new THREE.PerspectiveCamera(38, 1, 0.1, 240)');
  expect(stageSource).toContain('new THREE.Vector3(0, 2.9, 6.3)');
  // At rest the free look adds nothing (no turn, no tilt): the play view is this rig.
  expect(stageSource).toContain('let yaw = 0, pitch = 0, raised = 0;');
  expect(stageSource).toContain('camera.lookAt(look.x, look.y + 0.4 + Math.tan(pitch + raised) * turned.length() * dist, look.z)');
  const trainSource = readFileSync(new URL('./train3d.ts', import.meta.url), 'utf8');
  expect(trainSource).toContain('stage.focus(new THREE.Vector3(GATE_X + 0.4, 0.95, 0.2), true, environment ? TRAIN_ENVIRONMENT_DISTANCE : 0.72)');
  const camera = new THREE.PerspectiveCamera(38, width / height, .1, 240), distance = TRAIN_ENVIRONMENT_DISTANCE;
  camera.position.set(.4, .95 + 2.9 * distance, .2 + 6.3 * distance); camera.lookAt(.4, 1.35, .2); camera.updateMatrixWorld(true);
  const project = (world: THREE.Vector3) => { const p = world.clone().project(camera); return { x: (p.x + 1) * width / 2, y: (1 - p.y) * height / 2 }; };
  asset.scene.updateMatrixWorld(true);
  const roof: number[] = [];
  asset.scene.getObjectByName('train-environment')!.traverse(node => {
    if (!(node instanceof THREE.Mesh)) return;
    const positions = node.geometry.getAttribute('position');
    for (let i = 0; i < positions.count; i++) {
      const world = new THREE.Vector3().fromBufferAttribute(positions, i).applyMatrix4(node.matrixWorld);
      const p = project(world);
      if (world.y > 2.2 && p.x >= 0 && p.x <= width) roof.push(p.y);
    }
  });
  expect(roof.length).toBeGreaterThan(100);
  expect(Math.min(...roof), 'actual visible roof silhouette clears the canvas top').toBeGreaterThanOrEqual(4);
  const tao = taoAsset.scene.clone(true); tao.position.set(1.6, 0, -.95); tao.rotation.y = -.55; tao.updateMatrixWorld(true);
  const bounds = new THREE.Box3().setFromObject(tao), points: { x: number; y: number }[] = [];
  for (const x of [bounds.min.x, bounds.max.x]) for (const y of [bounds.min.y, bounds.max.y]) for (const z of [bounds.min.z, bounds.max.z]) points.push(project(new THREE.Vector3(x, y, z)));
  const top = Math.min(...points.map(p => p.y)), bottom = Math.max(...points.map(p => p.y));
  expect(top).toBeGreaterThan(8); expect(bottom).toBeLessThan(height - 8);
  expect(bottom - top, 'Tao remains a readable guide').toBeGreaterThanOrEqual(32);
  const size = new THREE.Box3().setFromObject(cartAsset.scene).getSize(new THREE.Vector3());
  const carHeight = size.y * 1.2 / Math.max(size.x, size.z);
  const labels = Array.from({ length: 4 }, (_, k) => project(new THREE.Vector3(carX(k), carHeight * .3, .46)));
  for (let k = 0; k < labels.length; k++) {
    const label = labels[k]!;
    expect(label.x).toBeGreaterThanOrEqual(24); expect(label.x).toBeLessThanOrEqual(width - 24);
    // Labels translate upward from their low carriage anchor; retain the complete44px target.
    expect(label.y - 44).toBeGreaterThan(0); expect(label.y).toBeLessThan(height - 4);
    if (k) expect(label.x - labels[k - 1]!.x).toBeGreaterThanOrEqual(44);
  }
});

it('closes both station roof gables with solid authored panels', () => {
  const decoration = asset.scene.getObjectByName('train-decoration')!;
  decoration.updateMatrixWorld(true);
  decoration.traverse(node => { if (node instanceof THREE.Mesh) {
    const materials = Array.isArray(node.material) ? node.material : [node.material];
    for (const material of materials) material.side = THREE.DoubleSide;
  }});
  for (const height of [2.5, 2.7, 2.9]) for (const x of [2, 2.4, 2.9, 3.4, 3.8]) {
    for (const [start, direction, near, far] of [[-1, -1, -3.1, -2.7], [-6, 1, -4.95, -4.6]]) {
      const hits = new THREE.Raycaster(new THREE.Vector3(x, height, start), new THREE.Vector3(0, 0, direction)).intersectObject(decoration, true);
      expect(hits.some(hit => hit.point.z >= near && hit.point.z <= far), `gable closure at ${x}/${height}/${start}`).toBe(true);
    }
  }
});

it('ships the qualified native pin and accounts for each downloaded model and atlas once', () => {
  const environment = read('train-environment-r12.glb');
  expect(sha(environment.bytes)).toBe('c45aa7fa8e15ac7d3e33618b4207b2760364fa7d7e2abaa73f946dd41cac99a8');
  expect(sha(environment.bytes)).toBe(sha(read('posn-train-packed.glb', art).bytes));
  expect(environment.bytes.length).toBe(209568);
  expect(environment.doc.images ?? []).toEqual([]);
  const models = ['tao.glb', 'train-engine.glb', 'train-cart.glb'].map(name => read(name));
  // Four instanced carts share one download/atlas; authored scenery bypasses both legacy station URLs.
  const transfer = models.reduce((sum, model) => sum + model.bytes.length, environment.bytes.length);
  expect(transfer).toBe(1096196); // GLBs only; not a whole-route JS/decoder/network claim.
  expect(transfer).toBeLessThan(2.5 * 1024 * 1024);
  // Four128x96 learner text maps plus a conservative256KiB for soft/blob/ramp textures.
  const textures = models.reduce((sum, model) => sum + textureBytes(model), 4 * 128 * 96 * 4 * 4 / 3 + 256 * 1024);
  expect(textures).toBe(16.5 * 1024 * 1024);
  expect(textures).toBeLessThan(24 * 1024 * 1024);
});

it('mounts the actual packed templates and keeps the complete four-car cast within Low', () => {
  const scene = new THREE.Scene(), environment = mountTrainEnvironment({ scene, tier: 'low' } as Stage, asset);
  const fixed = cost(environment.root);
  expect(fixed).toEqual({ triangles: 12894, calls: 3 });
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
  expect(total).toBe(50437); expect(total).toBeLessThanOrEqual(60000);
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
