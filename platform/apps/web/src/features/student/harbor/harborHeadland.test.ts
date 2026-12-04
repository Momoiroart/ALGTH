// HARBOR-10328 CK-01 (A1 v2, Engineer pack, Tripo job 882c589d… reduced in Blender): the Lobby's Coding Knight headland is
// its own model with its own budget, so the chart's desert budget (400 KB each, 60k triangles together) is untouched.
// These numbers pin the delivered file so it cannot grow unnoticed; the 30 FPS gate is measured on a device separately.
import { readFileSync, statSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const file = join(__dirname, '../chart/assets/harbor-10328/headland.glb');
describe('Coding Knight headland (Lobby only)', () => {
  it('is the verified A1 v2 file, a GLB within its own budget', () => {
    const bytes = readFileSync(file);
    expect(createHash('sha256').update(bytes).digest('hex')).toBe('4b7a27eaceb4a8000b16869bea34f7b3aec44b23319d60eac55013b163f52b3a');
    expect(bytes.toString('ascii', 0, 4)).toBe('glTF');
    expect(statSync(file).size).toBeLessThanOrEqual(1_100_000);
    const json = JSON.parse(bytes.subarray(20, 20 + bytes.readUInt32LE(12)).toString('utf8')) as { accessors: { count: number }[]; meshes: { primitives: { indices?: number; attributes: { POSITION: number } }[] }[] };
    const triangles = json.meshes.flatMap(m => m.primitives).reduce((sum, p) => sum + (p.indices === undefined ? json.accessors[p.attributes.POSITION]!.count : json.accessors[p.indices]!.count) / 3, 0);
    expect(triangles).toBeLessThanOrEqual(52_000);
  });
});
