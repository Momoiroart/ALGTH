// What the code does (the Owner, 9 Oct): the code's effect on top of the table, with the child's own numbers, a check of
// each value the child writes (the Owner 10:43: "Yes, check each value"), and the language-neutral model that Python,
// Scratch and Blockly lessons will use. Relief 9 Oct 11:37 review fixes included. Synthetic learner rows only.
import { readFileSync } from 'node:fs';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { boxed } from './box.ts';
import { CodeStage, cellName, defaultFocus, valueAt } from './components/CodeStage.tsx';
import { GameStage } from './components/GameStage.tsx';
import { lessonWords, ProseContext } from './components/Prose.tsx';
import { copyFor } from './components/shared.ts';
import { traceLessons } from './lessons.ts';
import { posn2560q1, posn2560q3, posn2560q9 } from './lessons/theory2560.ts';
import { posn2566mq3 } from './lessons/theory2566m.ts';
import { posn2567mq1, posn2567mq4, posn2567mq6, posn2567mq7 } from './lessons/theory2567m.ts';
import { posn2564q1, posn2564q2, posn2564q3, posn2564q6 } from './lessons/theory2564.ts';
import { cFamily, evaluateC, fillC, holdsC, loopBody, proveRecipe, statementValue, writes } from './stage/c.ts';
import { stageFor } from './stage/py.ts';
import { canJump, checkJump, farSum, firstLook, lastFull, ruleAgrees, ruleAhead, ruleOf, runForward, softMark } from './stage/jump.ts';
import { JumpMath } from './components/JumpMath.tsx';
import { isCopy, pastEnd, rowViews } from './stage/run.ts';
import { TracePlayground } from './TracePlayground.tsx';
import { deriveRounds, emptyWorksheet, isCharVar, lessonLines, paperRows, serializeWorksheet } from './trace-core.ts';
import type { Locale, TraceLesson } from './types.ts';

async function setup(raw: TraceLesson, locale: Locale = 'en') {
  // As the player does: the lesson with its boxes drawn as boxes (box.ts).
  const { lesson, trace } = boxed(raw, await raw.trace());
  const code = lessonLines(lesson); const rounds = deriveRounds(trace, lesson.table, code);
  const { recipe: recipeOf, family } = stageFor(lesson); const recipe = recipeOf(lesson, code);
  const chars = new Set(trace.vars.filter(name => isCharVar(trace, name)));
  const charColumns = lesson.table.columns.map(column => isCharVar(trace, column.var));
  /** The computer's own table, as strings (used here only to test the stage against the real run). */
  const real = rounds.rows.map(round => lesson.table.columns.map(column => round.cells[column.id]?.value ?? ''));
  return { lesson, trace, code, rounds, recipe, family, chars, charColumns, real, locale };
}
type Setup = Awaited<ReturnType<typeof setup>>;
// The clear view and the arena's game, as the player shows them (card 6 M3: the game is only the arena's).
const stage = (s: Setup, rows: string[][], focus = defaultFocus(rows, s.lesson.table.example), settled?: (c: number) => boolean) => {
  const props = { id: s.lesson.id, locale: s.locale, t: copyFor(s.locale, s.lesson), example: s.lesson.table.example, recipe: s.recipe, family: s.family, rows,
    chars: s.chars, charTargets: s.charColumns, settled, onPick: () => undefined };
  const row = Math.min(focus.row, rows.length - 1); const col = Math.min(focus.col, s.recipe.cells.length - 1);
  return renderToStaticMarkup(createElement(ProseContext.Provider, { value: { locale: s.locale, words: lessonWords(s.lesson, s.trace, s.code), learner: s.locale === 'th' ? 'น้องมิว' : '' } },
    createElement(CodeStage, { ...props, focus }), createElement(GameStage, { ...props, row, col })));
};
const text = (html: string) => html.replace(/<[^>]+>/g, '').replace(/&#x27;/g, "'").replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');

describe('the C family', () => {
  it('reads what a statement gives its variable', () => {
    expect(statementValue('sum = sum + y;', 'sum')).toBe('sum + y');
    expect(statementValue('x++;', 'x')).toBe('x + 1');
    expect(statementValue('--y', 'y')).toBe('y - 1');
    expect(statementValue('m += 2*x;', 'm')).toBe('m + (2*x)');
    expect(statementValue('y = x;', 'x')).toBeNull();
    expect(statementValue('x == 3', 'x')).toBeNull();
    expect(statementValue('printf("%d", x);', 'x')).toBeNull();
  });
  it('puts in only a plain value: a whole number in decimal, or one letter for a char (Relief’s P3)', () => {
    const chars = new Set(['ch']);
    expect(fillC('ch+x', { ch: 'A', x: '2' }, chars)).toBe("'A'+2");
    expect(fillC('sum+x', { sum: '5', x: '-1' }, new Set())).toBe('5+(-1)');
    for (const bad of ['010', '0x1F', '3+4', '1.5', 'x']) expect(fillC('sum+x', { sum: '5', x: bad }, new Set()), bad).toBeNull();
    expect(fillC('ch+1', { ch: 'AB' }, chars)).toBeNull();
    expect(evaluateC("'B'+x+y", { x: '1', y: '2' }, new Set(), true)).toBe('E');
    expect(evaluateC('x/2', { x: '7' }, new Set(), false)).toBe('3');
    expect(holdsC('x<=10', { x: '11' }, new Set())).toBe(false);
    expect(holdsC('x< □', { x: '3' }, new Set())).toBeNull();
  });
  it('finds a loop’s body by its braces, or the one statement after it', () => {
    expect(loopBody(['for(x=0;x<3;x++)', '{', '  y = x;', '}', 'z = 1;'], 1)).toEqual([1, 4]);
    expect(loopBody(['for(x=0;x<3;x++)', '  y = x;', 'z = 1;'], 1)).toEqual([1, 2]);
    expect(loopBody(['for(x=0;x<3;x++){', '  for(y=0;y<2;y++){ z++; }', '}'], 1)).toEqual([1, 3]);
  });
});

describe('which columns get a check: from the code alone (Relief 11:37, P1 2)', () => {
  it('every recipe of every lesson gives the real run’s own cell in every row (proved here, never at run time)', async () => {
    let checked = 0;
    for (const raw of traceLessons) {
      const s = await setup(raw);
      for (const cell of s.recipe.cells) {
        if (!cell.recipe) continue;
        expect(proveRecipe(s.lesson, s.trace, s.rounds, cell.column, cell.recipe), `${raw.id} column ${cell.column}`).toEqual({ ok: true });
        checked++;
      }
    }
    expect(checked).toBeGreaterThanOrEqual(40);
  });
  it('no carry or row-start check in an event-row or chained table; nothing inside an if or an inner loop; no guide, no recipe', async () => {
    for (const raw of traceLessons) {
      const s = await setup(raw); const { table } = s.lesson;
      s.recipe.cells.forEach(cell => {
        const column = table.columns[cell.column];
        if (table.rowsWhen || table.then) expect(cell.kind === 'start' && cell.recipe, `${raw.id} ${cell.column}`).toBeFalsy();
        if (column.at === 'out' || column.at === 'exit' || column.at === 'end' || column.sparse || column.loops) expect(cell.recipe, `${raw.id} ${cell.column}`).toBeUndefined();
        if (column.guide === '' && !(table.outer && column.at === 'start')) expect(cell.recipe, `${raw.id} ${cell.column}`).toBeUndefined();
        for (const entry of raw.conditions ?? []) {
          if (entry.role === 'loop') continue;
          const inside = (span: number | readonly [number, number]) => (typeof span === 'number' ? span === column.line : column.line >= span[0] && column.line <= span[1]);
          if (column.at === undefined && (inside(entry.then) || (entry.else !== undefined && inside(entry.else)))) expect(cell.recipe, `${raw.id} ${cell.column} in an if`).toBeUndefined();
        }
      });
    }
  });
  it('2565 Q3 (event rows inside an outer loop) gets no check for y, which the code does not step by one between rows', async () => {
    const q3 = traceLessons.find(lesson => lesson.id === 'posn-2565-q3')!;
    expect((await setup(q3)).recipe.cells.every(cell => !cell.recipe)).toBe(true);
  });
  it('nested tables (P2 7): the inner variable steps or restarts and the outer moves on, as a quiet mark; the end-of-row check says which', async () => {
    const s = await setup(posn2564q3);
    expect(s.recipe.cells.slice(0, 2).map(cell => [cell.target, cell.recipe?.quiet])).toEqual([['y', true], ['x', true]]);
    expect(s.recipe.loop).toMatchObject({ check: 'x<5', next: '(x + 1)<5', outer: 'y' });
    // Row 4 (x = 4, y = 0): the next row restarts x and moves y on. The stage says so in words, and never prints the restart value.
    const rows = paperRows(s.rounds, posn2564q3.table, [['0', '2', 'D'], ['0', '3', 'E'], ['0', '4', 'F'], ['1', '9', '']]);
    const html = text(stage(s, rows, { row: 4, col: 1 }));
    expect(html).toContain('false, so y moves on and x starts again.');
    expect(html).toContain('Look again');
    expect(rowViews(s.recipe, s.family, rows, 4, s.chars, s.charColumns)[1]).toEqual({ column: 1, filled: '', mark: 'look' });
    expect(rowViews(s.recipe, s.family, paperRows(s.rounds, posn2564q3.table, [['0', '2', 'D'], ['0', '3', 'E'], ['0', '4', 'F'], ['1', '1', '']]), 4, s.chars, s.charColumns)[1].mark).toBe('fits');
  });
});

describe('the box and the lesson’s withheld rules never reach the page (P1 1, P2 3)', () => {
  it('2566m Q3: no recipe, filled text or live text holds the formula, with a correct, a wrong and a partial sheet', async () => {
    const s = await setup(posn2566mq3);
    expect(s.recipe.cells[1].recipe).toBeUndefined();
    for (const sheet of [s.real.slice(1, 4), s.real.slice(1, 4).map(row => row.map(cell => String(Number(cell) + 1))), [[s.real[1][0], '']]]) {
      const rows = paperRows(s.rounds, posn2566mq3.table, sheet);
      for (let r = 1; r < rows.length; r++) for (let c = 0; c < 2; c++) expect(text(stage(s, rows, { row: r, col: c })), `row ${r} col ${c}`).not.toMatch(/3\s*\*\s*\d+\s*-\s*5|3\*x/);
    }
  });
  it('every lesson: a cover’s text is in no recipe, filled text or live line, whatever the sheet', async () => {
    for (const raw of traceLessons) {
      const boxes = [...(raw.blank ? [raw.blank] : []), ...(raw.boxes ?? [])].filter(box => box.text.trim());
      const covers = boxes.map(box => box.text.trim());
      if (!covers.length) continue;
      const s = await setup(raw);
      for (const box of boxes) {
        // The box's own line, wherever the stage shows it: a box, never its text (E21's '0;' may stand on other lines).
        for (const cell of [...s.recipe.cells, ...(s.recipe.loop ? [s.recipe.loop] : [])]) {
          if (cell.unit.kind === 'line' && cell.unit.line === box.line) expect(cell.text, `${raw.id} line ${box.line}`).not.toContain(box.text.trim());
        }
        if (s.recipe.loop && raw.table.round.line === box.line) expect(s.recipe.loop.check, raw.id).not.toContain(box.text.trim());
        for (const cell of s.recipe.cells) if (cell.recipe && raw.table.columns[cell.column].line === box.line) expect(cell.recipe.expression, raw.id).not.toContain(box.text.trim());
      }
      for (const sheet of [s.real.slice(1, 4), s.real.slice(1, 4).map(row => row.map(cell => (/^\d+$/.test(cell) ? String(Number(cell) + 1) : cell))), [s.real[1]?.map(() => '') ?? []]]) {
        const rows = paperRows(s.rounds, raw.table, sheet);
        for (let r = 1; r < rows.length; r++) {
          for (const view of rowViews(s.recipe, s.family, rows, r, s.chars, s.charColumns)) for (const cover of covers.filter(each => /[^\d\s]/.test(each))) expect(view.filled, raw.id).not.toContain(cover);
        }
      }
    }
  });
  it('a copy or a carry names the cell it comes from, never its value; 2567m Q7’s withheld carry gets nothing', async () => {
    const s = await setup(posn2567mq4);
    const rows = paperRows(s.rounds, posn2567mq4.table, [['1', '2', '1', '2'], ['2', '3', '2', '3'], ['3', '5', '', '']]);
    expect(isCopy(s.recipe.cells[2].recipe!)).toBe(true);
    expect(rowViews(s.recipe, s.family, rows, 3, s.chars, s.charColumns)[2]).toEqual({ column: 2, filled: '', from: { row: -1, column: 3 }, mark: 'none' });
    const html = text(stage(s, rows, { row: 3, col: 2 }));
    expect(html).toContain('from line 16, Round 3');
    const q7 = await setup(posn2567mq7);
    expect(q7.recipe.cells[1].recipe).toBeUndefined();
  });
  it('with an empty sheet, every number in the stage is in the code, the example row or a line or round number', async () => {
    for (const raw of traceLessons) {
      const s = await setup(raw);
      const rows = paperRows(s.rounds, s.lesson.table, emptyWorksheet(s.lesson.table).rows);
      const allowed = new Set([...s.code.join(' ').matchAll(/\d+/g), ...rows.flat().join(' ').matchAll(/\d+/g)].map(match => match[0]));
      for (let n = 1; n <= s.code.length + (raw.firstLine ?? 1) + raw.table.maxRows; n++) allowed.add(String(n));
      for (const number of stage(s, rows).replace(/<[^>]+>/g, ' ').replace(/&#x?[0-9a-f]+;|&[a-z]+;/gi, ' ').matchAll(/\d+/g)) expect(allowed.has(number[0]), `${raw.id}: ${number[0]}`).toBe(true);
    }
  });
});

describe('what each stage line says (P2 4)', () => {
  it('a line shown writes its variable, prints, or is that variable’s own for line; start, end and exit cells are named by what they are', async () => {
    for (const raw of traceLessons) {
      const s = await setup(raw);
      for (const cell of s.recipe.cells) {
        if (!cell.text) { expect(['start', 'end', 'exit'], `${raw.id} ${cell.column}`).toContain(cell.kind); continue; }
        if (cell.kind === 'out') { expect(cell.text, raw.id).toMatch(/printf/); continue; }
        const own = new RegExp(`\\bfor\\s*\\([^;]*;[^;]*;[^)]*\\b${cell.target}\\b`).test(cell.text);
        const assigns = new RegExp(`(^|[^\\w])${cell.target}\\s*([-+*/%]?=(?!=)|\\+\\+|--)|(\\+\\+|--)\\s*${cell.target}\\b`).test(cell.text);
        expect(own || assigns, `${raw.id} column ${cell.column}: ${cell.text}`).toBe(true);
      }
    }
  });
  it('2567m Q7’s m at the start of a round is named so, not by the for line', async () => {
    const s = await setup(posn2567mq7);
    expect(s.recipe.cells[1]).toMatchObject({ kind: 'start', text: '', target: 'm' });
    expect(text(stage(s, paperRows(s.rounds, posn2567mq7.table, [['1', '5', '1', '']]), { row: 1, col: 1 }))).toContain('at the start of Round 2');
  });
});

describe('the child’s own numbers', () => {
  it('a value that fits, one to look at again, a blank one, and one whose inputs are missing', async () => {
    const s = await setup(posn2567mq4);
    const rows = paperRows(s.rounds, posn2567mq4.table, [['1', '2', '1', '2'], ['2', '3', '2', '9'], ['3', '', '', '']]);
    expect(rowViews(s.recipe, s.family, rows, 2, s.chars, s.charColumns)).toEqual([
      { column: 0, filled: '1 + 1', mark: 'fits' }, { column: 1, filled: '1+2', mark: 'fits' },
      { column: 2, filled: '', from: { row: -1, column: 3 }, mark: 'fits' }, { column: 3, filled: '', from: { row: 0, column: 1 }, mark: 'look' },
    ]);
    expect(rowViews(s.recipe, s.family, rows, 3, s.chars, s.charColumns)[1]).toEqual({ column: 1, filled: '2+9', mark: 'none' });
  });
  it('no mark while the child is still typing in that box (P2 6), and the why line keeps its space', async () => {
    const s = await setup(posn2560q1);
    const rows = paperRows(s.rounds, posn2560q1.table, [['1', '2', '2', '3'], ['2', '4', '6', '5'], ['3', '6', '1', '']]);
    expect(rowViews(s.recipe, s.family, rows, 3, s.chars, s.charColumns, c => c !== 2)[2].mark).toBe('none');
    expect(rowViews(s.recipe, s.family, rows, 3, s.chars, s.charColumns)[2].mark).toBe('look');
    const typing = stage(s, rows, { row: 3, col: 2 }, c => c !== 2); const settledHtml = stage(s, rows, { row: 3, col: 2 });
    // The mark's slot is always there (both words, one visible): while typing it holds no mark.
    expect(typing).not.toMatch(/class="trace-stage-mark-slot" data-mark="look"/);
    expect(settledHtml).toMatch(/class="trace-stage-mark-slot" data-mark="look"/);
    expect(typing).toMatch(/<p class="trace-help trace-stage-why" aria-hidden="true">/);
    expect(settledHtml).toMatch(/<p class="trace-help trace-stage-why" data-shown="true">Work line 9 out again/);
    const css = readFileSync(new URL('./trace.css', import.meta.url), 'utf8');
    expect(css).toContain('.trace-stage-why{margin:0;min-height:1.7em;min-height:1lh;visibility:hidden}');
    expect(css).toContain('@media(max-width:759px){.trace-stage-why{min-height:3.5em;min-height:2lh}}');
  });
  it('the view never carries a worked-out value: a mark only', async () => {
    const s = await setup(posn2567mq4);
    const rows = paperRows(s.rounds, posn2567mq4.table, [['1', '2', '1', '2'], ['2', '3', '2', '3'], ['3', '6', '', '']]);
    const views = rowViews(s.recipe, s.family, rows, 3, s.chars, s.charColumns);
    expect(views[1]).toEqual({ column: 1, filled: '2+3', mark: 'look' });
    expect(text(stage(s, rows, { row: 3, col: 1 }))).not.toMatch(/(^|\D)5(\D|$)/);
  });
  it('a plain loop’s check with the child’s value at the row’s start', async () => {
    const s = await setup(posn2560q1);
    const rows = paperRows(s.rounds, posn2560q1.table, [['1', '2', '2', '3'], ['2', '4', '6', '5'], ['11', '', '', '']]);
    expect(text(stage(s, rows, { row: 3, col: 0 }))).toContain('11<=10: false, so the loop ends.');
    expect((await setup(posn2560q9)).recipe.loop).toBeNull();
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
  it('44 px buttons, a mark is an icon and a word, one motion only without reduced motion, and the strip shows at every width with focus', async () => {
    const s = await setup(posn2567mq4);
    const html = stage(s, paperRows(s.rounds, posn2567mq4.table, [['1', '2', '1', '9']]), { row: 1, col: 3 });
    expect(html.match(/<button type="button" class="trace-stage-line"/g)).toHaveLength(4);
    expect(html).toContain('aria-current="step"');
    expect(html).toMatch(/data-mark="look"><svg[^>]*aria-hidden="true"[^>]*>[\s\S]*?<\/svg><span class="trace-stage-mark-word">Look again<\/span><\/span>/);
    expect(html).toContain('class="trace-sr trace-stage-say" aria-live="polite"');
    const css = readFileSync(new URL('./trace.css', import.meta.url), 'utf8');
    expect(css).toMatch(/\.trace-player \.trace-stage-line\{[^}]*min-height:48px/);
    expect(css).toMatch(/\.trace-player \.trace-stage-from\{[^}]*min-height:48px/);
    expect(css).toMatch(/@media \(prefers-reduced-motion:no-preference\)\{\s*\.trace-stage-lines>li\[data-now\] \.trace-stage-value/);
    // At every width the strip keeps its place, focused or not (Relief 12:39 P2 5), with its note row always there.
    expect(css).toMatch(/@media\(min-width:760px\)\{\s*\.trace-focus-line\{display:flex;[^}]*position:sticky;top:0/);
    expect(css).toContain('.trace-focus-line .trace-strip-note{flex-basis:100%;padding-inline-start:22px;min-height:28px}');
  });
});

describe('the game view and the jump to a far round (the Owner 11:31 and 11:53)', () => {
  it('a far value fits only when the child’s own rows lead to it; unchecked lessons say so; never the value', async () => {
    const s = await setup(posn2567mq4);
    const rows = paperRows(s.rounds, posn2567mq4.table, s.real.slice(1, 4));
    expect(canJump(s.recipe)).toBe(true);
    // The real run's own Round 12 is only used here, to test the check.
    expect(checkJump(s.recipe, s.family, rows, 1, 12, 1, s.real[11][1], s.chars, s.charColumns)).toBe('right');
    expect(checkJump(s.recipe, s.family, rows, 1, 12, 1, String(Number(s.real[11][1]) + 1), s.chars, s.charColumns)).toBe('look');
    // Rows written wrong: a value marked look again sends the child back to that row first (Relief 14:19 P2 4).
    const wrong = paperRows(s.rounds, posn2567mq4.table, [['1', '2', '1', '2'], ['2', '4', '2', '4'], ['3', '6', '4', '6']]);
    expect(checkJump(s.recipe, s.family, wrong, 1, 12, 1, s.real[11][1], s.chars, s.charColumns)).toBe('fix');
    const q3 = await setup(posn2566mq3);
    expect(canJump(q3.recipe)).toBe(false);
    expect(checkJump(q3.recipe, cFamily, paperRows(q3.rounds, posn2566mq3.table, q3.real.slice(1, 4)), 1, 9, 1, '1', q3.chars, q3.charColumns)).toBe('none');
  });
  it('the game view: a slime per variable with its value on its head, the chosen one speaking its sum and showing its mood', async () => {
    const s = await setup(posn2567mq4);
    const two = stage(s, paperRows(s.rounds, posn2567mq4.table, [['1', '2', '1', '2'], ['2', '3', '2', '9']]), { row: 2, col: 3 });
    // Card 6 M3: one game on the page, so the clear view has no Clear / Game tabs.
    expect(two).not.toContain('class="trace-stage-tabs"');
    expect(two.match(/<svg class="trace-slime"/g)?.length).toBeGreaterThanOrEqual(4);
    expect(two).toMatch(/class="trace-game-slot" data-target="true" data-mood="look"/);
    expect(two).toContain('Hmm, look again.');
    // No line numbers before the values (the Owner 12:40: "6x 10y" was confusing): name and value only.
    expect(text(two.slice(two.indexOf('<section class="trace-game"')))).not.toMatch(/\b1[2-6]\s?(x|fib|mx|my)\b/);
    const css = readFileSync(new URL('./trace.css', import.meta.url), 'utf8');
    expect(css).toMatch(/@media \(prefers-reduced-motion:no-preference\)\{\s*\.trace-game-slot\[data-mood=fits\] \.trace-game-body\{animation:trace-hop/);
    expect(css).toMatch(/\.trace-player \.trace-game-dot\{position:relative;min-width:44px;min-height:44px/);
  });
});

describe('the game view’s loop check: the check with the child’s values, never a computed verdict (brief 13 and 20a)', () => {
  it('shows the filled check with no True/False word or verdict colour, running or ended; the end still comes from the child’s values', async () => {
    const s = await setup(posn2560q1);
    const running = stage(s, paperRows(s.rounds, posn2560q1.table, [['1', '2', '2', '3']]), { row: 1, col: 0 });
    expect(running).toMatch(/class="trace-game-check"><code[^>]*>1&lt;=10<\/code><\/span>/);
    expect(running).not.toMatch(/class="trace-game-check"[^>]*data-holds|<b>(?:True|False)<\/b>/);
    // Run my answers beside it keeps a 48 px learner target (Relief 20:17; G2 item 5).
    expect(readFileSync(new URL('./trace.css', import.meta.url), 'utf8')).toContain('.trace-player .trace-game-top .trace-run{margin-inline-start:auto;min-height:48px;');
    // The real end: a round after the child's x = 10, starting with x = 11 (Relief 14:19 P2 5 and 7).
    const end = s.real.length;
    const over = stage(s, paperRows(s.rounds, posn2560q1.table, [...s.real.slice(1), ['11', '', '', '']]), { row: end, col: 0 });
    expect(over).toMatch(/class="trace-game-check"><code[^>]*>11&lt;=10<\/code><\/span>/);
    expect(over).not.toMatch(/class="trace-game-check"[^>]*data-holds|<b>(?:True|False)<\/b>/);
    expect(over).toContain('data-ended="true"');
    expect(text(over)).toContain('The loop is over!');
    expect(text(over.slice(over.indexOf('<section class="trace-game"')))).not.toMatch(/\b(?:true|false)\b/i);
  });
});

describe('the math for a far round (the Owner 12:40: "must be telling")', () => {
  it('reads the rule from the child’s rows: a steady change, the two before added, a change that grows, a multiply', () => {
    expect(ruleOf([1, 2, 3, 4])).toEqual({ kind: 'step', d: 1 });
    expect(ruleOf([10, 7, 4])).toEqual({ kind: 'step', d: -3 });
    expect(ruleOf([1, 2, 3, 5, 8])).toEqual({ kind: 'two' });
    expect(ruleOf([0, 2, 6, 12, 20])).toEqual({ kind: 'grow', c: 8, e: 2 });
    expect(ruleOf([3, 6, 12, 24])).toEqual({ kind: 'times', r: 2 });
    expect(ruleOf([1, 5, 2])).toBeNull();
    expect(ruleOf([1, 2])).toBeNull();
    // A cycle (Relief's 21:28 audit): the changes 2, 5, 10, 0 seen twice; the far value is whole cycles plus a part.
    const cycle = ruleOf([0, 2, 7, 17, 17, 19, 24, 34, 34]);
    expect(cycle).toEqual({ kind: 'cycle', deltas: [2, 5, 10, 0] });
    expect(ruleAhead(cycle!, [0, 2, 7, 17, 17, 19, 24, 34, 34], 5)).toEqual([36, 41, 51, 51, 53]);
    expect(farSum(cycle!, 34, 5)).toBe('34 + (1 * 17) + 2');
    expect(farSum(cycle!, 34, 8)).toBe('34 + (2 * 17)');
    // Relief 23:23 P2 1: +1, +1, +1, +1, -4 twice is a cycle, not "+1 each round" off the last five values.
    expect(ruleOf([0, 1, 2, 3, 4, 0, 1, 2, 3, 4, 0])).toEqual({ kind: 'cycle', deltas: [1, 1, 1, 1, -4] });
    // Seen only once, or one steady change, is no cycle.
    expect(ruleOf([0, 2, 7, 17, 17])).toBeNull();
  });
  it('the far sum works out to the rule’s own value, as the scratch paper reads it', () => {
    // Steady: 4, then +1 each round: 61 jumps on is 65.
    expect(evaluateC(farSum({ kind: 'step', d: 1 }, 4, 61)!, {}, new Set(), false)).toBe('65');
    // Growing changes 2, 4, 6, 8 (last value 20, last change 8, +2 more each round): 3 jumps on is 20 + 10 + 12 + 14 = 56.
    expect(evaluateC(farSum({ kind: 'grow', c: 8, e: 2 }, 20, 3)!, {}, new Set(), false)).toBe('56');
    expect(farSum({ kind: 'two' }, 8, 5)).toBeNull();
  });
  it('under the table: the rule in words with the child’s numbers, and the sum for the far round', async () => {
    const s = await setup(posn2560q1);
    const rows = paperRows(s.rounds, posn2560q1.table, s.real.slice(1, 4));
    const html = renderToStaticMarkup(createElement(ProseContext.Provider, { value: { locale: 'en', words: lessonWords(s.lesson, s.trace, s.code), learner: '' } },
      createElement(JumpMath, { id: 'j', t: copyFor('en', s.lesson), example: 1, recipe: s.recipe, family: s.family, rows, chars: s.chars, charTargets: s.charColumns, onScratch: () => undefined, onResult: () => undefined, onTable: () => undefined })));
    expect(text(html)).toContain('Jump to any far round');
    expect(text(html)).toContain('y goes up by 2 each round (0 → 2 → 4 → 6)');
    // Fewer than three full rows: the card says what it needs, with no rule and no far-round check (the Owner, 10 Oct 10:30).
    const few = renderToStaticMarkup(createElement(ProseContext.Provider, { value: { locale: 'en', words: null, learner: '' } },
      createElement(JumpMath, { id: 'j', t: copyFor('en', s.lesson), example: 1, recipe: s.recipe, family: s.family, rows: paperRows(s.rounds, posn2560q1.table, s.real.slice(1, 2)), chars: s.chars, charTargets: s.charColumns, onScratch: () => undefined, onResult: () => undefined, onTable: () => undefined })));
    expect(text(few)).toContain('Write at least three rounds in the table first.');
    expect(few).not.toContain('trace-jump-rule');
    expect(few).not.toContain('trace-jump-input');
    // Its one action (brief 3.7, check 7.1): a button to the next empty box.
    expect(text(few)).toContain('Write the next round');
    // No changing value (check 7.2): the "no far round" text plus its action, and still no rule or far check (7.3).
    const none = renderToStaticMarkup(createElement(ProseContext.Provider, { value: { locale: 'en', words: null, learner: '' } },
      createElement(JumpMath, { id: 'j', t: copyFor('en', s.lesson), example: 1, recipe: { ...s.recipe, cells: s.recipe.cells.map(cell => ({ ...cell, target: '' })) }, family: s.family, rows, chars: s.chars, charTargets: s.charColumns, onScratch: () => undefined, onResult: () => undefined, onTable: () => undefined })));
    expect(text(none)).toContain('there is no far round to jump to');
    expect(text(none)).toContain('Back to my table');
    expect(none).not.toContain('trace-jump-rule');
    expect(none).not.toContain('trace-jump-input');
  });
  it('check 7.4: every lesson has more than three rounds for the child to write, or Jump says there is no far round', async () => {
    for (const raw of traceLessons) {
      const s = await setup(raw);
      const targets = s.recipe.cells.filter(cell => cell.target).length;
      // A short table (TraceTable.short: fastxpson Q33's three rounds) gives Jump ahead no columns, so it says there is no far round.
      expect(targets === 0 || !!s.lesson.table.short || s.rounds.rows.length - s.lesson.table.example > 3, s.lesson.id).toBe(true);
    }
  });
});

describe('Relief 12:39 review fixes', () => {
  it('P2 1: the values never show a carry the lesson withholds: 2567m Q7’s m before the child writes it is "?"', async () => {
    const s = await setup(posn2567mq7);
    const rows = paperRows(s.rounds, posn2567mq7.table, emptyWorksheet(posn2567mq7.table).rows);
    expect(valueAt(s.recipe, rows, 'm', 1, 0)).toEqual({ value: '', carried: false });
    expect(s.recipe.carry.m).toBeUndefined();
    // A variable the code does carry (2567m Q4's mx before line 15) reads the row before.
    const q4 = await setup(posn2567mq4);
    expect(q4.recipe.carry.mx).toEqual({ row: -1, column: 2 });
  });
  it('P2 2: on the last real row of every nested lesson the check says the loop ends, never "starts again"; a row past it gets no ✓', async () => {
    let nested = 0;
    for (const raw of traceLessons.filter(lesson => lesson.table.outer && !lesson.table.rowsWhen)) {
      const s = await setup(raw);
      if (!s.recipe.loop?.next) continue;
      nested++;
      const last = s.real.length - 1;
      const html = text(stage(s, s.real, { row: last, col: 0 }));
      expect(html, raw.id).toContain('the loop ends');
      expect(html, raw.id).not.toMatch(/starts again/);
      // One more row past the end, with the "right" next values: nothing in it fits.
      const outerCell = s.recipe.cells.findIndex(cell => cell.target === s.recipe.loop!.outer);
      const extra = [...s.real, s.real[last].map((value, c) => (c === outerCell ? String(Number(value) + 1) : value))];
      expect(rowViews(s.recipe, s.family, extra, last + 1, s.chars, s.charColumns).every(view => view.mark !== 'fits'), raw.id).toBe(true);
    }
    expect(nested).toBeGreaterThanOrEqual(5);
  });
  it('P2 3: a start, end or exit cell is named in words in the strip, never by a line that does not write it', async () => {
    const s = await setup(posn2567mq7);
    const m = s.recipe.cells[1];
    expect(m).toMatchObject({ kind: 'start', text: '' });
    expect(cellName(copyFor('en', posn2567mq7), m, 'Round 2')).toBe('at the start of Round 2');
  });
  it('P3: no "from at", doubled round or "Work at" in any lesson’s stage', { timeout: 30_000 }, async () => {
    for (const raw of traceLessons) {
      const s = await setup(raw);
      const rows = paperRows(s.rounds, raw.table, s.real.slice(1, 4));
      for (let c = 0; c < raw.table.columns.length; c++) {
        for (const locale of ['en', 'th'] as const) {
          const html = text(stage({ ...s, locale }, rows, { row: Math.min(2, rows.length - 1), col: c }));
          expect(html, `${raw.id} ${c}`).not.toMatch(/from at |Work at |(Round \d+), \1|(รอบที่ \d+) \2/);
        }
      }
    }
  });
  it('P3: eligibility: a brace-less loop around a loop, every write operator, and no carry across an outer pass', () => {
    expect(loopBody(['for (x=0; x<3; x++)', '  for (y=0; y<2; y++)', '  {', '    s++;', '  }', 'z = 1;'], 1)).toEqual([1, 5]);
    for (const op of ['<<=', '>>=', '&=', '|=', '^=', '+=']) expect(writes(`m ${op} 2;`, 'm'), op).toBe(true);
    expect(writes('m == 2', 'm')).toBe(false);
  });
  it('P3: a cell that reads a cell being typed holds its mark until that one settles (no flicker)', async () => {
    const s = await setup(posn2567mq4);
    // Row 4: fib is being typed ("1" of "13"); my reads fib in the same row.
    const rows = paperRows(s.rounds, posn2567mq4.table, [['1', '2', '1', '2'], ['2', '3', '2', '3'], ['3', '1', '3', '5']]);
    expect(rowViews(s.recipe, s.family, rows, 3, s.chars, s.charColumns, c => c !== 1)[3].mark).toBe('none');
    expect(rowViews(s.recipe, s.family, rows, 3, s.chars, s.charColumns)[3].mark).toBe('look');
  });
});

const jumpCard = (s: Setup, rows: string[][], extra: Record<string, unknown> = {}) =>
  renderToStaticMarkup(createElement(ProseContext.Provider, { value: { locale: 'en', words: lessonWords(s.lesson, s.trace, s.code), learner: '' } },
    createElement(JumpMath, { id: 'j', t: copyFor('en', s.lesson), example: s.lesson.table.example, recipe: s.recipe, family: s.family, rows, chars: s.chars, charTargets: s.charColumns,
      onScratch: () => undefined, onResult: () => undefined, onTable: () => undefined, ...extra })));

describe('Relief 14:19 review fixes', () => {
  it('P1 1: no far result depends on where the loop stops: the same answers with the loop check taken away', async () => {
    for (const raw of [posn2560q1, posn2567mq1]) {
      const s = await setup(raw);
      const rows = paperRows(s.rounds, raw.table, s.real.slice(raw.table.example, raw.table.example + 3));
      const base = lastFull(rows);
      const ahead = runForward(s.recipe, s.family, rows, base, 150, s.chars, s.charColumns)!;
      expect(ahead, raw.id).not.toBeNull();
      const free = { ...s.recipe, loop: null };
      for (const c of [0, 1]) for (let round = base + 2; round <= base + 151; round += 7) {
        for (const value of [ahead[round - 2 - base][c], '1', '999']) {
          const got = checkJump(s.recipe, s.family, rows, raw.table.example, round, c, value, s.chars, s.charColumns);
          expect(got, `${raw.id} ${round}`).toBe(checkJump(free, s.family, rows, raw.table.example, round, c, value, s.chars, s.charColumns));
          expect(['right', 'look']).toContain(got);
        }
      }
    }
    // The far check's file never reads the loop's check.
    expect(readFileSync(new URL('./stage/jump.ts', import.meta.url), 'utf8')).not.toMatch(/\.holds\(|loop\.check|'past'/);
  });
  it('P1 2: no far check where trying values could find the trap: a boxed loop check, or an answer in the code', async () => {
    const q4 = await setup(posn2567mq4);
    expect(q4.recipe.loop?.boxed).toBe(true);
    const q4card = text(jumpCard(q4, paperRows(q4.rounds, posn2567mq4.table, q4.real.slice(1, 4))));
    expect(q4card).not.toContain('Check my value');
    expect(q4card).toContain('this table cannot check it here');
    const q1 = await setup(posn2560q1);
    const rows = paperRows(q1.rounds, posn2560q1.table, q1.real.slice(1, 4));
    expect(text(jumpCard(q1, rows))).toContain('Check my value');
    expect(text(jumpCard(q1, rows, { answerInCode: true }))).not.toContain('Check my value');
  });
  it('P1 3: "So" only when the code keeps the rule all the way: where it does, the rule gives the real run’s value; 2564 Q3’s restarting x is a guess', async () => {
    let sure = 0;
    for (const raw of traceLessons) {
      const s = await setup(raw);
      if (!canJump(s.recipe)) continue;
      const rows = paperRows(s.rounds, raw.table, s.real.slice(raw.table.example, raw.table.example + 4));
      const base = lastFull(rows);
      for (const cell of s.recipe.cells) {
        const series = rows.slice(0, base + 1).map(row => row[cell.column]);
        if (!series.every(value => /^-?\d+$/.test(value))) continue;
        const numbers = series.map(Number); const rule = ruleOf(numbers);
        if (!rule) continue;
        for (let k = 1; base + k < s.real.length && k <= 40; k++) {
          if (ruleAgrees(s.recipe, s.family, rows, raw.table.example, cell.column, rule, numbers, k, s.chars, s.charColumns)) {
            sure++;
            expect(String(ruleAhead(rule, numbers, k)[k - 1]), `${raw.id} ${cell.column} +${k}`).toBe(s.real[base + k][cell.column]);
          }
        }
      }
    }
    expect(sure).toBeGreaterThan(50);
    // 2564 Q3's x starts over each pass: its printed column has no check, so the rows cannot be run forward, and the
    // card never says "So Round 20: x = 4 + 16 × 1" (it is a guess to test).
    const q3 = await setup(posn2564q3);
    const rows = paperRows(q3.rounds, posn2564q3.table, q3.real.slice(1, 4));
    const base = lastFull(rows);
    const x = q3.recipe.cells.findIndex(cell => cell.target === 'x');
    const numbers = rows.slice(0, base + 1).map(row => Number(row[x]));
    const rule = ruleOf(numbers);
    expect(rule).not.toBeNull();
    expect(ruleAgrees(q3.recipe, cFamily, rows, 1, x, rule!, numbers, 19 - base, q3.chars, q3.charColumns)).toBe(false);
  }, 30_000);
  it('the cycle rule reads 2564 Q2 and Q6 from the child’s rows: a guess to test there (the code cannot be run forward), never a "So"', async () => {
    for (const [raw, name, deltas] of [[posn2564q2, 'sum', [10, 0, 2, 5]], [posn2564q6, 'x', [3, 3, 2, 4, 3]]] as const) {
      const s = await setup(raw);
      const ex = raw.table.example;
      // Two cycles of right rows written by the child (examples first).
      const rows = paperRows(s.rounds, raw.table, s.real.slice(ex, ex + 2 * deltas.length + 1));
      const base = lastFull(rows);
      const column = s.recipe.cells.findIndex(cell => cell.target === name && cell.kind === 'line');
      const numbers = rows.slice(0, base + 1).map(row => Number(row[column]));
      const rule = ruleOf(numbers);
      // The cycle starts with the change to the next round, so where it starts depends on how many rows there are.
      expect(rule?.kind, raw.id).toBe('cycle');
      const got = rule?.kind === 'cycle' ? rule.deltas : [];
      expect(got.length, raw.id).toBe(deltas.length);
      expect(got.reduce((a, b) => a + b, 0), raw.id).toBe(deltas.reduce((a: number, b: number) => a + b, 0));
      // The rule's value for a far round is the real run's, so the guess is a good one ...
      const k = s.real.length - 1 - base;
      expect(String(ruleAhead(rule!, numbers, k)[k - 1]), raw.id).toBe(s.real[base + k][column]);
      // ... but the card never states it as fact: these recipes cannot be run forward (canJump), so no "So".
      expect(canJump(s.recipe), raw.id).toBe(false);
      expect(ruleAgrees(s.recipe, s.family, rows, ex, column, rule!, numbers, k, s.chars, s.charColumns), raw.id).toBe(false);
    }
    void posn2567mq6; // letters: the number rules do not read them (the hint carries its net +6 per 6 passes).
  }, 30_000);
  it('P2 4: the far check runs only from rows that fit; a look again sends the child to that row first', async () => {
    const s = await setup(posn2567mq1);
    const rows = paperRows(s.rounds, posn2567mq1.table, s.real.slice(2, 6));
    const c = s.recipe.cells.findIndex(cell => cell.recipe && cell.kind === 'line');
    const broken = rows.map((row, r) => (r === 3 ? row.map((value, k) => (k === c ? String(Number(value) + 1) : value)) : row));
    expect(firstLook(s.recipe, s.family, broken, 1, lastFull(broken), s.chars, s.charColumns)).toBe(3);
    expect(checkJump(s.recipe, s.family, broken, 1, 10, c, '0', s.chars, s.charColumns)).toBe('fix');
  });
  it('P2 5 and 7: a loop value past the bound is a look again when the row before says the loop goes on; no cheer then', async () => {
    const s = await setup(posn2560q1);
    for (const x of ['13', '999', '50']) {
      const rows = paperRows(s.rounds, posn2560q1.table, [['1', '2', '2', '3'], [x, '', '', '']]);
      expect(pastEnd(s.recipe, s.family, rows, 2, s.chars, s.charColumns)).toBe(false);
      expect(rowViews(s.recipe, s.family, rows, 2, s.chars, s.charColumns)[0].mark).toBe('look');
      const html = stage(s, rows, { row: 2, col: 0 });
      expect(html).not.toContain('data-ended');
      expect(text(html)).not.toContain('the loop is over');
    }
    // The real end: past it by the row before, and the loop's own value still checked (it fits).
    const end = s.real.length;
    const rows = paperRows(s.rounds, posn2560q1.table, [...s.real.slice(1), ['11', '', '', '']]);
    expect(pastEnd(s.recipe, s.family, rows, end, s.chars, s.charColumns)).toBe(true);
    expect(rowViews(s.recipe, s.family, rows, end, s.chars, s.charColumns)[0].mark).toBe('fits');
  });
  it('P2 6: the leader walks only rounds with a checked value, all of them fitting', async () => {
    const s = await setup(posn2560q1);
    const html = stage(s, paperRows(s.rounds, posn2560q1.table, [['1', '2', '2', '3'], ['2', '5', '8', '6']]), { row: 2, col: 1 });
    expect(html).toMatch(/data-state="walked"[^>]*aria-label="Round 2, Done"/);
    expect(html).not.toMatch(/data-state="walked"[^>]*aria-label="Round 3/);
    const q3 = await setup(posn2560q3);
    const junk = q3.real.slice(1, 4).map(row => row.map(() => 'W'));
    const q3html = stage(q3, paperRows(q3.rounds, posn2560q3.table, junk), { row: 1, col: 0 });
    for (let r = 2; r <= 4; r++) expect(q3html).not.toMatch(new RegExp(`data-state="walked"[^>]*aria-label="Round ${r}`));
  });
  // The old P2 10 float (+1) went with brief R5/1.1 (no derived numeral, GPT S10 19:25); S10 carries its own no-float check.
  it('P2 11: the game says what the clear view says', async () => {
    // A cell with no check: the child's value, never a mark or "Write the value".
    let seen = 0;
    for (const raw of traceLessons) {
      const t = await setup(raw);
      const cell = t.recipe.cells.find(each => !each.recipe);
      if (!cell) continue;
      const sheet = paperRows(t.rounds, raw.table, [t.real[raw.table.example].map(() => 'Q7')]);
      const html = stage(t, sheet, { row: raw.table.example, col: cell.column });
      const says = html.match(/<p class="trace-game-says"[^>]*>([\s\S]*?)<\/p>/)![1];
      expect(text(says), raw.id).toContain('Q7');
      expect(text(says), raw.id).not.toMatch(/Write the value|Yes!|Hmm/);
      if (++seen >= 3) break;
    }
    expect(seen).toBe(3);
  });
  it('P2 8: the check keeps two lines (card 6 M3: the variable boxes and their bars went with the stage box\'s own game)', async () => {
    const s = await setup(posn2560q1);
    const html = stage(s, paperRows(s.rounds, posn2560q1.table, [['1', '', '', '']]), { row: 1, col: 0 });
    expect(html).not.toContain('class="trace-stage-bars"');
    const css = readFileSync(new URL('./trace.css', import.meta.url), 'utf8');
    expect(css).toContain('.trace-stage-check{min-height:calc(8px + 3.2em);min-height:calc(8px + 2lh)}');
  });
  it('P2 9 and P3: a window of the path, one tab stop, states for screen readers, a compact game on a laptop', async () => {
    const s = await setup(posn2560q1);
    const html = stage(s, paperRows(s.rounds, posn2560q1.table, s.real.slice(1, 10)), { row: 5, col: 1 });
    // One round tracker (brief B5, check 11): the slimes' stones, a window of six, one tab stop, each with a label.
    expect(html).not.toContain('class="trace-game-dot"');
    const track = html.slice(html.indexOf('class="scene-track"'), html.indexOf('class="scene-fog"'));
    expect(html.match(/role="group" aria-label="Your rounds"/g)?.length).toBe(1);
    expect(track.match(/<button[^>]*class="scene-stone"[^>]*aria-label="Round \d+[^"]*"/g)?.length).toBe(6);
    expect(track.match(/tabindex="0"/g)?.length).toBe(1);
    expect(html).toMatch(/aria-label="y = [^"]*, (Fits the code|Look again)"/);
    const css = readFileSync(new URL('./trace.css', import.meta.url), 'utf8');
    expect(css).toMatch(/@media \(max-height:900px\)\{\s*\.trace-player\[data-wide\] \.trace-work \.trace-game\{/);
    expect(css).toContain('.trace-slime{animation:trace-breathe 2.4s ease-in-out 3}');
    expect(css).toContain('.trace-player .trace-game .trace-game-tag{font:800 17px');
  });
  it('P3: the rule card says "stays the same", never "goes up by 0"; a nested inner check that is false reads as moving on', async () => {
    const s = await setup(posn2560q1);
    const flat = s.real.slice(1, 4).map(row => row.map((value, c) => (c === 1 ? '0' : value)));
    const card = text(jumpCard(s, paperRows(s.rounds, posn2560q1.table, flat)));
    expect(card).not.toContain('goes up by 0');
    expect(card).toContain('y stays the same each round');
    const q3 = await setup(posn2564q3);
    const rows = q3.real.slice(1, 8);
    const turn = rows.findIndex((row, k) => k > 0 && row[0] !== rows[k - 1][0]);
    expect(turn).toBeGreaterThan(0);
    const html = stage(q3, paperRows(q3.rounds, posn2564q3.table, rows), { row: turn, col: 0 });
    expect(text(html)).not.toContain('the loop is over');
  });
});

describe('never silent: feedback for a box the stage cannot check (the Owner, 10 Oct 06:43/06:45)', () => {
  it('softMark: saved for any value (the same sign, so no oracle), "fits your pattern" only from the child’s own rows', () => {
    const col = (values: string[]) => values.map(value => [value]);
    expect(softMark(col(['', '']), 1, 0)).toBeNull();
    expect(softMark(col(['1', '7']), 1, 0)).toBe('saved');
    // 2, 4, 6 written: 8 continues the child's own step; 9 is still just saved (never "wrong").
    expect(softMark(col(['2', '4', '6', '8']), 3, 0)).toBe('pattern');
    expect(softMark(col(['2', '4', '6', '9']), 3, 0)).toBe('saved');
    expect(softMark(col(['A', 'B', 'C', 'D']), 3, 0)).toBe('saved');
  });
  it('the stage line and the game say "Saved, keep going!" for 2564 Q1’s unchecked x, whatever is typed', async () => {
    const s = await setup(posn2564q1);
    const x = s.recipe.cells.findIndex(cell => cell.target === 'x');
    expect(s.recipe.cells[x].recipe).toBeFalsy();
    for (const value of ['5', '123']) {
      const rows = paperRows(s.rounds, posn2564q1.table, [s.real[1].map((v, c) => (c === x ? value : v))]);
      const html = stage(s, rows, { row: 1, col: x });
      expect(text(html)).toContain('Saved, keep going!');
    }
  });
});

describe('an unchecked box cheers but never says right to a screen reader (Relief 10 Oct 08:25 P1)', () => {
  it('2560 Q9: any value in a column with no check is "saved" in the character’s label, never "Fits the code"', async () => {
    const s = await setup(posn2560q9);
    const cell = s.recipe.cells.find(each => !each.recipe && each.target);
    expect(cell).toBeTruthy();
    for (const value of ['7', '999']) {
      const rows = paperRows(s.rounds, posn2560q9.table, [s.real[1].map((v, c) => (c === cell!.column ? value : v))]);
      const html = stage(s, rows, { row: 1, col: cell!.column });
      const label = html.match(new RegExp(`aria-label="${cell!.target} = ${value}[^"]*"`))?.[0] ?? '';
      expect(label, value).toContain('Saved, keep going!');
      expect(label, value).not.toContain('Fits the code');
    }
  });
});

describe('the wide sheet keeps still while the stage steps (the Owner, 10 Oct 21:14: "page are enlarge and twitching")', () => {
  it('only the code listing sizes the code column: the What the code does panel is contained, so a run never resizes the sheet', () => {
    const css = readFileSync(new URL('./trace.css', import.meta.url), 'utf8');
    expect(css).toContain('.trace-player[data-wide] .trace-sheet{grid-template-columns:fit-content(34%) minmax(0,1fr) clamp(320px,23vw,440px)}');
    expect(css).toContain('.trace-player[data-wide] .trace-code>.trace-stage{contain:inline-size}');
  });
});

describe('stage contract, phase 0 (plan 5.6; the Owner 10 Oct 21:32)', () => {
  it('saved and own-pattern boxes stay neutral: no happy mood, their own words', async () => {
    const s = await setup(posn2560q3);
    const rows = paperRows(s.rounds, posn2560q3.table, s.real.slice(posn2560q3.table.example, posn2560q3.table.example + 2));
    const html = stage(s, rows, { row: posn2560q3.table.example + 1, col: 1 });
    const slot = html.match(/<button[^>]*class="trace-game-slot"[^>]*data-target="true"[^>]*>/)![0];
    expect(slot).not.toContain('data-mood="fits"');
    expect(slot).toMatch(/aria-label="[^"]*(?:Saved, keep going!|Fits your own pattern)/);
  });
  it('the slimes keep one box whatever their value; no whole-scene zoom; no remount per round', async () => {
    const s = await setup(posn2560q1);
    const html = stage(s, paperRows(s.rounds, posn2560q1.table, [['1', '2', '2', '3'], ['2', '500', '9', '1']]), { row: 2, col: 1 });
    const boxes = [...html.matchAll(/<svg class="trace-slime"[^>]*width="(\d+)" height="(\d+)"/g)].map(m => `${m[1]}x${m[2]}`);
    expect(new Set(boxes)).toEqual(new Set(['52x42']));
    expect(html).toMatch(/class="trace-slime"[^>]*style="transform:scale\(1\.15\)/);
    const scene = readFileSync(new URL('./components/scenes/SlimeScene.tsx', import.meta.url), 'utf8');
    expect(scene).not.toMatch(/loadMotion|scale: 1\.12|trace-game-float/);
    const registry = readFileSync(new URL('./components/scenes/index.ts', import.meta.url), 'utf8');
    expect(registry).not.toMatch(/freshPerRound: true/);
  });
  it('fixed rows: the top bar, the two-line stage line, the run log and the run marker never resize the frame', () => {
    const css = readFileSync(new URL('./trace.css', import.meta.url), 'utf8');
    expect(css).toContain('.trace-game-top{display:grid;grid-template-columns:auto auto minmax(0,1fr) auto;grid-template-areas:"title round check run";align-items:center;gap:8px;min-height:44px}');
    expect(css).toContain('.trace-game-says{margin:0;font-weight:800;color:#e8ecf7;line-height:1.5;height:3em;');
    expect(css).toContain('height:min(40vh,320px);');
    expect(css).toContain('.trace-table tr[data-running]>th{position:relative}.trace-table tr[data-running]>th::before{content:"▸";position:absolute;');
    expect(css).toContain('.trace-run-label{display:inline-grid}.trace-run-label>span{grid-area:1/1}.trace-run-label>span:not([data-on]){visibility:hidden}');
  });
  it('LA1 gate note (Relief 28 Oct 20:30): the stage line keeps a clear strip under the 3D meadow', () => {
    const css = readFileSync(new URL('./trace.css', import.meta.url), 'utf8');
    expect(css).toContain('.trace-game>.trace-slimes[data-three]+.trace-game-says{margin-top:8px}');
  });
});

describe('no computed end (Relief 21:57, plan 1.3)', () => {
  it('a loop cell the code cannot check never ends the loop or cheers, even when its value fails the printed check', async () => {
    const s = await setup(posn2560q1);
    const loopColumn = s.recipe.loop!.column;
    const unchecked = { ...s, recipe: { ...s.recipe, cells: s.recipe.cells.map(cell => (cell.column === loopColumn ? { ...cell, recipe: undefined } : cell)) } };
    const end = s.real.length;
    const rows = paperRows(s.rounds, posn2560q1.table, [...s.real.slice(1), ['99', '', '', '']]);
    const html = stage(unchecked, rows, { row: end, col: 0 });
    expect(html).not.toContain('data-ended="true"');
    expect(text(html)).not.toContain('The loop is over!');
    expect(html).not.toMatch(/class="trace-game-slot"[^>]*data-target="true"[^>]*data-mood="fits"/);
    // The checked lesson still ends honestly on the child's fitting x = 11.
    const honest = stage(s, paperRows(s.rounds, posn2560q1.table, [...s.real.slice(1), ['11', '', '', '']]), { row: end, col: 0 });
    expect(honest).toContain('data-ended="true"');
  });
});

describe('the What the code does panel glides to the chosen line (Relief 23:37 P2 48)', () => {
  it('scrolls only when the line leaves the view, smoothly, and at once on still devices (Lite, calm, reduced motion)', () => {
    const source = readFileSync(new URL('./components/CodeStage.tsx', import.meta.url), 'utf8');
    expect(source).toContain("if (shift) box.scrollTo({ top: box.scrollTop + shift, behavior: still() || liteMoves() ? 'auto' : 'smooth' });");
    expect(source).not.toMatch(/box\.scrollTop\s*[-+]?=/);
    const beat = readFileSync(new URL('./components/scenes/beat.ts', import.meta.url), 'utf8');
    expect(beat).toMatch(/export function still\(\): boolean \{[\s\S]*?data-lite[\s\S]*?calm[\s\S]*?prefers-reduced-motion: reduce/);
  });
});

describe('C2 lesson chrome (v2 plan 10.4): state in words, the verb legend, two-speed timing', () => {
  it('A19: the game title says the state and counts only the child’s own written rounds; the section keeps its name', async () => {
    const s = await setup(posn2560q1);
    const rows = paperRows(s.rounds, posn2560q1.table, [['1', '2', '2', '3'], ['2', '4', '6', '5']]);
    const html = stage(s, rows, { row: 2, col: 0 });
    const title = html.match(/<h4 id="[^"]*-game" class="trace-game-title">([\s\S]*?)<\/h4>/)![1];
    expect(title).toContain('<span class="trace-sr">Game view</span>');
    expect(title).toContain('<span aria-hidden="true">Writing<span class="trace-game-count"> · 2 written</span></span>');
    // The count is the child's committed rounds, never the loop's bound or a value from the code.
    expect(text(title)).not.toMatch(/\b(?:10|11)\b/);
    const example = stage(s, rows, { row: 0, col: 0 });
    expect(example).toContain('<span aria-hidden="true">Example<span class="trace-game-count"> · 2 written</span></span>');
    const th = await setup(posn2560q1, 'th');
    expect(stage(th, rows, { row: 2, col: 0 })).toContain('<span aria-hidden="true">กำลังเขียน<span class="trace-game-count"> · เขียนแล้ว 2 รอบ</span></span>');
  });
  it('A20: before the child writes anything, the game line teaches the verbs; after the first value it does not', async () => {
    const s = await setup(posn2560q1);
    const blank = stage(s, paperRows(s.rounds, posn2560q1.table, [['', '', '', '']]), { row: 1, col: 0 });
    expect(blank).toContain('Tap any box · Type your value · Run my answers to check.');
    const started = stage(s, paperRows(s.rounds, posn2560q1.table, [['1', '', '', '']]), { row: 1, col: 1 });
    expect(started).not.toContain('Type your value · Run my answers to check.');
  });
  it('two-speed timing tokens are defined once and the garden takes its timing from them', () => {
    const css = readFileSync(new URL('./trace.css', import.meta.url), 'utf8');
    expect(css).toContain('.trace-player{--t-ui-fast:120ms;--t-ui:180ms;--t-ui-slow:250ms;--t-move:1.8s;--ease-settle:cubic-bezier(.16,1,.3,1);--ease-move:cubic-bezier(.65,0,.35,1)}');
    expect(css).toContain('.garden-tumtum{transition:transform var(--t-ui) var(--ease-settle)}');
    expect(css).toContain('.garden-fog{transition:opacity var(--t-move) var(--ease-move)}');
    // The HUD keeps one line on a narrow page (the round count shows on wide pages only), so the frame keeps one height.
    expect(css).toContain('.trace-player:not([data-wide]) .trace-game-count{display:none}');
  });
});
