// Moon Garden (Lantern Isles brief 1.2; section 7 checks 17, 18 and 23; the Owner, 10 Oct 10:30: "I should see the garden
// plot in the middle, not a black row with a small flower"). Synthetic learner rows only (the real run or edits of it).
import { readFileSync } from 'node:fs';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { boxed } from '../../box.ts';
import { traceLessons } from '../../lessons.ts';
import { posn2564q1, posn2564q2, posn2564q3 } from '../../lessons/theory2564.ts';
import { cFamily, cRecipe } from '../../stage/c.ts';
import { deriveRounds, isCharVar, lessonLines, paperRows } from '../../trace-core.ts';
import type { TraceLesson } from '../../types.ts';
import { copyFor } from '../shared.ts';
import { GameStage } from '../GameStage.tsx';
import { GardenScene, graphemes, REWARD_MS, rewarded, TOUR_MS } from './GardenScene.tsx';
import { SlimeScene } from './SlimeScene.tsx';
import { TrainScene } from './TrainScene.tsx';
import { sceneFor, type GameSceneProps } from './index.ts';
import { sceneModel } from '../../stage/scene.ts';
import { ACT_MS } from './beat.ts';
import { TUMTUM_DIRECTOR } from '@algorithmics/lantern-art/tumtum';
import { rowViews, valueAt } from '../../stage/run.ts';

async function setup(raw: TraceLesson) {
  const { lesson, trace } = boxed(raw, await raw.trace());
  const code = lessonLines(lesson); const rounds = deriveRounds(trace, lesson.table, code); const recipe = cRecipe(lesson, code);
  const chars = new Set(trace.vars.filter(name => isCharVar(trace, name)));
  const charColumns = lesson.table.columns.map(column => isCharVar(trace, column.var));
  const real = rounds.rows.map(round => lesson.table.columns.map(column => round.cells[column.id]?.value ?? ''));
  return { lesson, rounds, recipe, chars, charColumns, real };
}
type Setup = Awaited<ReturnType<typeof setup>>;
const game = (s: Setup, rows: string[][], row: number, col: number, explorer?: ReturnType<typeof createElement>) => renderToStaticMarkup(createElement(GameStage, {
  id: s.lesson.id, locale: 'en', t: copyFor('en', s.lesson), example: s.lesson.table.example, recipe: s.recipe, family: cFamily, rows, row, col,
  chars: s.chars, charTargets: s.charColumns, onPick: () => undefined, module: s.lesson.module, explorer,
}));
const soil = (html: string) => html.slice(html.indexOf('class="garden-soil"'));

describe('Moon Garden: the island of the nested loops', () => {
  it('fills every nested-loops lesson, with its own sounds, and its plots are the one round tracker', () => {
    expect(sceneFor('posn-nested-loops').Scene).toBe(GardenScene);
    expect(sceneFor('posn-nested-loops')).toMatchObject({ fitsCue: 'seed', roundCue: 'row', ownTrack: true });
    expect(traceLessons.filter(lesson => lesson.module === 'posn-nested-loops').length).toBeGreaterThanOrEqual(20);
  });

  it('check 23: before any round the light soil plot is there, tilled, with only the plain next plot and no sprout', async () => {
    const s = await setup(posn2564q3);
    const html = game(s, paperRows(s.rounds, posn2564q3.table, [s.lesson.table.columns.map(() => '')]), s.lesson.table.example, 0);
    expect(html).toContain('class="trace-game-scene trace-garden"');
    expect(html).toContain('class="garden-sky"');
    const plot = soil(html);
    expect(plot).toContain('class="garden-tilled"');
    expect(plot.match(/class="garden-plot"[^>]*data-state=/g)).toBeNull();
    expect(plot.match(/data-next=""[^>]*aria-label="The next round"/g)).toHaveLength(1);
    expect(plot).not.toContain('garden-sprout');
    expect(plot).toContain('class="garden-fog"');
  });

  it('checks 17 and 18: a bed per outer value the child wrote, a plot per round, sprouts only where every box fits (2564 Q3)', async () => {
    const s = await setup(posn2564q3);
    const ex = s.lesson.table.example;
    const inner = s.recipe.cells.findIndex(cell => cell.kind === 'start' && cell.target === 'x');
    // Three of the child's rounds, the last one with a wrong inner value.
    const mine = paperRows(s.rounds, posn2564q3.table, [s.real[ex], s.real[ex + 1], s.real[ex + 2].map((value, c) => (c === inner ? '99' : value))]);
    const html = game(s, mine, ex + 2, inner);
    const plot = soil(html);
    // 2564 Q3 prints a letter the code cannot check: its rounds stay saved (R7), but their seeds sprout where every box
    // the code can check fits.
    const states = [...plot.matchAll(/class="garden-plot"[^>]*data-state="(\w+)"/g)].map(match => match[1]);
    expect(states).toEqual(['saved', 'saved', 'look']);
    expect(plot.match(/garden-sprout/g)).toHaveLength(2);
    expect(plot.match(/garden-ask/g)).toHaveLength(1);
    // The stake is the child's outer value; the plant tags are the child's inner values, nothing the child has not written.
    expect(plot).toContain(`y = ${s.real[ex][s.recipe.cells.findIndex(cell => cell.kind === 'start' && cell.target === 'y')]}`);
    const tags = [...plot.matchAll(/class="garden-tag"[^>]*>([^<]*)</g)].map(match => match[1]);
    expect(tags).toEqual([s.real[ex][inner], s.real[ex + 1][inner], '99']);
    // One tab stop among the plots; each says its round and state.
    expect(plot.match(/class="garden-plot"[^>]*tabindex="0"/g)).toHaveLength(1);
    expect(plot).toMatch(/aria-label="Round \d+, Look again"/);
  });

  it('check 17: a table whose inner loop runs inside one row plants its rounds in one furrow, tagged with each loop value; the next plot and the fog close it (2564 Q1)', async () => {
    const s = await setup(posn2564q1);
    const ex = s.lesson.table.example;
    const html = game(s, paperRows(s.rounds, posn2564q1.table, s.real.slice(ex, ex + 3)), ex + 2, 1);
    const plot = soil(html);
    expect(plot.match(/class="garden-bed" data-whole="true"/g)).toHaveLength(1);
    expect(plot).not.toContain('class="garden-bed" data-next=""');
    expect(plot.match(/class="garden-plot"[^>]*data-state=/g)).toHaveLength(3);
    const loopColumn = s.recipe.loop!.column;
    const tags = [...plot.matchAll(/class="garden-tag"[^>]*>([^<]*)</g)].map(match => match[1]);
    expect(tags).toEqual(s.real.slice(ex, ex + 3).map(row => row[loopColumn]));
    // The next plot, then the fog with Mok, in the same furrow.
    expect(plot).toMatch(/data-next=""[^>]*aria-label="The next round"[^]*?class="garden-fog" aria-hidden="true"[^>]*><span class="garden-mok">/);
  });

  it('Relief 16:39 P2 17 and 21: 2564 Q1’s sum = sum + x is checked with the child’s own sum and x: a wrong sum is a look again, right rounds sprout', async () => {
    const s = await setup(posn2564q1);
    const ex = s.lesson.table.example;
    const sum = s.recipe.cells.findIndex(cell => cell.target === 'sum');
    expect(s.recipe.cells[sum].recipe?.expression).toBe('sum + x');
    expect(s.recipe.cells[sum].recipe?.inputs).toEqual([{ name: 'sum', from: { row: -1, column: sum } }, { name: 'x', from: { row: 0, column: sum - 1 } }]);
    const rows = s.real.slice(ex, ex + 3).map((row, k) => (k === 2 ? row.map((value, c) => (c === sum ? String(Number(value) + 1) : value)) : row));
    const plot = soil(game(s, paperRows(s.rounds, posn2564q1.table, rows), ex + 2, 0));
    const states = [...plot.matchAll(/class="garden-plot"[^>]*data-state="(\w+)"/g)].map(match => match[1]);
    expect(states).toEqual(['saved', 'saved', 'look']);
    expect(plot.match(/garden-sprout/g)).toHaveLength(2);
    expect(plot.match(/garden-ask/g)).toHaveLength(1);
  });

  it('R5: a long bed shows its latest six plots and "⋮", never a count', async () => {
    const s = await setup(posn2564q3);
    const ex = posn2564q3.table.example;
    const outer = s.recipe.cells.findIndex(cell => cell.kind === 'start' && cell.target === 'y');
    const inner = s.recipe.cells.findIndex(cell => cell.kind === 'start' && cell.target === 'x');
    const width = posn2564q3.table.columns.length;
    const own = Array.from({ length: 14 }, (_, k) => Array.from({ length: width }, (_, c) => (c === outer ? '0' : c === inner ? String(k + 1) : '1')));
    const html = game(s, [...s.real.slice(0, ex), ...own], ex + 13, inner);
    const plot = soil(html);
    expect(plot.match(/class="garden-bed">/g)).toHaveLength(1);
    expect(plot.match(/class="garden-plot"[^>]*data-state=/g)).toHaveLength(6);
    expect(plot).toContain('class="garden-earlier"');
    expect(plot).not.toMatch(/\+\d+/);
  });

  it('check 23: the garden CSS is light (soil #c79a6b, edge #8a6440) and draws no dark ground', () => {
    const css = readFileSync(new URL('../../trace.css', import.meta.url), 'utf8');
    const garden = css.split('\n').filter(line => /\.garden-|trace-garden\b|:has\(>\.trace-garden\)/.test(line) && !/trace-garden-(tag|tags|name|value)\b/.test(line));
    expect(garden.join('\n')).toContain('background:#c79a6b');
    expect(garden.join('\n')).toContain('border:1.5px solid #8a6440');
    expect(garden.join('\n')).not.toMatch(/#0d1424|#141a2b|#1b2a1f|gradient/);
  });

  it('part 2: Tumtum and the learner’s explorer stand only at the chosen bed; Tumtum thinks on a look again', async () => {
    const s = await setup(posn2564q3);
    const ex = s.lesson.table.example;
    const inner = s.recipe.cells.findIndex(cell => cell.kind === 'start' && cell.target === 'x');
    const outer = s.recipe.cells.findIndex(cell => cell.kind === 'start' && cell.target === 'y');
    // Two beds (two outer values the child wrote); the chosen round, in the second bed, has a wrong inner value.
    const firstY = s.real.findIndex((row, k) => k >= ex && row[outer] !== s.real[ex][outer]);
    const rows = [...s.real.slice(ex, firstY), s.real[firstY].map((value, c) => (c === inner ? '99' : value))];
    const mine = paperRows(s.rounds, posn2564q3.table, rows);
    const html = game(s, mine, mine.length - 1, inner, createElement('svg', { 'data-explorer': 'me' }));
    const plot = soil(html);
    expect(plot.match(/class="garden-bed">/g)?.length).toBe(2);
    expect(plot.match(/data-friend="tumtum"/g)).toHaveLength(1);
    expect(plot).toContain('data-friend="tumtum" data-pose="look"');
    expect(plot.match(/data-explorer="me"/g)).toHaveLength(1);
    // The helpers sit in the bed of the chosen round (the second one).
    const beds = plot.split('class="garden-bed"');
    expect(beds.findIndex(part => part.includes('data-friend="tumtum"'))).toBe(2);
    // No explorer given: no stand-in is drawn.
    expect(soil(game(s, mine, mine.length - 1, inner))).not.toContain('garden-explorer');
  });

  it('check 16: Mok stands inside the fog beyond the next plot, one place past the child’s newest round', async () => {
    const s = await setup(posn2564q3);
    const ex = s.lesson.table.example;
    const three = paperRows(s.rounds, posn2564q3.table, s.real.slice(ex, ex + 3));
    const plot = soil(game(s, three, ex, 0));
    // Mok rides the fog inside the next bed, after the plain next plot; no fog over any written plot.
    const nextBed = plot.slice(plot.indexOf('class="garden-bed" data-next=""'));
    expect(nextBed).toMatch(/data-next=""[^>]*aria-label="The next round"/);
    // Mok is nested in the fog (no closing tag between them), not a neighbour of it.
    expect(nextBed).toMatch(/class="garden-fog" aria-hidden="true"[^>]*><span class="garden-mok"><svg class="garden-breathe"[^>]*data-friend="mok" data-pose="retreat"/);
    expect(plot.match(/class="garden-fog"/g)).toHaveLength(1);
    expect(plot.slice(0, plot.indexOf('class="garden-bed" data-next=""'))).not.toContain('garden-fog');
    // Before any round Mok waits (idle) at the first plot's edge.
    const none = soil(game(s, paperRows(s.rounds, posn2564q3.table, [s.lesson.table.columns.map(() => '')]), ex, 0));
    expect(none).toContain('data-friend="mok" data-pose="idle"');
  });
  it('the goal: the whole table written right lights the tower, lifts the fog and blows Mok away (2564 Q3)', async () => {
    const s = await setup(posn2564q3);
    const ex = s.lesson.table.example;
    const html = game(s, paperRows(s.rounds, posn2564q3.table, s.real.slice(ex)), ex, 0);
    expect(html).toContain('data-goal="reached"');
    // Blown away across the sky, outside the soil, so it is in view whatever the soil's scroll.
    expect(html.slice(0, html.indexOf('class="garden-soil"'))).toContain('data-friend="mok" data-pose="away"');
    expect(soil(html)).not.toContain('class="garden-fog"');
    expect(html).toContain('class="garden-lanterns"');
    expect(html).toMatch(/class="garden-tower" data-lit="true"/);
  });
  it('R10: five outer values show the latest four beds and "⋮" (2564 Q3)', async () => {
    const s = await setup(posn2564q3);
    const ex = s.lesson.table.example;
    const html = game(s, paperRows(s.rounds, posn2564q3.table, s.real.slice(ex)), ex, 0);
    const plot = soil(html);
    expect(new Set(s.real.slice(ex).map(row => row[0])).size).toBeGreaterThanOrEqual(5);
    expect(plot.match(/class="garden-bed">/g)).toHaveLength(4);
    expect(plot.slice(0, plot.indexOf('class="garden-bed"'))).toContain('class="garden-earlier"');
  });
});

// C1 Garden B' (v2 plan 10.4, recon section 8): the Director's neutral act and verdict on the flat garden.
const sceneProps = (s: Setup, rows: string[][], row: number, col: number, extra: Partial<GameSceneProps> = {}): GameSceneProps => {
  const names = [...new Set(s.recipe.cells.map(cell => cell.target).filter(Boolean))];
  const current = s.recipe.cells[col]!;
  const model = sceneModel({ recipe: s.recipe, family: cFamily, rows, row, col, example: s.lesson.table.example, chars: s.chars, charTargets: s.charColumns });
  return {
    t: copyFor('en', s.lesson), locale: 'en', recipe: s.recipe, rows, code: [], names, at: name => valueAt(s.recipe, rows, name, row, col).value,
    row, col, example: s.lesson.table.example, target: names.indexOf(current.target), current, view: rowViews(s.recipe, cFamily, rows, row, s.chars, s.charColumns)[col],
    change: null, source: -1, now: '', ended: false, soft: null, walked: [], gate: null, roundOf: k => `Round ${k + 1}`,
    onPick: () => undefined, onChoose: () => undefined, stoneRef: () => () => undefined, model, phase: 'idle', ...extra,
  };
};
const draw = (props: GameSceneProps) => renderToStaticMarkup(createElement(GardenScene, props));
const noWords = (html: string) => html.replace(/ aria-label="[^"]*"/g, '');

describe('C1 Garden B′: the Director on the flat garden (plan 3.0, 10.4; recon 8)', () => {
  it('the neutral act draws the same for a right and a wrong value: the verdict (pose, packet, growth) waits for react', async () => {
    const s = await setup(posn2564q3);
    const ex = s.lesson.table.example;
    const inner = s.recipe.cells.findIndex(cell => cell.kind === 'start' && cell.target === 'x');
    const rows = paperRows(s.rounds, posn2564q3.table, [s.real[ex], s.real[ex + 1]]);
    const base = sceneProps(s, rows, ex + 1, inner);
    const right = { ...base, view: { ...base.view!, mark: 'fits' as const } }, wrong = { ...base, view: { ...base.view!, mark: 'look' as const } };
    for (const phase of ['highlight', 'act'] as const) {
      const a = draw({ ...right, phase, act: 'step' }), b = draw({ ...wrong, phase, act: 'step' });
      expect(noWords(a), phase).toBe(noWords(b));
      expect(a).not.toMatch(/data-pose="(?:fits|look)"/);
    }
    // The words never wait: the packet's label says the mark during the act.
    expect(draw({ ...right, phase: 'act', act: 'step' })).toMatch(/aria-label="x = [^"]*, Fits the code"/);
    // From react on, the verdict shows.
    expect(draw({ ...right, phase: 'react', act: 'step', verdict: 'fits' })).toContain('data-friend="tumtum" data-pose="fits"');
    expect(draw({ ...wrong, phase: 'react', act: 'step', verdict: 'look' })).toContain('data-friend="tumtum" data-pose="look"');
  });
  it('plant on action: the next plot holds the seed with the child’s own loop value once it is settled, before the round is complete', async () => {
    const s = await setup(posn2564q3);
    const ex = s.lesson.table.example;
    const inner = s.recipe.cells.findIndex(cell => cell.kind === 'start' && cell.target === 'x');
    const done = [s.real[ex], s.real[ex + 1]];
    const typed = s.real[ex + 2].map((_, c) => (c === inner ? '77' : ''));
    const planted = soil(draw(sceneProps(s, paperRows(s.rounds, posn2564q3.table, [...done, typed]), ex + 2, inner)));
    const nextPlot = planted.slice(planted.indexOf('data-next=""'));
    expect(nextPlot).toContain('class="garden-seed"');
    expect(nextPlot).toMatch(/class="garden-tag"[^>]*>77</);
    const blank = soil(draw(sceneProps(s, paperRows(s.rounds, posn2564q3.table, [...done, s.real[ex + 2].map(() => '')]), ex + 2, inner)));
    expect(blank.slice(blank.indexOf('data-next=""'))).not.toContain('class="garden-seed"');
  });
  it('the reward is for a checked fits only, from react; never saved, pattern, look or during the act', () => {
    expect(rewarded('react', 'fits')).toBe(true);
    for (const [phase, verdict] of [['react', 'look'], ['react', 'soft-saved'], ['react', 'soft-pattern'], ['act', 'fits'], ['highlight', 'fits'], ['idle', 'fits'], ['react', null]] as const)
      expect(rewarded(phase, verdict), `${phase} ${verdict}`).toBe(false);
    expect(REWARD_MS + 600).toBeLessThanOrEqual(900);
  });
  it('the fog thins with walked rounds only; Tumtum leans to the chosen plot (the focus, never a value)', async () => {
    const s = await setup(posn2564q3);
    const ex = s.lesson.table.example;
    const inner = s.recipe.cells.findIndex(cell => cell.kind === 'start' && cell.target === 'x');
    const fogOf = (html: string) => Number(html.match(/class="garden-fog" aria-hidden="true" style="--fog:([\d.]+)"/)![1]);
    const right = draw(sceneProps(s, paperRows(s.rounds, posn2564q3.table, [s.real[ex], s.real[ex + 1]]), ex + 1, inner));
    const wrong = draw(sceneProps(s, paperRows(s.rounds, posn2564q3.table, [s.real[ex], s.real[ex + 1].map((v, c) => (c === inner ? '99' : v))]), ex + 1, inner));
    expect(fogOf(right)).toBeLessThan(fogOf(wrong));
    expect(right).toMatch(/class="garden-tumtum" style="--lean:[\d.]+deg"/);
    // Same chosen plot, different values: the same lean.
    const lean = (html: string) => html.match(/--lean:([\d.]+)deg/)![1];
    expect(lean(right)).toBe(lean(wrong));
  });
  it('the CSS keeps the stage contract: transform and opacity only, every new motion behind reduced motion, calm and Lite; no gradient', () => {
    const css = readFileSync(new URL('../../trace.css', import.meta.url), 'utf8').replace(/\r\n/g, '\n');
    const block = css.slice(css.indexOf("/* Garden B' (v2 plan 10.4, C1"));
    expect(block.length).toBeGreaterThan(100);
    const motion = block.slice(block.indexOf('@media (prefers-reduced-motion:no-preference){'));
    for (const name of ['garden-fly', 'garden-puff', 'garden-drip', 'garden-pop', 'garden-squish', 'garden-glow', 'garden-spark', 'garden-ghost', 'garden-drift', 'garden-float'])
      expect(motion, name).toMatch(new RegExp(`@keyframes ${name}\\{`));
    for (const frames of motion.matchAll(/@keyframes [\w-]+\{([^@]*?)\}\n/g)) expect(frames[1]).not.toMatch(/\b(?:width|height|top|left|margin|padding)\s*:/);
    expect(block.slice(0, block.indexOf('@media (prefers-reduced-motion'))).not.toMatch(/animation:/);
    expect(block).not.toMatch(/gradient/);
  });
  it('the slimes hold their verdict mood until react too; their labels keep the words', async () => {
    const s = await setup(posn2564q1);
    const ex = s.lesson.table.example;
    const rows = paperRows(s.rounds, posn2564q1.table, [s.real[ex]]);
    const base = sceneProps(s, rows, ex, 0);
    const fits = { ...base, view: { ...base.view!, mark: 'fits' as const } };
    const act = renderToStaticMarkup(createElement(SlimeScene, { ...fits, phase: 'act' }));
    expect(act).toMatch(/class="trace-game-slot" data-target="true" data-mood="idle"[^>]*aria-label="[^"]*Fits the code"/);
    const react = renderToStaticMarkup(createElement(SlimeScene, { ...fits, phase: 'react', verdict: 'fits' }));
    expect(react).toMatch(/data-target="true" data-mood="fits"/);
  });
  it('the train holds its mood until react as well (motion plan §3: it used to cheer before the move ended)', async () => {
    const s = await setup(posn2564q2);
    const ex = s.lesson.table.example;
    const i = s.recipe.cells.findIndex(cell => cell.target === 'i');
    const rows = paperRows(s.rounds, posn2564q2.table, [s.real[ex]]);
    const base = sceneProps(s, rows, ex, i, { code: lessonLines(s.lesson) });
    const fits = { ...base, view: { ...base.view!, mark: 'fits' as const } };
    const train = (extra: Partial<GameSceneProps>) => renderToStaticMarkup(createElement(TrainScene, { ...fits, ...extra }));
    for (const phase of ['highlight', 'act'] as const) {
      const html = train({ phase });
      expect(html, phase).toMatch(/data-target="true" data-mood="idle"[^>]*aria-label="i = [^"]*Fits the code"/);
      expect(html, phase).toContain('data-lit="true" data-mood="idle"');
      expect(html, phase).not.toContain('data-happy');
    }
    const react = train({ phase: 'react', verdict: 'fits', commit: { row: ex, col: i, cellId: 'x' } });
    expect(react).toMatch(/data-target="true" data-mood="fits"/);
    expect(react).toContain('data-lit="true" data-mood="fits"');
    expect(train({ phase: 'idle' })).toContain('data-lit="true" data-mood="fits"');
    // Focus moved on (Tab) before the react: the committed i still shows its verdict, the new target stays calm.
    const moved = train({ phase: 'react', verdict: 'look', commit: { row: ex, col: i, cellId: 'x' }, target: -1, view: { ...base.view!, mark: 'none' as const } });
    expect(moved).toContain('data-lit="true" data-mood="look"');
    // A react from another round (Enter moved to the next one) tints nothing in this round's train (Relief 14:37 P3).
    const otherRound = train({ phase: 'react', verdict: 'look', commit: { row: ex - 1, col: i, cellId: 'x' } });
    expect(otherRound).not.toMatch(/data-mood="(?:look|fits)"/);
  });
});

describe('Tumtum B′ sprite in the garden (GPT G1)', () => {
  it('the Director and the sprite contract agree on every length; still devices draw the flat master and ask for no sheet', async () => {
    expect(ACT_MS.highlight).toBe(TUMTUM_DIRECTOR.highlightMs);
    expect([ACT_MS.act.step, ACT_MS.act.outer, ACT_MS.act.work, ACT_MS.react]).toEqual([TUMTUM_DIRECTOR.stepActMs, TUMTUM_DIRECTOR.stepActMs, TUMTUM_DIRECTOR.workActMs, TUMTUM_DIRECTOR.reactMs]);
    const s = await setup(posn2564q3);
    const ex = s.lesson.table.example;
    const html = draw(sceneProps(s, paperRows(s.rounds, posn2564q3.table, [s.real[ex]]), ex, 0));
    expect(html).toContain('data-friend="tumtum"');
    expect(html).not.toMatch(/garden-sprite|\.webp/);
  });
});

describe('Relief 00:28 returns on C1 (50-53)', () => {
  it('51: the next bed carries the child’s own outer value on its stake once it is written (the outer act plants it)', async () => {
    const s = await setup(posn2564q3);
    const ex = s.lesson.table.example;
    const outer = s.recipe.cells.findIndex(cell => cell.kind === 'start' && cell.target === s.recipe.loop!.outer);
    const done = [s.real[ex], s.real[ex + 1]];
    const typed = s.real[ex + 2].map((_, c) => (c === outer ? '8' : ''));
    const html = soil(draw(sceneProps(s, paperRows(s.rounds, posn2564q3.table, [...done, typed]), ex + 2, outer)));
    const nextBed = html.slice(html.indexOf('class="garden-bed" data-next=""'));
    expect(nextBed).toMatch(/class="garden-stake"[^>]*>y = 8</);
    const blank = soil(draw(sceneProps(s, paperRows(s.rounds, posn2564q3.table, [...done, s.real[ex + 2].map(() => '')]), ex + 2, outer)));
    expect(blank.slice(blank.indexOf('class="garden-bed" data-next=""'))).toContain('garden-stake-space');
  });
  it('52: the chosen round never sprouts while one of its boxes is still being typed, even a box the code cannot check', async () => {
    const s = await setup(posn2564q3);
    const ex = s.lesson.table.example;
    const rows = paperRows(s.rounds, posn2564q3.table, [s.real[ex], s.real[ex + 1]]);
    const last = s.recipe.cells.length - 1;
    const typing = sceneModel({ recipe: s.recipe, family: cFamily, rows, row: ex + 1, col: last, example: ex, chars: s.chars, charTargets: s.charColumns, settled: c => c !== last });
    const settled = sceneModel({ recipe: s.recipe, family: cFamily, rows, row: ex + 1, col: last, example: ex, chars: s.chars, charTargets: s.charColumns });
    expect(typing.rounds.find(each => each.row === ex + 1)?.sprout).toBe(false);
    expect(settled.rounds.find(each => each.row === ex + 1)?.sprout).toBe(settled.rounds.find(each => each.row === ex + 1)?.state !== 'look');
  });
  it('50: the planted next plot carries the commit’s effects, so a checked fits there can burst', async () => {
    const s = await setup(posn2564q3);
    const ex = s.lesson.table.example;
    const inner = s.recipe.cells.findIndex(cell => cell.kind === 'start' && cell.target === 'x');
    const typed = s.real[ex + 2].map((value, c) => (c === inner ? value : ''));
    const html = soil(draw(sceneProps(s, paperRows(s.rounds, posn2564q3.table, [s.real[ex], s.real[ex + 1], typed]), ex + 2, inner, { phase: 'react', verdict: 'fits', commit: { row: ex + 2, col: inner, cellId: 'x' } })));
    expect(html.slice(html.indexOf('data-next=""'))).toContain('class="garden-fx"');
  });
});

describe('Garden v3: the real-time 3D garden is the full-mode default, loaded lazily (v3 plan §2)', () => {
  it('a server render and still devices draw the sprite garden; three.js and the renderer only load lazily; ?garden=2d keeps the sprites', async () => {
    const s = await setup(posn2564q3);
    const html = draw(sceneProps(s, paperRows(s.rounds, posn2564q3.table, [s.real[s.lesson.table.example]]), s.lesson.table.example, 0));
    expect(html).not.toMatch(/garden-3d|garden-field/);
    const scene = readFileSync(new URL('./GardenScene.tsx', import.meta.url), 'utf8');
    // The renderer module is only ever imported with import(): a static import would put three.js in every lesson's bundle.
    expect(scene).toMatch(/import\('\.\/garden3d\.ts'\)/);
    expect(scene).not.toMatch(/^import [^t][^;]*from '\.\/garden3d\.ts'/m);
    // A page that already measured Lite (the shared ceiling) skips three.js too (Relief 14:37 P1).
    expect(scene).toContain("const [on] = useState(() => island3d('garden'));");
    const gate = readFileSync(new URL('./islandGate.ts', import.meta.url), 'utf8');
    expect(gate).toContain("if (typeof window === 'undefined' || still() || liteCeiling() || new URLSearchParams(window.location?.search ?? '').get(island) === '2d') return false;");
    // No WebGL2, no download (checked before three.js is fetched).
    expect(gate).toMatch(/createElement\('canvas'\)\.getContext\('webgl2'\); gl\?\.getExtension\('WEBGL_lose_context'\)\?\.loseContext\(\)/);
    // The tiers and the loop are the shared ones (@algorithmics/stage3d, motion plan §4.1).
    const shared = (file: string) => readFileSync(new URL(`../../../../../packages/stage3d/src/${file}`, import.meta.url), 'utf8');
    const stage = readFileSync(new URL('./stage3d.ts', import.meta.url), 'utf8') + shared('quality.ts') + shared('loop.ts');
    expect(stage).toContain('high: 1.5, medium: 1.25, low: 1, lite: 1');
    const renderer = readFileSync(new URL('./garden3d.ts', import.meta.url), 'utf8') + stage;
    expect(renderer).toContain('export const IDLE_FRAME_MS = 1000 / 24;');
    // Real shadows and bloom exist only in the cel look lab, on High: the default look keeps blob shadows and one plain pass.
    const celHigh = stage.slice(stage.indexOf("if (style === 'cel' && !stylized)"), stage.lastIndexOf('loop.probe();'));
    expect(celHigh).toMatch(/if \(high\) \{\s*renderer\.shadowMap\.enabled = true/);
    expect(renderer.replace(celHigh, '').replace(/^import .*$/gm, '')).not.toMatch(/shadowMap\.enabled\s*=\s*true|new UnrealBloom|new EffectComposer|castShadow\s*=\s*true/);
    for (const file of ['./SlimeScene.tsx', './TrainScene.tsx', './primitives.tsx', '../GameStage.tsx', '../../TracePlayground.tsx'])
      expect(readFileSync(new URL(file, import.meta.url), 'utf8'), file).not.toMatch(/from 'three'/);
  });
});

describe('Garden v3 coaching (v3 plan §2.2): the coach line names the box and the row, never a value', () => {
  it('its copy has only the box name and the row in it; it types whole Thai clusters; the tour is short and skippable', () => {
    for (const locale of ['en', 'th'] as const) {
      const t = copyFor(locale, posn2564q3);
      expect([...t.gardenCoach.matchAll(/\{(\w+)\}/g)].map(match => match[1]), locale).toEqual(['var', 'round']);
      expect(t.gardenCoach, locale).not.toMatch(/\d/);
    }
    // ที่ (tho + sara i + mai ek) is one cluster: the line never shows a consonant without its vowel and tone mark.
    expect(graphemes('เติม y ในแถวที่ 2').filter(part => part === 'ที่')).toEqual(['ที่']);
    expect(graphemes('Fill i')).toEqual(['F', 'i', 'l', 'l', ' ', 'i']);
    expect(TOUR_MS.close + TOUR_MS.pull).toBe(3000);
    const scene = readFileSync(new URL('./GardenScene.tsx', import.meta.url), 'utf8');
    // Esc, any key or a tap ends it, and it shows once per device (storage failures never throw).
    expect(scene).toMatch(/document\.addEventListener\('keydown', skip, \{ once: true, capture: true \}\)/);
    expect(scene).toMatch(/function tourSeen\(\): boolean \{ try \{/);
  });
});

describe('Garden v3 world (the Owner 11 Oct 09:29): fixed scenery, the same garden every visit, never from the table', () => {
  it('scatters from a seed, its soft sprite fades to the rim, and its module cannot read a value', async () => {
    const { seeded, softTexture } = await import('./gardenWorld.ts');
    const a = seeded(7), b = seeded(7);
    const first = Array.from({ length: 5 }, () => a());
    expect(Array.from({ length: 5 }, () => b())).toEqual(first);
    expect(first.every(value => value >= 0 && value < 1)).toBe(true);
    const tex = softTexture(16, 2); const alpha = (x: number, y: number) => (tex.image.data as Uint8Array)[(y * 16 + x) * 4 + 3]!;
    expect(alpha(8, 8)).toBeGreaterThan(200); expect(alpha(0, 0)).toBe(0);
    // Scenery takes only the stage: no import of the scene model, the world, the run or the answer.
    const source = readFileSync(new URL('./gardenWorld.ts', import.meta.url), 'utf8');
    expect((source.match(/^import[^;]*;/gm) ?? []).map(line => line.match(/from '([^']+)'/)?.[1])).toEqual(['three', './stage3d.ts', './gardenLayout.ts', './dusk.ts']);
    // The shared dusk reads no value either: three.js and the stage type only.
    const dusk = readFileSync(new URL('./dusk.ts', import.meta.url), 'utf8');
    expect((dusk.match(/^import[^;]*;/gm) ?? []).map(line => line.match(/from '([^']+)'/)?.[1])).toEqual(['three', './stage3d.ts']);
    // The cast in the 3D view is 3D only: no flat explorer, Mok or Wun sprite in the overlay.
    const scene = readFileSync(new URL('./GardenScene.tsx', import.meta.url), 'utf8');
    const overlay = scene.slice(scene.indexOf('const overlay = (at: GardenLayout)'), scene.indexOf('const soilBlock'));
    expect(overlay).not.toMatch(/garden-explorer|garden-mok|garden-wun/);
  });
});

describe('Mok in 3D, close to his 2D master (the Owner 11 Oct 12:45)', () => {
  it('wears the master colours, frowns when pushed back, smiles with ^ ^ eyes when the answer is wrong, and blinks', async () => {
    const THREE = await import('three');
    const { createMok } = await import('./mok3d.ts');
    const mok = createMok(color => new THREE.MeshBasicMaterial({ color }));
    const [hull, body, , , face, mouth, happyLeft] = mok.group.children as InstanceType<typeof THREE.Mesh>[];
    // The master's cloud and outline (lantern-art FriendArt mok: fill #dce4ed, stroke #7e91ab).
    expect((body!.material as InstanceType<typeof THREE.MeshBasicMaterial>).color.getHex()).toBe(0xdce4ed);
    expect((hull!.material as InstanceType<typeof THREE.MeshBasicMaterial>).color.getHex()).toBe(0x7e91ab);
    // Calm: the master's small downturned pout (the arc turned down, small), no ^ ^ eyes.
    expect([mouth!.rotation.z, happyLeft!.visible]).toEqual([0, false]);
    const calmY = mouth!.position.y;
    // Pushed back by a fitting answer: a deeper frown, lower on his face.
    mok.face('unhappy'); expect(mouth!.rotation.z).toBe(0); expect(mouth!.position.y).toBeLessThan(calmY);
    // A look-again answer (he stays longer): ^ ^ eyes and a wide smile.
    mok.face('happy'); expect([happyLeft!.visible, mouth!.rotation.z]).toEqual([true, Math.PI]);
    mok.face('calm');
    const eyes = face as unknown as InstanceType<typeof THREE.InstancedMesh>;
    const height = () => { const m = new THREE.Matrix4(); eyes.getMatrixAt(0, m); return new THREE.Vector3().setFromMatrixScale(m).y; };
    const open = height();
    // A blink comes round on its own within one blink period (3.6 s), then the eyes open again.
    let closed = false; for (let k = 0; k < 400 && !closed; k++) { mok.tick(0.01); closed = height() < open / 2; }
    expect(closed).toBe(true);
    for (let k = 0; k < 30; k++) mok.tick(0.01);
    expect(height()).toBeCloseTo(open);
    mok.dispose();
  });
});

describe('Meshy models (the Owner 11 Oct 10:28): provenance logged, sizes within the download budget', () => {
  it('records the tasks, inputs and credits, and both models stay small', async () => {
    const { statSync } = await import('node:fs');
    const { createHash } = await import('node:crypto');
    const provenance = JSON.parse(readFileSync(new URL('./garden-assets/provenance.json', import.meta.url), 'utf8'));
    expect(provenance.credits.total).toBe(110);
    for (const file of ['tumtum.glb', 'mok.glb']) {
      const bytes = readFileSync(new URL('./garden-assets/' + file, import.meta.url));
      expect(createHash('sha256').update(bytes).digest('hex')).toBe(provenance[file].sha256);
      expect(bytes.length).toBe(provenance[file].bytes);
    }
    expect(Object.keys(provenance['tumtum.glb'].clips)).toEqual(['idle', 'plant', 'fits', 'look', 'wave', 'walk']);
    expect(provenance['tumtum.glb'].inputs).toMatch(/approved Tumtum sheet/);
    // Plan §1.7: the whole Medium download stays under 3.5 MB; Tumtum's model is under 1 MB (Mok is drawn in code since 12:45).
    expect(statSync(new URL('./garden-assets/tumtum.glb', import.meta.url)).size).toBeLessThan(1_000_000);
  });
});

describe('Run my answers re-plants in 3D (the Owner 11 Oct 13:35)', () => {
  it('passes the run’s round only while it runs, and the 3D garden replays each new round and stops at once', () => {
    const page = readFileSync(new URL('../../TracePlayground.tsx', import.meta.url), 'utf8');
    // The round the run has finished (never a box it has not reached), and the last step keeps its full time (Relief 14:37).
    expect(page).toContain('if (run && !run.done) for (let k = run.at; k >= 0; k--) if (run.steps[k + 1]?.row !== run.steps[k]!.row) { runRound = run.steps[k]!.row; break; }');
    expect(page).toContain('{ ...now, at: now.at + 1 })), RUN_STEP_MS);');
    expect(page.match(/replay=\{runRound\}/g)?.length).toBe(2);
    const scene = readFileSync(new URL('./GardenScene.tsx', import.meta.url), 'utf8');
    expect(scene).toContain('useEffect(() => { view.current?.replay(replay); }, [replay]);');
    const renderer = readFileSync(new URL('./garden3d.ts', import.meta.url), 'utf8');
    // The re-plant is the commit's own act; the react reads only the round's existing mark (sprout / look).
    expect(renderer).toContain("if (round?.sprout) { play(actions.fits);");
    expect(renderer).toContain("else if (round?.state === 'look') { play(actions.look);");
    expect(renderer).toMatch(/if \(row === null\) \{ replayGen\+\+;/);
    // The device probe measures the finished scene, after the model is in (Relief 14:37 P2 4).
    expect(renderer).toContain('createStage(canvas, { onReady, onLost, deferProbe: true });');
    expect(renderer).toMatch(/stage\.probe\(\);\r?\n  return api;\r?\n\}/);
    // The finale only after a saved pass ('pass' feedback is set once the pass is saved), once per pass, in both copies.
    expect(page).toContain("const finale = handInFeedback?.cue === 'pass' ? handInFeedback.attempt : 0;");
    expect(page.match(/replay=\{runRound\} finale=\{finale\}/g)?.length).toBe(2);
    expect(scene).toContain('useEffect(() => { if (finale > 0) view.current?.finale(); }, [finale]);');
    expect(renderer).toContain('    finale() {\n      scenery.celebrate();'.replace(/\n/g, renderer.includes('\r\n') ? '\r\n' : '\n'));
    // A Low result after the build drops the outline copies, three fog puffs and the world's extras (Relief 14:37 P3).
    expect(renderer).toContain("stage.onTier(tier => { if (tier !== 'low') return; for (const hull of hulls) hull.visible = false; fogSprites.slice(4)");
    expect(readFileSync(new URL('./gardenWorld.ts', import.meta.url), 'utf8')).toContain('lower() { for (const each of rich) each.visible = false; grass.count = Math.min(grass.count, 260); flyGeo.setDrawRange(0, 14); },');
  });
});

describe('Relief 00:56 P2 54: the fitted laptop garden keeps its soil inside the scene', () => {
  it('the soil fills the space but may shrink (no fixed 62% minimum), so the always-present sum line never pushes it out', () => {
    const css = readFileSync(new URL('../../trace.css', import.meta.url), 'utf8');
    expect(css).toContain('.trace-player[data-wide] .trace-sheet[data-fit] .trace-arena .garden-soil{min-height:0;max-height:none;overflow-y:auto}');
    expect(css).not.toContain('.trace-arena .garden-soil{min-height:62%');
  });
});
