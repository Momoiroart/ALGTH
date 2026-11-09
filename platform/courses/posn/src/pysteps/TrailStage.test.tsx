import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { FlatTrail, TrailStage, trailLabel } from './TrailStage.tsx';
import { trekState } from './trek.ts';

const steps = ['a', 'b', 'c', 'd'].map(id => ({ id }));
const flat = (answers: Record<string, { correct?: boolean; shown?: boolean }>, complete = false) =>
  renderToStaticMarkup(createElement(FlatTrail, { state: trekState(steps, answers, complete), place: 'oasis', locale: 'en' }));

describe('FlatTrail (Q7 G1: the flat trail for Lite, reduced motion, no WebGL and short scenes)', () => {
  it('draws the start, a dot per leg end and the place past the last dot, and stands Pong at the start before any leg', () => {
    const html = flat({});
    // The start and one dot per leg (G1b item 3: the place is its own point, not the last leg's dot).
    expect(html.match(/class="trek-dot"/g)).toHaveLength(5);
    expect(html).toContain('data-leg="start"');
    expect(html.match(/data-leg="ahead"/g)).toHaveLength(4);
    expect(html).toContain('class="trek-place"');
    expect(html).not.toContain('data-arrived');
    // Pong's still: our Blender render, decorative, with its size reserved.
    expect(html).toMatch(/<img class="trek-pong" src="[^"]*pong-trail[^"]*\.webp" width="256" height="256" alt="" aria-hidden="true"/);
    expect(html).toMatch(/class="trek-pong-at"[^>]*left:calc\(var\(--trek-pad\) \+ \(100% - 2 \* var\(--trek-pad\)\) \* 0\)/);
  });

  it('fills walked legs, rings shown ones, and moves Pong to the last walked dot', () => {
    const html = flat({ a: { correct: true }, b: { correct: false, shown: true } });
    expect(html.match(/data-leg="walked"/g)).toHaveLength(1);
    expect(html.match(/data-leg="shown"/g)).toHaveLength(1);
    // 2 of 4 legs: the 2nd of 5 gaps.
    expect(html).toMatch(/class="trek-pong-at"[^>]*\* 0\.4\)/);
  });

  it('Q7 G2: makes the run line’s move on Pong’s still, mirrored every other line, and none for a quiet line', () => {
    const state = trekState(steps, {}, false);
    const acted = (beat?: { key: string; move: 'carry' | 'tilt'; clip: 'hop' | 'pop-point'; alt: boolean }) =>
      renderToStaticMarkup(createElement(FlatTrail, { state, place: 'oasis', locale: 'en', beat }));
    expect(acted({ key: '2:var', move: 'carry', clip: 'hop', alt: false })).toMatch(/class="trek-pong"[^>]*data-beat="carry"/);
    expect(acted({ key: '2:var', move: 'carry', clip: 'hop', alt: false })).not.toContain('data-alt');
    expect(acted({ key: '3:test', move: 'tilt', clip: 'pop-point', alt: true })).toMatch(/class="trek-pong"[^>]*data-beat="tilt" data-alt="true"/);
    expect(acted()).not.toContain('data-beat');
    // Relief G2 note o1: the walk (left) is on the holder, never on the still that a new line remounts.
    expect(acted({ key: '2:var', move: 'carry', clip: 'hop', alt: false })).toMatch(/<span class="trek-pong-at" style="left:[^"]*"><img class="trek-pong" [^>]*data-beat="carry"/);
    expect(acted()).not.toMatch(/<img [^>]*style=/);
  });

  it('never moves Pong for a wrong answer', () => {
    expect(flat({ a: { correct: false } })).toMatch(/class="trek-pong-at"[^>]*\* 0\)/);
  });

  it('arrives only when the lesson is complete: Pong at the place, the place marked', () => {
    const all = Object.fromEntries(steps.map(({ id }) => [id, { correct: true }]));
    // Every leg walked, the lesson not complete (the last save running, or a save error): Pong at the last dot, not the place.
    expect(flat(all)).not.toContain('data-arrived');
    expect(flat(all)).toMatch(/class="trek-pong-at"[^>]*\* 0\.8\)/);
    expect(flat(all)).toMatch(/class="trek-place" style="left:calc\(var\(--trek-pad\) \+ \(100% - 2 \* var\(--trek-pad\)\) \* 1\)"/);
    const html = flat(all, true);
    expect(html).toContain('data-arrived="true"');
    expect(html).toMatch(/class="trek-pong-at"[^>]*\* 1\)/);
  });
});

describe('TrailStage', () => {
  const stage = (gust: number) => renderToStaticMarkup(createElement(TrailStage, { state: trekState(steps, {}, false), place: 'oasis', locale: 'th', label: trailLabel('th', 'oasis'), gust }));
  it('is the flat trail where 3D cannot run (no page, as in Node), in the scene slot', () => {
    const html = stage(0);
    expect(html).toContain('class="py-scene-flat trek" data-trail="flat" data-place="oasis"');
    expect(html).toContain('class="trek-flat"');
    expect(html).not.toContain('trek-3d');
  });
  it('blows no gust for the count it mounts with (a reload, a return to a wrong step: G1b item 2)', () => {
    expect(stage(0)).not.toContain('trek-gust');
    expect(stage(2)).not.toContain('trek-gust');
  });
  it('names the trail in both languages', () => {
    expect(trailLabel('en', 'oasis')).toBe('Pong’s trail to the oasis');
    expect(trailLabel('th', 'oasis')).toBe('ทางเดินของป๋องไปโอเอซิส');
  });
});
