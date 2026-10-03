// E19: questions about the grid a program prints (2566m Q2's determinant and sum, 2567m Q5's centre letter and count of
// D). E20: the product of two grids it prints (2566m Q1's AB). Pure: no React, no DOM. The grids are read from the
// compiled run's output, never typed by hand.
import type { CompiledTrace, GridAnswer, GridAsk, ProductAnswer } from './types.ts';

/** The printed grid: each printed line is a row (an empty last line left out), and its words, split at spaces, the cells. */
export function printedGrid(trace: Pick<CompiledTrace, 'stdout'>): string[][] {
  const rows = trace.stdout.replace(/\r\n?/g, '\n').split('\n');
  if (rows.at(-1) === '') rows.pop();
  return rows.map(row => row.split(/\s+/).filter(Boolean));
}

/** The grid as whole numbers; throws when a cell is not one, so a lesson that asks for one fails its test. */
export function numberGrid(grid: readonly (readonly string[])[]): number[][] {
  return grid.map(row => row.map(cell => {
    if (!/^-?\d+$/.test(cell)) throw new Error(`grid cell "${cell}" is not a whole number`);
    return Number(cell);
  }));
}

/** The determinant of a square matrix of whole numbers (expansion along the first row: exact for small grids). */
export function determinant(matrix: readonly (readonly number[])[]): number {
  const n = matrix.length;
  if (!n || matrix.some(row => row.length !== n)) throw new Error(`a determinant needs a square grid, not ${matrix.map(row => row.length).join('/')}`);
  if (n === 1) return matrix[0][0];
  return matrix[0].reduce((sum, value, column) => {
    const minor = matrix.slice(1).map(row => row.filter((_, k) => k !== column));
    return sum + (column % 2 === 0 ? 1 : -1) * value * determinant(minor);
  }, 0);
}

/**
 * What a part asks of the grid, as the answer reads: a number for det, sum and count, the cell itself for centre. Throws
 * on a question the grid cannot answer (a centre needs an odd number of rows and of cells in the middle row).
 */
export function gridValue(ask: GridAsk, grid: readonly (readonly string[])[]): string {
  switch (ask.of) {
    case 'det': return String(determinant(numberGrid(grid)));
    case 'sum': return String(numberGrid(grid).flat().reduce((sum, value) => sum + value, 0));
    case 'count': return String(grid.flat().filter(cell => cell === ask.text).length);
    case 'centre': {
      const row = grid[(grid.length - 1) / 2];
      if (grid.length % 2 === 0 || !row || row.length % 2 === 0) throw new Error('a centre needs an odd number of rows and of cells in the middle row');
      return row[(row.length - 1) / 2];
    }
  }
}

/**
 * How the checker reads a cell answer (a letter): spaces at the ends and C-style quotes ('F' or "F") do not count, nor
 * the curly ones a phone's smart punctuation types (‘F’, “F”; Relief's 23:52 P3).
 */
export const readCell = (text: string | undefined) => (text ?? '').trim().replace(/^['\u2018\u2019](.)['\u2018\u2019]$|^["\u201C\u201D](.)["\u201C\u201D]$/, '$1$2');

/**
 * Lesson-data problems with a grid answer, against the compiled run (empty = fine): every part must be answerable from
 * the printed grid (gridValue), and a centre must be what its part says it is, one letter or one whole number (the
 * box's keyboard and its label depend on it).
 */
export function gridProblems(answer: GridAnswer, trace: Pick<CompiledTrace, 'stdout'>): string[] {
  const grid = printedGrid(trace);
  return answer.parts.flatMap((part, k) => {
    let value: string;
    try { value = gridValue(part.ask, grid); } catch (error) { return [`part ${k + 1}: ${(error as Error).message}`]; }
    const ask = part.ask;
    if (ask.of === 'centre' && !(ask.what === 'letter' ? /^[A-Za-z]$/ : /^-?\d+$/).test(value)) return [`part ${k + 1}: the centre "${value}" is not a ${ask.what}`];
    // A letter part's box starts a phone in capitals (AnswerBox), and marking is letter for letter (Relief's 01:40 P3).
    if (ask.of === 'centre' && ask.what === 'letter' && /^[a-z]$/.test(value)) return [`part ${k + 1}: the centre "${value}" is a small letter, but a letter part's box starts a phone in capitals`];
    // A sum's box has the number pad (AnswerBox), which has no minus key on a phone (Relief's 23:52 P3).
    if (ask.of === 'sum' && Number(value) < 0) return [`part ${k + 1}: the sum ${value} is below 0, but a sum's box has the number pad, with no minus key`];
    return [];
  });
}

// ---- E20: the product of two printed grids ----------------------------------------------------------------------

/**
 * The grid one printed line makes (2566m Q1: line 9 prints A, line 18 prints B): the words that line prints, a row for
 * each line of output that holds any of them. A new line ends a row, whichever line prints it.
 */
export function printedGridOf(trace: Pick<CompiledTrace, 'steps'>, line: number): string[][] {
  const rows: string[][] = []; let row: string[] | null = null;
  for (const step of trace.steps) {
    if (step.kind !== 'out') continue;
    for (const piece of (step.out ?? '').split(/(\n)/)) {
      if (piece === '\n') { if (row) rows.push(row); row = null; continue; }
      const words = step.line === line ? piece.split(/\s+/).filter(Boolean) : [];
      if (words.length) (row ??= []).push(...words);
    }
  }
  if (row) rows.push(row);
  return rows;
}

/** The matrix product: each cell is a row of `left` times a column of `right`, cell by cell, added up. */
export function multiply(left: readonly (readonly number[])[], right: readonly (readonly number[])[]): number[][] {
  const width = right[0]?.length ?? 0;
  if (!left.length || !width || right.some(row => row.length !== width) || left.some(row => row.length !== right.length)) {
    throw new Error(`a product needs rows of ${right.length} on the left, not ${left.map(row => row.length).join('/')}, and rows of one length on the right`);
  }
  return left.map(row => Array.from({ length: width }, (_, c) => row.reduce((sum, value, k) => sum + value * right[k][c], 0)));
}

/** E20: the two grids a product answer multiplies, as whole numbers, from the compiled run's output. */
export const productGrids = (answer: ProductAnswer, trace: Pick<CompiledTrace, 'steps'>) =>
  ({ left: numberGrid(printedGridOf(trace, answer.left.line)), right: numberGrid(printedGridOf(trace, answer.right.line)) });
/** E20: the product the answer asks for. */
export function productOf(answer: ProductAnswer, trace: Pick<CompiledTrace, 'steps'>): number[][] {
  const { left, right } = productGrids(answer, trace);
  return multiply(left, right);
}

/**
 * How the answer box holds a matrix: one line per row, its cells split by commas, so an empty box keeps its place.
 * A written row may use spaces instead (a pasted "20 30 40 26"). Missing rows and cells read as empty.
 */
export function matrixCells(text: string, rows: number, columns: number): string[][] {
  const lines = text.replace(/\r\n?/g, '\n').split('\n');
  return Array.from({ length: rows }, (_, r) => {
    const line = lines[r] ?? '';
    const cells = line.includes(',') ? line.split(',') : line.trim().split(/\s+/);
    return Array.from({ length: columns }, (_, c) => (cells[c] ?? '').trim());
  });
}
/** The answer box's text for a matrix: '' when every box is empty, so an untouched box reads as no answer. */
export const matrixText = (cells: readonly (readonly string[])[]) =>
  (cells.every(row => row.every(cell => !cell.trim())) ? '' : cells.map(row => row.join(',')).join('\n'));
/** A matrix as monospaced lines, each column lined up on the right ("20 30" over " 6  4"); an empty cell shows as —. */
export function matrixLines(matrix: readonly (readonly (string | number)[])[]): string {
  const cells = matrix.map(row => row.map(cell => (String(cell).trim() || '—')));
  const widths = cells[0]?.map((_, c) => Math.max(...cells.map(row => (row[c] ?? '').length))) ?? [];
  return cells.map(row => row.map((cell, c) => cell.padStart(widths[c])).join(' ')).join('\n');
}

/**
 * Where Enter in a product's box (row r, column c, of rows × columns) goes: along the row, then to the next row's first
 * box, and from the last box to the hand-in button, like the working space (Relief's 00:23 P3). Ids as AnswerBox makes them.
 */
export function matrixNext(id: string, r: number, c: number, rows: number, columns: number): string {
  if (c + 1 < columns) return `${id}-answer-${r}-${c + 1}`;
  return r + 1 < rows ? `${id}-answer-${r + 1}-0` : `${id}-hand-in`;
}
/** The widest product whose boxes fit a 390 px phone side by side (each box is at least the touch target). */
export const MAX_PRODUCT_COLUMNS = 4;
/**
 * Lesson-data problems with a product answer, against the compiled run (empty = fine): each line must print a grid of
 * whole numbers, and the two must multiply. The product must fit a phone (MAX_PRODUCT_COLUMNS), and a lesson that gives
 * its boxes the number pad (answerInput 'numeric') must have no cell below 0: the pad has no minus key (Relief's 00:23 P3).
 */
export function productProblems(answer: ProductAnswer, trace: Pick<CompiledTrace, 'steps'>, answerInput?: 'numeric' | 'text'): string[] {
  let product: number[][];
  try { product = productOf(answer, trace); } catch (error) { return [(error as Error).message]; }
  const problems: string[] = [];
  const columns = product[0]?.length ?? 0;
  if (columns > MAX_PRODUCT_COLUMNS) problems.push(`the product is ${columns} columns wide: more than ${MAX_PRODUCT_COLUMNS} do not fit a phone`);
  const below = product.flat().filter(value => value < 0);
  if (answerInput === 'numeric' && below.length) problems.push(`the product has a cell below 0 (${below[0]}), but answerInput 'numeric' gives a number pad with no minus key`);
  return problems;
}
