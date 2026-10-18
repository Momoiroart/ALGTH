// Re-pack a GLB's KHR_texture_basisu (KTX2) images as EXT_texture_webp, keeping meshopt buffers byte-for-byte.
// usage: node scripts/art/journey/ktx2-to-webp.mjs <in.glb> <out.glb> <workdir> [quality=90]
// Decodes with the app's pinned Basis WASM; Pillow (python) encodes the WebP. The workdir keeps the decoded PNG for comparison.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { deflateSync } from 'node:zlib';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
const [source, target, work, quality = '90'] = process.argv.slice(2);
mkdirSync(work, { recursive: true });
const base = fileURLToPath(new URL('../../../apps/web/node_modules/three/examples/jsm/libs/basis/', import.meta.url));
const js = base + 'basis_transcoder.js';
const factory = Function('require', '__dirname', readFileSync(js, 'utf8') + ';return BASIS;')(createRequire(import.meta.url), dirname(js));
const basis = await factory({ wasmBinary: readFileSync(base + 'basis_transcoder.wasm') }); basis.initializeBasis();
function crc(bytes) { let c = 0xffffffff; for (const b of bytes) { c ^= b; for (let k = 0; k < 8; k++) c = (c >>> 1) ^ ((c & 1) ? 0xedb88320 : 0); } return (c ^ 0xffffffff) >>> 0; }
function chunk(name, data) { const type = Buffer.from(name), out = Buffer.alloc(data.length + 12); out.writeUInt32BE(data.length); type.copy(out, 4); data.copy(out, 8); out.writeUInt32BE(crc(Buffer.concat([type, data])), out.length - 4); return out; }
function png(w, h, rgba) { const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(w); ihdr.writeUInt32BE(h, 4); ihdr[8] = 8; ihdr[9] = 6; const rows = Buffer.alloc((w * 4 + 1) * h); for (let y = 0; y < h; y++) Buffer.from(rgba.subarray(y * w * 4, (y + 1) * w * 4)).copy(rows, y * (w * 4 + 1) + 1); return Buffer.concat([Buffer.from('89504e470d0a1a0a', 'hex'), chunk('IHDR', ihdr), chunk('IDAT', deflateSync(rows)), chunk('IEND', Buffer.alloc(0))]); }

const input = readFileSync(source);
if (input.readUInt32LE(0) !== 0x46546c67) throw new Error('not a GLB');
const n = input.readUInt32LE(12), doc = JSON.parse(input.toString('utf8', 20, 20 + n));
const binStart = 20 + n + 8, bin = input.subarray(binStart, binStart + input.readUInt32LE(20 + n));
const replaced = new Map(); // bufferView index -> new bytes
const report = [];
for (const [i, image] of (doc.images ?? []).entries()) {
  if (image.mimeType !== 'image/ktx2') continue;
  const v = doc.bufferViews[image.bufferView], ktxBytes = bin.subarray(v.byteOffset ?? 0, (v.byteOffset ?? 0) + v.byteLength);
  const ktx = new basis.KTX2File(new Uint8Array(ktxBytes));
  if (!ktx.isValid() || !ktx.startTranscoding()) throw new Error('invalid KTX2');
  const w = ktx.getWidth(), h = ktx.getHeight(), levels = ktx.getLevels(), alpha = ktx.getHasAlpha(), uastc = ktx.isUASTC ? ktx.isUASTC() : undefined;
  const rgba = new Uint8Array(ktx.getImageTranscodedSizeInBytes(0, 0, 0, 13));
  if (!ktx.transcodeImage(rgba, 0, 0, 0, 13, 0, -1, -1) || rgba.length !== w * h * 4) throw new Error('decode failed');
  ktx.close(); ktx.delete();
  const name = (image.name || `image${i}`).replace(/[^\w-]/g, '_');
  const pngPath = join(work, `${name}.png`), webpPath = join(work, `${name}.webp`);
  writeFileSync(pngPath, png(w, h, rgba));
  // Pillow encodes; RGB unless the KTX2 carried alpha.
  execFileSync('python', ['-c', 'import sys;from PIL import Image;im=Image.open(sys.argv[1]);im=im if sys.argv[4]=="1" else im.convert("RGB");im.save(sys.argv[2],"WEBP",quality=int(sys.argv[3]),method=6)', pngPath, webpPath, quality, alpha ? '1' : '0']);
  const webp = readFileSync(webpPath);
  replaced.set(image.bufferView, webp); image.mimeType = 'image/webp';
  report.push({ image: image.name, width: w, height: h, levels, alpha, uastc, ktx2Bytes: v.byteLength, webpBytes: webp.length, png: pngPath, webp: webpPath });
}
if (!replaced.size) throw new Error('no KTX2 images');
for (const t of doc.textures ?? []) {
  const b = t.extensions?.KHR_texture_basisu; if (!b) continue;
  delete t.extensions.KHR_texture_basisu; t.extensions.EXT_texture_webp = { source: b.source };
}
for (const key of ['extensionsUsed', 'extensionsRequired']) {
  if (!doc[key]) continue;
  doc[key] = doc[key].filter(x => x !== 'KHR_texture_basisu'); if (!doc[key].includes('EXT_texture_webp')) doc[key].push('EXT_texture_webp');
}
// Rebuild buffer 0: every region referenced by a bufferView or a meshopt stream, in original order, 4-byte aligned.
const regions = [];
doc.bufferViews.forEach((v, i) => {
  if (v.buffer === 0) regions.push({ owner: v, key: 'byteOffset', off: v.byteOffset ?? 0, len: v.byteLength, bytes: replaced.get(i) });
  const m = v.extensions?.EXT_meshopt_compression; if (m && m.buffer === 0) regions.push({ owner: m, key: 'byteOffset', off: m.byteOffset ?? 0, len: m.byteLength });
});
regions.sort((a, b) => a.off - b.off);
for (let k = 1; k < regions.length; k++) if (regions[k].off < regions[k - 1].off + regions[k - 1].len) throw new Error('overlapping regions');
const parts = []; let at = 0;
for (const r of regions) {
  const bytes = r.bytes ?? bin.subarray(r.off, r.off + r.len);
  r.owner[r.key] = at; if (r.bytes) r.owner.byteLength = bytes.length;
  parts.push(bytes); at += bytes.length; const pad = (4 - at % 4) % 4; if (pad) { parts.push(Buffer.alloc(pad)); at += pad; }
}
const newBin = Buffer.concat(parts); doc.buffers[0].byteLength = newBin.length;
let json = Buffer.from(JSON.stringify(doc)); json = Buffer.concat([json, Buffer.alloc((4 - json.length % 4) % 4, 0x20)]);
const header = Buffer.alloc(12); header.writeUInt32LE(0x46546c67); header.writeUInt32LE(2, 4);
const jh = Buffer.alloc(8); jh.writeUInt32LE(json.length); jh.writeUInt32LE(0x4e4f534a, 4);
const bh = Buffer.alloc(8); bh.writeUInt32LE(newBin.length); bh.writeUInt32LE(0x004e4942, 4);
const out = Buffer.concat([header, jh, json, bh, newBin]); out.writeUInt32LE(out.length, 8);
writeFileSync(target, out);
console.log(JSON.stringify({ source, target, glbBefore: input.length, glbAfter: out.length, images: report }, null, 1));
