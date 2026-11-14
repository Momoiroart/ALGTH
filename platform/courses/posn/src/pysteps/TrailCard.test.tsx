import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { FlatTrail, TrailCard } from './TrailStage.tsx';
import { trekCount, trekHow, trekLeft, trekState, trekWho, trekWhy, type TrekPlace } from './trek.ts';

const steps = ['a', 'b', 'c', 'd'].map(id => ({ id }));
const places: TrekPlace[] = ['camp', 'tent', 'oasis', 'nana', 'yard'];

describe('P6: who Pong is, why he walks, how it moves (trek.ts)', () => {
  it('names him in both languages', () => {
    expect(trekWho('en')).toBe('Pong the sand seal');
    expect(trekWho('th')).toBe('ป๋อง แมวน้ำทราย');
  });

  it('gives every place its own errand and its own arrival, in both languages', () => {
    for (const locale of ['en', 'th'] as const) {
      const go = places.map(place => trekWhy(locale, place, false));
      const done = places.map(place => trekWhy(locale, place, true));
      expect(new Set(go).size).toBe(5);
      expect(new Set(done).size).toBe(5);
      for (const [i, line] of go.entries()) expect(line).not.toBe(done[i]);
    }
    expect(trekWhy('en', 'camp', false)).toBe('Pong is walking back to camp to light the lantern.');
    expect(trekWhy('th', 'oasis', true)).toBe('ป๋องเติมน้ำเต็มขวดแล้ว');
  });

  it('says a wrong try is safe', () => {
    expect(trekHow('en')).toMatch(/wrong try only blows some sand/);
    expect(trekHow('th')).toContain('ป๋องรอเราอยู่');
  });

  it('says a step with its answer shown walks him too, in parts, not legs (Relief 05:23 review 6)', () => {
    expect(trekHow('en')).toContain('with the answer shown'); expect(trekHow('en')).toContain('one part');
    expect(trekHow('en')).not.toMatch(/\bleg\b/); expect(trekHow('th')).toContain('ดูเฉลยแล้ว');
    expect(trekCount('en', trekState(steps, { a: { shown: true } }, false))).toBe('Part 1 of 4 · 1 shown');
  });

  it('counts the legs walked, never past the total, and says Arrived once the lesson is complete', () => {
    expect(trekCount('en', trekState(steps, {}, false))).toBe('Part 0 of 4');
    expect(trekCount('th', trekState(steps, { a: { correct: true }, b: { shown: true } }, false))).toBe('ช่วง 2 จาก 4 (ดูเฉลย 1)');
    expect(trekCount('en', { legs: ['walked'], walked: 3, shown: 0, arrived: false })).toBe('Part 1 of 1');
    expect(trekCount('en', trekState(steps, {}, true))).toBe('Arrived');
    expect(trekCount('th', trekState(steps, {}, true))).toBe('ถึงแล้ว');
  });
});

const card = (answers: Record<string, { correct?: boolean; shown?: boolean }>, complete = false, locale: 'en' | 'th' = 'en', place: TrekPlace = 'camp') =>
  renderToStaticMarkup(createElement(TrailCard, { state: trekState(steps, answers, complete), place, locale }));

describe('TrailCard (P6, gate line 10: Pong with a reason to be there)', () => {
  it('shows his face, who he is, why he walks and how it moves before the first leg', () => {
    const html = card({});
    expect(html).toMatch(/<section class="trek-card" lang="en">/);
    expect(html).toMatch(/<span class="trek-face-at" aria-hidden="true"><img class="trek-pong trek-face" src="[^"]*pong-trail[^"]*\.webp" width="256" height="256" alt=""/);
    expect(html).toContain('<p class="trek-who">Pong the sand seal</p>');
    expect(html).toContain('<p class="trek-why">Pong is walking back to camp to light the lantern.</p>');
    expect(html).toContain('class="trek-how"');
    expect(html).toContain('Part 0 of 4');
  });

  it('Owner 14 Nov: once he walks, says how many steps are left and that each one shows more of the place', () => {
    expect(trekLeft('en', trekState(steps, { a: { correct: true } }, false), 'oasis')).toBe('3 more steps to the oasis. Each one you finish shows more of it.');
    expect(trekLeft('th', trekState(steps, { a: { correct: true } }, false), 'oasis')).toBe('อีก 3 ข้อถึงโอเอซิส ทำเสร็จแต่ละข้อ จะเห็นโอเอซิสชัดขึ้นอีกนิด');
    const three = trekState(steps, { a: { correct: true }, b: { correct: true }, c: { shown: true } }, false);
    expect(trekLeft('en', three, 'camp')).toBe('Finish 1 more step and Pong reaches camp.');
    expect(trekLeft('th', three, 'camp')).toBe('ทำอีก 1 ข้อ ป๋องก็ถึงแคมป์แล้ว');
    const all = trekState(steps, { a: { correct: true }, b: { correct: true }, c: { correct: true }, d: { correct: true } }, false);
    expect(trekLeft('en', all, 'oasis')).toBe('Finish the lesson and Pong reaches the oasis.');
    expect(trekLeft('th', all, 'oasis')).toBe('ทำบทเรียนให้จบ ป๋องก็ถึงโอเอซิส');
    expect(card({ a: { correct: true } }, false, 'en', 'oasis')).toContain('<p class="trek-how" data-left="">3 more steps to the oasis.');
    expect(card({}, false)).not.toContain('data-left');
    expect(card({ a: { correct: true } }, true)).not.toContain('data-left');
  });

  it('swaps the how for the steps left once he walks, and fills the meter one li per leg (walked, shown, ahead)', () => {
    const html = card({ a: { correct: true }, b: { shown: true } });
    expect(html).not.toContain(trekHow('en'));
    expect(html).toContain('2 more steps to camp.');
    expect(html.match(/<li data-leg="/g)).toHaveLength(4);
    // Relief 05:23 review 3: a mark per state, not a fill alone (a tick walked, an eye shown, nothing in a dashed part ahead).
    expect(html).toMatch(/<li data-leg="walked"><svg[^>]*lucide-check/); expect(html).toMatch(/<li data-leg="shown"><svg[^>]*lucide-eye/);
    expect(html).toContain('<li data-leg="ahead"></li>');
    expect(html.match(/data-leg="walked"/g)).toHaveLength(1);
    expect(html.match(/data-leg="shown"/g)).toHaveLength(1);
    expect(html.match(/data-leg="ahead"/g)).toHaveLength(2);
    expect(html).toMatch(/<div class="trek-meter" aria-hidden="true">/);
    expect(html).toContain('Part 2 of 4 · 1 shown');
  });

  it('keeps the screen-reader line live, and says what came of the errand on arrival', () => {
    const walking = card({ a: { correct: true } });
    expect(walking).toContain('<p class="trace-sr" aria-live="polite">Pong walked part 1 of 4 toward camp.</p>');
    const arrived = card({}, true, 'th', 'nana');
    expect(arrived).toContain('data-arrived="true"');
    expect(arrived).toContain('เรือทรายของนานาซ่อมเสร็จแล้ว');
    expect(arrived).toContain('ถึงแล้ว');
    expect(arrived).not.toContain('data-leg="ahead"');
    expect(arrived).not.toContain('trek-how');
  });

  it('acts the run line on his face as the stage does', () => {
    const html = renderToStaticMarkup(createElement(TrailCard, {
      state: trekState(steps, {}, false), place: 'tent', locale: 'en', beat: { key: '1:var', move: 'carry', clip: 'hop', alt: true },
    }));
    expect(html).toMatch(/class="trek-pong trek-face"[^>]*data-beat="carry" data-alt="true"/);
  });
});

describe('FlatTrail depth (P6: a living desert)', () => {
  it('lays a sun, far and near dunes and three sand specks under the trail', () => {
    const html = renderToStaticMarkup(createElement(FlatTrail, { state: trekState(steps, {}, false), place: 'oasis', locale: 'en' }));
    expect(html).toContain('<span class="trek-sun"></span>');
    expect(html).toMatch(/<svg class="trek-land"[^>]*aria-hidden="true"/);
    expect(html).toContain('class="trek-dune-far"');
    expect(html).toContain('class="trek-dune-near"');
    expect(html.match(/class="trek-drift"/g)).toHaveLength(3);
  });

  it('moves the desert only under full motion (not reduced, calm or Lite), with no gradient in the land', () => {
    const css = readFileSync(new URL('./trek.css', import.meta.url), 'utf8');
    const block = css.slice(css.indexOf('P6: the desert lives'), css.indexOf('@keyframes trek-drift'));
    for (const rule of block.split('\n').filter(line => /animation:trek-(drift|breathe)/.test(line))) {
      expect(rule).toContain('html:not([data-reduced]):not([data-motion=calm]):not([data-lite])');
    }
    expect(block).toContain('@media (prefers-reduced-motion:no-preference)');
    expect(css).not.toMatch(/\.py-scene-flat\.trek\{[^}]*gradient/);
  });
});
