// Desert REVISE (Relief 31 Oct 21:16 and 21:27): R1, the 3D stage's labels never touch, on the phone strip's 126 x 94 stage
// too (the label placer, the small stage's chip and CSS); R2, a reduced-motion Run shows the run's end at once and a pass
// never a miss (ReplayStage); m2, the goal's heading in Thai words; m3, Nana's clue stays until Pong stops. F1 (Relief
// 22:18): on the phone stage the clue and the goal's 50 both show before Run.
import { readFileSync } from 'node:fs';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import Stage3D, { SMALL, place } from './Stage3D.tsx';
import { DESERT_COPY, pongChip } from './scratch3d.ts';
import { runSprite } from './sprite.ts';
import { spriteSamples } from './samples.ts';
import type { BlockRunResult } from './program.ts';

type Labels = Parameters<typeof place>[0];
type Seat = Labels[number]['seat'];
/** A label element as place() reads and writes it: its size and place, its style and its attributes. */
const fake = (w: number, h: number, left = 0, top = 0) => {
  const attrs = new Set<string>();
  return {
    offsetWidth: w, offsetHeight: h, offsetLeft: left, offsetTop: top, style: {} as Record<string, string>,
    setAttribute: (name: string) => { attrs.add(name); }, removeAttribute: (name: string) => { attrs.delete(name); }, has: (name: string) => attrs.has(name),
  };
};
type Fake = ReturnType<typeof fake>;
const label = (el: Fake, x: number, y: number, seat: Seat, reach?: number, on = true) => ({ el: el as unknown as HTMLElement, at: { x, y, on }, seat, reach });
/** Where place() put a label (null: hidden). */
const boxOf = (el: Fake) => {
  if (el.style.visibility !== 'visible') return null;
  const [, x, y] = el.style.transform!.match(/translate\((-?[\d.]+)px, (-?[\d.]+)px\)/)!.map(Number);
  return { x: x!, y: y!, w: el.offsetWidth, h: el.offsetHeight };
};
type Box = NonNullable<ReturnType<typeof boxOf>>;
/** At least 2 px apart (place() keeps 2; 0.1 for its one-decimal translate). */
const apart = (a: Box, b: Box) => a.x + a.w + 1.9 <= b.x || b.x + b.w + 1.9 <= a.x || a.y + a.h + 1.9 <= b.y || b.y + b.h + 1.9 <= a.y;

describe('R1: the labels never touch, on the phone strip\'s 126 x 94 stage too', () => {
  it('hides a label that cannot clear the earlier ones within its reach, and says data-dropped', () => {
    const first = fake(120, 40), second = fake(120, 40);
    place([label(first, 63, 47, 'above'), label(second, 63, 47, 'above', 32)], [], 126, 94, '');
    expect(boxOf(first)).toEqual({ x: 4, y: 7, w: 120, h: 40 });
    expect(boxOf(second)).toBeNull(); expect(second.has('data-dropped')).toBe(true);
    // With no reach it moves under the first one, and is not dropped any more.
    const free = fake(120, 40);
    place([label(first, 63, 47, 'above'), label(free, 63, 47, 'above')], [], 126, 94, '');
    expect(boxOf(free)).toEqual({ x: 4, y: 50, w: 120, h: 40 }); expect(free.has('data-dropped')).toBe(false);
    expect(apart(boxOf(first)!, boxOf(free)!)).toBe(true);
  });

  it('hides a label whose anchor is off screen without calling it dropped', () => {
    const off = fake(40, 18); off.setAttribute('data-dropped');
    place([label(off, 10, 10, 'above', undefined, false)], [], 126, 94, '');
    expect(off.style.visibility).toBe('hidden'); expect(off.has('data-dropped')).toBe(false);
  });

  it('keeps Nana\'s two-line clue on screen under the chip before Run, the first label after Run too', () => {
    for (const [x, y] of [[20, 30], [63, 47], [110, 80], [4, 90]] as const) {
      const chip = fake(70, 18, 4, 4), clue = fake(118, 46);
      place([label(clue, x, y, 'above')], [chip as unknown as HTMLElement], 126, 94, '');
      const box = boxOf(clue)!;
      expect(box).not.toBeNull(); expect(apart(box, { x: 4, y: 4, w: 70, h: 18 })).toBe(true);
      expect(box.y).toBeGreaterThanOrEqual(4); expect(box.y + box.h).toBeLessThanOrEqual(90);
    }
  });

  it('F1: shows the clue and the goal\'s 50 together before Run on the phone stage, in English\'s two lines and Thai\'s one', () => {
    // Where the scene puts them on 126 x 94 (fitCamera, play and bird's-eye views): Nana at the left edge, the x 50 tick.
    const nana = { x: 3.6, y: 50.8 };
    for (const tick of [{ x: 99.5, y: 54.6 }, { x: 99.6, y: 56.7 }]) {
      for (const h of [46, 42, 29, 25]) {
        const chip = fake(70, 18, 4, 4), clue = fake(118, h), fifty = fake(26, 18);
        place([label(clue, nana.x, nana.y, 'top'), label(fifty, tick.x, tick.y, 'below', 32)], [chip as unknown as HTMLElement], 126, 94, '');
        const said = boxOf(clue)!, mark = boxOf(fifty)!;
        expect(said).toMatchObject({ x: 4, y: 24 }); expect(mark).not.toBeNull(); expect(fifty.has('data-dropped')).toBe(false);
        expect(apart(said, mark)).toBe(true); expect(mark.y + mark.h).toBeLessThanOrEqual(90);
      }
    }
    // The cause: seated above Nana, the 46 px clue came down to 24.8 and left the 50 no room within its 32 px.
    const chip = fake(70, 18, 4, 4), clue = fake(118, 46), fifty = fake(26, 18);
    place([label(clue, nana.x, nana.y, 'above'), label(fifty, 99.5, 54.6, 'below', 32)], [chip as unknown as HTMLElement], 126, 94, '');
    expect(fifty.has('data-dropped')).toBe(true);
  });

  it('never lets two shown labels touch, nor the chip, at any moment of a walk, on small and large stages', () => {
    let seed = 7;
    const rand = () => (seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648;
    const between = (lo: number, hi: number) => lo + rand() * (hi - lo);
    for (const [width, height] of [[126, 94], [300, 225], [480, 360]] as const) {
      const small = width < SMALL;
      for (let frame = 0; frame < 300; frame++) {
        const pong = { x: between(0, width), y: between(0, height) }, nana = { x: between(0, width), y: between(0, height) };
        const els = [fake(between(60, 118), between(20, 46)), fake(between(50, 118), between(18, 36)), fake(between(60, 118), between(20, 46)), fake(48, 18),
          fake(26, 18), fake(26, 18), fake(26, 18)];
        const labels: Labels = [
          label(els[0]!, pong.x, pong.y - 20, 'above'), label(els[1]!, pong.x, pong.y, 'below', undefined, rand() < 0.5),
          label(els[2]!, nana.x, nana.y - 24, small ? 'top' : 'above'), label(els[3]!, between(0, width), between(0, height), 'above', undefined, !small),
          ...[0, 1, 2].map(i => label(els[4 + i]!, between(0, width), height * 0.8, 'below', small ? 32 : undefined)),
        ];
        const chip = fake(small ? 70 : 120, 18, 4, 4), views = fake(small ? 0 : 141, 44, width - 149, 8);
        place(labels, [chip, views] as unknown as HTMLElement[], width, height, '');
        const shown = els.map(boxOf).filter((box): box is Box => !!box);
        const fixed = [{ x: 4, y: 4, w: chip.offsetWidth, h: 18 }, ...(small ? [] : [{ x: width - 149, y: 8, w: 141, h: 44 }])];
        for (let i = 0; i < shown.length; i++) {
          for (const other of [...shown.slice(i + 1), ...fixed]) expect(apart(shown[i]!, other)).toBe(true);
        }
        // Every label is shown, dropped or off screen; Pong's bubble, placed first, is never dropped.
        for (const el of els) expect(el.style.visibility === 'visible' || el.style.visibility === 'hidden').toBe(true);
        expect(boxOf(els[0]!)).not.toBeNull();
      }
    }
  });

  it('gives the small stage its chip without Pong\'s name, and its CSS: the chip at the edge, the toggle out, bubbles across', () => {
    expect(pongChip(70, 0, 'en', true)).toBe('x: 70  y: 0');
    expect(pongChip(70, 0, 'th', true)).toBe('x: 70  y: 0');
    expect(pongChip(70, 0, 'th')).toBe(`${DESERT_COPY.th.pong}  x: 70  y: 0`);
    expect(SMALL).toBe(200);
    const css = readFileSync(new URL('./stage3d.css', import.meta.url), 'utf8');
    const small = css.slice(css.indexOf(`@container (max-width:${SMALL - 1}px){`));
    expect(small.length).toBeLessThan(css.length);
    const rules = small.slice(0, small.indexOf('\n}'));
    for (const rule of ['.stage3d-chip{left:4px;top:4px}', '.stage3d-views{display:none}', '.stage3d-bubble{max-width:calc(100cqw - 8px);padding:.15em .5em}',
      '.stage3d-miss{max-width:calc(100cqw - 8px);white-space:normal;text-align:center;text-wrap:balance}']) expect(rules).toContain(rule);
  });
});

describe('R2: a reduced-motion Run shows the run\'s end at once, and a pass never a miss', () => {
  afterEach(() => { vi.unstubAllGlobals(); });
  const sample = runSprite(spriteSamples[0]!.program);
  // The L1 fix step's replay: camp, the go to 100, then where the change of x left Pong.
  const frames = (end: number) => [0, 100, end].map((x, i) => ({ sprite: { ...sample.sprite, x, y: 0, direction: 90, saying: '' }, strokes: [],
    walks: [[[0, 0]], [[0, 0], [100, 0]], [[0, 0], [100, 0], [end, 0]]].slice(0, i + 1) as [number, number][][] }));
  const run = (end: number) => ({ kind: 'ok', out: '', error: null, timedOut: false, frames: frames(end) }) as unknown as BlockRunResult;
  const motion = (reduce: boolean) => vi.stubGlobal('window', { location: { search: '' }, matchMedia: (query: string) => ({ matches: reduce && query.includes('reduce') }) });
  const stage = async (end: number, extra: { cheer?: boolean; notYet?: boolean; quiet?: boolean; lesson?: string; at?: number } = {}) => {
    const { ReplayStage } = await import('./engine.tsx');
    const { at = 0, lesson = 'hkico-sc1-l1', ...rest } = extra;
    return renderToStaticMarkup(createElement(ReplayStage, { run: run(end), at, label: 'Stage', goal: ['x: 50, y: 0, direction: 90'], lesson, step: 'fix', locale: 'en', ...rest }));
  };

  it('shows Pong at his end spot and the end state on the Run\'s first frame', async () => {
    motion(true);
    const right = await stage(50);
    expect(right).toContain('data-oasis="found"'); expect(right).not.toContain('data-miss');
    const wrong = await stage(70);
    expect(wrong).toContain('data-oasis="wrong"'); expect(wrong).toContain('data-miss="20 steps too far"');
    // The same as the replay's last frame.
    expect(right).toBe(await stage(50, { at: 2 }));
  });

  it('a pass (the right Check) shows the oasis, never a miss', async () => {
    motion(true);
    const html = await stage(50, { cheer: true });
    expect(html).toContain('data-oasis="found"'); expect(html).not.toContain('data-miss'); expect(html).not.toContain('sprite-stage-cross');
  });

  it('leaves the moving replay, the quiet first look and every other lesson as they were', async () => {
    motion(false);
    expect(await stage(50)).toContain('data-oasis="storm"');
    motion(true);
    expect(await stage(50, { quiet: true })).toContain('data-oasis="storm"');
    expect(await stage(50, { lesson: 'hkico-sc1-l2' })).not.toBe(await stage(50, { lesson: 'hkico-sc1-l2', at: 2 }));
  });

  it('follows the child\'s own step once they move the replay (the run and its first step are kept apart)', () => {
    const source = readFileSync(new URL('./engine.tsx', import.meta.url), 'utf8');
    expect(source).toContain('if (seen.run !== run) setOpened(seen = { run, at, moved: false });');
    expect(source).toContain('else if (!seen.moved && at !== seen.at) setOpened(seen = { ...seen, moved: true });');
    expect(source).toContain('const shown = stage3dOf(lesson) && !quiet && !seen.moved && reducedMotion() ? Infinity : at;');
  });
});

describe('m2 and m3: the goal heading in Thai words, and Nana\'s clue until Pong stops', () => {
  const sprite = runSprite(spriteSamples[0]!.program);
  const html = (locale: 'en' | 'th') => renderToStaticMarkup(createElement(Stage3D, {
    run: { ...sprite, walks: [[[0, 0]]] }, label: 'Stage', world: 'path', step: 'fix', goal: { x: 50, y: 0, direction: 90 }, locale, onLost: () => {},
  }));

  it('says the goal\'s direction in the reader\'s words', () => {
    expect(html('en')).toContain('; goal x 50, y 0, direction 90');
    // The goal's part only: the sprite's own line (stageTextTh) is GPT's half of m2 (Relief 21:41 split).
    expect(html('th')).toContain('; จุดหมายคือ x 50, y 0, ทิศทาง 90;');
  });

  it('keeps the storm\'s clue while Pong walks: the verdict line waits for him to stop', () => {
    const source = readFileSync(new URL('./Stage3D.tsx', import.meta.url), 'utf8');
    expect(source).toContain("nanaLine(seen.settled ? state : 'storm', goalAt, end, locale, notYet)");
  });
});
