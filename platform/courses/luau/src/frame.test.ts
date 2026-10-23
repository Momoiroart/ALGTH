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
    expect(html).toContain('aria-current="step"><span class="luau-map-mark" aria-hidden="true">1</span>Guess</button>');
    expect(html).toContain('<p class="luau-step-label">Step 1 · Guess</p>');
    expect(html).toContain('<fieldset class="luau-guess">');
    expect(html).toContain(`<button type="button" class="luau-primary">${t.runShort}</button>`);
    expect(html).toMatch(/aria-controls="luau-task-find-the-platform">Read the full task/);
    expect(html).toContain('<div id="luau-task-find-the-platform" class="luau-task" hidden="">');
    expect(html).toContain('class="luau-hints" aria-label="Hints" hidden="">');
    for (const old of ['luau-tabs', 'luau-guide-pane', 'luau-mobile-run', 'luau-columns']) expect(html).not.toContain(old);
    // Try a change is on the map, closed until the pass.
    expect(html).toContain('<span class="luau-map-closed"><span class="luau-map-mark" aria-hidden="true">3</span>Try a change</span>');
  });
  it('after a guess: the lesson’s own step, its mission goals not run yet, and the Explorer tree', () => {
    const lesson = byId('find-the-platform'); const html = page(lesson, { initialPrediction: 'pass' });
    expect(html).toContain('<p class="luau-step-label">Step 2 · Fix a bug</p>');
    expect(html).toContain('<span class="luau-map-mark" aria-hidden="true">✓</span>Guess<span class="luau-sr"> · done</span>');
    expect(html.match(/data-goal="none"/g)).toHaveLength(lesson.checks.length);
    expect(html).toContain(`<b>· ${t.goalNone}</b>`);
    expect(html).not.toContain('class="luau-guess"');
    expect(html).toContain('<button type="button" aria-pressed="true">Platform</button>');
    expect(html).toContain(`<p class="luau-say">${t.sayIdle}</p>`);
  });
  it('passed before this visit: opens on Try a change with the lesson’s card', () => {
    const html = page(byId('make-it-solid'), { initialCompleted: true, initialAttempts: 1 });
    expect(html).toContain('<p class="luau-step-label">Step 3 · Try a change</p>');
    expect(html).toContain('<section class="luau-adapt" aria-labelledby="adapt-make-it-solid">');
  });
  it('Lite one-focus (C9) is an option: ?lite=focus on Lite folds the flat cast into the card; without it, or off Lite, nothing changes', () => {
    const lite = (on: boolean, search: string) => {
      vi.stubGlobal('document', { documentElement: { getAttribute: (name: string) => (name === 'data-look' ? 'v2' : null), hasAttribute: (name: string) => on && name === 'data-lite' } });
      vi.stubGlobal('location', { search });
      return page(byId('find-the-platform'), { initialPrediction: 'pass' });
    };
    const focus = lite(true, '?lite=focus');
    expect(focus).toContain('<div class="luau-playground luau-frame" data-focus="">');
    expect(focus).toMatch(/<section class="luau-cast luau-scene-panel" aria-label="World">.*<div class="luau-cast-say">.*luau-friend.*<p class="luau-say">.*<div class="luau-scene-tabs">/);
    expect(focus.indexOf('class="luau-cast')).toBeGreaterThan(focus.indexOf('class="luau-hints"'));
    for (const gone of ['luau-world-pane', 'world-poster', t.worldLite]) expect(focus).not.toContain(gone);
    for (const html of [lite(true, ''), lite(false, '?lite=focus')]) {
      expect(html).toContain('<section class="luau-world-pane luau-scene" aria-label="World">');
      expect(html).not.toContain('data-focus');
      expect(html).not.toContain('luau-cast');
    }
    expect(lite(true, '')).toContain('world-poster');
  });
  it('every lesson renders in Thai with no slot left and no address word', () => {
    for (const lesson of lessons) for (const extra of [{}, { initialPrediction: 'more' as const }, { initialCompleted: true }]) {
      const html = page(lesson, { locale: 'th', ...extra });
      expect(html, lesson.id).not.toContain('{learner}');
      expect(thaiAddressWords(html.replace(/<[^>]+>/g, ' ')), lesson.id).toEqual([]);
    }
  });
});
