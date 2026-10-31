// Desert REVISE (Relief 31 Oct 21:16 and 21:27): R1, the 3D stage's labels never touch, on the phone strip's 126 x 94 stage
// too (the label placer, the small stage's chip and CSS); R2, a reduced-motion Run shows the run's end at once and a pass
// never a miss (ReplayStage); m2, the goal's heading in Thai words; m3, Nana's clue stays until Pong stops. F1 (Relief
// 22:18): on the phone stage the clue and the goal's 50 both show before Run.
import { readFileSync } from 'node:fs';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import Stage3D, { BESIDE, MONITOR, SMALL, below, besideCross, dodge, grow, monitorsOver, place, slide } from './Stage3D.tsx';
import { DESERT_COPY, pongChip } from './scratch3d.ts';
import { runSprite, traceSprite } from './sprite.ts';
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

describe('FIX-V (Relief 1 Nov 00:07): no stage label comes within 4 px of a Scratch monitor', () => {
  /** The monitors as monitorsOver() hands them on: each box grown by MONITOR. */
  const grown = (raw: readonly Box[]) => raw.map(box => ({ x: box.x - MONITOR, y: box.y - MONITOR, w: box.w + 2 * MONITOR, h: box.h + 2 * MONITOR }));
  /** At least `gap` px apart. */
  const clear = (a: Box, b: Box, gap: number) => a.x + a.w + gap <= b.x || b.x + b.w + gap <= a.x || a.y + a.h + gap <= b.y || b.y + b.h + gap <= a.y;
  // Where CodeTask's monitors lie on the stage (from the canvas' top left; Relief's 1366x768 and 768x1024 shots): a row of
  // three at the PC's top left, a stack of three on the tablet's.
  const LAYOUTS = {
    row: { width: 576, height: 432, raw: [{ x: 7, y: 7, w: 137, h: 27 }, { x: 150, y: 7, w: 130, h: 27 }, { x: 287, y: 7, w: 130, h: 27 }], chip: 125 },
    stack: { width: 275, height: 206, raw: [{ x: 7, y: 7, w: 137, h: 27 }, { x: 7, y: 40, w: 137, h: 27 }, { x: 7, y: 73, w: 137, h: 27 }], chip: 110 },
  };

  it('reads the monitors that lie over the canvas, from its top left, grown by MONITOR (none on the phone, where they sit above it)', () => {
    const rect = (left: number, top: number, width: number, height: number) => ({ left, top, width, height, right: left + width, bottom: top + height });
    const canvas = { getBoundingClientRect: () => rect(100, 200, 576, 432) } as unknown as HTMLElement;
    const figureWith = (boxes: ReturnType<typeof rect>[]) => ({
      closest: (selector: string) => selector === '.pc-game' ? { querySelectorAll: () => boxes.map(box => ({ getBoundingClientRect: () => box })) } : null,
    }) as unknown as HTMLElement;
    expect(monitorsOver(canvas, figureWith([rect(107, 207, 137, 27), rect(250, 207, 130, 27)])))
      .toEqual(grown([{ x: 7, y: 7, w: 137, h: 27 }, { x: 150, y: 7, w: 130, h: 27 }]));
    // The phone: the boxes sit above the stage. A hidden box (no size) and one past the canvas count for nothing either.
    expect(monitorsOver(canvas, figureWith([rect(100, 150, 137, 27), rect(100, 120, 137, 27)]))).toEqual([]);
    expect(monitorsOver(canvas, figureWith([rect(107, 207, 0, 0), rect(700, 210, 50, 27)]))).toEqual([]);
    expect(monitorsOver(canvas, null)).toEqual([]);
  });

  it('moves the chip (and the view toggle) down past a row and a stack of monitors, and back when there is none', () => {
    for (const [name, { width, raw, chip: w }] of Object.entries(LAYOUTS)) {
      const chip = fake(w, 22, 8, 8), views = fake(141, 44, width - 149, 8);
      const [moved, toggle] = dodge([chip, views] as unknown as HTMLElement[], grown(raw), width);
      for (const monitor of raw) { expect(clear(moved!, monitor, 5), `${name} chip`).toBe(true); expect(clear(toggle!, monitor, 5), `${name} toggle`).toBe(true); }
      expect(apart(moved!, toggle!), name).toBe(true);
      expect(chip.style.transform, name).toBe(`translateY(${moved!.y - 8}px)`);
      expect(moved!.y, name).toBe(name === 'row' ? 39 : 105); // under the row's 34, under the stack's 100
      // With no monitor over the stage nothing moves (the phone, and every other lesson).
      expect(dodge([chip, views] as unknown as HTMLElement[], [], width)).toEqual([{ x: 8, y: 8, w, h: 22 }, { x: width - 149, y: 8, w: 141, h: 44 }]);
      expect(chip.style.transform).toBe(''); expect(views.style.transform).toBe('');
    }
    // A box already clear of the monitors stays where it is.
    expect(below({ x: 430, y: 8, w: 141, h: 44 }, grown(LAYOUTS.row.raw))).toEqual({ x: 430, y: 8, w: 141, h: 44 });
  });

  it('slides the 768 x 1024 toggle sideways in its corner off the monitors, and moves a corner down only when sliding cannot clear it', () => {
    // Relief 1 Nov 01:26 item 3: the 273 px canvas, the stack's monitors grown to x 140, the toggle at x 138 (right: 8 px).
    const raw = [{ x: 7, y: 7, w: 130, h: 27 }, { x: 7, y: 40, w: 130, h: 27 }, { x: 7, y: 73, w: 130, h: 27 }];
    const chip = fake(110, 22, 8, 8), views = fake(127, 46, 138, 8);
    const [moved, toggle] = dodge([chip, views] as unknown as HTMLElement[], grown(raw), 273);
    expect(views.style.transform).toBe('translateX(4px)'); expect(toggle).toEqual({ x: 142, y: 8, w: 127, h: 46 });
    expect(toggle!.x + toggle!.w).toBeLessThanOrEqual(273 - 4);
    for (const monitor of raw) expect(clear(toggle!, monitor, 5)).toBe(true);
    // The chip has no room to its left, so it still moves down past the stack; the two never touch.
    expect(chip.style.transform).toBe(`translateY(${moved!.y - 8}px)`); expect(moved!.y).toBe(105); expect(apart(moved!, toggle!)).toBe(true);
    // The wider stack layout's toggle has 4 px to slide and needs 24, so it moves down as before.
    expect(slide({ x: 126, y: 8, w: 141, h: 44 }, grown(LAYOUTS.stack.raw), 275)).toBeNull();
    // Off the stage's middle to the left, a corner slides left.
    expect(slide({ x: 20, y: 8, w: 40, h: 20 }, [{ x: 55, y: 0, w: 30, h: 30 }], 273)).toEqual({ x: 13, y: 8, w: 40, h: 20 });
  });

  it('keeps every shown label (Pong\'s bubble, the miss, Nana, Camp, the ruler) 4 px clear of the monitors, at any moment of a walk', () => {
    let seed = 11;
    const rand = () => (seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648;
    const between = (lo: number, hi: number) => lo + rand() * (hi - lo);
    for (const [name, { width, height, raw, chip: w }] of Object.entries(LAYOUTS)) {
      const monitors = grown(raw);
      for (let frame = 0; frame < 300; frame++) {
        const chip = fake(w, 22, 8, 8), views = fake(141, 44, width - 149, 8);
        const corners = dodge([chip, views] as unknown as HTMLElement[], monitors, width);
        // Anchors anywhere, half of them over the monitors' corner of the stage.
        const near = () => rand() < 0.5 ? { x: between(0, 160), y: between(0, 110) } : { x: between(0, width), y: between(0, height) };
        const [pong, nana, camp] = [near(), near(), near()];
        const els = [fake(between(60, 118), between(20, 46)), fake(between(50, 118), between(18, 36)), fake(between(60, 118), between(20, 46)), fake(48, 18),
          fake(26, 18), fake(26, 18), fake(26, 18)];
        const labels: Labels = [
          label(els[0]!, pong.x, pong.y, 'above'), label(els[1]!, pong.x, pong.y + 20, 'below', undefined, rand() < 0.5),
          label(els[2]!, nana.x, nana.y, 'above'), label(els[3]!, camp.x, camp.y, 'above'),
          ...[0, 1, 2].map(i => label(els[4 + i]!, between(0, width), between(0, height), 'below')),
        ];
        place(labels, [], width, height, '', [...monitors, ...corners]);
        const shown = els.map(boxOf).filter((box): box is Box => !!box);
        for (const box of shown) {
          for (const monitor of raw) expect(clear(box, monitor, 4), `${name} frame ${frame}`).toBe(true);
          for (const corner of corners) expect(apart(box, corner), `${name} frame ${frame}`).toBe(true);
          expect(box.x).toBeGreaterThanOrEqual(4); expect(box.x + box.w).toBeLessThanOrEqual(width - 4 + 0.1);
        }
        for (let i = 0; i < shown.length; i++) for (const other of shown.slice(i + 1)) expect(apart(shown[i]!, other)).toBe(true);
      }
    }
  });

  it('places as before with no monitor over the stage', () => {
    const a = [fake(110, 30), fake(48, 18)], b = [fake(110, 30), fake(48, 18)];
    const chip = fake(125, 22, 8, 8) as unknown as HTMLElement;
    const key = place([label(a[0]!, 60, 40, 'above'), label(a[1]!, 70, 60, 'above')], [chip], 576, 432, '');
    expect(place([label(b[0]!, 60, 40, 'above'), label(b[1]!, 70, 60, 'above')], [chip], 576, 432, '', [])).toBe(key);
    expect(b.map(boxOf)).toEqual(a.map(boxOf));
  });

  it('shows where every run starts in the monitors until the child\'s own Run (x 0, y 0, direction 90), on a sprite\'s boxes only', () => {
    // The L1 fix step's starter: its first step holds the stage's start, before its first block.
    expect(traceSprite(spriteSamples[0]!.program)[0]!.vars).toEqual({ 'x position': '0', 'y position': '0', direction: '90' });
    const source = readFileSync(new URL('../pycode/CodeTask.tsx', import.meta.url), 'utf8');
    expect(source).toContain('const first = blocks && !ran && !passed && !verdict?.correct && steps ? steps[0]!.vars : null;');
    expect(source).toContain('const start = first && Object.keys(first).length ? first : null;');
    expect(source).toContain('const before = !start && steps && runner.at > 0 ? steps[runner.at - 1]!.vars : null;');
    expect(source).toContain('const names = start ? Object.entries(start) : now ? Object.entries(now.vars) : [];');
  });

  it('PHONE-02: keeps the phone stage\'s first-look clue 4 px off Pong at 13 px type, with the goal\'s 50 still shown (F1)', () => {
    // Relief 1 Nov 01:26 item 2: Pong at camp on 126 x 94, and the room under his feet (y 53 to 90), grown by 2 as arrange() keeps it.
    const pong = { x: 57, y: 41, w: 8, h: 8 }, off = [grow(pong, 2)], nana = { x: 3.6, y: 50.8 };
    for (const tick of [{ x: 99.5, y: 54.6 }, { x: 99.6, y: 56.7 }]) {
      // English in two 14 px lines of 13 px type (118 x 36), Thai in one line (114 x 25).
      for (const [w, h] of [[118, 36], [114, 25]] as const) {
        const chip = fake(70, 18, 4, 4), clue = fake(w, h), fifty = fake(26, 18);
        place([{ ...label(clue, nana.x, nana.y, 'top'), clear: off }, { ...label(fifty, tick.x, tick.y, 'below', 32), clear: off }], [chip as unknown as HTMLElement], 126, 94, '');
        const said = boxOf(clue)!, mark = boxOf(fifty)!;
        expect(said).not.toBeNull(); expect(clear(said, pong, 4), `${w} clue`).toBe(true); expect(said.y).toBeGreaterThanOrEqual(53); expect(said.y + said.h).toBeLessThanOrEqual(90);
        expect(mark, `${w} 50`).not.toBeNull(); expect(fifty.has('data-dropped')).toBe(false);
        expect(apart(said, mark)).toBe(true); expect(clear(mark, pong, 4)).toBe(true); expect(apart(mark, { x: 4, y: 4, w: 70, h: 18 })).toBe(true);
      }
    }
    // The 42 px clue (line-height 1.3) has no room there: it would be dropped, so arrange() places it as before instead.
    const chip = fake(70, 18, 4, 4), tall = fake(118, 42);
    place([{ ...label(tall, nana.x, nana.y, 'top'), clear: off }], [chip as unknown as HTMLElement], 126, 94, '');
    expect(tall.has('data-dropped')).toBe(true);
    const source = readFileSync(new URL('./Stage3D.tsx', import.meta.url), 'utf8');
    expect(source).toContain('const { pong, cross } = frame.boxes, early = small && firstLook.current, guard = pong && (cross || early) ? [grow(pong, 2)] : [];');
    expect(source).toContain("const said = nanaSays.current, tight = early && lang.current !== 'th' ? '14px' : '';");
    expect(source).toContain("if (early && guard.length && key !== laid && said?.hasAttribute('data-dropped')) place(labels([]), [], width, height, '', avoid);");
    expect(source).not.toContain('besidePong');
  });
});

describe('FIX-V hold (Relief 1 Nov 01:26 item 1): no label covers the cross, which reads as a cross at both wrong stops', () => {
  /** At least `gap` px apart. */
  const clear = (a: Box, b: Box, gap: number) => a.x + a.w + gap <= b.x || b.x + b.w + gap <= a.x || a.y + a.h + gap <= b.y || b.y + b.h + gap <= a.y;
  // Where the scene puts Pong and the cross (the bars' corners on screen) at the x 70 and x 0 stops, on the phone's 126 x 94
  // and the PC's 576 x 432 (Relief's 390x844 and 1366x768 shots), with the miss label's anchor at the cross's near edge.
  const STOPS = {
    'phone x 70': { width: 126, height: 94, pong: { x: 100, y: 41, w: 6, h: 8 }, cross: { x: 96, y: 51, w: 14, h: 12 }, ticks: [{ x: 99.5, y: 54.6 }] },
    'phone x 0': { width: 126, height: 94, pong: { x: 86, y: 41, w: 6, h: 8 }, cross: { x: 82, y: 51, w: 14, h: 12 }, ticks: [{ x: 99.5, y: 54.6 }] },
    'pc x 70': { width: 576, height: 432, pong: { x: 451, y: 190, w: 18, h: 36 }, cross: { x: 446, y: 230, w: 28, h: 20 }, ticks: [{ x: 399, y: 223 }, { x: 434, y: 223 }, { x: 469, y: 223 }] },
    'pc x 0': { width: 576, height: 432, pong: { x: 389, y: 190, w: 18, h: 36 }, cross: { x: 384, y: 230, w: 28, h: 20 }, ticks: [{ x: 364, y: 223 }, { x: 399, y: 223 }, { x: 434, y: 223 }] },
  };

  it('keeps the small stage\'s miss label beside the cross, on its wider side', () => {
    expect(besideCross(STOPS['phone x 70'].cross, 126)).toBe('89px');
    expect(besideCross(STOPS['phone x 0'].cross, 126)).toBe('75px');
    // Less than BESIDE on both sides: the label wraps as before.
    expect(BESIDE).toBe(56); expect(besideCross({ x: 50, y: 51, w: 14, h: 12 }, 126)).toBe('');
  });

  it('places every label off the cross and 4 px off Pong at the x 70 and x 0 stops, in English and Thai', () => {
    for (const [name, { width, height, pong, cross, ticks }] of Object.entries(STOPS)) {
      const small = width < SMALL, room = small ? Number.parseFloat(besideCross(cross, width)) : 160, off = [grow(pong, 2)];
      const feet = { x: cross.x + cross.w / 2, y: cross.y + cross.h };
      // The miss label in two lines or three at that width (English) and in one line (Thai); Nana's clue after Run.
      for (const [w, h] of [[Math.min(room, 118), 40], [Math.min(room, 118), 59], [Math.min(room, 96), 25]] as const) {
        const chip = fake(small ? 70 : 125, small ? 18 : 22, small ? 4 : 8, small ? 4 : 8), miss = fake(w, h), nana = fake(118, h === 25 ? 25 : 42);
        const marks = ticks.map(() => fake(small ? 26 : 22, small ? 18 : 22));
        place([
          { ...label(miss, feet.x, feet.y, 'below'), clear: off }, { ...label(nana, 3.6, 50.8, small ? 'top' : 'above'), clear: off },
          // While the cross shows, a ruler number keeps within 32 px of its tick or drops (on every stage).
          ...ticks.map((tick, i) => ({ ...label(marks[i]!, tick.x, tick.y, 'below', 32), clear: off })),
        ], [chip as unknown as HTMLElement], width, height, '', [cross]);
        // The miss label always shows (the earlier labels win), the cross stays bare, and nothing sits on Pong.
        const said = boxOf(miss)!;
        expect(said, `${name} ${w}x${h} miss`).not.toBeNull();
        for (const el of [miss, nana, ...marks]) {
          const box = boxOf(el); if (!box) continue;
          expect(apart(box, cross), `${name} ${w}x${h}`).toBe(true); expect(clear(box, pong, 4), `${name} ${w}x${h}`).toBe(true);
          expect(box.x).toBeGreaterThanOrEqual(4); expect(box.x + box.w).toBeLessThanOrEqual(width - 4 + 0.1); expect(box.y + box.h).toBeLessThanOrEqual(height - 4 + 0.1);
        }
        // On the PC there is room under the cross, so the miss label stays below it as before.
        if (!small) expect(said.y, name).toBeGreaterThanOrEqual(cross.y + cross.h);
      }
    }
  });

  it('hands the cross\'s box to the label placer and marks it for the probe', () => {
    const source = readFileSync(new URL('./Stage3D.tsx', import.meta.url), 'utf8');
    expect(source).toContain('const avoid = [...monitors, ...dodge([chip.current, views.current], monitors, width), ...(cross ? [cross] : [])];');
    expect(source).toContain("const tag = missTag.current, room = small && cross ? besideCross(cross, width) : '';");
    expect(source).toContain('mark(crossBox.current, frame.boxes.cross);');
    expect(source).toContain('...rulerLabels(numbers.current, frame.ruler, aim.current, small, !!cross).map(each => ({ ...each, clear: off })),');
    expect(source).toContain('const reach = small || near ? MARK_REACH : undefined;');
    expect(source).toContain('<span ref={crossBox} className="stage3d-actor" data-actor="cross"/>');
  });
});
