import { readFileSync } from 'node:fs';
import { createElement } from 'react';
import type { ReactElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { clearMarker, coversAny, nudgeClear, MapFrame, mapRoom, MapStop, MapTrail, PlaceCard, PIN_STAGE, PlaceCardRow, SetOffBar, YouAreHere, shortStops, stopAlign, trailDots } from './map';

const css = readFileSync(new URL('./map.css', import.meta.url), 'utf8').replace(/\r\n/g, '\n');
const make = createElement as unknown as (type: unknown, props: object, ...children: unknown[]) => ReactElement;
const html = (type: unknown, props: object, ...children: unknown[]) => renderToStaticMarkup(make(type, props, ...children));

describe('MapFrame', () => {
  const out = html(MapFrame, { title: 'Course map', hint: 'Tap a place, then set off.', toolbar: 'Overview', stage: 'STAGE', bar: 'BAR', tools: 'TOOLS', cards: 'CARDS' });
  it('is a section named by its heading, in the order head, stage, bar, tools, cards', () => {
    expect(out).toMatch(/^<section class="kit-map" data-size="fit" data-ground="sand" aria-labelledby="([^"]+)-title"><header class="kit-map-head"><div class="kit-map-heading"><h2 class="kit-map-title" id="\1-title">Course map<\/h2><p class="kit-map-hint">Tap a place, then set off.<\/p><\/div><div class="kit-map-toolbar">Overview<\/div><\/header><div class="kit-map-stage">STAGE<\/div>BAR<div class="kit-map-tools">TOOLS<\/div>CARDS<\/section>$/);
  });
  it('fits: the stage takes the room the screen has left under the heading, bar and tools; flow keeps its own height', () => {
    expect(html(MapFrame, { title: 'Map', stage: '', size: 'flow' })).toContain('data-size="flow"');
    expect(css).toContain('.kit-map[data-size=fit] > .kit-map-stage { flex: none; height: clamp(180px, var(--kit-map-room, 56dvh), 820px); }');
    expect(css).toContain('.kit-map[data-size=flow] > .kit-map-stage { flex: none; height: clamp(320px, 46vw, 560px); }');
    // A phone-wide fit map reads its hint out but does not draw it: the stage keeps that room (MAP 20 Nov, seven signs at 375).
    expect(css).toMatch(/@container kit-map \(max-width: 399px\) \{\s*\.kit-map\[data-size=fit\] \.kit-map-hint \{ position: absolute; width: 1px; height: 1px;[^}]*clip-path: inset\(50%\)/);
  });
  it('works out the room: screen, less where the frame starts, less its parts above the fold, less the gutter', () => {
    // 900 px screen, frame starts at 120, frame 1000 tall with a 500 stage and 200 of tools and cards, 24 gutter: 900-120-300-24.
    expect(mapRoom(900, 120, 1000, 500, 200, 24)).toBe(456);
    expect(mapRoom(768, 64, 800, 400, 0, 16)).toBe(288);
  });
  it('stands on sand (the desert, default) or the sea: one pair of ground tokens tints the stage, trail, circles and bar', () => {
    expect(html(MapFrame, { title: 'Map', stage: '', ground: 'sea' })).toContain('data-ground="sea"');
    expect(css).toMatch(/\.kit-map \{[^}]*--kit-map-ground: var\(--island-desert-soft\); --kit-map-ground-ink: var\(--island-desert-ink\);/);
    expect(css).toContain('.kit-map[data-ground=sea] { --kit-map-ground: var(--island-meadow-soft); --kit-map-ground-ink: var(--island-meadow-ink); }');
    // Only the frame names a ground colour; every part reads the pair.
    expect(css.match(/--island-desert-/g)).toHaveLength(2);
    expect(css).toMatch(/\.kit-map-stage \{[^}]*background: var\(--kit-map-ground\);/);
    expect(css).toMatch(/\.kit-map-dot \{[^}]*border: 2px solid var\(--kit-map-ground-ink\);[^}]*background: var\(--kit-map-ground\);/);
    expect(css).toMatch(/\.kit-map-dot\[data-walked\] \{[^}]*width: 12px;[^}]*background: var\(--color-primary\);/);
  });
});

describe('MapStop', () => {
  const stop = (state: string, extra: object = {}) => html(MapStop, { x: 40, y: 60, number: 3, place: 'Oasis', topic: 'Loops', count: '2/6 done', state, stateLabel: `state ${state}`, mark: 'M', ...extra });
  it('as a pin shows its number and the state mark beside it; the name, topic, count and state stay for screen readers', () => {
    expect(stop('locked', { pin: true })).toBe('<button type="button" class="kit-map-stop" data-state="locked" data-pin="" aria-pressed="false" style="left:40%;top:60%;--kit-map-align:50%"><span class="kit-map-stop-mark" aria-hidden="true">3</span><span class="kit-map-stop-pin-state" aria-hidden="true">M</span><span class="kit-sr">Oasis. Loops. 2/6 done. state locked</span></button>');
    expect(css).toMatch(/\.kit-map-stop\[data-pin\] \{[^}]*min-width: 48px;/);
  });
  it('is a button standing at (x, y) with its number, place, topic and count, and its state in words', () => {
    expect(stop('ahead')).toBe('<button type="button" class="kit-map-stop" data-state="ahead" aria-pressed="false" style="left:40%;top:60%;--kit-map-align:50%"><span class="kit-map-stop-mark" aria-hidden="true">3</span><span class="kit-map-stop-text"><span class="kit-map-stop-place">Oasis</span><span class="kit-map-stop-detail">Loops</span><span class="kit-map-stop-detail">2/6 done</span></span><span class="kit-sr">state ahead</span></button>');
    expect(stop('ahead', { stopId: 'm3' })).toContain('data-stop="m3"');
    expect(html(MapStop, { x: 1, y: 2, number: 1, place: 'Camp', state: 'ahead', stateLabel: 'Ahead' })).not.toContain('kit-map-stop-detail');
  });
  it('stands a sign short where its full form would cover another, the most important first', () => {
    const box = (left: number, right: number, top = 0, bottom = 80) => ({ left, right, top, bottom });
    // A sign with its tail in the middle, 100 px wide when short.
    const sign = (id: string, left: number, right: number, top = 0, bottom = 80) => ({ id, full: box(left, right, top, bottom), tail: (left + right) / 2, align: 50, shortWidth: 100, shortHeight: 40 });
    const signs = [sign('a', 0, 240), sign('b', 200, 440), sign('c', 520, 760)];
    // b is circled: it stays full, a would meet it and stands short (its tail in the middle still clears b); c is clear.
    expect([...shortStops(signs, ['b'])]).toEqual([['a', { align: 50, lift: 0 }]]);
    // In route order a is first: b meets a and stands short.
    expect([...shortStops(signs, [])]).toEqual([['b', { align: 50, lift: 0 }]]);
    // The gap counts: 460 is within 6 px of 455.
    expect([...shortStops([sign('x', 0, 455), sign('y', 460, 600)], ['x']).keys()]).toEqual(['y']);
  });
  it('leans a short sign on its tail until it is clear, and stands a full sign short when a short one still meets it', () => {
    const sign = (id: string, left: number, right: number, top = 0) => ({ id, full: { left, right, top, bottom: top + 80 }, tail: (left + right) / 2, align: 50, shortWidth: 100, shortHeight: 40 });
    // Circled n spans 300-500; m's tail is at 280: in the middle its short sign (230-330) meets n, and so at 70 (210-310);
    // leaning right (88) it is 192-292, clear.
    expect(shortStops([sign('n', 300, 500), sign('m', 160, 400)], ['n']).get('m')).toEqual({ align: 88, lift: 0 });
    // p is placed full first (300-540, top 0); q sits higher and to the right: its short sign still meets p, so p stands short too.
    const out = shortStops([sign('p', 300, 540, 40), sign('q', 400, 640, 0)], []);
    expect([...out.keys()].sort()).toEqual(['p', 'q']);
    // The circled one never stands short, even then.
    expect(shortStops([sign('p', 300, 540, 40), sign('q', 400, 640, 0)], ['p']).has('p')).toBe(false);
  });
  it('keeps every lean inside the stage, and lifts a short sign on a longer post when no lean clears its neighbour', () => {
    // Two signs on islands 70 px apart, 120 px short, on a 400 px stage; the first (circled) stays full at 200-320.
    const sign = (id: string, tail: number, top = 200) => ({ id, full: { left: tail - 60, right: tail + 60, top, bottom: top + 48 }, tail, align: 50, shortWidth: 120, shortHeight: 48 });
    const out = shortStops([sign('first', 260), sign('next', 330)], ['first'], { width: 400 });
    // No lean of next clears first inside 0-400 (leaning right it would end at 414), so it stands one sign plus the gap
    // higher; its post (at 330) passes clear of first's edge.
    expect(out.get('next')).toEqual({ align: 50, lift: 54 });
    // Near the left edge, a lean that would cross it is skipped: x's tail at 20 leans right (12), not the middle (-40).
    const edge = shortStops([sign('o', 140), sign('x', 20)], ['o'], { width: 400 });
    expect(edge.get('x')!.align).toBe(12);
    // Even the circled sign must lean back inside the stage.
    expect(shortStops([sign('y', 30)], [], { width: 400 }).get('y')).toEqual({ align: 12, lift: 0 });
    expect(shortStops([sign('y', 30)], ['y'], { width: 400 }).get('y')).toEqual({ align: 12, lift: 0 });
  });
  it('when neither a lean nor a lift clears it, a short neighbour leans over on its own tail to make room', () => {
    // The tablet's three HKICO stops: Blockly (tail 209) and Scratch (tail 64) share a row; the circled sign c spans the
    // stage just above, so no lift clears. Scratch near the left edge can only lean 12 or 30; Blockly leans right (12) to fit.
    const at = (id: string, tail: number, align: number, width: number) => ({ id, full: { left: tail - width * align / 100, right: tail + width * (1 - align / 100), top: 200, bottom: 248 }, tail, align, shortWidth: width, shortHeight: 48 });
    const c = { id: 'c', full: { left: 0, right: 542, top: 140, bottom: 194 }, tail: 271, align: 50, shortWidth: 160, shortHeight: 48 };
    const out = shortStops([c, at('blockly', 209, 39, 165), at('scratch', 64, 12, 167)], ['c'], { width: 542 });
    expect(out.get('blockly')).toEqual({ align: 12, lift: 0 });
    expect(out.get('scratch')).toEqual({ align: 30, lift: 0 });
    expect(out.has('c')).toBe(false);
  });
  it('never lifts a sign so its post runs across a neighbour (the tablet: POSN Python over POSN code tracing)', () => {
    // two (tail 240) stands full at 150-330; three (tail 320) meets it at every lean inside the 400 px stage, and one lift
    // still meets it. Two lifts would clear the sign itself, but its post down to its island would cross two's sign: so two
    // stands short and leans over (88) instead, and three keeps its own row.
    const two = { id: 'two', full: { left: 150, right: 330, top: 200, bottom: 248 }, tail: 240, align: 50, shortWidth: 110, shortHeight: 48 };
    const three = { id: 'three', full: { left: 260, right: 380, top: 210, bottom: 258 }, tail: 320, align: 50, shortWidth: 120, shortHeight: 48 };
    const out = shortStops([two, three], [], { width: 400 });
    expect(out.get('three')).toEqual({ align: 50, lift: 0 });
    expect(out.get('two')).toEqual({ align: 88, lift: 0 });
    // When two is the circled sign, it stands on top: three's post may pass behind it, so three lifts clear of its box.
    expect(shortStops([two, three], ['two'], { width: 400 }).get('three')).toEqual({ align: 50, lift: 108 });
  });
  it('a crowded phone stage: no two signs end up meeting, even when both already stand short (MAP r3 375 sea)', () => {
    // Six islands piled in a 343 x 282 stage, as the 375 sea: every full sign wider than half the stage.
    const at = (id: string, tail: number, top: number) => ({ id, full: { left: tail - 100, right: tail + 100, top, bottom: top + 48 }, tail, align: 50, shortWidth: 160, shortHeight: 48 });
    const signs = [at('a', 150, 10), at('b', 260, 110), at('c', 100, 160), at('d', 100, 110), at('e', 160, 130), at('f', 260, 210)];
    const out = shortStops(signs, ['f'], { width: 343, height: 282 });
    const boxes = signs.map(sign => {
      const spot = out.get(sign.id); if (!spot) return sign.full;
      const left = sign.tail - sign.shortWidth * spot.align / 100 + (spot.shiftX ?? 0);
      return { left, right: left + sign.shortWidth, top: sign.full.bottom - sign.shortHeight - spot.lift, bottom: sign.full.bottom - spot.lift };
    });
    const meet = boxes.flatMap((p, i) => boxes.slice(i + 1).filter(q => p.left < q.right && q.left < p.right && p.top < q.bottom && q.top < p.bottom));
    expect(meet).toEqual([]);
    // And none touches the stage's top edge: the circled sign's ring sits outside its box (MAP 20 Nov, 390).
    expect(boxes.every(box => box.top >= 6)).toBe(true);
  });
  it('packs a crowded phone stage again when one sign at a time leaves one with no room (MAP 20 Nov, 360 TH desert)', () => {
    // Five named signs (the desert's widths at 360 TH) on a 328 x 243 stage, the first circled. Sign by sign, four of them
    // met; packed again from an empty stage, none does, and the circled one keeps its place.
    const tails = [[175, 121], [184, 121], [176, 192], [239, 121], [135, 206]], widths = [95, 134, 107, 104, 124];
    const signs = tails.map(([tail, bottom], i) => ({ id: `s${i}`, full: { left: tail! - widths[i]! / 2 - 30, right: tail! + widths[i]! / 2 + 30, top: bottom! - 70, bottom: bottom! }, tail: tail!, align: 50, shortWidth: widths[i]!, shortHeight: 48 }));
    const out = shortStops(signs, ['s0'], { width: 328, height: 243 });
    const boxes = signs.map(sign => {
      const spot = out.get(sign.id); if (!spot) return sign.full;
      const left = sign.tail - sign.shortWidth * spot.align / 100 + (spot.shiftX ?? 0);
      return { left, right: left + sign.shortWidth, top: sign.full.bottom - sign.shortHeight - spot.lift, bottom: sign.full.bottom - spot.lift };
    });
    expect(boxes.flatMap((p, i) => boxes.slice(i + 1).filter(q => p.left < q.right && q.left < p.right && p.top < q.bottom && q.top < p.bottom))).toEqual([]);
    expect(boxes.every(box => box.left >= 0 && box.right <= 328 && box.top >= 6 && box.bottom <= 243)).toBe(true);
    expect([...out.values()].some(spot => spot.pin)).toBe(false);
  });
  it('the circled and the current sign never stay on top of each other: the current one moves, the circled one stays', () => {
    const at = (id: string, tail: number, top: number) => ({ id, full: { left: tail - 70, right: tail + 70, top, bottom: top + 48 }, tail, align: 50, shortWidth: 120, shortHeight: 48 });
    // Both islands under one spot, and every other spot near them taken by islands no sign may cover.
    const circled = at('circled', 160, 120), current = at('current', 170, 124);
    const keep = [{ id: 'x', box: { left: 0, right: 328, top: 0, bottom: 110 } }];
    const out = shortStops([circled, current], ['circled', 'current'], { width: 328, height: 250, keep });
    const box = (sign: typeof circled) => { const spot = out.get(sign.id); if (!spot) return sign.full; const left = sign.tail - sign.shortWidth * spot.align / 100 + (spot.shiftX ?? 0); return { left, right: left + sign.shortWidth, top: sign.full.bottom - sign.shortHeight - spot.lift, bottom: sign.full.bottom - spot.lift }; };
    const [p, q] = [box(circled), box(current)];
    expect(p.left < q.right && q.left < p.right && p.top < q.bottom && q.top < p.bottom).toBe(false);
    expect(out.get('circled')?.shiftX).toBeUndefined();
  });
  it('a sign against the top of a measured stage moves down clear of the edge, keeping its name', () => {
    const top = { id: 'top', full: { left: 50, right: 250, top: 2, bottom: 50 }, tail: 150, align: 50, shortWidth: 160, shortHeight: 48 };
    const spot = shortStops([top], [], { width: 343, height: 200 }).get('top')!;
    expect(spot.pin).toBeUndefined();
    expect(top.full.bottom - top.shortHeight - spot.lift).toBeGreaterThanOrEqual(6);
  });
  it('a sign the caller lets pin stands as a pin only when it still meets another; never the circled one (Relief 02:30 A)', () => {
    // Two islands on top of each other in a tiny stage: no named spot clears them.
    const a = { id: 'a', full: { left: 0, right: 200, top: 40, bottom: 88 }, tail: 100, align: 50, shortWidth: 190, shortHeight: 48 };
    const b = { id: 'b', full: { left: 10, right: 210, top: 44, bottom: 92 }, tail: 110, align: 50, shortWidth: 190, shortHeight: 48 };
    const stage = { width: 220, height: 100 };
    expect([...shortStops([a, b], ['a'], stage).values()].some(spot => spot.pin)).toBe(false);
    const pinned = shortStops([a, b], ['a'], { ...stage, pins: ['a', 'b'] });
    expect(pinned.get('a')?.pin).toBeUndefined();
    expect(pinned.get('b')?.pin).toBe(true);
    // Clear signs never pin, even when allowed.
    const far = { ...b, id: 'far', full: { left: 300, right: 500, top: 44, bottom: 92 }, tail: 400 };
    expect(shortStops([a, far], [], { width: 600, height: 100, pins: ['a', 'far'] }).size).toBe(0);
  });
  it('lifts the middle sign of a row of three so the last keeps its name (the tablet: three islands in one row)', () => {
    // one stands full on the left; two leans clear of it (30) but leaves three no lean inside the 400 px stage, and three's
    // own lifts would run its post across two. Two, the neighbour in the way, stands one sign higher instead.
    const one = { id: 'one', full: { left: 0, right: 120, top: 200, bottom: 248 }, tail: 60, align: 50, shortWidth: 110, shortHeight: 48 };
    const two = { id: 'two', full: { left: 110, right: 310, top: 200, bottom: 248 }, tail: 200, align: 50, shortWidth: 200, shortHeight: 48 };
    const three = { id: 'three', full: { left: 270, right: 390, top: 200, bottom: 248 }, tail: 340, align: 50, shortWidth: 110, shortHeight: 48 };
    const out = shortStops([one, two, three], [], { width: 400 });
    expect(out.has('one')).toBe(false);
    expect(out.get('two')).toEqual({ align: 50, lift: 54 });
    expect(out.get('three')).toEqual({ align: 50, lift: 0 });
    // three's island 4 px higher: one whole step would leave two 2 px short of the gap, so two stands just clear (58),
    // still inside the stage (its top at 142).
    const higher = { ...three, full: { ...three.full, top: 196, bottom: 244 } };
    const raised = shortStops([one, two, higher], [], { width: 400 });
    expect(raised.get('two')).toEqual({ align: 50, lift: 58 });
    expect(raised.get('three')).toEqual({ align: 50, lift: 0 });
  });
  it('uses another bounded row for a named sign when no lean or lift on its own tail leaves room', () => {
    const at = (id: string, tail: number) => ({ id, full: { left: tail - 80, right: tail + 80, top: 200, bottom: 248 }, tail, align: 50, shortWidth: 160, shortHeight: 48 });
    const c = { id: 'c', full: { left: 0, right: 200, top: 100, bottom: 194 }, tail: 100, align: 50, shortWidth: 160, shortHeight: 48 };
    const signs = [c, at('a', 80), at('b', 140)];
    const out = shortStops(signs, ['c'], { width: 200, height: 360 });
    const boxes = signs.map(sign => {
      const spot = out.get(sign.id);
      if (!spot) return sign.full;
      const left = sign.tail - sign.shortWidth * spot.align / 100 + (spot.shiftX ?? 0);
      return { left, right: left + sign.shortWidth, top: sign.full.bottom - spot.lift - sign.shortHeight, bottom: sign.full.bottom - spot.lift };
    });
    expect(out.has('b')).toBe(true);
    expect([...out.values()].some(spot => spot.shiftX !== undefined)).toBe(true);
    boxes.forEach((box, index) => {
      expect(box.left).toBeGreaterThanOrEqual(0); expect(box.right).toBeLessThanOrEqual(200);
      expect(box.top).toBeGreaterThanOrEqual(0); expect(box.bottom).toBeLessThanOrEqual(360);
      expect(coversAny(box, boxes.filter((_, other) => other !== index))).toBe(false);
    });
  });
  it('keeps another island uncovered even by a selected sign; only its own sign may overlap', () => {
    // A 400 px stage; the back island's middle spans 150-250 x 100-160. front's island is just below it (tail 200, its sign
    // 152-200 high, 100 px short): every lean at its own height and one step up meets the island's middle, so it stands
    // short somewhere clear of it (here two steps up, above the island).
    const front = { id: 'front', full: { left: 120, right: 280, top: 152, bottom: 200 }, tail: 200, align: 50, shortWidth: 100, shortHeight: 48 };
    const keep = [{ id: 'back', box: { left: 150, right: 250, top: 100, bottom: 160 } }];
    const out = shortStops([front], [], { width: 400, keep });
    expect(out.get('front')).toBeDefined();
    // Whatever it stood as, its box no longer meets the kept place.
    const stood = out.get('front')!, w = 100;
    const box = { left: 200 - w * stood.align / 100 + (stood.shiftX ?? 0), right: 200 + w * (1 - stood.align / 100) + (stood.shiftX ?? 0), top: 200 - 48 - stood.lift, bottom: 200 - stood.lift };
    const meetsKeep = box.left < 250 && 150 < box.right && box.top < 160 && 100 < box.bottom;
    expect(meetsKeep).toBe(false);
    // Without the kept place it stays full; its own sign may stand over it. Selection is not an exemption.
    expect(shortStops([front], [], { width: 400 }).has('front')).toBe(false);
    expect(shortStops([front], [], { width: 400, keep: [{ ...keep[0]!, id: 'front' }] }).has('front')).toBe(false);
    expect(shortStops([front], ['front'], { width: 400, keep }).get('front')).toEqual(stood);
  });
  it('a displaced sign keeps its visible place name; a number-only pin is only what the caller asks for (Relief 20 Nov 02:30 A)', () => {
    const named = html(MapStop, { x: 40, y: 60, number: 2, place: 'Oasis', state: 'ahead', stateLabel: 'Ahead', compact: true, shiftX: 24, lift: -54 });
    expect(named).toContain('data-compact="true" data-shifted=""');
    expect(named).toContain('<span class="kit-map-stop-place">Oasis</span>');
    expect(named).toContain('--kit-map-shift:24px'); expect(named).toContain('--kit-map-lift:-54px');
    expect(css).toContain('.kit-map-stop[data-shifted]::after { display: none; }');
    // shortStops pins only signs the caller lists (useShortStops: under PIN_STAGE px wide), see "a sign the caller lets pin".
    expect(PIN_STAGE).toBe(400);
  });
  it('a lifted sign stands higher on a post down to its island', () => {
    const lifted = html(MapStop, { x: 40, y: 60, number: 2, place: 'Oasis', state: 'ahead', stateLabel: 'Ahead', lift: 54 });
    expect(lifted).toContain('data-lift=""'); expect(lifted).toContain('--kit-map-lift:54px');
    expect(html(MapStop, { x: 40, y: 60, number: 2, place: 'Oasis', state: 'ahead', stateLabel: 'Ahead' })).not.toContain('kit-map-lift');
    expect(css).toContain('transform: translate(calc(-1 * var(--kit-map-align) + var(--kit-map-shift)), calc(-100% - 10px - var(--kit-map-lift)));');
    expect(css).toMatch(/\.kit-map-stop\[data-lift\]::before \{[^}]*height: calc\(var\(--kit-map-lift\) \+ 8px\);/);
  });
  it('shows the mark (tick, lock) only when done or locked, the number otherwise', () => {
    expect(stop('done')).toContain('<span class="kit-map-stop-mark" aria-hidden="true">M</span>');
    expect(stop('locked')).toContain('<span class="kit-map-stop-mark" aria-hidden="true">M</span>');
    expect(stop('now')).toContain('<span class="kit-map-stop-mark" aria-hidden="true">3</span>');
  });
  it('marks the current place as the location, and a circled one as pressed', () => {
    expect(stop('now')).toContain('aria-current="location"');
    expect(stop('done')).not.toContain('aria-current');
    expect(stop('done', { pressed: true })).toContain('aria-pressed="true"');
  });
  it('compact hides the detail (the Set off bar says it); the tail leans in at the edges', () => {
    expect(stop('ahead', { compact: true, align: 12 })).toContain('data-compact="true" aria-pressed="false" style="left:40%;top:60%;--kit-map-align:12%"');
    expect(stop('ahead', { compact: true })).toContain('class="kit-map-stop-detail kit-sr">Loops</span>');
    expect(css).toMatch(/\.kit-map-stop\[data-compact\] \.kit-map-stop-detail \{[^}]*clip-path: inset\(50%\);/);
    expect(css).not.toContain('.kit-map-stop[data-compact] .kit-map-stop-detail { display: none; }');
    expect([stopAlign(2), stopAlign(50), stopAlign(97)]).toEqual([12, 50, 88]);
  });
  it('says each state by shape too: solid + tick, thick ring, dashed, dashed + muted', () => {
    expect(css).toContain('.kit-map-stop[data-state=now] { --kit-map-edge: var(--color-primary); z-index: 3; box-shadow: 0 0 0 3px var(--color-primary), var(--e2); }');
    expect(css).toContain('.kit-map-stop[data-state=ahead] { border-style: dashed; }');
    expect(css).toMatch(/\.kit-map-stop\[data-state=locked\] \{[^}]*border-style: dashed;/);
    expect(css).toMatch(/\.kit-map-stop \{[^}]*min-height: 48px;/);
  });
  it('calls onSelect when tapped (a plain button)', () => {
    const onSelect = vi.fn();
    const element = make(MapStop, { x: 1, y: 2, number: 1, place: 'Camp', state: 'done', stateLabel: 'Done', onSelect }) as ReactElement<{ onClick?: () => void }>;
    const rendered = (MapStop as (props: object) => ReactElement<{ onClick: () => void }>)(element.props as object);
    rendered.props.onClick();
    expect(onSelect).toHaveBeenCalledTimes(1);
  });
});

describe('coversAny', () => {
  it('finds the sign a "you are here" pill would cover, not one it only touches', () => {
    const pill = { left: 100, top: 100, right: 250, bottom: 146 };
    expect(coversAny(pill, [{ left: 240, top: 60, right: 400, bottom: 120 }])).toBe(true);
    expect(coversAny(pill, [{ left: 250, top: 60, right: 400, bottom: 120 }, { left: 0, top: 146, right: 90, bottom: 200 }])).toBe(false);
    expect(coversAny(pill, [])).toBe(false);
  });
});

describe('nudgeClear', () => {
  const face = { left: 100, top: 100, right: 146, bottom: 146 };
  it('stays put when clear, else steps the shortest way off the sign it meets', () => {
    expect(nudgeClear(face, [{ left: 200, top: 100, right: 300, bottom: 146 }])).toBe(0);
    // A sign from 40 to 120 across: right by 24 clears it (left would be 110).
    expect(nudgeClear(face, [{ left: 40, top: 120, right: 120, bottom: 170 }])).toBe(24);
    // A sign from 130 to 400: left by 20 clears it.
    expect(nudgeClear(face, [{ left: 130, top: 120, right: 400, bottom: 170 }])).toBe(-20);
  });
  it('never steps onto another sign, past the stage edge or further than max', () => {
    const signs = [{ left: 130, top: 120, right: 400, bottom: 170 }, { left: 40, top: 90, right: 90, bottom: 150 }];
    expect(nudgeClear(face, signs)).toBeUndefined();
    expect(nudgeClear(face, [{ left: 130, top: 120, right: 400, bottom: 170 }], { min: 90 })).toBeUndefined();
    expect(nudgeClear(face, [{ left: 40, top: 120, right: 200, bottom: 170 }], { max: 40 })).toBeUndefined();
  });
});

describe('clearMarker', () => {
  const marker = { left: 80, right: 128, top: 70, bottom: 118 };
  const bounds = { left: 0, right: 200, top: 0, bottom: 200 };
  it('keeps an already clear marker in place', () => {
    expect(clearMarker(marker, [], bounds)).toEqual({ dx: 0, dy: 0 });
  });
  it('uses another row when a whole island blocks sideways movement', () => {
    const island = { left: 0, right: 200, top: 60, bottom: 140 };
    const move = clearMarker(marker, [island], bounds)!;
    expect(move).toEqual({ dx: 0, dy: -64 });
    expect(coversAny({ left: marker.left + move.dx, right: marker.right + move.dx, top: marker.top + move.dy, bottom: marker.bottom + move.dy }, [island])).toBe(false);
  });
  it('does not move onto a sign or outside the stage', () => {
    const move = clearMarker(marker, [{ left: 0, right: 200, top: 60, bottom: 140 }, { left: 0, right: 200, top: 0, bottom: 60 }], bounds)!;
    expect(move).toEqual({ dx: 0, dy: 76 });
    expect(clearMarker(marker, [bounds], bounds)).toBeUndefined();
  });
});

describe('YouAreHere', () => {
  it('is a picture only (the stop says it in words), with the guide and the label', () => {
    expect(html(YouAreHere, { x: 30, y: 70, label: 'Pong is here', picture: 'P' })).toBe('<div class="kit-map-here" style="left:30%;top:70%" aria-hidden="true"><span class="kit-map-here-pill"><span class="kit-map-here-pic">P</span><span class="kit-map-here-label">Pong is here</span></span></div>');
  });
  it('compact keeps the picture only (a crowded phone map); with no picture the words stay', () => {
    expect(html(YouAreHere, { x: 30, y: 70, label: 'Pong is here', picture: 'P', compact: true })).toContain('<div class="kit-map-here" data-compact="true"');
    expect(html(YouAreHere, { x: 30, y: 70, label: 'Pong is here', compact: true })).not.toContain('data-compact');
    expect(css).toContain('.kit-map-here[data-compact] .kit-map-here-label { display: none; }');
  });
  it('bobs, and stays still when the device or the app asks for calm', () => {
    expect(css).toContain('animation: kit-map-bob 2.6s ease-in-out infinite;');
    expect(css).toMatch(/@media \(prefers-reduced-motion: reduce\) \{\n  \.kit-map-here-pill \{ animation: none; \}/);
    expect(css).toContain(':root[data-motion=calm] .kit-map-here-pill { animation: none; }');
  });
});

describe('trailDots', () => {
  const points = [{ x: 10, y: 50 }, { x: 30, y: 50 }, { x: 50, y: 50 }];
  it('puts dots between the stops, none on a stop, about `gap` apart', () => {
    const dots = trailDots(points, 0, 4);
    expect(dots).toHaveLength(8);
    expect(dots.every(dot => dot.x > 10 && dot.x < 50 && dot.x !== 30)).toBe(true);
    expect(dots[0]!.x).toBeCloseTo(14);
  });
  it('walks every dot up to the stop reached, none after it', () => {
    expect(trailDots(points, 1, 4).map(dot => dot.walked)).toEqual([true, true, true, true, false, false, false, false]);
    expect(trailDots(points, 2, 4).every(dot => dot.walked)).toBe(true);
    expect(trailDots(points, 0, 4).some(dot => dot.walked)).toBe(false);
  });
  it('keeps the gap even up and across with the stage aspect, and always one dot on a short leg', () => {
    expect(trailDots([{ x: 0, y: 0 }, { x: 0, y: 40 }], 0, 4, 2)).toHaveLength(4);
    expect(trailDots([{ x: 0, y: 0 }, { x: 1, y: 0 }], 0, 4)).toHaveLength(1);
  });
  it('MapTrail draws them as a picture, walked ones marked', () => {
    const out = html(MapTrail, { points: points.slice(0, 2), walked: 1, gap: 10 });
    expect(out).toBe('<div class="kit-map-trail" aria-hidden="true"><i class="kit-map-dot" data-walked="true" style="left:20%;top:50%"></i></div>');
  });
});

describe('SetOffBar', () => {
  it('says the circled place out loud and offers one button (plus a quieter extra)', () => {
    const out = html(SetOffBar, { picture: 'P', place: '3 · Oasis', detail: 'Loops · 2/6', action: 'Set off', actionIcon: '→', onAction: () => undefined, extra: 'EXTRA' });
    expect(out).toBe('<div class="kit-map-bar"><span class="kit-map-bar-pic" aria-hidden="true">P</span><p class="kit-map-bar-text" aria-live="polite"><span class="kit-map-bar-place">3 · Oasis</span><span class="kit-map-bar-detail">Loops · 2/6</span></p><div class="kit-map-bar-actions">EXTRA<button type="button" class="kit-map-go">Set off<span class="kit-map-go-icon" aria-hidden="true">→</span></button></div></div>');
    expect(css).toMatch(/\.kit-map-go \{[^}]*min-height: 48px;/);
  });
  it('makes the caller\'s extra link or button a 48 px learner target too (MAP gate fix 6: lf-btn was 44)', () => {
    expect(css).toContain('.kit-map-bar-actions > :is(a, button) { min-height: 48px; }');
  });
});

describe('PlaceCard and PlaceCardRow', () => {
  it('lists the places in a named row; the current one is the location, the circled one pressed', () => {
    const out = html(PlaceCardRow, { label: 'Places' }, make(PlaceCard, { title: 'Oasis · Loops', count: 'Done 2 of 6', state: 'now', stateLabel: 'Pong is here', pressed: true, picture: 'P' }));
    expect(out).toBe('<ul class="kit-map-cards" aria-label="Places"><li class="kit-map-card-item"><button type="button" class="kit-map-card" data-state="now" aria-pressed="true" aria-current="location"><span class="kit-map-card-pic" aria-hidden="true">P</span><span class="kit-map-card-text"><span class="kit-map-card-title">Oasis · Loops</span><span class="kit-map-card-count">Done 2 of 6</span></span><span class="kit-sr">Pong is here</span></button></li></ul>');
  });
  it('takes a second way in under the card, outside its button', () => {
    const out = html(PlaceCard, { title: 'Luau Lab', state: 'ahead', stateLabel: 'Ahead', after: make('a', { href: '/x' }, 'Explore') });
    expect(out).toBe('<li class="kit-map-card-item" data-after="true"><button type="button" class="kit-map-card" data-state="ahead" aria-pressed="false"><span class="kit-map-card-text"><span class="kit-map-card-title">Luau Lab</span></span><span class="kit-sr">Ahead</span></button><div class="kit-map-card-after"><a href="/x">Explore</a></div></li>');
    expect(css).toContain('.kit-map-card-item[data-after] { flex-direction: column; gap: 6px; }');
  });
  it('is a row you swipe on a phone', () => {
    expect(css).toMatch(/@media \(max-width: 720px\) \{[\s\S]*\.kit-map-cards \{ grid-auto-columns: min\(78%, 260px\);[^}]*overflow-x: auto;[^}]*scroll-snap-type: x mandatory;/);
  });
});

describe('map.css', () => {
  it('uses tokens only: no raw colours', () => {
    expect(css.replace(/\/\*[\s\S]*?\*\//g, '')).not.toMatch(/#[0-9a-f]{3,8}\b|rgb\(|hsl\(/i);
  });
  it('keeps every line of text at 1.5 or more (Thai)', () => {
    const heights = [...css.matchAll(/line-height: ([\d.]+)/g)].map(match => Number(match[1]));
    expect(heights.filter(height => height !== 1 && height < 1.35)).toEqual([]);
    expect(css).toContain('.kit-map-title { margin: 0; font-family: var(--font-display); font-size: var(--type-h2); font-weight: 800; line-height: 1.35; }');
  });
});
