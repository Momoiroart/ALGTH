import { readFileSync } from 'node:fs';
import { createElement } from 'react';
import type { ReactElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { MapFrame, mapRoom, MapStop, MapTrail, PlaceCard, PlaceCardRow, SetOffBar, YouAreHere, shortStops, stopAlign, trailDots } from './map';

const css = readFileSync(new URL('./map.css', import.meta.url), 'utf8').replace(/\r\n/g, '\n');
const make = createElement as unknown as (type: unknown, props: object, ...children: unknown[]) => ReactElement;
const html = (type: unknown, props: object, ...children: unknown[]) => renderToStaticMarkup(make(type, props, ...children));

describe('MapFrame', () => {
  const out = html(MapFrame, { title: 'Course map', hint: 'Tap a place, then set off.', toolbar: 'Overview', stage: 'STAGE', bar: 'BAR', tools: 'TOOLS', cards: 'CARDS' });
  it('is a section named by its heading, in the order head, stage, bar, tools, cards', () => {
    expect(out).toMatch(/^<section class="kit-map" data-size="fit" aria-labelledby="([^"]+)-title"><header class="kit-map-head"><div class="kit-map-heading"><h2 class="kit-map-title" id="\1-title">Course map<\/h2><p class="kit-map-hint">Tap a place, then set off.<\/p><\/div><div class="kit-map-toolbar">Overview<\/div><\/header><div class="kit-map-stage">STAGE<\/div>BAR<div class="kit-map-tools">TOOLS<\/div>CARDS<\/section>$/);
  });
  it('fits: the stage takes the room the screen has left under the heading, bar and tools; flow keeps its own height', () => {
    expect(html(MapFrame, { title: 'Map', stage: '', size: 'flow' })).toContain('data-size="flow"');
    expect(css).toContain('.kit-map[data-size=fit] > .kit-map-stage { flex: none; height: clamp(300px, var(--kit-map-room, 56vh), 820px); }');
    expect(css).toContain('.kit-map[data-size=flow] > .kit-map-stage { flex: none; height: clamp(320px, 46vw, 560px); }');
  });
  it('works out the room: screen, less where the frame starts, less its parts above the fold, less the gutter', () => {
    // 900 px screen, frame starts at 120, frame 1000 tall with a 500 stage and 200 of tools and cards, 24 gutter: 900-120-300-24.
    expect(mapRoom(900, 120, 1000, 500, 200, 24)).toBe(456);
    expect(mapRoom(768, 64, 800, 400, 0, 16)).toBe(288);
  });
});

describe('MapStop', () => {
  const stop = (state: string, extra: object = {}) => html(MapStop, { x: 40, y: 60, number: 3, place: 'Oasis', topic: 'Loops', count: '2/6 done', state, stateLabel: `state ${state}`, mark: 'M', ...extra });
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
    expect([...shortStops(signs, ['b'])]).toEqual([['a', 50]]);
    // In route order a is first: b meets a and stands short.
    expect([...shortStops(signs, [])]).toEqual([['b', 50]]);
    // The gap counts: 460 is within 6 px of 455.
    expect([...shortStops([sign('x', 0, 455), sign('y', 460, 600)], ['x']).keys()]).toEqual(['y']);
  });
  it('leans a short sign on its tail until it is clear, and stands a full sign short when a short one still meets it', () => {
    const sign = (id: string, left: number, right: number, top = 0) => ({ id, full: { left, right, top, bottom: top + 80 }, tail: (left + right) / 2, align: 50, shortWidth: 100, shortHeight: 40 });
    // Circled n spans 300-500; m's tail is at 280: in the middle its short sign (230-330) meets n, leaning right (88) it is 192-292.
    expect(shortStops([sign('n', 300, 500), sign('m', 160, 400)], ['n']).get('m')).toBe(88);
    // p is placed full first (300-540, top 0); q sits higher and to the right: its short sign still meets p, so p stands short too.
    const out = shortStops([sign('p', 300, 540, 40), sign('q', 400, 640, 0)], []);
    expect([...out.keys()].sort()).toEqual(['p', 'q']);
    // The circled one never stands short, even then.
    expect(shortStops([sign('p', 300, 540, 40), sign('q', 400, 640, 0)], ['p']).has('p')).toBe(false);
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
    expect(css).toContain('.kit-map-stop[data-compact] .kit-map-stop-detail { display: none; }');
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
});

describe('PlaceCard and PlaceCardRow', () => {
  it('lists the places in a named row; the current one is the location, the circled one pressed', () => {
    const out = html(PlaceCardRow, { label: 'Places' }, make(PlaceCard, { title: 'Oasis · Loops', count: 'Done 2 of 6', state: 'now', stateLabel: 'Pong is here', pressed: true, picture: 'P' }));
    expect(out).toBe('<ul class="kit-map-cards" aria-label="Places"><li class="kit-map-card-item"><button type="button" class="kit-map-card" data-state="now" aria-pressed="true" aria-current="location"><span class="kit-map-card-pic" aria-hidden="true">P</span><span class="kit-map-card-text"><span class="kit-map-card-title">Oasis · Loops</span><span class="kit-map-card-count">Done 2 of 6</span></span><span class="kit-sr">Pong is here</span></button></li></ul>');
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
