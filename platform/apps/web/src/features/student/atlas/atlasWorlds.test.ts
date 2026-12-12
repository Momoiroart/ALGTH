import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { atlasSizes, atlasWorlds, routePath } from './atlasWorlds';
import provenance from './art/provenance.json';

it('uses registered world plates and one distinct grounded marker for each CK lesson', () => {
  const urls = atlasWorlds.flatMap(w => [w.plates.wide, w.plates.phone, ...w.stops.map(s => s.art.still)]);
  expect(new Set(urls).size).toBe(12);
  for (const [name, asset] of Object.entries(provenance.assets)) {
    expect(urls.some(url => url.includes('/atlas/art/' + name))).toBe(true);
    const bytes = readFileSync(new URL('./art/' + name, import.meta.url));
    expect(createHash('sha256').update(bytes).digest('hex')).toBe(asset.sha256);
    if (name.startsWith('ck-')) expect([asset.width, asset.height, asset.mode]).toEqual([240, 260, 'RGBA']);
  }
});

for (const mode of ['phone', 'wide'] as const) {
  it('routes end at the next landmark contact in the ' + mode + ' camera', () => {
    const [width, height] = atlasSizes[mode];
    for (const { stops } of atlasWorlds) {
      for (const [i, stop] of stops.entries()) {
        const [x, y] = stop[mode];
        expect(x).toBeGreaterThan(0);
        expect(x).toBeLessThan(width);
        expect(y).toBeGreaterThan(0);
        expect(y).toBeLessThan(height);
        const next = stops[i + 1];
        if (!next) continue;
        const path = routePath(mode, stop, next);
        expect(path.startsWith('M' + x + '.0 ' + y + '.0')).toBe(true);
        expect(path.endsWith('L' + next[mode][0] + '.0 ' + next[mode][1] + '.0')).toBe(true);
        expect(path).not.toContain('NaN');
      }
    }
  });
}
