// E20 the product of two grids a program prints, on a small MSVC-compiled fixture (test-only, not a lesson):
//   exams/fixture-e20.*: line 6 prints r*c for r = 1, 2 and c = 1 … 3 (A, 2 by 3: 1 2 3 / 2 4 6), line 11 prints r-c*2
//   for r = 1 … 3 and c = 0, 1 (B, 3 by 2, with a negative number: 1 -1 / 2 0 / 3 1). AB is 2 by 2: 14 2 / 28 4.
// The answer box is a grid of boxes, one per cell of the product, marked one check per row (`${id}:r`); every value is
// computed from the compiled run's output, never typed. Every value below comes from the compiled run or its stdout.
import { readFileSync } from 'node:fs';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { buildTrace, lf, readEvidence } from '../scripts/trace-build.ts';
import { copyFor } from './components/shared.ts';
import { conditionProblems } from './conditions.ts';
import { matrixCells, matrixLines, matrixNext, matrixText, multiply, printedGridOf, productOf, productProblems } from './grid.ts';
import { answerChecks, answerFacts } from './sets.ts';
import { checkLabel, TracePlayground } from './TracePlayground.tsx';
import { emptyWorksheet, lessonLines, serializeWorksheet } from './trace-core.ts';
import type { CompiledTrace, Copy, Locale, ProductAnswer, TraceLesson, TraceTable, Worksheet } from './types.ts';

const root = new URL('../', import.meta.url);
const id = 'fixture-e20';
const trace = buildTrace(readEvidence(root, id));
const display = lf(readFileSync(new URL(`exams/${id}.display.txt`, root), 'utf8')).replace(/\n$/, '');
const c = (en: string, th: string): Copy => ({ en, th });
const answer: ProductAnswer = { kind: 'product', left: { line: 6, name: 'A' }, right: { line: 11, name: 'B' }, name: c('AB', 'A × B') };
const table: TraceTable = {
  round: { line: 5, hl: 'c<=3', var: 'c' },
  then: [{ line: 10, hl: 'c<2', var: 'c' }],
  columns: [
    { id: 'r', var: 'r', line: 4, code: 'r', at: 'start', guide: '' },
    { id: 'c', var: 'c', line: 5, code: 'c', at: 'start', guide: '' },
    { id: 'a', var: '', line: 6, code: 'printf("%d ", r*c);', at: 'out', loops: [0], guide: '' },
    { id: 'b', var: '', line: 11, code: 'printf("%d ", r-c*2);', at: 'out', loops: [1], guide: '' },
  ],
  example: 1, startRows: 3, maxRows: 14,
};
const lesson: TraceLesson = {
  format: 'trace', id, module: 'posn-fixture', order: 1, time: 5,
  title: c('Fixture', 'ตัวอย่างทดสอบ'),
  paper: { id: 'fixture', year: 2569, questions: 1, points: 4, minutes: 10, name: c('Test fixture', 'ตัวอย่างทดสอบ') },
  number: 1, points: 4,
  prompt: c('Line 6 prints A and line 11 prints B. Find AB.', 'บรรทัด 6 พิมพ์ A และบรรทัด 11 พิมพ์ B จงหา A × B'),
  citation: c('Test fixture', 'ตัวอย่างทดสอบ'), source: c('Test fixture compiled with MSVC.', 'ตัวอย่างทดสอบที่คอมไพล์ด้วย MSVC'),
  code: display, spacing: 'edges-free', answerInput: 'text', answer, table, quiz: [],
  conditions: [{ line: 4, hl: 'r<=2', role: 'loop' }, { line: 9, hl: 'r<=3', role: 'loop' }],
  hints: [c('Write both grids row by row.', 'ลองเขียนตารางทั้งสองทีละแถว'), c('Row times column, then add.', 'แถวคูณหลักแล้วบวก')],
  worked: c('The rows of AB are {row1} and {row2}.', 'แถวของ A × B คือ {row1} และ {row2}'),
  habits: [c('Check each row.', 'ตรวจทีละแถว')],
  recap: { did: c('Traced it.', 'ไล่โค้ดแล้ว'), changed: c('A product.', 'ผลคูณ'), bigIdea: c('Rows times columns.', 'แถวคูณหลัก'), tryAtHome: c('Try BA.', 'ลอง B × A') },
  notePrompt: c('What did you notice?', 'สังเกตเห็นอะไร?'), predict: c('Will it be right first time?', 'จะถูกตั้งแต่ครั้งแรกไหม?'),
  narration: {}, lineNotes: {}, forbidden: [],
  starter: serializeWorksheet(emptyWorksheet(table)),
  trace: () => Promise.resolve(trace),
};
/** The page's text with tags dropped and entities read (&lt; -> <). */
const text = (html: string) => html.replace(/<[^>]+>/g, '').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&').replace(/&#x27;/g, "'").replace(/&quot;/g, '"');
const render = (extra: Record<string, unknown> = {}, use: TraceLesson = lesson) =>
  renderToStaticMarkup(createElement(TracePlayground, { lesson: use, locale: 'en', trace, ...extra } as Parameters<typeof TracePlayground>[0]));
const handedIn = (written: string, locale: Locale = 'en') => {
  const sheet: Worksheet = { v: 1, answer: written, rows: [], last: { answer: written, rows: [] }, trap: '', watched: false };
  return render({ locale, initialAttempts: 1, initialCode: serializeWorksheet(sheet) });
};
/** A step that prints `out` on printed line `line` (for the reading tests). */
const out = (line: number, text: string) => ({ line, hl: [0, 1] as [number, number], kind: 'out' as const, out: text });

describe('the fixture is real compiled evidence', () => {
  it('fixture-e20 was compiled warning-free by MSVC; stdout is the clean program’s; the table passes conditionProblems', () => {
    expect(trace.compiler).toMatch(/Microsoft .*C\/C\+\+ Optimizing Compiler Version 19\./);
    expect(trace.stdout).toBe(lf(readFileSync(new URL(`exams/${id}.out`, root), 'latin1')));
    expect(trace.stdout).toBe('1 2 3 \n2 4 6 \n1 -1 \n2 0 \n3 1 \n');
    expect(conditionProblems(lesson, trace, lessonLines(lesson))).toEqual([]);
  });
});

describe('E20 the grid one line prints, and the product', () => {
  it('each grid is the words one line prints, a row for each line of output that holds any of them', () => {
    expect(printedGridOf(trace, 6)).toEqual([['1', '2', '3'], ['2', '4', '6']]);
    expect(printedGridOf(trace, 11)).toEqual([['1', '-1'], ['2', '0'], ['3', '1']]);
    expect(printedGridOf(trace, 7)).toEqual([]);
    // Another line's words never join the row, a new line inside a print ends it, and a last row needs no new line.
    const made = { steps: [out(1, '5 '), out(2, 'x '), out(1, '6\n7 '), out(3, '\n'), out(1, '8')] };
    expect(printedGridOf(made, 1)).toEqual([['5', '6'], ['7'], ['8']]);
  });
  it('multiplies a row of the left by a column of the right, number by number, and refuses shapes that do not fit', () => {
    expect(productOf(answer, trace)).toEqual([[14, 2], [28, 4]]);
    expect(multiply([[1, 2], [3, 4]], [[1, 0], [0, 1]])).toEqual([[1, 2], [3, 4]]);
    expect(multiply([[2]], [[3, -4]])).toEqual([[6, -8]]);
    expect(() => multiply([[1, 2, 3]], [[1], [2]])).toThrow(/rows of 2 on the left/);
    expect(() => multiply([[1, 2]], [[1, 2], [3]])).toThrow(/rows of one length on the right/);
    expect(() => multiply([], [[1]])).toThrow();
  });
  it('productProblems: the two grids must be whole numbers and must multiply', () => {
    expect(productProblems(answer, trace)).toEqual([]);
    expect(productProblems({ ...answer, right: { line: 6, name: 'A' } }, trace)).toEqual(['a product needs rows of 2 on the left, not 3/3, and rows of one length on the right']);
    const letters = { steps: [out(1, 'A \n'), out(2, '1 \n')] };
    expect(productProblems({ ...answer, left: { line: 1, name: 'A' }, right: { line: 2, name: 'B' } }, letters)).toEqual(['grid cell "A" is not a whole number']);
    // The fixture's BA (3 by 3) has cells below 0: fine with the text keyboard, refused with the number pad, which has no
    // minus key (Relief's 00:23 P3).
    const ba: ProductAnswer = { ...answer, left: { line: 11, name: 'B' }, right: { line: 6, name: 'A' } };
    expect(productOf(ba, trace).flat().some(value => value < 0)).toBe(true);
    expect(productProblems(ba, trace, 'text')).toEqual([]);
    expect(productProblems(ba, trace, 'numeric')[0]).toMatch(/^the product has a cell below 0 \(-\d+\), but answerInput 'numeric' gives a number pad with no minus key$/);
    expect(productProblems(answer, trace, 'numeric')).toEqual([]);
    // Five columns would overflow a phone: refused (one row of 1 times a row of five).
    const wide = { steps: [out(1, '1 \n'), out(2, '1 2 3 4 5 \n')] };
    expect(productProblems({ ...answer, left: { line: 1, name: 'A' }, right: { line: 2, name: 'B' } }, wide)).toEqual(['the product is 5 columns wide: more than 4 do not fit a phone']);
  });
  it('the answer box holds one line per row, its cells split by commas (an empty box keeps its place)', () => {
    expect(matrixCells('14,2\n28,4', 2, 2)).toEqual([['14', '2'], ['28', '4']]);
    expect(matrixCells('14,,\n,4', 2, 2)).toEqual([['14', ''], ['', '4']]);
    // A pasted row with spaces reads too; missing rows and cells are empty.
    expect(matrixCells(' 14  2 \r\n', 3, 2)).toEqual([['14', '2'], ['', ''], ['', '']]);
    expect(matrixText([['14', ''], ['', '4']])).toBe('14,\n,4');
    expect(matrixText([['', ' '], ['', '']])).toBe('');
    expect(matrixCells(matrixText([['-1', '2'], ['3', '']]), 2, 2)).toEqual([['-1', '2'], ['3', '']]);
  });
  it('a matrix as monospaced lines, each column lined up on the right, an empty cell as —', () => {
    expect(matrixLines([[14, 2], [28, 4]])).toBe('14 2\n28 4');
    expect(matrixLines([[1, -10], [200, 3]])).toBe('  1 -10\n200   3');
    expect(matrixLines([['5', ''], ['', '12']])).toBe('5  —\n— 12');
  });
});

describe('E20 marking: one check per row of the product', () => {
  const checks = answerChecks(lesson, trace);
  const marks = (written: string) => checks.map(check => check.test(written));
  it('ids `${id}:r`, one per row, in order; labels name the row and the product (EN and TH)', () => {
    expect(checks.map(check => [check.id, check.line, check.part])).toEqual([[`${id}:0`, null, 0], [`${id}:1`, null, 1]]);
    expect(checks.map(check => checkLabel(lesson, check).en)).toEqual(['Row 1 of AB is right', 'Row 2 of AB is right']);
    expect(checkLabel(lesson, checks[1]).th).toBe('แถวที่ 2 ของ A × B ถูกต้อง');
    expect(answerFacts(lesson, trace)).toEqual({ row1: '14 2', row2: '28 4' });
  });
  it('a row is right when every box in it reads as its number; a slip fails only its own row', () => {
    expect(marks('14,2\n28,4')).toEqual([true, true]);
    expect(marks(' +14 , 02 \n28,4')).toEqual([true, true]);
    expect(marks('14 2\n28 4')).toEqual([true, true]);
    expect(marks('14,2\n28,5')).toEqual([true, false]);
    expect(marks('14,\n28,4')).toEqual([false, true]);
    expect(marks('')).toEqual([false, false]);
    // The transposed product, and the printed output, are not the answer.
    expect(marks('14,28\n2,4')).toEqual([false, false]);
    expect(marks(trace.stdout).every(Boolean)).toBe(false);
  });
});

describe('E20 the player (SSR)', () => {
  it('the sheet asks for the product: one labelled box per cell, as many as the product has, with the lesson’s keyboard', () => {
    expect(copyFor('en', lesson).instruction).toMatch(/then write their product in the answer box\.$/);
    const box = render().match(/<section class="trace-answer"[\s\S]*?<\/section>/)?.[0] ?? '';
    expect(text(box)).toContain('Write AB, one number in each box');
    expect(text(box)).toContain('Each box is one cell of AB');
    const inputs = [...box.matchAll(/<input id="([^"]+)"[^>]*inputMode="(\w+)"[^>]*aria-label="([^"]+)"/g)].map(match => [match[1], match[2], match[3]]);
    expect(inputs).toEqual([
      [`${id}-answer`, 'text', 'AB, row 1, column 1'], [`${id}-answer-0-1`, 'text', 'AB, row 1, column 2'],
      [`${id}-answer-1-0`, 'text', 'AB, row 2, column 1'], [`${id}-answer-1-1`, 'text', 'AB, row 2, column 2'],
    ]);
    // A lesson whose product holds no number below 0 may ask for a number pad: every answer box has it (the working
    // space is not counted). Enter moves on box by box, and the last box's key says Done (Relief's 00:23 P3).
    const pad = render({}, { ...lesson, answerInput: 'numeric' }).match(/<section class="trace-answer"[\s\S]*?<\/section>/)?.[0] ?? '';
    expect([...pad.matchAll(/<input id="[^"]+"[^>]*inputMode="(\w+)"/g)].map(match => match[1])).toEqual(['numeric', 'numeric', 'numeric', 'numeric']);
    expect([...box.matchAll(/<input id="[^"]+"[^>]*enterKeyHint="(\w+)"/g)].map(match => match[1])).toEqual(['next', 'next', 'next', 'done']);
    expect(box).toContain(`id="${id}-hand-in"`);
    // Where Enter goes from each box of a 2 × 2 product: along the row, the next row, then the hand-in button.
    expect([[0, 0], [0, 1], [1, 0], [1, 1]].map(([r, c]) => matrixNext(id, r, c, 2, 2))).toEqual([`${id}-answer-0-1`, `${id}-answer-1-0`, `${id}-answer-1-1`, `${id}-hand-in`]);
    expect(box).not.toContain('<textarea');
    expect(text(box)).not.toContain('Show spaces');
    expect(text(box)).toContain('when every row is right');
  });
  it('a hand-in: each row checked, the matrix echoed with its columns lined up, an empty box as —', () => {
    const html = handedIn('14,2\n28,');
    const result = html.match(/<section class="trace-result"[\s\S]*?<\/section>/)?.[0] ?? '';
    expect(text(result)).toContain('Not yet: at least one row is different.');
    expect(text(result)).toContain('Row 1 of AB is right: right');
    expect(text(result)).toContain('Row 2 of AB is right: not yet');
    expect(text(result.match(/<pre class="trace-echo"[\s\S]*?<\/pre>/)?.[0] ?? '')).toBe('14 2\n28 —');
    // The boxes keep what was written.
    expect(html).toContain(`id="${id}-answer-1-0"`);
    expect(html).toMatch(new RegExp(`id="${id}-answer-0-1"[^>]*value="2"|value="2"[^>]*id="${id}-answer-0-1"`));
    expect(text(handedIn('14,2\n28,4'))).toContain('Exactly right!');
  });
  it('the worked answer shows both printed grids and their product, each under its name, from the run', () => {
    const worked = render({ initialHints: 2, initialAnswerRevealed: true }).match(/<div class="trace-worked">[\s\S]*?<\/table>/)?.[0] ?? '';
    expect(text(worked)).toContain('The two grids the program prints, and their product:');
    const figures = [...worked.matchAll(/<figure>[\s\S]*?<figcaption>([\s\S]*?)<\/figcaption>[\s\S]*?<pre[^>]*>([\s\S]*?)<\/pre>/g)].map(match => [text(match[1]), text(match[2])]);
    expect(figures).toEqual([['A', '1 2 3\n2 4 6'], ['B', '1 -1\n2  0\n3  1'], ['AB', '14 2\n28 4']]);
    expect(text(worked)).toContain('The rows of AB are 14 2 and 28 4.');
    // The printed lines are not shown again as one screen block: the figures show A and B (Relief's 00:23 P3).
    expect(worked).not.toContain(`id="${id}-worked-screen"`);
  });
  it('Thai: the product is named as the question writes it, and no Latin word is outside code', () => {
    const page = render({ locale: 'th', initialHints: 2, initialAnswerRevealed: true });
    expect(text(page)).toContain('เขียน A × B ช่องละหนึ่งจำนวน');
    expect(page).toContain('aria-label="A × B แถวที่ 1 หลักที่ 2"');
    const prose = page.replace(/<(ol|textarea|output|code|span|pre|strong)\b[^>]*translate="no"[^>]*>[\s\S]*?<\/\1>/g, ' ')
      .replace(/<code\b[^>]*>[\s\S]*?<\/code>/g, ' ').replace(/<[^>]+>/g, ' ').replace(/&[a-z]+;|&#x?[0-9a-f]+;/gi, ' ');
    expect([...prose.matchAll(/[A-Za-z]{3,}/g)].map(match => match[0]).filter(word => !['MSVC', 'Microsoft', 'XP'].includes(word))).toEqual([]);
    expect(text(handedIn('14,2\n28,5', 'th'))).toContain('ยังไม่ใช่: มีอย่างน้อยหนึ่งแถวที่ยังไม่ตรง');
  });
});

describe('E20 types', () => {
  it('a compiled trace is all a product needs: the run’s steps', () => {
    const run: CompiledTrace = trace;
    expect(productOf(answer, { steps: run.steps })).toEqual([[14, 2], [28, 4]]);
  });
});
