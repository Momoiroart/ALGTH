import { readFileSync } from 'node:fs';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { thaiAddressWords } from '../../../packages/course-sdk/src/thai-address.ts';
import { playgroundCopy } from './copy.ts';
import { changedValues, EXPLORER, firstStep, goalState, missingName } from './lib/frame.ts';
import { LessonPlayground, type LessonPlaygroundProps } from './LessonPlayground.tsx';
import { lessons } from './lessons.ts';
import type { Lesson } from './types.ts';

// Student v2, the same frame on the Luau player (A4): the pure parts, then the new look's markup before a run. What a run
// does to the card (the fail and right states, the Explorer and Properties after it) is Relief's e2e on the live page.
const t = playgroundCopy.en;
const byId = (id: string) => lessons.find(lesson => lesson.id === id)!;

describe('the frame’s model', () => {
  it('opens on Guess, then the lesson’s step once a guess or a run exists, then Try a change once passed', () => {
    expect(firstStep({ passed: false, hasAdapt: true, predicted: false, attempts: 0 })).toBe('guess');
    expect(firstStep({ passed: false, hasAdapt: true, predicted: true, attempts: 0 })).toBe('code');
    expect(firstStep({ passed: false, hasAdapt: false, predicted: false, attempts: 2 })).toBe('code');
    expect(firstStep({ passed: true, hasAdapt: true, predicted: false, attempts: 1 })).toBe('adapt');
    expect(firstStep({ passed: true, hasAdapt: false, predicted: true, attempts: 1 })).toBe('code');
  });
  it('a goal is not run yet, not yet, or done', () => {
    expect([goalState(false, false), goalState(false, true), goalState(true, false), goalState(true, true)]).toEqual(['none', 'none', 'fail', 'pass']);
  });
  it('reads the name the code typed from the runtime’s own error, and nothing from any other error', () => {
    expect(missingName('[string "YourCode"]:1: Cannot find Platfrom inside Bridge. Check Explorer.')).toBe('Platfrom');
    expect(missingName('synthetic error')).toBeNull();
    expect(missingName(null)).toBeNull();
  });
  it('the Explorer lists every part of the scene, under the practice game’s own tree', () => {
    expect(EXPLORER.flatMap(row => row.part ?? []).sort()).toEqual(Object.keys(byId('find-the-platform').initial).sort());
  });
  it('lists each changed value before → after, and nothing for a part the run left alone', () => {
    const lesson = byId('find-the-platform'); const final = structuredClone(lesson.initial);
    final.Platform.Transparency = 0; final.Platform.CanCollide = !lesson.initial.Platform.CanCollide;
    expect(changedValues(lesson.initial, final, 'Platform')).toEqual([
      { property: 'Transparency', before: lesson.initial.Platform.Transparency, after: 0 },
      { property: 'CanCollide', before: lesson.initial.Platform.CanCollide, after: !lesson.initial.Platform.CanCollide },
    ]);
    expect(changedValues(lesson.initial, final, 'Gate')).toEqual([]);
  });
});

describe('the new look’s markup, before a run', () => {
  beforeEach(() => { vi.stubGlobal('document', { documentElement: { getAttribute: (name: string) => (name === 'data-look' ? 'v2' : null), hasAttribute: () => false } }); });
  afterEach(() => { vi.unstubAllGlobals(); });
  const page = (lesson: Lesson, extra: Partial<LessonPlaygroundProps> = {}) => renderToStaticMarkup(createElement(LessonPlayground, { lesson, locale: 'en', onNoteChange: () => {}, ...extra }));

  it('a first visit: the map on Guess, the guess on the card, the editor and Run; no old panes, tabs or floating Run', () => {
    const html = page(byId('find-the-platform'));
    expect(html).toContain('<div class="luau-playground luau-frame"><nav class="luau-map" aria-label="Lesson steps">');
    expect(html).toContain('aria-current="step"><span class="luau-map-mark" aria-hidden="true">1</span><span class="luau-map-label">Guess</span></button>');
    expect(html).toContain('<p class="luau-step-label">Step 1 · Guess</p>');
    expect(html).toContain('<fieldset class="luau-guess">');
    expect(html).toContain(`<button type="button" class="luau-primary">${t.runShort}</button>`);
    expect(html).toMatch(/aria-controls="luau-task-find-the-platform">Read the full task/);
    expect(html).toContain('<div id="luau-task-find-the-platform" class="luau-task" hidden="">');
    expect(html).toContain('class="luau-hints" aria-label="Hints" hidden="">');
    for (const old of ['luau-tabs', 'luau-guide-pane', 'luau-mobile-run', 'luau-columns']) expect(html).not.toContain(old);
    // Try a change is on the map, closed until the pass.
    expect(html).toContain('<span class="luau-map-closed"><span class="luau-map-mark" aria-hidden="true">3</span><span class="luau-map-label">Try a change</span></span>');
  });
  it('after a guess: the lesson’s own step, its mission goals not run yet, and the Explorer tree', () => {
    const lesson = byId('find-the-platform'); const html = page(lesson, { initialPrediction: 'pass' });
    expect(html).toContain('<p class="luau-step-label">Step 2 · Fix a bug</p>');
    expect(html).toContain('<span class="luau-map-mark" aria-hidden="true">✓</span><span class="luau-map-label">Guess</span><span class="luau-sr"> · done</span>');
    expect(html.match(/data-goal="none"/g)).toHaveLength(lesson.checks.length);
    expect(html).toContain(`<b>· ${t.goalNone}</b>`);
    expect(html).not.toContain('class="luau-guess"');
    expect(html).toContain('<button type="button" aria-pressed="true">Platform</button>');
    expect(html).toContain(`<p class="luau-say">${t.sayIdle}</p>`);
  });
  it('the lesson’s points show on its own step only', () => {
    const lesson = byId('find-the-platform');
    expect(page(lesson, { initialPrediction: 'pass', points: 50 })).toContain('<p class="luau-step-label">Step 2 · Fix a bug · 50 points</p>');
    expect(page(lesson, { initialPrediction: 'pass', points: 50, locale: 'th' })).toMatch(/<p class="luau-step-label">ขั้น 2 · [^<]+ · 50 คะแนน<\/p>/);
    expect(page(lesson, { points: 50 })).toContain('<p class="luau-step-label">Step 1 · Guess</p>');
    expect(page(byId('make-it-solid'), { initialCompleted: true, initialAttempts: 1, points: 50 })).toContain('<p class="luau-step-label">Step 3 · Try a change</p>');
  });
  it('passed before this visit: opens on Try a change with the lesson’s card', () => {
    const html = page(byId('make-it-solid'), { initialCompleted: true, initialAttempts: 1 });
    expect(html).toContain('<p class="luau-step-label">Step 3 · Try a change</p>');
    expect(html).toContain('<section class="luau-adapt" aria-labelledby="adapt-make-it-solid">');
  });
  it('M3c #12: Explorer and Properties fold under the scene behind one keyboard button, closed until asked', () => {
    const html = page(byId('find-the-platform'), { initialPrediction: 'pass' });
    expect(html).toContain(`<button type="button" class="luau-scene-toggle" aria-expanded="false" aria-controls="luau-scene-find-the-platform">${t.explorer} · ${t.properties} <span aria-hidden="true">›</span></button>`);
    expect(html).toContain('<div id="luau-scene-find-the-platform" class="luau-scene-fold" hidden=""><div class="luau-scene-tabs">');
    // Wun's line stays outside the fold.
    expect(html).toContain('</ul></div><p class="luau-say">');
  });
  it('every lesson renders in Thai with no slot left and no address word', () => {
    for (const lesson of lessons) for (const extra of [{}, { initialPrediction: 'more' as const }, { initialCompleted: true }]) {
      const html = page(lesson, { locale: 'th', ...extra });
      expect(html, lesson.id).not.toContain('{learner}');
      expect(thaiAddressWords(html.replace(/<[^>]+>/g, ' ')), lesson.id).toEqual([]);
    }
  });
});

// M3c #12 by source and sheet (a run's states are Relief's e2e on the live page).
describe('M3c #12: not yet is kind, and the frame is one screen', () => {
  const source = readFileSync(new URL('./LessonPlayground.tsx', import.meta.url), 'utf8');
  const frame = source.slice(source.indexOf('if(look){'), source.indexOf('return <div className="luau-playground"><nav'));
  const css = readFileSync(new URL('./playground.css', import.meta.url), 'utf8').replace(/\r\n/g, '\n');
  it('a not-yet run is announced once, by the verdict status; the runtime error shows without a second alert', () => {
    expect(frame).toContain('<p role="status">{checked&&(goalMet?t.adaptChecks:checked.passed?');
    expect(frame).toContain('<><b>{t.notYet}</b> {missing?t.sayName:t.failed}</>');
    expect(frame).toContain('{checked?.result.error&&<p className="luau-run-error">{checked.result.error}</p>}');
    // The only alert left is a save that failed.
    expect(frame.match(/role="alert"/g)).toEqual(['role="alert"']);
    expect(frame).toContain('{error&&<p role="alert" className="luau-error">{error}</p>}');
  });
  it('not yet is amber (the look token), never red, and keeps its mark and words; right is unchanged', () => {
    expect(css).toContain('.luau-mission li[data-goal=fail]>span:first-child,.luau-mission li[data-goal=fail] b{color:var(--color-look,#9a3412)}');
    expect(css).toContain('.luau-missing{color:var(--color-look,#9a3412);font-weight:700}');
    expect(css).toContain('.luau-run-error{color:var(--color-look,#9a3412);');
    expect(css).toContain('.luau-verdict[data-verdict=pass]{background:#e8f6ec;color:#173f26}');
    expect(frame).toContain("goal==='pass'?'✓':goal==='fail'?'✗':'○'");
    expect(frame).toContain('{goal===\'pass\'?t.goalPass:goal===\'fail\'?t.goalFail:t.goalNone}');
  });
  it('the frame is capped to the window (dvh), the card scrolls inside it, and the scene is the larger track', () => {
    expect(css).toContain('.luau-frame{display:grid;grid-template-rows:auto minmax(0,1fr);gap:12px;height:calc(100dvh - 165px);min-height:360px}');
    expect(css).toContain('@media(max-width:639px){.luau-frame{height:calc(100dvh - 140px)}}');
    expect(css).toContain('.luau-frame-body{display:grid;grid-template-columns:minmax(0,4fr) minmax(0,5fr);gap:12px;min-height:0}');
    // Relief 11:41: on a phone the scene's row has a floor (its panel never shrinks), capped so the card keeps room.
    expect(css).toContain('grid-template-rows:minmax(0,4fr) minmax(min(calc(160px + 12rem),62%),5fr)}.luau-scene-panel{flex-shrink:0}');
    // Relief 13:16: on a phone the scene row is its own height, the world never under 120px, capped so the card keeps room;
    // the map is one row of marks (only the current step's words show) and the Lite note never takes the drawing's room.
    expect(css).toContain('@media(max-width:639px){.luau-frame-body{grid-template-rows:minmax(0,1fr) auto}.luau-scene{max-height:calc((100dvh - 196px)*.62)}');
    expect(css).toContain('.luau-frame .luau-scene .world-canvas{min-height:max(120px,20dvh);flex:1 0 auto}');
    // Relief 14:18: 4px room so the scroll row never clips a button's focus ring; the Lite note hides only in this frame.
    expect(css).toContain('.luau-map ol{flex-wrap:nowrap;overflow-x:auto;gap:6px;padding:4px}');
    expect(css).toContain('.luau-map li>:not([aria-current=step]) .luau-map-label{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0,0,0,0)');
    expect(css).toContain('.luau-frame .world-flat-note{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0,0,0,0);white-space:nowrap}');
    expect(css).not.toContain('min-height:64px');
    expect(css).toMatch(/\.luau-card\{[^}]*min-height:0;overflow:auto/);
    // The sticky action row: the card's scroll padding follows its measured height, and on a phone it stays one line.
    expect(css).toContain('scroll-padding-bottom:calc(var(--luau-actions-h,64px) + 16px)');
    expect(source).toContain("card.current?.style.setProperty('--luau-actions-h',`${row.offsetHeight}px`)");
    expect(css).toContain('.luau-actions .luau-short{display:none}');
    expect(css).toContain('@media(max-width:639px){.luau-actions{gap:6px;padding-inline:12px}.luau-actions button{padding-inline:10px;font-size:14px;white-space:nowrap}');
    // The hints open before the sticky row in the markup (so in the reading and tab order too).
    expect(frame.indexOf('className="luau-hints"')).toBeLessThan(frame.indexOf('className="luau-actions"'));
    // The scene follows the card in the markup, so the 5fr track is the scene's.
    expect(frame.indexOf('className="luau-card"')).toBeLessThan(frame.indexOf('className="luau-world-pane luau-scene"'));
  });
});
