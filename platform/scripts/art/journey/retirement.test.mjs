import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { expect, it } from 'vitest';
const platform = new URL('../../../', import.meta.url);
const delivery = new URL('apps/web/src/features/auth/journey/assets/', platform);
const archive = new URL('art/legacy-inputs/journey/', platform);
it('keeps only the live boat in the old runtime directory and preserves retired inputs outside delivery', () => {
  expect(readdirSync(new URL('runtime/', delivery)).filter(name => name.endsWith('.glb'))).toEqual(['boat.glb']);
  for (const folder of ['characters', 'environment']) {
    expect(existsSync(new URL(folder + '/', delivery))).toBe(false);
    expect(readdirSync(new URL(folder + '/', archive)).some(name => name.endsWith('.blend'))).toBe(true);
  }
  const manifest = JSON.parse(readFileSync(new URL('runtime/manifest.json', archive), 'utf8'));
  for (const row of manifest.assets) {
    expect(existsSync(new URL(row.source, archive)), row.source).toBe(true);
    expect(existsSync(new URL('runtime/' + row.file, archive)), row.file).toBe(true);
  }
});
it('keeps revised generation and overnight references on retained source inputs', () => {
  const wun = readFileSync(new URL('scripts/art/characters-r2/simple.py', platform), 'utf8');
  expect(wun).toContain('art/legacy-inputs/journey/characters/wun.glb');
  expect(existsSync(new URL('characters/wun.glb', archive))).toBe(true);
  const overnight = JSON.parse(readFileSync(new URL('art/overnight/pack.json', platform), 'utf8'));
  const mok = overnight.assets.find(row => row.name === 'mok');
  expect(mok.path).toBe('art/legacy-inputs/journey/runtime/mok.glb');
  expect(existsSync(new URL(mok.path, platform))).toBe(true);
});
it('archives every unselected prop model while keeping live maps and their source pins', () => {
  expect(readdirSync(new URL('props-r3/', delivery)).filter(name => name.endsWith('.glb'))).toEqual([]);
  const manifest = JSON.parse(readFileSync(new URL('props-r3/manifest.json', delivery), 'utf8'));
  expect(readFileSync(new URL('props-r3/manifest.json', archive), 'utf8')).toBe(readFileSync(new URL('props-r3/manifest.json', delivery), 'utf8'));
  for (const row of Object.values(manifest.assets)) expect(existsSync(new URL('props-r3/' + row.file, archive))).toBe(true);
  for (const name of ['meadow','garden','train']) expect(existsSync(new URL(`props-r3/maps/${name}.webp`, delivery))).toBe(true);
});
