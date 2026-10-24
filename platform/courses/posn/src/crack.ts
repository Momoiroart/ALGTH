// "Crack the pattern" (Owner, 9 Oct 05:17 and 05:25): the learner's own paper as bars, one per row, with the change from
// the row before, so a long loop's pattern can be spotted and used to jump ahead instead of writing every row. It takes
// the reference videos' techniques (a value is a thing whose size is the value; a live display; a "?" until it is
// worked out), never their pictures.
//
// Gate safety: everything here reads only the learner's paper, which is the given example rows (already printed on the
// page) followed by the rows the learner wrote (trace-core paperRows). It never reads the computer's later rows, so it can
// show no answer, no rule and no pass count (Relief U and V).
import { isCharVar, isDash, norm } from './trace-core.ts';
import { readCell } from './patternStrips.ts';
import type { CompiledTrace, TraceLesson, TraceTable } from './types.ts';

export interface CrackColumn {
  id: string;
  /** Values are character codes, shown as letters. */
  letters: boolean;
  /** One value per paper row: null for a blank, a dash or anything that is not a number or one letter. */
  values: (number | null)[];
  /** The column holds text that is neither a number nor one letter, so it cannot be drawn as bars. */
  text: boolean;
}

/** The paper (examples, then the learner's rows) as one bar column per table column. */
export function paperStrips(lesson: TraceLesson, trace: CompiledTrace, mine: readonly (readonly string[])[]): CrackColumn[] {
  return lesson.table.columns.map((column, c) => {
    const texts = mine.map(row => norm(row[c])).map(text => (text === '' || isDash(text) ? '' : text));
    const filled = texts.filter(text => text !== '');
    const letters = (column.at !== 'out' && isCharVar(trace, column.var))
      || (column.at === 'out' && filled.length > 0 && filled.every(text => [...text].length === 1 && !/[0-9]/.test(text)));
    // A number column reads whole numbers only: a stray letter there is no bar (never its character code).
    const values = texts.map(text => (text === '' ? null : letters ? readCell(text, true) : /^-?\d+$/.test(text) ? Number(text) : null));
    return { id: column.id, letters, values, text: filled.length > 0 && values.every(value => value === null) };
  });
}

/** The change from the row before, where both rows have a value: index 0 never has one. */
export const changes = (values: readonly (number | null)[]): (number | null)[] =>
  values.map((value, k) => (k > 0 && value !== null && values[k - 1] !== null ? value - (values[k - 1] as number) : null));

/** "+3", "−2" (a true minus sign) or "0" (no change: a child may not know ±, and a screen reader says "no change"). */
export const changeText = (n: number) => (n > 0 ? `+${n}` : n < 0 ? `−${-n}` : '0');

/** The 1-based row after the last row of the paper that has anything written in it (at least row 1). */
export function nextRound(mine: readonly (readonly string[])[]): number {
  let last = -1;
  mine.forEach((row, k) => { if (row.some(cell => norm(cell) !== '')) last = k; });
  return Math.max(1, last + 2);
}

/** The column the card shows first: the first that a line of the loop writes, not the loop's own start or exit check. */
export const defaultColumn = (table: Pick<TraceTable, 'columns'>) => Math.max(0, table.columns.findIndex(column => column.at !== 'start' && column.at !== 'exit'));

/** A value as the learner reads it: the letter for a letter column, else the number. */
export const sayValue = (value: number, letters: boolean) => (letters ? String.fromCharCode(value) : String(value));
