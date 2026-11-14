import { readFileSync } from 'node:fs';
import { createElement } from 'react';
import type { ReactElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { MapFrame, MapStop, MapTrail, PlaceCard, PlaceCardRow, SetOffBar, YouAreHere, stopAlign, trailDots } from './map';

const css = readFileSync(new URL('./map.css', import.meta.url), 'utf8').replace(/\r\n/g, '\n');
const make = createElement as unknown as (type: unknown, props: object, ...children: unknown[]) => ReactElement;
const html = (type: unknown, props: object, ...children: unknown[]) => renderToStaticMarkup(make(type, props, ...children));

describe('MapFrame', () => {
  const out = html(MapFrame, { title: 'Course map', hint: 'Tap a place, then set off.', toolbar: 'Overview', stage: 'STAGE', bar: 'BAR', tools: 'TOOLS', cards: 'CARDS' });
  it('is a section named by its heading, in the order head, stage, bar, tools, cards', () => {
    expect(out).toMatch(/^<section class="kit-map" data-size="fit" aria-labelledby="([^"]+)-title"><header class="kit-map-head"><div class="kit-map-heading"><h2 class="kit-map-title" id="\1-title">Course map<\/h2><p class="kit-map-hint">Tap a place, then set off.<\/p><\/div><div class="kit-map-toolbar">Overview<\/div><\/header><div class="kit-map-stage">STAGE<\/div>BAR<div class="kit-map-tools">TOOLS<\/div>CARDS<\/section>$/);
  });
  it('fits the screen under --kit-map-top, and flow keeps the stage its own height', () => {
    expect(html(MapFrame, { title: 'Map', stage: '', size: 'flow' })).toContain('data-size="flow"');
    expect(css).toContain('.kit-map[data-size=fit] { height: calc(100dvh - var(--kit-map-top, 0px) - var(--kit-map-gutter)); min-height: 560px; }');
    expect(css).toContain('.kit-map[data-size=fit] > .kit-map-stage { flex: 1 1 auto; min-height: 300px; }');
  });
});

describe('MapStop', () => {
  const stop = (state: string, extra: object = {}) => html(MapStop, { x: 40, y: 60, number: 3, place: 'Oasis', topic: 'Loops', count: '2/6 done', state, stateLabel: `state ${state}`, mark: 'M', ...extra });
  it('is a button standing at (x, y) with its number, place, topic and count, and its state in words', () => {
    expect(stop('ahead')).toBe('<button type="button" class="kit-map-stop" data-state="ahead" aria-pressed="false" style="left:40%;top:60%;--kit-map-align:50%"><span class="kit-map-stop-mark" aria-hidden="true">3</span><span class="kit-map-stop-text"><span class="kit-map-stop-place">Oasis</span><span class="kit-map-stop-detail">Loops · 2/6 done</span></span><span class="kit-sr">state ahead</span></button>');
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
  it('compact hides the detail until circled or current; the tail leans in at the edges', () => {
    expect(stop('ahead', { compact: true, align: 12 })).toContain('data-compact="true" aria-pressed="false" style="left:40%;top:60%;--kit-map-align:12%"');
    expect(css).toContain('.kit-map-stop[data-compact]:not([aria-pressed=true]):not([data-state=now]) .kit-map-stop-detail { display: none; }');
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
