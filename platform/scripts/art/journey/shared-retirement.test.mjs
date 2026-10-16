import { existsSync, readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { expect, it } from 'vitest';
const root = new URL('../../../', import.meta.url);
const live = new URL('apps/web/src/features/auth/journey/assets/', root);
const archived = new URL('art/legacy-inputs/journey/', root);
it('preserves the three retired payload hashes outside application delivery', () => {
  const train = JSON.parse(readFileSync(new URL('train-r2/manifest.json', archived), 'utf8')).assets;
  const traveller = JSON.parse(readFileSync(new URL('traveller/manifest.json', archived), 'utf8'));
  for (const row of [...train.map(row => ({file:'train-r2/'+row.file,sha256:row.sha256})),{file:'traveller/traveller.glb',sha256:traveller.sha256}]) {
    expect(existsSync(new URL(row.file, live))).toBe(false);
    expect(createHash('sha256').update(readFileSync(new URL(row.file, archived))).digest('hex')).toBe(row.sha256);
  }
});
it('keeps active selection on shared delivery and excludes archived folders from eager imports', () => {
  const source = readFileSync(new URL('apps/web/src/features/auth/journey/models.ts', root), 'utf8');
  expect(source).toContain("engine: 'shared/engine.glb'");expect(source).toContain("carriage: 'shared/cart.glb'");expect(source).toContain("traveller: 'shared/explorer.glb'");
  const glob=source.split('\n').find(line=>line.includes('import.meta.glob'));
  expect(glob).not.toContain('train-r2');expect(glob).not.toContain('traveller');
  for(const name of ['engine','cart','explorer'])expect(existsSync(new URL(`packages/lantern-art/assets/models/${name}.glb`,root))).toBe(true);
});
