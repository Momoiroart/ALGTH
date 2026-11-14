// 25a (Owner 10 Nov 07:00): the 2D desert for HKICO Scratch sc1-l2..l4, the fallback when the 3D desert cannot run
// (reduced motion, Lite, no WebGL, a small phone). Each lesson keeps sc1-l1's desert and adds its own game's marks.
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { SpriteStage } from './SpriteStage.tsx';
import type { Point } from './sprite.ts';

type Extra = Partial<Parameters<typeof SpriteStage>[0]>;
type Rect = [x: number, y: number, w: number, h: number];
const run = (x: number, y: number, direction: number, walks: Point[][] = []) =>
  ({ sprite: { x, y, direction, saying: '' }, strokes: [], walks });
const stage = (r: ReturnType<typeof run>, extra: Extra = {}) =>
  renderToStaticMarkup(<SpriteStage run={r} label="Stage" world="dock" step="write" goal={{ x: 40, y: 60, direction: 90 }} desert size={480} {...extra}/>);
const compassTags = (html: string) => [...html.matchAll(/data-compass="(-?\d+)"( data-facing="true")?><rect x="(-?[\d.]+)" y="(-?[\d.]+)" width="([\d.]+)" height="([\d.]+)"/g)]
  .map(m => ({ mark: Number(m[1]), facing: !!m[2], box: m.slice(3).map(Number) as Rect }));
const stoneTags = (html: string) => [...html.matchAll(/data-stone="(\d+)"><rect x="(-?[\d.]+)" y="(-?[\d.]+)" width="([\d.]+)" height="([\d.]+)"/g)]
  .map(m => ({ n: Number(m[1]), box: m.slice(2).map(Number) as Rect }));
const stoneSpots = (html: string) => [...html.matchAll(/<g transform="translate\((-?[\d.]+) (-?[\d.]+)\)"><circle r="22"/g)].map(m => [Number(m[1]), Number(m[2])]);
const signs = (html: string) => [...html.matchAll(/data-sign="([^"]+)"><rect x="(-?[\d.]+)" y="(-?[\d.]+)" width="([\d.]+)" height="([\d.]+)"/g)]
  .map(m => ({ line: m[1], box: m.slice(2).map(Number) as Rect }));
const allTags = (html: string) => [...html.matchAll(/data-(?:miss|ruler|nana|compass|stone|sign)="[^"]+"(?: data-facing="true")?><rect x="(-?[\d.]+)" y="(-?[\d.]+)" width="([\d.]+)" height="([\d.]+)"/g)]
  .map(m => m.slice(1).map(Number) as Rect);
const apart = ([ax, ay, aw, ah]: Rect, [bx, by, bw, bh]: Rect) => ax + aw <= bx || bx + bw <= ax || ay + ah <= by || by + bh <= ay;

describe('sc1-l2 Pong\'s trail walk (world dock): the compass in the sand and Pong\'s tracks', () => {
  it('draws the compass round Pong with 0 up, 90 right, 180 down and -90 left, and the needle along his direction', () => {
    const html = stage(run(0, 0, 0));
    expect(html).toContain('<g class="sprite-stage-compass" data-direction="0"><circle cx="0" cy="0" r="58"');
    const tags = compassTags(html);
    expect(tags.map(t => t.mark).sort((a, b) => a - b)).toEqual([-90, 0, 90, 180]);
    const middle = (mark: number) => { const [x, y, w, h] = tags.find(t => t.mark === mark)!.box; return [x + w / 2, y + h / 2]; };
    const [upX, upY] = middle(0), [rightX, rightY] = middle(90), [downX, downY] = middle(180), [leftX, leftY] = middle(-90);
    expect(upY).toBeLessThan(-58); expect(Math.abs(upX)).toBeLessThan(1);
    expect(rightX).toBeGreaterThanOrEqual(58); expect(Math.abs(rightY)).toBeLessThan(1);
    expect(downY).toBeGreaterThanOrEqual(58); expect(Math.abs(downX)).toBeLessThan(1);
    expect(leftX).toBeLessThanOrEqual(-58); expect(Math.abs(leftY)).toBeLessThan(1);
    // The needle points up (direction 0): its tip 70 units above Pong.
    expect(html).toContain('<path d="M0 -70L8 -54L-8 -54Z" fill="#b5462a"');
    // Only the number Pong faces is lit (as on the 3D stage).
    expect(tags.filter(t => t.facing).map(t => t.mark)).toEqual([0]);
    expect(html).toContain('data-compass="0" data-facing="true"><rect');
    expect(html).toMatch(/data-facing="true"><rect [^>]*fill="#ffe7a6" stroke="#b5462a" stroke-width="2.5"/);
  });

  it('puts the number Pong faces by the needle\'s tip (beyond it where clear), and keeps every number off Pong and off the other labels', () => {
    for (const direction of [0, 90, 180, -90]) {
      const html = stage(run(0, 0, direction));
      const facing = compassTags(html).find(t => t.mark === direction)?.box;
      expect(facing, `direction ${direction}: the number Pong faces is always shown`).toBeDefined();
      const [fx, fy, fw, fh] = facing!;
      const [vx, vy] = [Math.round(Math.sin(direction * Math.PI / 180)), Math.round(-Math.cos(direction * Math.PI / 180))];
      // The tip sits 70 units out: the lit number never covers it and stays within 45 units of it.
      const [tipX, tipY] = [vx * 70, vy * 70];
      expect(tipX >= fx && tipX <= fx + fw && tipY >= fy && tipY <= fy + fh, `direction ${direction}`).toBe(false);
      expect(Math.hypot(fx + fw / 2 - tipX, fy + fh / 2 - tipY), `direction ${direction}`).toBeLessThan(45);
      // Up, right and left are clear, so the number sits straight beyond the tip; down meets the ruler's 0, so beside it.
      const near = vx > 0 ? fx : vx < 0 ? -(fx + fw) : vy > 0 ? fy : -(fy + fh);
      if (direction !== 180) expect(near, `direction ${direction}`).toBeGreaterThan(70);
      const tags = allTags(html), pong: Rect = [-42, -35, 84, 67];
      for (const tag of compassTags(html)) expect(apart(tag.box, pong), `direction ${direction} ${tag.mark}`).toBe(true);
      tags.forEach((a, i) => tags.slice(i + 1).forEach(b => expect(apart(a, b), `direction ${direction}`).toBe(true)));
    }
  });

  it('leaves out a number that would leave the stage, and shows no numbers on the phone\'s small stage', () => {
    const edge = stage(run(200, 0, 90));
    expect(compassTags(edge).map(t => t.mark)).not.toContain(90);
    const phone = stage(run(0, 0, 0), { size: 128 });
    expect(phone).toContain('class="sprite-stage-compass"');
    expect(compassTags(phone)).toEqual([]);
  });

  it('leaves Pong\'s tracks along each move: a print every 16 units on alternate sides, none before a run', () => {
    const html = stage(run(100, 100, 90, [[[0, 0], [0, 100], [100, 100]]]));
    expect(html).toContain('data-prints="12"');
    // The first print 8 units up the first move, 4 units to one side; the second 24 up, on the other side.
    expect(html).toContain('<ellipse cx="4" cy="-8" rx="4.2" ry="2.4" transform="rotate(-90 4 -8)"></ellipse><ellipse cx="-4" cy="-24"');
    expect(stage(run(0, 0, 0))).not.toContain('sprite-stage-prints');
    expect(stage(run(100, 100, 90, [[[0, 0], [0, 100], [100, 100]]]), { quiet: true })).not.toContain('sprite-stage-prints');
  });

  it('keeps sc1-l1\'s wrong stops out of the storm: sc1-l2 shares the step ids but not those stops', () => {
    expect(stage(run(-200, 0, 90))).toContain('<rect x="0" y="-120" width="80" height="180" rx="18"');
    expect(stage(run(-200, 0, 90), { world: 'lantern' })).toContain('<rect x="-20" y="-120" width="100" height="180" rx="18"');
  });

  it('leaves sc1-l1 (lantern) as it was: no compass, no tracks and no stones', () => {
    const html = stage(run(0, 0, 0, [[[0, 0], [0, 100]]]), { world: 'lantern' });
    expect(html).not.toContain('sprite-stage-compass');
    expect(html).not.toContain('sprite-stage-prints');
    expect(html).not.toContain('data-compass');
    expect(html).not.toContain('sprite-stage-stones');
  });
});

describe('sc1-l3 Pong\'s glowing trail (world path): a glowing stone where each move ended, numbered in order', () => {
  // repeat 4 { move 60; turn right 90 } from the start: a square, back where Pong began.
  const square: Point[][] = [[[0, 0], [60, 0], [60, -60], [0, -60], [0, 0]]];
  const path = (r: ReturnType<typeof run>, extra: Extra = {}) => stage(r, { world: 'path', ...extra });

  it('lights one stone where each move ended, with the glow, and numbers them 1, 2, 3, 4', () => {
    const html = path(run(0, 0, 0, square));
    expect(html).toContain('<g class="sprite-stage-stones" data-stones="4">');
    expect(stoneSpots(html)).toEqual([[60, 0], [60, 60], [0, 60], [0, 0]]);
    expect(html).toMatch(/<circle r="22" fill="url\(#[^)]+g\)"/);
    expect(stoneTags(html).map(t => t.n)).toEqual([1, 2, 3, 4]);
    // No compass or tracks: those are sc1-l2's.
    expect(html).not.toContain('sprite-stage-compass');
    expect(html).not.toContain('sprite-stage-prints');
  });

  it('puts each number by its stone, or just past Pong where the stone is under him, off Pong and off every other label', () => {
    const html = path(run(0, 0, 0, square));
    const spots = stoneSpots(html), pong: Rect = [-42, -35, 84, 67];
    for (const { n, box } of stoneTags(html)) {
      const [x, y] = spots[n - 1], [bx, by, bw, bh] = box;
      expect(apart(box, pong), `stone ${n}`).toBe(true);
      expect(bx >= -238 && bx + bw <= 238 && by >= -178 && by + bh <= 178, `stone ${n}`).toBe(true);
      expect(Math.hypot(bx + bw / 2 - x, by + bh / 2 - y), `stone ${n} sits by its stone`).toBeLessThan(65);
    }
    const tags = allTags(html);
    tags.forEach((a, i) => tags.slice(i + 1).forEach(b => expect(apart(a, b)).toBe(true)));
  });

  it('lights no second stone where Pong comes back within 14 units, and no more than 12', () => {
    const back = path(run(0, 0, 0, [[[0, 0], [100, 0], [0, 0], [10, 0], [100, 0]]]));
    expect(stoneSpots(back)).toEqual([[100, 0], [0, 0]]);
    const long = path(run(200, 0, 90, [Array.from({ length: 21 }, (_, i) => [-200 + 20 * i, 0] as Point)]));
    expect(long).toContain('data-stones="12"');
  });

  it('shows no stones before a run, and stones without numbers on the phone\'s small stage', () => {
    expect(path(run(0, 0, 0))).not.toContain('sprite-stage-stones');
    expect(path(run(0, 0, 0, square), { quiet: true })).not.toContain('sprite-stage-stones');
    const phone = path(run(0, 0, 0, square), { size: 128 });
    expect(phone).toContain('data-stones="4"');
    expect(stoneTags(phone)).toEqual([]);
  });

  it('keeps sc1-l1\'s wrong stops out of sc1-l3\'s storm too', () => {
    expect(path(run(-200, 0, 90))).toContain('<rect x="0" y="-120" width="80" height="180" rx="18"');
  });
});

describe('sc1-l4 Pong\'s numbers at dusk (world fireflies): dusk over the sand and the camp\'s signposts', () => {
  const dusk = (r: ReturnType<typeof run>, extra: Extra = {}) => stage(r, { world: 'fireflies', ...extra });
  const walkedOut = run(40, 60, 90, [[[0, 0], [0, 60], [40, 60]]]);

  it('lays dusk over the sand, deep blue above and warm low down, only in sc1-l4\'s desert', () => {
    const html = dusk(walkedOut);
    expect(html).toMatch(/<stop offset="0" stop-color="#2c2a7a" stop-opacity=".5"><\/stop>/);
    expect(html).toMatch(/<stop offset="1" stop-color="#ff9a4d" stop-opacity=".16"><\/stop>/);
    expect(html).toMatch(/class="sprite-stage-dusk-sand"[^>]*fill="url\(#[^)]+k\)"/);
    // The coast's flat night stays off the desert, and no firefly or rock of the coast comes back.
    expect(html).not.toContain('class="sprite-stage-dusk"');
    expect(html).not.toContain('data-dusk');
    expect(html).not.toContain('sprite-stage-fly');
    for (const world of ['lantern', 'dock', 'path'] as const) expect(stage(walkedOut, { world }), world).not.toContain('sprite-stage-dusk-sand');
  });

  it('shows each variable on a wooden board at camp, in order, off Pong and off every other label', () => {
    const html = dusk(walkedOut, { vars: { d: 90, steps: 3 } });
    expect(html).toContain('<g class="sprite-stage-signs" data-signs="2">');
    const boards = signs(html);
    expect(boards.map(b => b.line)).toEqual(['d: 90', 'steps: 3']);
    // The first variable reads at the top of the post.
    expect(boards[0].box[1]).toBeLessThan(boards[1].box[1]);
    expect(html).toMatch(/data-sign="d: 90"><rect [^>]*fill="#ecc98e" stroke="#7a5230"/);
    // The post stands at camp (x -200), moved in only as far as the widest board needs to stay on the stage.
    const postX = Number(/data-signs="2"><path d="M(-?[\d.]+) /.exec(html)![1]);
    expect(postX).toBeGreaterThanOrEqual(-200);
    expect(postX).toBeLessThan(-180);
    const pong: Rect = [40 - 42, -60 - 35, 84, 67];
    for (const { line, box } of boards) {
      const [bx, by, bw, bh] = box;
      expect(Math.abs(bx + bw / 2 - postX), `${line} hangs on the post`).toBeLessThan(0.2);
      expect(bx >= -238 && bx + bw <= 238 && by >= -178 && by + bh <= 178, line).toBe(true);
      expect(apart(box, pong), line).toBe(true);
    }
    const tags = allTags(html);
    tags.forEach((a, i) => tags.slice(i + 1).forEach(b => expect(apart(a, b)).toBe(true)));
  });

  it('keeps the boards clear of Pong when he waits at camp', () => {
    const html = dusk(run(-200, 0, 90), { vars: { d: 90 } });
    const [board] = signs(html);
    expect(board).toBeDefined();
    expect(apart(board.box, [-242, -35, 84, 67])).toBe(true);
  });

  it('shows at most 4 boards and cuts a long name or value to 12 characters', () => {
    const html = dusk(walkedOut, { vars: { a: 1, b: 2, c: 3, d: 4, e: 5 } });
    expect(signs(html).map(b => b.line)).toEqual(['a: 1', 'b: 2', 'c: 3', 'd: 4']);
    const long = dusk(walkedOut, { vars: { distanceToOasis: 'a very long value' } });
    expect(signs(long).map(b => b.line)).toEqual(['distanceToO…: a very long…']);
  });

  it('shows no boards without variables, before a run (quiet), on the phone\'s small stage, or in another lesson', () => {
    expect(dusk(walkedOut)).not.toContain('sprite-stage-signs');
    expect(dusk(walkedOut, { vars: {} })).not.toContain('sprite-stage-signs');
    expect(dusk(walkedOut, { vars: { d: 90 }, quiet: true })).not.toContain('sprite-stage-signs');
    const phone = dusk(walkedOut, { vars: { d: 90 }, size: 128 });
    expect(phone).not.toContain('sprite-stage-signs');
    expect(phone).toContain('sprite-stage-dusk-sand');
    for (const world of ['lantern', 'dock', 'path'] as const) expect(stage(walkedOut, { world, vars: { d: 90 } }), world).not.toContain('sprite-stage-signs');
  });

  it('keeps sc1-l1\'s wrong stops out of sc1-l4\'s storm too', () => {
    expect(dusk(run(-200, 0, 90))).toContain('<rect x="0" y="-120" width="80" height="180" rx="18"');
  });

  it('gives every gradient and mask its own id, so the storm stays sand and the dusk stays blue (Relief l4 read)', () => {
    const html = dusk(run(-200, 0, 90), { vars: { d: 90 } });
    expect(html).toContain('class="sprite-stage-storm"');
    expect(html).toContain('class="sprite-stage-dusk-sand"');
    const ids = [...html.matchAll(/ id="([^"]+)"/g)].map(m => m[1]);
    expect(ids.length).toBeGreaterThan(0);
    expect(new Set(ids).size, ids.join(' ')).toBe(ids.length);
    // Each url(#…) points at the gradient meant for it: sand for the storm patch, dusk blue for the sand cover.
    const stopsOf = (fill: string) => new RegExp(`id="${fill}"[^>]*>(.*?)</linearGradient>`).exec(html)![1];
    const storm = /class="sprite-stage-storm"[^]*?rx="18" fill="url\(#([^)]+)\)"/.exec(html)![1];
    const sand = /class="sprite-stage-dusk-sand"[^>]*fill="url\(#([^)]+)\)"/.exec(html)![1];
    expect(stopsOf(storm)).toContain('#d9b06a');
    expect(stopsOf(sand)).toContain('#2c2a7a');
  });
});
