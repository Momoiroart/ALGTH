import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { boxed } from '../../box.ts';
import { traceLessons } from '../../lessons.ts';
import { posn2564q1, posn2564q3 } from '../../lessons/theory2564.ts';
import { cFamily, cRecipe } from '../../stage/c.ts';
import { deriveRounds, isCharVar, lessonLines, paperRows } from '../../trace-core.ts';
import type { TraceLesson } from '../../types.ts';
import { copyFor } from '../shared.ts';
import { GameStage } from '../GameStage.tsx';
import { GardenScene } from './GardenScene.tsx';
import { sceneFor } from './index.ts';

async function setup(raw: TraceLesson) {
  const { lesson, trace } = boxed(raw, await raw.trace());
  const code = lessonLines(lesson); const rounds = deriveRounds(trace, lesson.table, code); const recipe = cRecipe(lesson, code);
  const chars = new Set(trace.vars.filter(name => isCharVar(trace, name)));
  const charColumns = lesson.table.columns.map(column => isCharVar(trace, column.var));
  const real = rounds.rows.map(round => lesson.table.columns.map(column => round.cells[column.id]?.value ?? ''));
  return { lesson, rounds, recipe, chars, charColumns, real };
}
const game = (s: Awaited<ReturnType<typeof setup>>, rows: string[][], row: number, col: number) => renderToStaticMarkup(createElement(GameStage, {
  id: s.lesson.id, locale: 'en', t: copyFor('en', s.lesson), example: s.lesson.table.example, recipe: s.recipe, family: cFamily, rows, row, col,
  chars: s.chars, charTargets: s.charColumns, onPick: () => undefined, module: s.lesson.module,
}));

describe('the nested-loops game: garden rows (PLATFORM_STATE_AND_PLAN §3)', () => {
  it('fills every nested-loops lesson with the garden and its own sounds; loops keep the slimes', () => {
    expect(sceneFor('posn-nested-loops').Scene).toBe(GardenScene);
    expect(sceneFor('posn-nested-loops')).toMatchObject({ fitsCue: 'seed', roundCue: 'row' });
    expect(sceneFor('posn-loops').fitsCue).toBeUndefined();
    expect(traceLessons.filter(lesson => lesson.module === 'posn-nested-loops').length).toBeGreaterThanOrEqual(20);
  });

  it('groups one seed per inner pass under its outer value (2564 Q3: y plants, x seeds), from the child’s rows only', async () => {
    const s = await setup(posn2564q3);
    // The child's own rows: three passes, the last one written wrong on purpose.
    const mine = paperRows(s.rounds, posn2564q3.table, [s.real[1], s.real[2], s.real[3].map((value, c) => (c === 1 ? '99' : value))]);
    const html = game(s, mine, 3, 1);
    expect(html).toContain('class="trace-game-scene trace-garden"');
    const bed = html.slice(html.indexOf('class="trace-garden-bed"'));
    // Every seed value shown is one the child wrote (99 included), and no value from rows the child has not written.
    const seeds = [...bed.matchAll(/class="trace-garden-seed[^>]*>.*?<code[^>]*>([^<]*)<\/code>/g)].map(match => match[1]);
    expect(seeds.at(-1)).toBe('99');
    expect(seeds).toHaveLength(4);
    for (const unseen of s.real.slice(4).map(row => row[1])) if (!mine.some(row => row[1] === unseen)) expect(seeds).not.toContain(unseen);
    expect(bed).toContain('y = ');
  });

  it('plants one row per table row when the inner loop runs inside a row (2564 Q1), up to the chosen row', async () => {
    const s = await setup(posn2564q1);
    const mine = paperRows(s.rounds, posn2564q1.table, s.real.slice(1, 4));
    const html = game(s, mine, 2, 1);
    // Every row (the chosen one included), then the chosen one alone.
    const rowsShown = html.match(/class="trace-garden-row"/g)?.length ?? 0;
    const nowRows = html.match(/class="trace-garden-row" data-now="true"/g)?.length ?? 0;
    expect(rowsShown).toBe(3);
    expect(nowRows).toBe(1);
  });
});

describe('garden rows: long rows and blank outer values (Relief 02:34 P3s)', () => {
  it('draws at most 12 seeds in a row with a +n count, and a blank outer value stays in the row before', async () => {
    const s = await setup(posn2564q3);
    const ex = posn2564q3.table.example;
    const outer = s.recipe.cells.findIndex(cell => cell.kind === 'start' && cell.target === 'y');
    const inner = s.recipe.cells.findIndex(cell => cell.kind === 'start' && cell.target === 'x');
    const width = posn2564q3.table.columns.length;
    // 14 rows of the child's own, all with y = 0 (one garden row), then one with y blank.
    const own = Array.from({ length: 14 }, (_, k) => Array.from({ length: width }, (_, c) => (c === outer ? '0' : c === inner ? String(k + 1) : '')));
    const mine = [...s.real.slice(0, ex), ...own, Array.from({ length: width }, (_, c) => (c === inner ? '7' : ''))];
    const html = game(s, mine, mine.length - 1, inner);
    const bed = html.slice(html.indexOf('class="trace-garden-bed"'));
    expect(bed.match(/class="trace-garden-row/g)).toHaveLength(1);
    expect(bed.match(/class="trace-garden-seed"/g)?.length ?? 0).toBeLessThanOrEqual(12);
    expect(bed).toMatch(/class="trace-garden-count">\+\d+</);
  });
});
