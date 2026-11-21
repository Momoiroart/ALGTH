// Item 1 (G2 review): every TracePlayground lesson (37 POSN C + 1 fastxpson Python = 38) sits on the shared lesson kit:
// LessonWorkspace zones, one StageFrame around the lesson's own game, one Pong FaceCard under it, one FocusToggle and the
// zoomable code. Both real render paths are covered: the default sheet and the new look (html[data-look=v2]) TraceFocus card.
// The fake DOM must load before React DOM (it sets the window React DOM looks for).
import { document as page, find, reactProps, removeDom, resetDom, settle, type PageElement } from './scratch-dom.test-helper.ts';
import { act, createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { createRoot, type Root } from 'react-dom/client';
import { afterAll, afterEach, describe, expect, it, vi } from 'vitest';
import { misprintNotes } from './copy.ts';
import { traceLessons } from './lessons.ts';
import { posn2560q1 as lesson } from './lessons/theory2560.ts';
import { pyCopy } from './pysteps/copy.ts';
import { answerChecks } from './sets.ts';
import { TracePlayground, type TracePlaygroundProps } from './TracePlayground.tsx';
import { codeLines, deriveRounds, serializeWorksheet } from './trace-core.ts';
import type { Locale, Worksheet } from './types.ts';

const trace = await lesson.trace();
const rounds = deriveRounds(trace, lesson.table, codeLines(lesson.code));
const grid = rounds.rows.map(round => lesson.table.columns.map(column => round.cells[column.id].value));
const rightRows = grid.slice(lesson.table.example).map(row => [...row]);
const right: Worksheet = { v: 1, answer: '110', rows: rightRows, last: { answer: '110', rows: rightRows }, trap: '', watched: false };
const slipRows = rightRows.map((row, i) => (i + lesson.table.example === 4 ? [row[0]!, row[1]!, '22', row[3]!] : [...row]));
const slip: Worksheet = { v: 1, answer: '112', rows: slipRows, last: { answer: '112', rows: slipRows }, trap: '', watched: false };

const look = (on: boolean) => (on ? page.documentElement.setAttribute('data-look', 'v2') : page.documentElement.removeAttribute('data-look'));
const render = (extra: Partial<TracePlaygroundProps> = {}) => renderToStaticMarkup(createElement(TracePlayground, { lesson, locale: 'en', trace, ...extra }));
const count = (html: string, part: string) => html.split(part).length - 1;
const ids = (html: string) => [...html.matchAll(/\sid="([^"]+)"/g)].map(match => match[1]!);
const duplicates = (list: string[]) => list.filter((value, i) => list.indexOf(value) !== i);
/** The FaceCard's tick strip: each tick's state, in order. */
const ticks = (html: string) => [...html.matchAll(/class="kit-face-tick" data-state="(\w+)"/g)].map(match => match[1]);

afterEach(() => look(false));

describe('every trace lesson on the shared workspace', () => {
  it('38 lessons, EN and TH, both looks: one workspace, one stage frame, one Pong card in the stage zone, one Focus toggle, unique ids', async () => {
    expect(traceLessons).toHaveLength(38);
    for (const item of traceLessons) {
      const itemTrace = await item.trace();
      for (const v2 of [false, true]) {
        look(v2);
        // TraceFocus is the new look's C path only; Python always keeps the default path.
        const focusPath = v2 && item.language !== 'python';
        for (const locale of ['en', 'th'] as const) {
          const html = renderToStaticMarkup(createElement(TracePlayground, { lesson: item, trace: itemTrace, locale, initialPrediction: 'pass' }));
          const where = `${item.id} ${locale} ${v2 ? 'v2' : 'default'}`;
          expect(count(html, 'class="kit-workspace"'), where).toBe(1);
          expect(count(html, 'class="kit-stage"'), where).toBe(1);
          expect(count(html, 'class="kit-face"'), where).toBe(1);
          expect(count(html, 'class="kit-focus-btn"'), where).toBe(1);
          const stageAt = html.indexOf('data-zone="stage"');
          expect(stageAt, where).toBeGreaterThan(0);
          expect(html.indexOf('class="kit-face"'), where).toBeGreaterThan(stageAt);
          expect(html.indexOf('class="kit-stage"'), where).toBeGreaterThan(stageAt);
          expect(count(html, 'data-zone="task"'), where).toBe(1);
          expect(duplicates(ids(html)), where).toEqual([]);
          // One zoomable code view: no second copy of the code's controls anywhere.
          expect(count(html, 'class="kit-zoom-trigger"'), where).toBe(1);
          // The misprint notes under the code stay on both paths.
          const notes = misprintNotes(locale, itemTrace.misprints);
          expect(count(html, 'trace-misprint'), where).toBe(notes.length);
          // No English fallback leaks into the Pong card.
          if (locale === 'th') expect(html, where).not.toContain('Well done!');
          if (focusPath) {
            // TraceFocus keeps its card; its own game aside never draws a second game (the game lives in the StageFrame).
            expect(html, where).toContain('trace-focus-card');
          } else {
            expect(count(html, 'data-zone="trace"'), where).toBe(1);
            const traceAt = html.indexOf('data-zone="trace"'); const taskAt = html.indexOf('data-zone="task"');
            // The code and its zoom sit in the trace zone, the game in the stage zone, exactly once.
            expect(html.indexOf('class="kit-zoom-trigger"'), where).toBeGreaterThan(traceAt);
            expect(html.indexOf('class="kit-zoom-trigger"'), where).toBeLessThan(taskAt);
            expect(count(html, 'class="trace-game"'), where).toBe(1);
            expect(html.indexOf('class="trace-game"'), where).toBeGreaterThan(stageAt);
          }
        }
      }
    }
  }, 240_000);

  it('each module keeps its own game inside the stage frame: the letter train is never drawn as slimes', async () => {
    for (const item of traceLessons) {
      const html = renderToStaticMarkup(createElement(TracePlayground, { lesson: item, trace: await item.trace(), locale: 'en' }));
      const stageAt = html.indexOf('data-zone="stage"');
      expect(stageAt, item.id).toBeGreaterThan(0);
      const stage = html.slice(stageAt);
      const own = { 'posn-loops': 'trace-slimes', 'posn-nested-loops': 'trace-garden', 'posn-arrays-strings': 'trace-train' }[item.module ?? ''];
      if (own) expect(stage, item.id).toContain(`class="trace-game-scene ${own}"`);
      if (item.module === 'posn-arrays-strings') expect(stage, item.id).not.toContain('trace-slimes');
    }
  }, 120_000);
});

describe("Pong's face card", () => {
  it('a prediction alone ticks nothing: every tick is open until a hand-in is marked', () => {
    const html = render({ initialPrediction: 'pass' });
    const states = ticks(html);
    expect(states.length).toBeGreaterThan(0);
    expect(states.every(state => state === 'open')).toBe(true);
  });
  it('a marked hand-in ticks each answer check by its real mark', () => {
    const checks = answerChecks(lesson, trace);
    const wrong = render({ initialAttempts: 1, initialPrediction: 'more', initialCode: serializeWorksheet(slip) });
    expect(ticks(wrong)).toEqual(checks.map(check => (check.test('112') ? 'right' : 'wrong')));
    expect(ticks(wrong)).toContain('wrong');
    const done = render({ initialAttempts: 1, initialCompleted: true, initialPrediction: 'pass', initialCode: serializeWorksheet(right) });
    expect(ticks(done)).toEqual(checks.map(() => 'right'));
    expect(done).toMatch(/class="kit-face" data-mood="right"/);
  });
  it.each(['en', 'th'] as const)('a saved pass says well done in the lesson language (%s)', (locale: Locale) => {
    const html = render({ locale, initialAttempts: 1, initialCompleted: true, initialPrediction: 'pass', initialCode: serializeWorksheet(right) });
    const face = html.slice(html.indexOf('class="kit-face"'));
    expect(face).toContain(pyCopy[locale].flow.wellDone);
  });
});

describe('the workspace in a live page', () => {
  let root: Root | null = null;
  afterEach(async () => { await act(async () => root?.unmount()); root = null; resetDom(); look(false); });
  afterAll(removeDom);
  const mount = async (props: Partial<TracePlaygroundProps> = {}) => {
    Object.assign(window, { setTimeout, clearTimeout });
    root = createRoot(page.body.appendChild(page.createElement('div')) as unknown as HTMLElement);
    await act(async () => { root!.render(createElement(TracePlayground, { lesson, trace, locale: 'en', ...props })); await settle(); });
  };
  const all = (test: (node: PageElement) => boolean) => {
    const found: PageElement[] = [];
    const walk = (node: PageElement) => { for (const child of node.children) { if (test(child)) found.push(child); walk(child); } };
    walk(page.body);
    return found;
  };
  const hasClass = (name: string) => (node: PageElement) => (node.getAttribute('class') ?? '').split(' ').includes(name);
  const inside = (node: PageElement, name: string) => { for (let at = node.parentNode as PageElement | null; at; at = at.parentNode as PageElement | null) if (at.getAttribute?.('class')?.split(' ').includes(name)) return true; return false; };
  const stageZone = () => find(node => node.getAttribute('data-zone') === 'stage');
  const click = async (node: PageElement | null) => act(async () => { expect(node).not.toBeNull(); reactProps(node).onClick({ preventDefault() {} }); await settle(); });

  it('Focus hides the stage zone and Pong, keeps the work, and Show the game brings both back', async () => {
    const f = pyCopy.en.flow;
    await mount({ initialPrediction: 'pass' });
    const toggle = () => find(hasClass('kit-focus-btn'));
    expect(stageZone()).not.toBeNull();
    expect(toggle()?.getAttribute('aria-pressed')).toBe('false');
    await click(toggle());
    expect(stageZone()).toBeNull();
    expect(find(hasClass('kit-face'))).toBeNull();
    expect(toggle()?.getAttribute('aria-pressed')).toBe('true');
    expect(toggle()?.textContent).toContain(f.showGame);
    expect(find(node => node.getAttribute('id') === `${lesson.id}-answer`)).not.toBeNull();
    await click(toggle());
    expect(stageZone()).not.toBeNull();
    expect(all(hasClass('kit-face'))).toHaveLength(1);
  });

  it('grading still runs: a right hand-in reports a passing run and completion, and Pong turns to right once saved', async () => {
    const onRun = vi.fn(); const onComplete = vi.fn(async () => ({}));
    await mount({ initialPrediction: 'pass', onRun, onComplete, initialCode: serializeWorksheet({ ...right, last: null }) });
    const answer = find(node => node.getAttribute('id') === `${lesson.id}-answer`);
    await act(async () => { reactProps(answer).onChange({ target: { value: '110' } }); await settle(); });
    await click(find(node => node.getAttribute('id') === `${lesson.id}-hand-in`));
    expect(onRun).toHaveBeenCalledTimes(1);
    expect(onRun.mock.calls[0]![0].passed).toBe(true);
    expect(onComplete).toHaveBeenCalledTimes(1);
    expect(find(hasClass('kit-face'))?.getAttribute('data-mood')).toBe('right');
  });

  it('the new look draws its one game inside the StageFrame canvas, never in TraceFocus\'s own aside', async () => {
    look(true);
    await mount({ initialPrediction: 'pass' });
    expect(find(hasClass('trace-focus-card'))).not.toBeNull();
    const games = all(hasClass('trace-game'));
    expect(games).toHaveLength(1);
    expect(inside(games[0]!, 'kit-stage-canvas')).toBe(true);
    expect(inside(games[0]!, 'trace-focus-stage')).toBe(false);
    expect(all(hasClass('kit-face'))).toHaveLength(1);
    expect(all(hasClass('kit-focus-btn'))).toHaveLength(1);
  });

  // G2 item 5 (cut): the kit's canvas is 340 px with overflow hidden, and the module's game with its top bar and record line
  // is taller (476 px measured at 1440), so its last row was cut off. data-fit is the kit's way to let the canvas take the
  // height of what it holds (packages/ui stage.css).
  for (const newLook of [false, true]) it(`the game's arena fits the stage canvas instead of being cut (${newLook ? 'new' : 'default'} look)`, async () => {
    look(newLook);
    await mount({ initialPrediction: 'pass' });
    const arena = find(hasClass('trace-arena'));
    expect(arena).not.toBeNull();
    expect(inside(arena!, 'kit-stage-canvas')).toBe(true);
    expect(arena!.getAttribute('data-fit')).not.toBeNull();
  });
});
