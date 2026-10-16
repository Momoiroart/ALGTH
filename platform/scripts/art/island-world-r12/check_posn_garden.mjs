// Read-only actual packed geometry contract: no browser, accounts or application APIs.
import { readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import * as THREE from '../../../apps/web/node_modules/three/build/three.module.js';
import { GLTFLoader } from '../../../apps/web/node_modules/three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from '../../../apps/web/node_modules/three/examples/jsm/libs/meshopt_decoder.module.js';

const folder = new URL('../../../art/island-world-r12/', import.meta.url);
const sourceName = process.argv[2] ?? 'posn-garden-packed.glb';
const source = readFileSync(new URL(sourceName, folder));
const length = source.readUInt32LE(12), doc = JSON.parse(source.subarray(20, 20 + length));
const binary = source.subarray(28 + length);
// Geometry loading cannot invoke image APIs; retain named material emissive values.
for (const material of doc.materials ?? []) {
  for (const key of Object.keys(material)) if (key.endsWith('Texture')) delete material[key];
  const pbr = material.pbrMetallicRoughness;
  if (pbr) for (const key of Object.keys(pbr)) if (key.endsWith('Texture')) delete pbr[key];
}
delete doc.images; delete doc.textures;
const json = Buffer.from(JSON.stringify(doc)), padded = Buffer.alloc(Math.ceil(json.length / 4) * 4, 32);
padded.set(json);
const header = Buffer.alloc(20), binHeader = Buffer.alloc(8);
header.writeUInt32LE(0x46546c67); header.writeUInt32LE(2, 4); header.writeUInt32LE(28 + padded.length + binary.length, 8);
header.writeUInt32LE(padded.length, 12); header.writeUInt32LE(0x4e4f534a, 16);
binHeader.writeUInt32LE(binary.length); binHeader.writeUInt32LE(0x004e4942, 4);
const glb = Buffer.concat([header, padded, binHeader, binary]);
const loader = new GLTFLoader(); loader.setMeshoptDecoder(MeshoptDecoder);
const asset = await loader.parseAsync(glb.buffer.slice(glb.byteOffset, glb.byteOffset + glb.byteLength), '');
asset.scene.updateMatrixWorld(true);
const ground = asset.scene.getObjectByName('garden-ground');
if (!ground) throw new Error('Missing required ground');
const bounds = new THREE.Box3().setFromObject(ground);
if (bounds.min.x > -4.7 || bounds.max.x < 4.7 || bounds.min.z > -27.2 || bounds.max.z < 5.1) throw new Error('Ground does not cover activity rectangle');
const ray = new THREE.Raycaster();
let samples = 0, heightError = 0;
for (const x of [-4.7, -2.3, 0, 2.3, 4.7]) for (let row = 0; row <= 32; row++) {
  const z = 5.1 - 32.3 * row / 32;
  ray.set(new THREE.Vector3(x, 3, z), new THREE.Vector3(0, -1, 0));
  const hit = ray.intersectObject(ground, true)[0];
  if (!hit || Math.abs(hit.point.y) > .045) throw new Error(`Activity surface defect at ${x},${z}: ${hit?.point.y}`);
  heightError = Math.max(heightError, Math.abs(hit.point.y)); samples++;
}
const lanterns = Array.from({ length: 8 }, (_, i) => {
  const name = `garden-lantern-${String(i).padStart(2,'0')}`;
  const node = asset.scene.getObjectByName(name);
  if (!node) throw new Error(`Missing ${name}`);
  const position = node.getWorldPosition(new THREE.Vector3()).toArray();
  let emissive = false;
  node.traverse(child => {
    if (child.isMesh) for (const material of Array.isArray(child.material) ? child.material : [child.material])
      if (material.emissive?.getHex() > 0) emissive = true;
  });
  if (!emissive || !position.every(Number.isFinite)) throw new Error(`Invalid glow ${name}`);
  return { name, position, emissive };
});
if (!lanterns.every((x, i) => !i || x.position[2] < lanterns[i-1].position[2])) throw new Error('Lantern order is not near-to-far');
const result = {
  sha256: createHash('sha256').update(source).digest('hex'),
  groundBounds: { min: bounds.min.toArray(), max: bounds.max.toArray() },
  surfaceSamples: samples, maximumAbsoluteSurfaceError: heightError, lanterns,
  limits: 'Geometry-only local asset contract; no browser render, lesson logic, auth or database claims.',
};
writeFileSync(new URL(sourceName.replace('-packed.glb','-contract.json'), folder), JSON.stringify(result, null, 2) + '\n');
console.log(JSON.stringify(result, null, 2));
