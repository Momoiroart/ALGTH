import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { boxed } from '../../box.ts';
import { posn2564q2 } from '../../lessons/theory2564.ts';
import { cFamily, cRecipe } from '../../stage/c.ts';
import { deriveRounds, isCharVar, lessonLines, paperRows } from '../../trace-core.ts';
import { copyFor } from '../shared.ts';
import { GameStage } from '../GameStage.tsx';
import { sceneFor } from './index.ts';
import { TrainScene, arrayLiterals, indexName } from './TrainScene.tsx';

describe('the arrays-and-strings game: the letter train (PLATFORM_STATE_AND_PLAN §3)', () => {
  it('reads the array the code prints and the name that indexes it', () => {
    expect(arrayLiterals(["char str[] = {'A','K','F','C'};", 'int x,y,sum = 0;'])).toEqual([{ name: 'str', items: ['A', 'K', 'F', 'C'] }]);
    expect(indexName(['int i = 3 - x;', "int n = str[i]-'A';"], 'str')).toBe('i');
    expect(sceneFor('posn-arrays-strings')).toMatchObject({ Scene: TrainScene, fitsCue: 'clack', roundCue: 'whistle' });
  });
  it('lights the carriage at the child’s own i, and never shows n worked out from the array (2564 Q2)', async () => {
    const { lesson, trace } = boxed(posn2564q2, await posn2564q2.trace());
    const code = lessonLines(lesson); const rounds = deriveRounds(trace, lesson.table, code); const recipe = cRecipe(lesson, code);
    const real = rounds.rows.map(round => lesson.table.columns.map(column => round.cells[column.id]?.value ?? ''));
    const i = recipe.cells.findIndex(cell => cell.target === 'i'); const n = recipe.cells.findIndex(cell => cell.target === 'n');
    // The child wrote round 2's i (from the real run) and has not written n yet.
    const own = real[1].map((value, c) => (c === n || c > n ? '' : value));
    const rows = paperRows(rounds, lesson.table, [own]);
    const html = renderToStaticMarkup(createElement(GameStage, {
      id: lesson.id, locale: 'en', t: copyFor('en', lesson), example: lesson.table.example, recipe, family: cFamily, rows, row: 1, col: n,
      chars: new Set(trace.vars.filter(name => isCharVar(trace, name))), charTargets: lesson.table.columns.map(column => isCharVar(trace, column.var)),
      onPick: () => undefined, module: lesson.module, code,
    }));
    expect(html).toContain('class="trace-game-scene trace-train"');
    // Four carriages (the lit one included), one of them lit.
    expect(html.match(/class="trace-train-car"/g)?.length).toBe(4);
    expect(html.match(/data-lit="true"/g)?.length).toBe(1);
    expect(html).toMatch(new RegExp(`class="trace-train-car" data-lit="true"[^>]*>.*?\[${real[1][i]}\]`));
    // n is still blank: its tag says ?, and the right n (real[1][n]) appears nowhere in the train.
    const train = html.slice(html.indexOf('class="trace-train-track"'));
    expect(train).not.toContain(`>${real[1][n]}<`);
    expect(html).toContain('aria-label="n = ?');
  });
});
