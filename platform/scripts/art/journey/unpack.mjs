// Unpack an already-compressed approved GLB for the derivative encoder only.
import { readFileSync, writeFileSync } from 'node:fs';
import { MeshoptDecoder } from '../../../apps/web/node_modules/three/examples/jsm/libs/meshopt_decoder.module.js';
await MeshoptDecoder.ready;
const source = readFileSync(process.argv[2]);
const doc = JSON.parse(source.subarray(20, 20 + source.readUInt32LE(12)).toString());
const bin = source.subarray(28 + source.readUInt32LE(12));
let offset = 0;
const chunks = [];
for (const view of doc.bufferViews) {
  const ext = view.extensions?.EXT_meshopt_compression;
  const data = ext ? new Uint8Array(ext.count * ext.byteStride) : bin.subarray(view.byteOffset ?? 0, (view.byteOffset ?? 0) + view.byteLength);
  if (ext) MeshoptDecoder.decodeGltfBuffer(data, ext.count, ext.byteStride, bin.subarray(ext.byteOffset, ext.byteOffset + ext.byteLength), ext.mode, ext.filter);
  view.buffer = 0; view.byteOffset = offset; view.byteLength = data.byteLength;
  delete view.extensions;
  const padded = Buffer.alloc(Math.ceil(data.byteLength / 4) * 4); padded.set(data);
  chunks.push(padded); offset += padded.length;
}
doc.buffers = [{ byteLength: offset }];
for (const key of ['extensionsRequired', 'extensionsUsed']) doc[key] = doc[key]?.filter(e => e !== 'EXT_meshopt_compression' && e !== 'EXT_texture_webp');
for (const texture of doc.textures ?? []) if (texture.extensions?.EXT_texture_webp) {
  texture.source = texture.extensions.EXT_texture_webp.source; delete texture.extensions;
}
const json = Buffer.from(JSON.stringify(doc));
const padded = Buffer.alloc(Math.ceil(json.length / 4) * 4, 32); padded.set(json);
const head = Buffer.alloc(20); head.writeUInt32LE(0x46546c67); head.writeUInt32LE(2, 4); head.writeUInt32LE(28 + padded.length + offset, 8); head.writeUInt32LE(padded.length, 12); head.writeUInt32LE(0x4e4f534a, 16);
const binaryHead = Buffer.alloc(8); binaryHead.writeUInt32LE(offset); binaryHead.writeUInt32LE(0x004e4942, 4);
writeFileSync(process.argv[3], Buffer.concat([head, padded, binaryHead, ...chunks]));
