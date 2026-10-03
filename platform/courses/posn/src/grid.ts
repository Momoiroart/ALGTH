// E19: questions about the grid a program prints (2566m Q2's determinant and sum, 2567m Q5's centre letter and count of
// D). Pure: no React, no DOM. The grid is read from the compiled run's output, never typed by hand.
import type { CompiledTrace, GridAnswer, GridAsk } from './types.ts';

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
    // A sum's box has the number pad (AnswerBox), which has no minus key on a phone (Relief's 23:52 P3).
    if (ask.of === 'sum' && Number(value) < 0) return [`part ${k + 1}: the sum ${value} is below 0, but a sum's box has the number pad, with no minus key`];
    return [];
  });
}
