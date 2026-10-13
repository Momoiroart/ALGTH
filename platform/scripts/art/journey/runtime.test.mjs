import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { AnimationMixer, Box3, Vector3 } from '../../../apps/web/node_modules/three/build/three.module.js';
import { GLTFLoader } from '../../../apps/web/node_modules/three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from '../../../apps/web/node_modules/three/examples/jsm/libs/meshopt_decoder.module.js';
import { expect, it } from 'vitest';

const directory = fileURLToPath(new URL('../../../apps/web/src/features/auth/journey/assets/', import.meta.url));
const report = JSON.parse(readFileSync(directory + 'runtime/manifest.json', 'utf8'));
const hash = bytes => createHash('sha256').update(bytes).digest('hex');
function glb(path) {
  const bytes = readFileSync(directory + path), n = bytes.readUInt32LE(12);
  expect(bytes.readUInt32LE(8)).toBe(bytes.length);
  return { bytes, doc: JSON.parse(bytes.toString('utf8', 20, 20+n)), bin: bytes.subarray(28+n) };
}
function geometryOnly({ doc, bin }) {
  doc = structuredClone(doc); delete doc.images; delete doc.textures; delete doc.samplers; doc.materials = [];
  for (const mesh of doc.meshes) for (const p of mesh.primitives) delete p.material;
  doc.extensionsRequired = doc.extensionsRequired?.filter(e => e !== 'KHR_texture_basisu' && e !== 'EXT_texture_webp');
  const json = Buffer.from(JSON.stringify(doc)), padded = Buffer.alloc(Math.ceil(json.length/4)*4, 32); padded.set(json);
  const bytes = Buffer.alloc(28+padded.length+bin.length); bytes.write('glTF'); bytes.writeUInt32LE(2,4); bytes.writeUInt32LE(bytes.length,8);
  bytes.writeUInt32LE(padded.length,12); bytes.write('JSON',16); padded.copy(bytes,20);
  bytes.writeUInt32LE(bin.length,20+padded.length); bytes.write('BIN\0',24+padded.length); bin.copy(bytes,28+padded.length);
  return bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.length);
}
function visibleBounds(root, retireGate = false) {
  root.updateMatrixWorld(true);
  const bounds = new Box3(), vertex = new Vector3();
  root.traverse(mesh => {
    if (!mesh.isMesh) return;
    const geometry = mesh.geometry, index = geometry.index, count = index?.count ?? geometry.attributes.position.count;
    for (let offset = 0; offset < count; offset += 3) {
      const triangle = [0, 1, 2].map(k => mesh.getVertexPosition(index ? index.getX(offset+k) : offset+k, new Vector3()));
      // The approved static ring alone is replaced by the turning runtime ring.
      if (retireGate && mesh.name === 'garden-gold' && triangle.every(p => Math.abs(p.y) < .081 && Math.abs(Math.hypot(p.x, p.z)-1.25) < .081)) continue;
      triangle.forEach(p => bounds.expandByPoint(vertex.copy(p).applyMatrix4(mesh.matrixWorld)));
    }
  });
  return bounds;
}

it('pins runtime derivatives to approved sources and one KTX2 atlas, within transfer and decoded texture budgets', () => {
  let bytes = 0, textureBytes = 0;
  for (const row of report.assets) {
    const packed = glb('runtime/' + row.file);
    expect(hash(packed.bytes)).toBe(row.sha256); expect(hash(readFileSync(directory + row.source))).toBe(row.sourceSha256);
    expect(packed.doc.extensionsRequired).toContain('EXT_meshopt_compression'); expect(packed.doc.extensionsRequired).toContain('KHR_texture_basisu');
    expect(packed.doc.images).toHaveLength(1);
    const image = packed.doc.images[0], view = packed.doc.bufferViews[image.bufferView], data = packed.bin.subarray(view.byteOffset, view.byteOffset+view.byteLength);
    expect(image.mimeType).toBe('image/ktx2'); expect(data.subarray(0,12).toString('hex')).toBe('ab4b5458203230bb0d0a1a0a');
    const w = data.readUInt32LE(20), h = data.readUInt32LE(24);
    expect(w).toBeLessThanOrEqual(1024); expect(h).toBeLessThanOrEqual(1024); textureBytes += w*h*4*4/3;
    bytes += packed.bytes.length;
  }
  // Conservative: raw model bytes, full Basis binaries and 800KiB JS reserve.
  expect(bytes + readFileSync(directory+'runtime/mok.png').length + 527333 + 57529 + 800*1024).toBeLessThan(3.5*1024*1024);
  expect(textureBytes).toBeLessThan(24*1024*1024);
  const png = readFileSync(directory+'runtime/mok.png');
  expect(hash(png)).toBe(report.mok.pngSha256); expect([png.readUInt32BE(16), png.readUInt32BE(20)]).toEqual([512, 512]);
  expect(hash(readFileSync(directory+'runtime/mok.svg', 'utf8').replaceAll('\r\n', '\n'))).toBe(report.mok.svgSha256);
  expect(hash(readFileSync(new URL('../../../packages/lantern-art/src/index.tsx', import.meta.url), 'utf8').replaceAll('\r\n', '\n'))).toBe(report.mok.sourceSha256);
});

it.each(report.assets)('$file decodes real geometry, preserves bounds and animates finite skins without a GPU', async row => {
  await MeshoptDecoder.ready;
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  const runtime = await loader.parseAsync(geometryOnly(glb('runtime/'+row.file)), '');
  const source = await loader.parseAsync(geometryOnly(glb(row.source)), '');
  // Compare referenced vertices: transformed local AABBs grow when meshes merge.
  const a = visibleBounds(runtime.scene), b = visibleBounds(source.scene, row.file === 'garden.glb');
  expect(a.min.distanceTo(b.min)).toBeLessThan(.01); expect(a.max.distanceTo(b.max)).toBeLessThan(.01);
  expect(runtime.animations.map(c => c.name).sort()).toEqual(source.animations.map(c => c.name).sort());
  const mixer = new AnimationMixer(runtime.scene);
  for (const clip of runtime.animations) {
    mixer.stopAllAction(); mixer.clipAction(clip).play();
    for (const time of [0, .1, .4, clip.duration-.001]) {
      mixer.setTime(time); runtime.scene.updateMatrixWorld(true);
      runtime.scene.traverse(node => {
        expect(node.matrixWorld.elements.every(Number.isFinite)).toBe(true);
        if (node.isSkinnedMesh) { node.skeleton.update(); expect(Array.from(node.skeleton.boneMatrices).every(Number.isFinite)).toBe(true); }
      });
    }
  }
  if (row.file === 'wun.glb') {
    mixer.stopAllAction(); mixer.clipAction(runtime.animations.find(c => c.name === 'hop')).play();
    const body = runtime.scene.getObjectByName('body');
    mixer.setTime(0); runtime.scene.updateMatrixWorld(true); const start = body.getWorldPosition(new Vector3());
    mixer.setTime(.4); runtime.scene.updateMatrixWorld(true); expect(body.getWorldPosition(new Vector3()).y-start.y).toBeGreaterThan(.2);
  }
  if (row.source.startsWith('environment/') && !row.keepNamedNodes) expect(row.primitives).toBeLessThanOrEqual(2);
});
