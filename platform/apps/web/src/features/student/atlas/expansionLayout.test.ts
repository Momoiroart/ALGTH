import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { atlasImage, markerFor } from './expansionArt';
import { cameras, project, trail, type Box } from './expansionLayout';
import { marsPlaces, paperTracks } from './expansion';
import painted from './expansion-art/painted.json';
import provenance from './expansion-art/provenance.json';
import { createHash } from 'node:crypto';

function gap([x,y,w,h]: Box, [a,b,u,v]: Box) {
  return Math.max(x-a-u, a-x-w, y-b-v, b-y-h);
}

describe.each(['mars','hkico'] as const)('%s registration', world => {
  it.each([[1440,828,65],[390,772,24],[320,568,20]])('projects the approved %i canvas without clipping', (w,h,clearance) => {
    const view = project(world, w, h);
    expect(view.camera.width).toBe(w);
    expect(atlasImage(world + '-plate-' + w)).toMatch(new RegExp('/' + world + '-plate-' + w + '[.]webp'));
    const hits = view.points.map(p => p.hit);
    const zones = [...hits,view.key,view.card];
    for (const [i,box] of zones.entries()) {
      const [x,y,width,height] = box;
      expect(Math.min(x,y,w-x-width,h-y-height)).toBeGreaterThanOrEqual(0);
      for (const other of zones.slice(i+1)) expect(gap(box,other)).toBeGreaterThanOrEqual(8);
    }
    for (const [, , width, height] of [...hits,view.cta,view.back]) {
      expect(Math.min(width,height)).toBeGreaterThanOrEqual(48);
    }
    expect(h-view.cta[1]-view.cta[3]).toBe(clearance);
    for (const [i,point] of view.points.entries()) {
      const [x,y] = view.camera.points[world][i]!;
      expect(point.hit[0] + point.hit[2]/2).toBe(x);
      expect(point.hit[1] + point.rise).toBe(y);
      expect(point.pinH).toBeGreaterThanOrEqual(48);
      expect(point.rise - point.art*190/240).toBeLessThan(1);
    }
  });
  it('connects exactly four Mars legs or three independent two-leg tracks', () => {
    for (const c of Object.values(cameras)) {
      const lines = c.points[world].map((_,i) => trail(world,c,i));
      expect(lines.filter(Boolean)).toHaveLength(world === 'mars' ? 4 : 6);
      if (world === 'hkico') for (const i of [2,5,8]) expect(lines[i]).toBeUndefined();
    }
  });
});

it('retains six offline SVG sources and fourteen pins, serving only their painted equivalents', () => {
  const slugs = [...marsPlaces.map(p => p.slug),
    ...paperTracks.flatMap(p => p.sets.map(n => 'hkico-' + p.language + '-set' + n + '-final'))];
  expect(slugs).toHaveLength(14);
  expect(Object.keys(provenance.files)).toHaveLength(20);
  for (const slug of slugs) expect(markerFor(slug).still).toMatch(new RegExp('/' + slug + '[.]webp'));
  expect(Object.keys(painted.files).sort()).toEqual(Object.keys(provenance.files).map(f => f.replace('.svg', '.webp')).sort());
  for (const [name,sha] of Object.entries(painted.files)) {
    const bytes = readFileSync(new URL('./expansion-art/' + name, import.meta.url));
    expect(createHash('sha256').update(bytes).digest('hex')).toBe(sha);
    expect(bytes.subarray(8,12).toString('ascii')).toBe('WEBP');
    expect(atlasImage(name.slice(0,-5))).toContain('/expansion-art/' + name);
  }
  for (const [file,asset] of Object.entries(provenance.files)) {
    const bytes = readFileSync(new URL('./expansion-art/' + file, import.meta.url));
    expect(createHash('sha256').update(bytes).digest('hex')).toBe(asset.sha256);
    const svg = bytes.toString('utf8');
    expect(svg).toContain('viewBox="0 0 ' + asset.width + ' ' + asset.height + '"');
    expect(svg).not.toMatch(/<(?:script|image|text|foreignObject)\b|href=/i);
    if (!file.includes('-plate-')) expect([asset.width,asset.height]).toEqual([240,260]);
  }
});
