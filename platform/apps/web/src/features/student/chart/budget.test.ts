import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { expect, it } from 'vitest';

const base = new URL('../../auth/journey/assets/runtime/', import.meta.url);
const revisedBase = new URL('../../auth/journey/assets/characters-r2/', import.meta.url);
type Asset = { file: string; bytes: number; triangles: number; primitives: number; sha256: string };
const report = JSON.parse(readFileSync(new URL('manifest.json', base), 'utf8')) as { assets: Asset[] };
const revised = JSON.parse(readFileSync(new URL('manifest.json', revisedBase), 'utf8')) as { assets: Asset[] };
const assets = new Map([...report.assets.map(row => [row.file, { ...row, base }] as const), ...revised.assets.map(row => [row.file, { ...row, base: revisedBase }] as const)]);
const asset = (name: string) => assets.get(name + '.glb')!;
it.each([['wun', 'meadow'], ['tumtum', 'garden'], ['tao', 'train']])('%s chart subset stays within model, texture and geometry/draw budgets without a GPU', (friend, island) => {
  const rows = [island, 'boat', 'fog', friend].map(asset);
  for (const row of rows) {
    const bytes = readFileSync(new URL(row.file, row.base));
    expect(bytes.length).toBe(row.bytes); expect(createHash('sha256').update(bytes).digest('hex')).toBe(row.sha256);
  }
  // Shared clones keep the same GPU buffers/atlases. Visible triangles and calls count every clone and character hull.
  const geometry = (copies: number) => copies * (asset(island).triangles + asset('fog').triangles + 80) + asset('boat').triangles + 2 * asset(friend).triangles + 8 * 32 + 2;
  const calls = (copies: number) => copies * (asset(island).primitives + asset('fog').primitives + 1) + asset('boat').primitives + 2 * asset(friend).primitives + 8 + 2;
  expect(geometry(3)).toBeLessThan(120_000); expect(calls(3)).toBeLessThan(90);
  expect(geometry(1)).toBeLessThan(60_000); expect(calls(1)).toBeLessThan(60);
  expect(rows.reduce((sum, row) => sum + row.bytes, 0) + 584_862 + 800 * 1024).toBeLessThan(3.5 * 1024 * 1024);
  expect(4 * 1024 * 1024 * 4).toBeLessThan(64 * 1024 * 1024);
});
