import { describe, expect, it } from 'vitest';
import { lobbyIslandFallback } from './ModuleIslandScene';
import { courseCoverArt } from './storyArt';
import { isDesertModel } from './desertPlaces';

// Phase 0 Part 2, tester feedback 096da4b4 and 54dd2030 (27 Nov, reproduced on 41938927 with a synthetic CK learner).
describe('096da4b4: a Coding Knight learner never gets the HKICO desert camp on /learn', () => {
  for (const slug of ['ck-l1', 'ck-l2', 'ck-l3', 'ck-l4', 'ck-l5', 'ck-l6', 'ck-l9', 'ck-l12']) {
    // Owner 1 Dec: the Knight lobby is a live 3D island now, on its own authored model. 096da4b4 still holds: the
    // cluster is the Knight's lantern isle and never an HKICO desert place (camp, tent, oasis, workshop, yard).
    it(`${slug} shows the Knight's own live island, never an HKICO place`, () => {
      const choice = lobbyIslandFallback(['ck-l1', 'ck-l2', 'ck-l3', 'ck-l4', 'ck-l5'], slug);
      expect(choice.posterOnly, `${slug}: the lobby is live 3D, the picture is only its fallback`).toBe(false);
      expect(choice.cluster, `${slug}: the Knight's own island`).toEqual(['knight']);
      expect((choice.cluster ?? []).some(name => isDesertModel(name) && name !== 'knight' && name !== 'rider'), `${slug}: no HKICO desert place`).toBe(false);
    });
  }
  it('an HKICO module shows its own desert place, live', () => {
    const choice = lobbyIslandFallback(['hkico-py1-l1'], 'hkico-py1-l1');
    expect(choice.posterOnly).toBe(false);
    expect(choice.cluster).toEqual(['camp']);
  });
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
  // Owner findings 4/7 (1 Dec): all islands re-rendered in Blender from one camera and light at 512px (sharper on the
  // lobby and large maps), recut to the same 97% fill.
  it.each(files)('%s matches the other islands: 512px canvas, island fills at least 90% of its longer side', file => {
    const { size, fill } = measure(file);
    expect(size, `${file} canvas`).toEqual([512, 512]);
    expect(fill, `${file} fill`).toBeGreaterThanOrEqual(0.9);
  });
});

// Part 2 fix pass 2 (score-sheet-r3 A): the done stop and the Next lesson badge read at AA, from solid token pairs.
import { readFileSync } from 'node:fs';
import { contrast } from '../../shell/themeColors';
describe('fix pass 2 A: lobby colours a child can read', () => {
  const css = readFileSync(fileURLToPath(new URL('../student-lobby.css', import.meta.url)), 'utf8');
  const tokens = readFileSync(fileURLToPath(new URL('../../../../../../packages/ui/src/tokens.css', import.meta.url)), 'utf8');
  const token = (name: string) => tokens.match(new RegExp(`--${name}:\\s*(#[0-9a-f]{6})`, 'i'))![1]!;
  const rule = (selector: string) => css.slice(css.indexOf(`${selector} {`), css.indexOf('}', css.indexOf(`${selector} {`)));
  it('a done stop: the kit fits pair, 4.5:1 or more (was #10b981 on #e6f4ea, 2.4:1)', () => {
    const done = rule(".voyage-stop[data-state='done']");
    expect(done).toContain('var(--color-fits-bg)'); expect(done).toContain('color: var(--color-fits)');
    expect(contrast(token('color-fits'), token('color-fits-bg'))).toBeGreaterThanOrEqual(4.5);
  });
  it('the Next lesson badge and the Side quests count: white on one solid deep gold, 4.5:1 or more, kept in Lite', () => {
    for (const selector of ['.quest-scroll-badge', '.side-quest-toggle-badge']) {
      const body = rule(selector);
      expect(body, selector).toContain('background: var(--island-train-ink);'); expect(body, selector).not.toMatch(/gradient/);
      // Fix pass 12 (BUG-001 dark 2.49/2.71): the words use a fixed light token; --color-surface turns navy and
      // --color-on-primary follows the learner's colour in dark mode.
      expect(body, selector).toContain('color: var(--color-on-gold);');
    }
    expect(token('color-on-gold')).toBe('#ffffff');
    expect(contrast(token('color-on-gold'), token('island-train-ink'))).toBeGreaterThanOrEqual(4.5);
  });
});

// Part 2 fix pass 3 (Impeccable B r6): the lobby sheet uses tokens, not raw colours that stay light in dark mode, and
// learner words are 14 px (--type-small) or more.
describe('fix pass 3: lobby sheet tokens and sizes', () => {
  const sheet = readFileSync(fileURLToPath(new URL('../student-lobby.css', import.meta.url)), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
  it('no raw hex colour in student-lobby.css', () => {
    expect(sheet.match(/#[0-9a-f]{3,8}\b/gi) ?? []).toEqual([]);
  });
  it('no learner text under 0.875rem (14 px)', () => {
    const small = [...sheet.matchAll(/font-size:\s*([\d.]+)(rem|px)/g)].filter(([, n, u]) => (u === 'rem' ? +n! * 16 : +n!) < 14).map(m => m[0]);
    expect(small).toEqual([]);
  });
});

// Part 2 fix pass 6 (Impeccable B r10 P1/P2): the lobby's landmarks are named through i18n, there is one banner, and the
// sheet keeps its shadows and scrims on token colours (no raw rgba that stays light-mode in dark).
describe('fix pass 6: lobby landmarks and colours', () => {
  const src = readFileSync(fileURLToPath(new URL('../StudentLobby.tsx', import.meta.url)), 'utf8');
  const sheet = readFileSync(fileURLToPath(new URL('../student-lobby.css', import.meta.url)), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
  it('no hard-coded English aria-label and no second banner landmark', () => {
    expect(src).not.toMatch(/aria-label="[A-Z][a-z]+ [a-z]+"/);
    expect(src).not.toContain('role="banner"');
  });
  it('no raw rgba() colour in student-lobby.css', () => {
    expect(sheet.match(/rgba\(/g) ?? []).toEqual([]);
  });
});

// Part 2 fix pass 7 (Impeccable A r10): the 3D sea chart reads as the target's parchment (s-courses-sea-old.png), not a teal
// sea under a grey wash: the paper wash carries at least 70% of each pixel and the grid is drawn in brown ink.
describe('fix pass 7: the 3D chart is parchment', () => {
  const pass = readFileSync(fileURLToPath(new URL('./seaChartPass.ts', import.meta.url)), 'utf8');
  it('the paper wash carries at least 70% of the picture', () => {
    const share = Number(pass.match(/mix\(c, mix\(land, water, sea\), ([\d.]+)\)/)?.[1] ?? 0);
    expect(share).toBeGreaterThanOrEqual(0.7);
  });
  it('grid lines are brown ink, not grey', () => {
    expect(pass).toMatch(/gridInk = vec3\(0\.4\d*, 0\.2\d*, 0\.1\d*\)/);
  });
});

// Part 2 fix pass 11 (r13 defect 8, Impeccable B r13): the lobby and map sheets use the semantic --color-* names (the
// raw palette names --ink/--surface skip the theme), and every corner from the radius tokens.
describe('fix pass 11: lobby and map sheets on semantic tokens', () => {
  for (const file of ['../student-lobby.css', './course-sea.css']) {
    const sheet = readFileSync(fileURLToPath(new URL(file, import.meta.url)), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
    it(`${file}: no raw palette token`, () => { expect(sheet.match(/var\(--(?:ink|surface|paper)\)/g) ?? []).toEqual([]); });
    it(`${file}: corners from the radius tokens (50% for circles)`, () => {
      expect([...sheet.matchAll(/border-radius:\s*([^;}]+)/g)].map(m => m[1]!.trim()).filter(v => !/^(?:var\(--radius|50%|inherit|0\b)/.test(v))).toEqual([]);
    });
  }
});

// Fix pass 13 (Impeccable B r14 P2): the dev-blog link words come from the i18n files, not the component.
describe('fix pass 13: dev-blog words through i18n', () => {
  it('StudentLobby has no hard-coded dev-blog text', () => {
    const lobby = readFileSync(fileURLToPath(new URL('../StudentLobby.tsx', import.meta.url)), 'utf8');
    // Only words inside string literals count (a code comment may name the link).
    expect(lobby).not.toMatch(/['"`][^'"`\n]*(Dev blog|บันทึกงาน)/);
  });
});
