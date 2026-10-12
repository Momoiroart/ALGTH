import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import assert from 'node:assert/strict';

const dir = process.argv[2];
if (!dir) throw new Error('Usage: node scripts/review/verify-contact-r12.mjs <pack>');
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const verification = JSON.parse(readFileSync(join(dir, 'verification.json'), 'utf8'));
assert.equal(verification.records.length, 4);
const pins = verification.records[0];
for (const record of verification.records) {
  assert.equal(record.passed, true); assert.deepEqual(record.errors, []);
  assert.equal(record.indexSha, pins.indexSha);
  assert.equal(record.originalSha256, pins.originalSha256);
  assert.equal(record.candidateSha256, pins.candidateSha256);
  assert(record.substitutions.length > 0);
  for (const substitution of record.substitutions) {
    assert.equal(substitution.servedSha256, pins.originalSha256);
    assert.equal(substitution.substitutedSha256, record.variant === 'original' ? pins.originalSha256 : pins.candidateSha256);
  }
}
const asset = path => {
  const bytes = readFileSync(path), length = bytes.readUInt32LE(12);
  const document = JSON.parse(bytes.subarray(20, 20 + length).toString()), binary = bytes.subarray(28 + length);
  const primitives = document.meshes.flatMap(mesh => mesh.primitives);
  return { path, bytes: bytes.length, sha256: sha(bytes),
    triangles: primitives.reduce((sum, primitive) => sum + document.accessors[primitive.indices].count / 3, 0),
    primitives: primitives.length,
    images: document.images.map(image => {
      const view = document.bufferViews[image.bufferView], start = view.byteOffset || 0;
      return { mimeType: image.mimeType, sha256: sha(binary.subarray(start, start + view.byteLength)) };
    }),
  };
};
// Recorded paths are preferred. Optional explicit paths support historical packs
// whose first harness did not record filesystem locations. No baked-in build pins.
const original = asset(process.argv[3] || pins.originalPath);
const candidate = asset(process.argv[4] || pins.candidatePath);
assert.equal(original.sha256, pins.originalSha256); assert.equal(candidate.sha256, pins.candidateSha256);
assert.equal(original.triangles, candidate.triangles); assert.equal(original.primitives, candidate.primitives);
assert.deepEqual(original.images, candidate.images);
const manifest = readFileSync(join(dir, 'manifest.jsonl'), 'utf8').trim().split('\n').map(line => JSON.parse(line));
assert.equal(manifest.length, 4);
const images = manifest.map(({ file, project }) => {
  const bytes = readFileSync(join(dir, file)), width = bytes.readUInt32BE(16), height = bytes.readUInt32BE(20);
  assert.equal(width, project === 'desktop' ? 1440 : 390); assert.equal(height, project === 'desktop' ? 900 : 844);
  return { file, width, height, bytes: bytes.length, sha256: sha(bytes) };
});
for (const project of ['desktop', 'phone']) {
  const [a, b] = verification.records.filter(record => record.project === project);
  for (const key of ['triangles', 'drawCalls', 'tier', 'activeStop', 'progress']) assert.equal(a.metrics[key], b.metrics[key]);
}
// The independent visual disposition lives in finish-review.json. Never create or
// replace it here, and preserve any existing decision in this pack's metadata.
writeFileSync(join(dir, 'verification.json'), JSON.stringify({ ...verification, images, assetComparison: { original, candidate,
  addedTransferBytes: candidate.bytes - original.bytes, embeddedTextureBytesIdentical: true,
  textureLimitEvidence: 'Embedded image hashes identical; no new textures. Absolute 24 MiB runtime allocation was not remeasured in this A/B.' } }, null, 2));
console.log('Verified 4 passing cases, 4 viewport images, paired metrics and unchanged embedded textures. Visual decision untouched.');
