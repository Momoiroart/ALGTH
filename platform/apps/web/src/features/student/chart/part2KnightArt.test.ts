import { describe, expect, it } from 'vitest';
import { lobbyIslandFallback } from './ModuleIslandScene';
import { courseCoverArt } from './storyArt';
import { isDesertModel } from './desertPlaces';

// Phase 0 Part 2, tester feedback 096da4b4 and 54dd2030 (27 Nov, reproduced on 41938927 with a synthetic CK learner).
describe('096da4b4: a Coding Knight learner never gets the HKICO desert camp on /learn', () => {
  for (const slug of ['ck-l1', 'ck-l2', 'ck-l3', 'ck-l4', 'ck-l5', 'ck-l6', 'ck-l9', 'ck-l12']) {
    it(`${slug} shows Knight art, in 3D as in Lite`, () => {
      const choice = lobbyIslandFallback(['ck-l1', 'ck-l2', 'ck-l3', 'ck-l4', 'ck-l5'], slug);
      expect(choice.posterOnly, `${slug}: the lobby shows the Knight picture, not a 3D desert island`).toBe(true);
      expect((choice.cluster ?? []).some(isDesertModel), `${slug}: no HKICO desert model`).toBe(false);
    });
  }
  it('other courses keep their live 3D island', () => {
    expect(lobbyIslandFallback(['posn-loops-1'], 'posn-loops-1').posterOnly).toBe(false);
  });
});

describe('54dd2030: every course card on /learn can show a cover picture', () => {
  it('Coding Knight has its own Toybox cover', () => {
    expect(courseCoverArt('coding-knight')).toMatch(/course-knight/);
  });
  it('POSN and Luau keep their own covers; a course with no cover file gets none (never a broken picture)', () => {
    expect(courseCoverArt('posn')).toMatch(/course-posn/);
    expect(courseCoverArt('luau')).toMatch(/course-luau/);
    expect(courseCoverArt('hkico-python')).toBeUndefined();
  });
});

// Part 2 fix 4 (Relief self-review 27 Nov): a learner with one course saw its island at 30% across the phone map, with
// Pong pressed against its left edge. One island stands in the middle of the map, wide or tall.
import { fallbackPoints } from './DesertMap';
describe('Part 2 fix 4: one course stands in the middle of the 2D sea', () => {
  it.each([.46, .6, 1, 1.8])('aspect %s: the only island is centred across the map', aspect => {
    expect(fallbackPoints(1, aspect)[0]!.x).toBe(50);
  });
  it('two or more courses keep their zigzag on a tall map', () => {
    expect(fallbackPoints(2, .6).map(point => point.x)).toEqual([30, 70]);
  });
});

// bca20099: on /learn/courses the Knight island read as a small floating stone because its picture was a different asset
// (512px, island filling 47% of the frame) beside five 256px cel islands that fill about 97%. Same canvas, same fill.
import { execFileSync } from 'node:child_process';
import { readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
describe('bca20099: every sea-map island picture is drawn at the same scale', () => {
  const dir = fileURLToPath(new URL('./assets/sea-map-r1/', import.meta.url));
  const files = readdirSync(dir).filter(f => /^island-.*\.webp$/.test(f));
  const measure = (file: string) => JSON.parse(execFileSync('python', ['-c',
    'import json,sys\nfrom PIL import Image\nim=Image.open(sys.argv[1]);b=im.split()[-1].getbbox()\nprint(json.dumps({"size":im.size,"fill":max(b[2]-b[0],b[3]-b[1])/im.size[0]}))',
    dir + file], { encoding: 'utf8' })) as { size: [number, number]; fill: number };
  it.each(files)('%s matches the cel islands: 256px canvas, island fills at least 90% of its longer side', file => {
    const { size, fill } = measure(file);
    expect(size, `${file} canvas`).toEqual([256, 256]);
    expect(fill, `${file} fill`).toBeGreaterThanOrEqual(0.9);
  });
});
