// What the code does (the Owner, 9 Oct): the code's effect on top of the table, with the child's own numbers, a check of
// each value the child writes (the Owner 10:43: "Yes, check each value"), and the language-neutral model that Python,
// Scratch and Blockly lessons will use. Synthetic learner rows only.
import { readFileSync } from 'node:fs';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { CodeStage, defaultFocus } from './components/CodeStage.tsx';
import { lessonWords, ProseContext } from './components/Prose.tsx';
import { copyFor, type Ctx } from './components/shared.ts';
import { traceLessons } from './lessons.ts';
import { posn2560q1, posn2560q9 } from './lessons/theory2560.ts';
import { posn2567mq4 } from './lessons/theory2567m.ts';
import { cFamily, cRecipe, evaluateC, fillC, loopCheck, statementValue } from './stage/c.ts';
import { rowViews } from './stage/run.ts';
import { TracePlayground } from './TracePlayground.tsx';
import { deriveRounds, emptyWorksheet, isCharVar, lessonLines, paperRows, serializeWorksheet, states } from './trace-core.ts';
import type { Locale, TraceLesson } from './types.ts';

async function setup(lesson: TraceLesson, locale: Locale = 'en') {
  const trace = await lesson.trace(); const code = lessonLines(lesson); const rounds = deriveRounds(trace, lesson.table, code);
  const ctx: Ctx = { id: lesson.id, locale, t: copyFor(locale, lesson), lesson, trace, rounds, memory: states(trace), code };
  const recipe = cRecipe(lesson, code, trace, rounds);
  const chars = new Set(trace.vars.filter(name => isCharVar(trace, name)));
  const charColumns = lesson.table.columns.map(column => isCharVar(trace, column.var));
  /** The computer's own table, as strings (used here only to prove the stage agrees with the real run). */
  const real = rounds.rows.map(round => lesson.table.columns.map(column => round.cells[column.id]?.value ?? ''));
  return { trace, code, rounds, ctx, recipe, chars, charColumns, real };
}
const stage = (s: Awaited<ReturnType<typeof setup>>, rows: string[][], focus = defaultFocus(rows, s.ctx.lesson.table.example)) =>
  renderToStaticMarkup(createElement(ProseContext.Provider, { value: { locale: s.ctx.locale, words: lessonWords(s.ctx.lesson, s.ctx.trace, s.ctx.code), learner: s.ctx.locale === 'th' ? 'น้องมิว' : '' } },
    createElement(CodeStage, { ctx: s.ctx, recipe: s.recipe, family: cFamily, rows, focus, chars: s.chars, charTargets: s.charColumns, onPick: () => undefined })));

describe('the C family', () => {
  it('reads what a statement gives its variable', () => {
    expect(statementValue('sum = sum + y;', 'sum')).toBe('sum + y');
    expect(statementValue('x++;', 'x')).toBe('x + 1');
    expect(statementValue('--y', 'y')).toBe('y - 1');
    expect(statementValue('m += 2*x;', 'm')).toBe('m + (2*x)');
    expect(statementValue('int n = str[i]-1;', 'n')).toBe('str[i]-1');
    // Not its own variable, a comparison, or not a statement: no recipe.
    expect(statementValue('y = x;', 'x')).toBeNull();
    expect(statementValue('x == 3', 'x')).toBeNull();
    expect(statementValue('printf("%d", x);', 'x')).toBeNull();
  });
  it('puts values in as C reads them and works them out as C does', () => {
    const chars = new Set(['ch']);
    expect(fillC("ch+x", { ch: 'A', x: '2' }, chars)).toBe("'A'+2");
    expect(fillC('sum+x', { sum: '5', x: '-1' }, new Set())).toBe('5+(-1)');
    expect(fillC('sum+x', { sum: '5' }, new Set())).toBeNull();
    expect(evaluateC("'B'+x+y", { x: '1', y: '2' }, new Set(), true)).toBe('E');
    expect(evaluateC('sum+x', { sum: '5', x: '-1' }, new Set(), false)).toBe('4');
    expect(evaluateC('x/2', { x: '7' }, new Set(), false)).toBe('3');
    // A name in a char literal is not a variable.
    expect(fillC("'x'+x", { x: '1' }, new Set())).toBe("'x'+1");
  });
});

describe('each column’s recipe, proved on the real run', () => {
  it('2567m Q4: every column is checked, and the loop check keeps the paper’s box', async () => {
    const { recipe } = await setup(posn2567mq4);
    expect(recipe.cells.map(cell => cell.recipe?.expression)).toEqual(['x + 1', 'mx+my', 'my', 'fib']);
    expect(recipe.loop).toMatchObject({ check: 'x< □', boxed: true, name: 'x' });
    expect(JSON.stringify(recipe)).not.toContain('17');
  });
  it('a column inside an if, a printed column, an event-row table and an inner loop get no check', async () => {
    const q9 = await setup(posn2560q9);
    expect(q9.recipe.cells.map(cell => !!cell.recipe)).toEqual([false, false, false]);
    expect(q9.recipe.loop).toBeNull();
    for (const lesson of traceLessons) {
      const { recipe } = await setup(lesson);
      lesson.table.columns.forEach((column, c) => {
        if (column.at === 'out' || column.at === 'exit' || column.sparse) expect(recipe.cells[c].recipe, `${lesson.id} ${c}`).toBeUndefined();
      });
      if (lesson.table.rowsWhen || lesson.table.outer || lesson.table.then) expect(recipe.loop, lesson.id).toBeNull();
    }
  });
  it('on the computer’s own rows, every checked cell of every lesson fits', async () => {
    let checked = 0;
    for (const lesson of traceLessons) {
      const s = await setup(lesson);
      for (let r = 1; r < s.real.length; r++) {
        for (const view of rowViews(s.recipe, cFamily, s.real, r, s.chars, s.charColumns)) {
          if (!s.recipe.cells[view.column].recipe) { expect(view.mark, `${lesson.id} row ${r}`).toBe('none'); continue; }
          expect(view.mark, `${lesson.id} row ${r + 1} column ${view.column}`).toBe('fits'); checked++;
        }
      }
    }
    expect(checked).toBeGreaterThan(500);
  });
  it('a checked loop holds on every real row of a plain loop', async () => {
    const s = await setup(posn2560q1);
    for (const row of s.real) expect(loopCheck(s.recipe.loop!, row[s.recipe.loop!.column], s.chars).holds).toBe(true);
    expect(loopCheck(s.recipe.loop!, '11', s.chars)).toEqual({ filled: '11<=10', holds: false });
  });
});

describe('the child’s own numbers', () => {
  it('a value that fits, one to look at again, a blank one, and one whose inputs are missing', async () => {
    const s = await setup(posn2567mq4);
    const rows = paperRows(s.rounds, posn2567mq4.table, [['1', '2', '1', '2'], ['2', '3', '2', '9'], ['3', '', '', '']]);
    expect(rowViews(s.recipe, cFamily, rows, 2, s.chars, s.charColumns)).toEqual([
      { column: 0, filled: '1 + 1', mark: 'fits' }, { column: 1, filled: '1+2', mark: 'fits' },
      { column: 2, filled: '2', mark: 'fits' }, { column: 3, filled: '3', mark: 'look' },
    ]);
    // Row 4: fib takes mx+my from the child's own row 3 (2 and 9), whatever the computer has; nothing written yet.
    expect(rowViews(s.recipe, cFamily, rows, 3, s.chars, s.charColumns)).toEqual([
      { column: 0, filled: '2 + 1', mark: 'fits' }, { column: 1, filled: '2+9', mark: 'none' },
      { column: 2, filled: '9', mark: 'none' }, { column: 3, filled: '', mark: 'none' },
    ]);
  });
  it('the view never carries a worked-out value: a mark only', async () => {
    const s = await setup(posn2567mq4);
    const rows = paperRows(s.rounds, posn2567mq4.table, [['1', '2', '1', '2'], ['2', '3', '2', '3'], ['3', '6', '', '']]);
    const views = rowViews(s.recipe, cFamily, rows, 3, s.chars, s.charColumns);
    expect(views[1]).toEqual({ column: 1, filled: '2+3', mark: 'look' });
    expect(Object.keys(views[1]).sort()).toEqual(['column', 'filled', 'mark']);
    // 2+3 is 5: the stage shows the sum to work out and "Look again", never the 5.
    const html = stage(s, rows, { row: 3, col: 1 });
    expect(html).toContain('Look again');
    expect(html.replace(/<[^>]+>/g, ' ')).not.toMatch(/(^|\D)5(\D|$)/);
  });
});

describe('nothing from the computer’s run before its gate (U/V)', () => {
  it('with an empty sheet, every number in the stage is in the code, the example row or a line or round number', async () => {
    for (const lesson of traceLessons) {
      const s = await setup(lesson);
      const rows = paperRows(s.rounds, lesson.table, emptyWorksheet(lesson.table).rows);
      const html = stage(s, rows);
      const text = html.replace(/<[^>]+>/g, ' ').replace(/&#x?[0-9a-f]+;|&[a-z]+;/gi, ' ');
      const allowed = new Set([...s.code.join(' ').matchAll(/\d+/g), ...rows.flat().join(' ').matchAll(/\d+/g)].map(match => match[0]));
      for (let n = 1; n <= s.code.length + (lesson.firstLine ?? 1) + lesson.table.maxRows; n++) allowed.add(String(n));
      for (const number of text.matchAll(/\d+/g)) expect(allowed.has(number[0]), `${lesson.id}: ${number[0]}`).toBe(true);
      // E17/E21: a line with a box shows the box, never its value (the box value may also be a line number, so the
      // lines are checked, not the page).
      for (const box of [...(lesson.blank ? [lesson.blank] : []), ...(lesson.boxes ?? [])]) {
        for (const cell of [...s.recipe.cells, ...(s.recipe.loop ? [s.recipe.loop] : [])].filter(each => each.unit.kind === 'line' && each.unit.line === box.line)) {
          expect(cell.text, `${lesson.id} line ${box.line}`).toContain('□');
          expect(cell.text, `${lesson.id} line ${box.line}`).not.toContain(box.text);
        }
      }
    }
  });
});

describe('on the lesson page', () => {
  it('sits on top of the working table, in both languages, with the child’s name in Thai', async () => {
    for (const locale of ['en', 'th'] as const) {
      const trace = await posn2567mq4.trace();
      const sheet = { ...emptyWorksheet(posn2567mq4.table), rows: [['1', '2', '1', '2'], ['2', '3', '2', '3']] };
      const html = renderToStaticMarkup(createElement(TracePlayground, { lesson: posn2567mq4, locale, trace, initialCode: serializeWorksheet(sheet), learnerName: locale === 'th' ? 'น้องมิว' : 'Mew' }));
      const at = html.indexOf('class="trace-stage"'); const table = html.indexOf('class="trace-scratch"');
      expect(at, locale).toBeGreaterThan(0);
      expect(at, locale).toBeLessThan(table);
      expect(html).toContain(locale === 'en' ? 'What the code does' : 'โค้ดทำอะไร');
      if (locale === 'th') expect(html).toContain('<span class="trace-name" translate="no">น้องมิว</span>');
    }
  });
  it('every line is a 44 px button, every mark has an icon and a word, and only one thing moves, never with reduced motion', async () => {
    const s = await setup(posn2567mq4);
    const html = stage(s, paperRows(s.rounds, posn2567mq4.table, [['1', '2', '1', '9']]), { row: 1, col: 3 });
    expect(html.match(/<button type="button" class="trace-stage-line"/g)).toHaveLength(4);
    expect(html).toContain('aria-current="step"');
    expect(html).toMatch(/data-mark="look"><svg[^>]*aria-hidden="true"[^>]*>[\s\S]*?<\/svg>Look again<\/span>/);
    expect(html).toContain('class="trace-sr trace-stage-say" aria-live="polite"');
    const css = readFileSync(new URL('./trace.css', import.meta.url), 'utf8');
    expect(css).toMatch(/\.trace-player \.trace-stage-line\{[^}]*min-height:44px/);
    expect(css).toMatch(/@media \(prefers-reduced-motion:no-preference\)\{\s*\.trace-stage-lines>li\[data-now\] \.trace-stage-value/);
    expect(css.match(/animation:/g)?.length).toBe((readFileSync(new URL('./trace.css', import.meta.url), 'utf8').match(/animation:/g) ?? []).length);
  });
});
