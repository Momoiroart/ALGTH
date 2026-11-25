// Offline staging only. Run: node scripts/art/stage-meshy-glbs.mjs
// Uses existing pnpm meshoptimizer and local ffmpeg; never modifies the inputs.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { MeshoptSimplifier as meshopt } from '../../node_modules/.pnpm/meshoptimizer@1.1.1/node_modules/meshoptimizer/index.js';

const triangleLimit = 30_000, byteLimit = 3_000_000;
const align = n => Math.ceil(n / 4) * 4;
const jsonTag = 0x4e4f534a, binTag = 0x004e4942;

function unpack(file) {
  assert.equal(file.toString('ascii', 0, 4), 'glTF');
  assert.equal(file.readUInt32LE(4), 2);
  assert.equal(file.readUInt32LE(8), file.length);
  const bin = 20 + file.readUInt32LE(12);
  assert.equal(file.readUInt32LE(16), jsonTag);
  assert.equal(file.readUInt32LE(bin + 4), binTag);
  assert.equal(bin + 8 + file.readUInt32LE(bin), file.length);
  return [JSON.parse(file.toString('utf8', 20, bin)), file.subarray(bin + 8)];
}

function pack(doc, chunks, bytes) {
  doc.buffers = [{ byteLength: bytes }];
  const json = Buffer.from(JSON.stringify(doc));
  const padded = align(json.length);
  const file = Buffer.alloc(28 + padded + bytes);
  file.write('glTF');
  [2, file.length, padded, jsonTag].forEach((value, i) => file.writeUInt32LE(value, 4 + i * 4));
  file.fill(32, 20, 20 + padded);
  json.copy(file, 20);
  file.writeUInt32LE(bytes, 20 + padded);
  file.writeUInt32LE(binTag, 24 + padded);
  for (const [offset, chunk] of chunks) chunk.copy(file, 28 + padded + offset);
  return file;
}

function stage(file) {
  const [doc, bin] = unpack(file);
  assert(!doc.animations?.length && !doc.skins?.length && !doc.extensionsUsed?.length && !doc.extensions);
  assert.equal(doc.buffers.length, 1);
  assert(!doc.buffers[0].uri);
  assert.equal(doc.meshes.length, 1);
  assert.equal(doc.meshes[0].primitives.length, 1);
  const [primitive] = doc.meshes[0].primitives;
  assert((primitive.mode ?? 4) === 4 && !primitive.targets && !primitive.extensions);
  assert.deepEqual(Object.keys(primitive.attributes).sort(), ['NORMAL', 'POSITION', 'TEXCOORD_0']);
  assert.equal(doc.images.length, 1);
  assert.equal(doc.images[0].mimeType, 'image/jpeg');
  assert(!doc.images[0].uri);
  const sourceMaterials = JSON.stringify([doc.materials, doc.textures, doc.samplers, primitive.material]);
  const view = id => {
    const v = doc.bufferViews[id];
    const start = v.byteOffset ?? 0;
    assert(v.buffer === 0 && !v.byteStride && !v.extensions && start + v.byteLength <= bin.length);
    return bin.subarray(start, start + v.byteLength);
  };
  const read = (id, type, componentType, ArrayType, width) => {
    const a = doc.accessors[id];
    assert(a.type === type && a.componentType === componentType && !a.normalized && !a.sparse && !a.extensions);
    const bytes = view(a.bufferView), off = a.byteOffset ?? 0;
    const count = a.count * width;
    assert(off + count * ArrayType.BYTES_PER_ELEMENT <= bytes.length);
    return new ArrayType(bytes.buffer, bytes.byteOffset + off, count);
  };
  const fields = [['POSITION', 3], ['NORMAL', 3], ['TEXCOORD_0', 2]].map(([semantic, width]) =>
    [semantic, width, read(primitive.attributes[semantic], `VEC${width}`, 5126, Float32Array, width)]);
  const positions = fields[0][2];
  const input = read(primitive.indices, 'SCALAR', 5125, Uint32Array, 1);
  const count = positions.length / 3;
  assert(input.length % 3 === 0 && input.every(i => i < count));
  assert(fields.every(([, width, values]) => values.length === count * width && values.every(Number.isFinite)));
  const jpeg = view(doc.images[0].bufferView);
  const target = triangleLimit * 3;
  const uv = fields[2][2], normals = fields[1][2];
  const attributes = new Float32Array(count * 5);
  for (let i = 0; i < count; i++) {
    attributes[i * 5] = uv[i * 2];
    attributes[i * 5 + 1] = uv[i * 2 + 1];
    attributes.set(normals.subarray(i * 3, i * 3 + 3), i * 5 + 2);
  }
  let reduced = input, error = 0, mode = 'unchanged';
  if (input.length > target) {
    for (const flags of [[], ['Permissive']]) {
      [reduced, error] = meshopt.simplifyWithAttributes(input, positions, 3, attributes, 5,
        [1, 1, 0.25, 0.25, 0.25], null, target, 0.1, flags);
      mode = flags[0] ?? 'seam-aware';
      if (reduced.length <= target) break;
    }
  }
  assert(reduced.length > 0 && reduced.length % 3 === 0 && reduced.every(i => i < count));
  const [remap, vertices] = meshopt.compactMesh(reduced);
  const outIndices = vertices <= 65_536 ? Uint16Array.from(reduced) : reduced;
  const chunks = [];
  let bytes = 0;
  doc.bufferViews = [];
  doc.accessors = [];
  const append = (data, target) => {
    const index = doc.bufferViews.length;
    doc.bufferViews.push({ buffer: 0, byteOffset: bytes, byteLength: data.length, ...(target && { target }) });
    chunks.push([bytes, data]);
    bytes += align(data.length);
    return index;
  };
  const accessor = (data, width, componentType, target, bounds) => {
    const bufferView = append(Buffer.from(data.buffer), target);
    return doc.accessors.push({bufferView, componentType, count: data.length / width,
      type: width === 1 ? 'SCALAR' : `VEC${width}`, ...bounds}) - 1;
  };
  for (const [semantic, width, values] of fields) {
    const data = new Float32Array(vertices * width);
    const min = Array(width).fill(Infinity), max = Array(width).fill(-Infinity);
    for (let old = 0; old < count; old++) {
      if (remap[old] === 0xffffffff) continue;
      for (let c = 0; c < width; c++) {
        const value = values[old * width + c];
        data[remap[old] * width + c] = value;
        min[c] = Math.min(min[c], value);
        max[c] = Math.max(max[c], value);
      }
    }
    primitive.attributes[semantic] = accessor(data, width, 5126, 34962, {min, max});
  }
  primitive.indices = accessor(outIndices, 1, outIndices instanceof Uint16Array ? 5123 : 5125, 34963);
  const geometryBytes = bytes;
  let output, texture = 'original', textureBytes;
  for (const size of [null, 2048, 1536, 1024, 768, 512]) {
    let image = jpeg;
    if (size) {
      const result = spawnSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-nostdin',
        '-f', 'mjpeg', '-i', 'pipe:0', '-vf', `scale=${size}:${size}:force_original_aspect_ratio=decrease:flags=lanczos`,
        '-frames:v', '1', '-q:v', '3', '-f', 'mjpeg', 'pipe:1'], { input: jpeg, maxBuffer: 16_000_000 });
      if (result.error) throw result.error;
      assert(result.status === 0 && result.stdout.length > 0, result.stderr.toString());
      image = result.stdout;
      texture = `${size}px box, JPEG q=3`;
      chunks.pop();
      doc.bufferViews.pop();
      bytes = geometryBytes;
    }
    textureBytes = image.length;
    doc.images[0].bufferView = append(image);
    output = pack(doc, chunks, bytes);
    if (output.length <= byteLimit) break;
  }
  const [check, payload] = unpack(output);
  assert.equal(JSON.stringify([check.materials, check.textures, check.samplers, check.meshes[0].primitives[0].material]), sourceMaterials);
  assert(check.bufferViews.every(v => v.byteOffset % 4 === 0 && v.byteOffset + v.byteLength <= payload.length));
  assert(outIndices.every(i => i < vertices));
  return {output, metrics: {inputTriangles: input.length / 3, triangles: reduced.length / 3, vertices,
    inputBytes: file.length, bytes: output.length, texture, textureBytes, mode, error,
    meetsBudget: reduced.length <= target && output.length <= byteLimit, skins: 0, clips: 0}};
}

assert(meshopt.supported, 'meshoptimizer WASM is unavailable');
await meshopt.ready;
const dir = mkdtempSync(join(tmpdir(), 'ck-meshy-stage-'));
console.log(dir);
const report = {};
for (const name of ['wun', 'tao', 'pong', 'tumtum', 'mok']) {
  try {
    const source = name === 'tumtum' || name === 'mok'
      ? new URL(`../../apps/web/src/features/auth/journey/assets/characters-r2/${name}-new.glb`, import.meta.url)
      : join(process.env.LOCALAPPDATA, 'Temp', 'ck-raw-LTX1kE', `${name}.glb`);
    const {output, metrics} = stage(readFileSync(source));
    writeFileSync(join(dir, `${name}.glb`), output, {flag: 'wx'});
    report[name] = metrics;
    if (!metrics.meetsBudget) process.exitCode = 1;
  } catch (error) {
    report[name] = {error: error.message};
    process.exitCode = 1;
  }
  console.log(name, report[name]);
}
writeFileSync(join(dir, 'report.json'), JSON.stringify(report, null, 2) + '\n', {flag: 'wx'});
