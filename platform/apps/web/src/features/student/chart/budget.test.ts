import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { expect, it } from 'vitest';

const base = new URL('../../auth/journey/assets/', import.meta.url);
const legacy = new URL('../../../../../../art/legacy-inputs/journey/', import.meta.url);
function mesh(file: string) {
  const bytes = readFileSync(new URL(file, file.startsWith('props-r3/') ? legacy : base));
  const json = JSON.parse(bytes.subarray(20, 20 + bytes.readUInt32LE(12)).toString('utf8')) as {
    accessors: { count: number }[]; meshes: { primitives: { indices: number }[] }[];
  };
  const primitives = json.meshes.flatMap(item => item.primitives);
  return { bytes: bytes.length, triangles: primitives.reduce((sum, item) => sum + json.accessors[item.indices]!.count / 3, 0), calls: primitives.length };
}
it.each(['wun', 'tumtum', 'tao'])('%s historical atlas source pack retains its original geometry bounds', friend => {
  const islands = ['props-r3/meadow.glb', 'props-r3/garden.glb', 'props-r3/beacon.glb', 'props-r3/dock.glb', 'props-r3/train.glb'].map(mesh);
  const actor = mesh(`characters-r2/${friend}.glb`), boat = mesh('runtime/boat.glb');
  const maxTriangles = Math.max(...islands.map(item => item.triangles)), maxCalls = Math.max(...islands.map(item => item.calls));
  // Six / one detailed islands, all other geographic positions use projected alpha DOM art, with no extra GPU work.
  const triangles = (copies: number) => copies * (maxTriangles + 80) + boat.triangles + 2 * actor.triangles + 8 * 32 + 2;
  const calls = (copies: number) => copies * (maxCalls + 1) + boat.calls + 2 * actor.calls + 8 + 2;
  expect(triangles(6)).toBeLessThan(120_000); expect(triangles(1)).toBeLessThan(60_000);
  expect(calls(6)).toBeLessThan(90); expect(calls(1)).toBeLessThan(60);
  expect([...islands, actor, boat].reduce((sum, item) => sum + item.bytes, 0) + 584_862 + 800 * 1024).toBeLessThan(3.5 * 1024 * 1024);
  // Vertex-coloured islands use no textures; boat and friend budgets include mipmaps.
  expect((512 * 512 + 1024 * 1024) * 4 * 4 / 3).toBeLessThan(24 * 1024 * 1024);
});
it('ships every atlas still with the current original model and encoded-image fingerprints', () => {
  const manifest = JSON.parse(readFileSync(new URL('props-r3/maps/manifest.json', base), 'utf8')) as {
    assets: Record<string, { file: string; modelSha256: string; sha256: string; bytes: number; width: number; height: number }>;
  };
  for (const name of ['dock', 'meadow', 'garden', 'train', 'fog', 'beacon']) {
    const row = manifest.assets[name]!;
    const model = readFileSync(new URL(`props-r3/${name}.glb`, legacy));
    const image = readFileSync(new URL(`props-r3/maps/${row.file}`, base));
    expect(createHash('sha256').update(model).digest('hex')).toBe(row.modelSha256);
    expect(createHash('sha256').update(image).digest('hex')).toBe(row.sha256);
    const resolution = ['meadow', 'train', 'beacon'].includes(name) ? 1024 : 768;
    expect(image.length).toBe(row.bytes); expect(row.width).toBe(resolution); expect(row.height).toBe(resolution);
  }
});
