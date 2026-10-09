// What the code does (the Owner, 9 Oct): the code's effect on top of the table, with the child's own numbers, a check of
// each value the child writes (the Owner 10:43: "Yes, check each value"), and the language-neutral model that Python,
// Scratch and Blockly lessons will use. Relief 9 Oct 11:37 review fixes included. Synthetic learner rows only.
import { readFileSync } from 'node:fs';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { boxed } from './box.ts';
import { CodeStage, defaultFocus } from './components/CodeStage.tsx';
import { lessonWords, ProseContext } from './components/Prose.tsx';
import { copyFor } from './components/shared.ts';
import { traceLessons } from './lessons.ts';
import { posn2560q1, posn2560q9 } from './lessons/theory2560.ts';
import { posn2566mq3 } from './lessons/theory2566m.ts';
import { posn2567mq4, posn2567mq7 } from './lessons/theory2567m.ts';
import { posn2564q3 } from './lessons/theory2564.ts';
import { cFamily, cRecipe, evaluateC, fillC, holdsC, loopBody, proveRecipe, statementValue } from './stage/c.ts';
import { canJump, checkJump } from './stage/jump.ts';
import { isCopy, rowViews } from './stage/run.ts';
import { TracePlayground } from './TracePlayground.tsx';
import { deriveRounds, emptyWorksheet, isCharVar, lessonLines, paperRows, serializeWorksheet } from './trace-core.ts';
import type { Locale, TraceLesson } from './types.ts';

async function setup(raw: TraceLesson, locale: Locale = 'en') {
  // As the player does: the lesson with its boxes drawn as boxes (box.ts).
  const { lesson, trace } = boxed(raw, await raw.trace());
  const code = lessonLines(lesson); const rounds = deriveRounds(trace, lesson.table, code);
  const recipe = cRecipe(lesson, code);
  const chars = new Set(trace.vars.filter(name => isCharVar(trace, name)));
  const charColumns = lesson.table.columns.map(column => isCharVar(trace, column.var));
  /** The computer's own table, as strings (used here only to test the stage against the real run). */
  const real = rounds.rows.map(round => lesson.table.columns.map(column => round.cells[column.id]?.value ?? ''));
  return { lesson, trace, code, rounds, recipe, chars, charColumns, real, locale };
}
type Setup = Awaited<ReturnType<typeof setup>>;
const stage = (s: Setup, rows: string[][], focus = defaultFocus(rows, s.lesson.table.example), settled?: (c: number) => boolean) =>
  renderToStaticMarkup(createElement(ProseContext.Provider, { value: { locale: s.locale, words: lessonWords(s.lesson, s.trace, s.code), learner: s.locale === 'th' ? 'น้องมิว' : '' } },
    createElement(CodeStage, { id: s.lesson.id, locale: s.locale, t: copyFor(s.locale, s.lesson), example: s.lesson.table.example, recipe: s.recipe, family: cFamily, rows, focus,
      chars: s.chars, charTargets: s.charColumns, settled, onPick: () => undefined })));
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
    expect(rowViews(s.recipe, cFamily, rows, 4, s.chars, s.charColumns)[1]).toEqual({ column: 1, filled: '', mark: 'look' });
    expect(rowViews(s.recipe, cFamily, paperRows(s.rounds, posn2564q3.table, [['0', '2', 'D'], ['0', '3', 'E'], ['0', '4', 'F'], ['1', '1', '']]), 4, s.chars, s.charColumns)[1].mark).toBe('fits');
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
          for (const view of rowViews(s.recipe, cFamily, rows, r, s.chars, s.charColumns)) for (const cover of covers.filter(each => /[^\d\s]/.test(each))) expect(view.filled, raw.id).not.toContain(cover);
        }
      }
    }
  });
  it('a copy or a carry names the cell it comes from, never its value; 2567m Q7’s withheld carry gets nothing', async () => {
    const s = await setup(posn2567mq4);
    const rows = paperRows(s.rounds, posn2567mq4.table, [['1', '2', '1', '2'], ['2', '3', '2', '3'], ['3', '5', '', '']]);
    expect(isCopy(s.recipe.cells[2].recipe!)).toBe(true);
    expect(rowViews(s.recipe, cFamily, rows, 3, s.chars, s.charColumns)[2]).toEqual({ column: 2, filled: '', from: { row: -1, column: 3 }, mark: 'none' });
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
    expect(rowViews(s.recipe, cFamily, rows, 2, s.chars, s.charColumns)).toEqual([
      { column: 0, filled: '1 + 1', mark: 'fits' }, { column: 1, filled: '1+2', mark: 'fits' },
      { column: 2, filled: '', from: { row: -1, column: 3 }, mark: 'fits' }, { column: 3, filled: '', from: { row: 0, column: 1 }, mark: 'look' },
    ]);
    expect(rowViews(s.recipe, cFamily, rows, 3, s.chars, s.charColumns)[1]).toEqual({ column: 1, filled: '2+9', mark: 'none' });
  });
  it('no mark while the child is still typing in that box (P2 6), and the why line keeps its space', async () => {
    const s = await setup(posn2560q1);
    const rows = paperRows(s.rounds, posn2560q1.table, [['1', '2', '2', '3'], ['2', '4', '6', '5'], ['3', '6', '1', '']]);
    expect(rowViews(s.recipe, cFamily, rows, 3, s.chars, s.charColumns, c => c !== 2)[2].mark).toBe('none');
    expect(rowViews(s.recipe, cFamily, rows, 3, s.chars, s.charColumns)[2].mark).toBe('look');
    const typing = stage(s, rows, { row: 3, col: 2 }, c => c !== 2); const settledHtml = stage(s, rows, { row: 3, col: 2 });
    expect(typing).not.toContain('Look again');
    expect(typing).toMatch(/<p class="trace-help trace-stage-why" aria-hidden="true">/);
    expect(settledHtml).toMatch(/<p class="trace-help trace-stage-why" data-shown="true">Work line 9 out again/);
    const css = readFileSync(new URL('./trace.css', import.meta.url), 'utf8');
    expect(css).toContain('.trace-stage-why{margin:0;min-height:1.7em;visibility:hidden}');
  });
  it('the view never carries a worked-out value: a mark only', async () => {
    const s = await setup(posn2567mq4);
    const rows = paperRows(s.rounds, posn2567mq4.table, [['1', '2', '1', '2'], ['2', '3', '2', '3'], ['3', '6', '', '']]);
    const views = rowViews(s.recipe, cFamily, rows, 3, s.chars, s.charColumns);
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
    expect(html).toMatch(/data-mark="look"><svg[^>]*aria-hidden="true"[^>]*>[\s\S]*?<\/svg>Look again<\/span>/);
    expect(html).toContain('class="trace-sr trace-stage-say" aria-live="polite"');
    const css = readFileSync(new URL('./trace.css', import.meta.url), 'utf8');
    expect(css).toMatch(/\.trace-player \.trace-stage-line\{[^}]*min-height:44px/);
    expect(css).toMatch(/\.trace-player \.trace-stage-from\{[^}]*min-height:44px/);
    expect(css).toMatch(/@media \(prefers-reduced-motion:no-preference\)\{\s*\.trace-stage-lines>li\[data-now\] \.trace-stage-value/);
    expect(css).toMatch(/@media\(min-width:760px\)\{\s*\.trace-focus-line\[data-focused\]\{display:flex;[^}]*position:sticky;top:0/);
  });
});

describe('the game view and the jump to a far round (the Owner 11:31 and 11:53)', () => {
  it('a far value fits only when the child’s own rows lead to it; past the loop’s end and unchecked lessons say so; never the value', async () => {
    const s = await setup(posn2567mq4);
    const rows = paperRows(s.rounds, posn2567mq4.table, s.real.slice(1, 4));
    expect(canJump(s.recipe)).toBe(true);
    // The real run's own Round 12 is only used here, to test the check.
    expect(checkJump(s.recipe, cFamily, rows, 12, 1, s.real[11][1], s.chars, s.charColumns)).toBe('right');
    expect(checkJump(s.recipe, cFamily, rows, 12, 1, String(Number(s.real[11][1]) + 1), s.chars, s.charColumns)).toBe('look');
    // Rows written wrong lead somewhere else: the check follows the child's rows, so the real value is "look" there.
    const wrong = paperRows(s.rounds, posn2567mq4.table, [['1', '2', '1', '2'], ['2', '4', '2', '4'], ['3', '6', '4', '6']]);
    expect(checkJump(s.recipe, cFamily, wrong, 12, 1, s.real[11][1], s.chars, s.charColumns)).toBe('look');
    const q1 = await setup(posn2560q1);
    const q1rows = paperRows(q1.rounds, posn2560q1.table, q1.real.slice(1, 4));
    expect(checkJump(q1.recipe, cFamily, q1rows, 12, 2, '1', q1.chars, q1.charColumns)).toBe('past');
    const q3 = await setup(posn2566mq3);
    expect(canJump(q3.recipe)).toBe(false);
    expect(checkJump(q3.recipe, cFamily, paperRows(q3.rounds, posn2566mq3.table, q3.real.slice(1, 4)), 9, 1, '1', q3.chars, q3.charColumns)).toBe('none');
  });
  it('the box shows both views (tabs when narrow), Bit reacts to the mark, and the jump opens after three full rows', async () => {
    const s = await setup(posn2567mq4);
    const two = stage(s, paperRows(s.rounds, posn2567mq4.table, [['1', '2', '1', '2'], ['2', '3', '2', '9']]), { row: 2, col: 3 });
    expect(two).toContain('class="trace-stage-tabs"');
    expect(two).toContain('class="trace-game"');
    expect(two).toMatch(/<svg class="trace-bot" data-mood="look"/);
    expect(two).not.toContain('trace-game-jump');
    const three = stage(s, paperRows(s.rounds, posn2567mq4.table, s.real.slice(1, 4)), { row: 3, col: 1 });
    expect(three).toContain('Too many rounds to write? Jump');
    expect(text(three)).toContain('Changes per round (your rows):');
    const css = readFileSync(new URL('./trace.css', import.meta.url), 'utf8');
    expect(css).toMatch(/@container \(min-width:860px\)\{\s*\.trace-stage-tabs\{display:none\}/);
    expect(css).toMatch(/@media \(prefers-reduced-motion:no-preference\)\{\s*\.trace-bot\[data-mood=fits\]\{animation:trace-hop/);
    expect(css).toMatch(/\.trace-player \.trace-game-dot\{min-width:44px;min-height:44px/);
  });
});
