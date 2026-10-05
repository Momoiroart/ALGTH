// "Draw it" (the Owner's idea 3, 5 Oct): the Screen box of Computer's turn drawn on squared paper, one printed
// character per cell, the way a POSN answer is written in boxes. Pure: no React, no DOM. It reads only the text the
// replay has already printed (never the program's whole output), so it can show nothing the gate holds back.
import type { TraceLesson } from './types.ts';

/** Which lessons offer it: the "Nested loops and patterns" module, whose questions print patterns. */
export const drawable = (lesson: Pick<TraceLesson, 'module'>) => lesson.module === 'posn-nested-loops';

/** One cell: a printed mark, a space (drawn dotted), or a control character (drawn as a dot). fresh: printed by this step. */
export type DrawCell = { ch: string; kind: 'mark' | 'space' | 'control'; fresh: boolean };
export type Drawing = { rows: DrawCell[][]; cols: number; cursor: { row: number; col: number } };

const TAB = 8; // a console's tab stops

/**
 * The squared paper for `printed`. Each line is a row; a tab moves to the next stop of 8 with spaces, as a console
 * does; a carriage return is left out. `fresh` is the count of characters (code points) at the end that this step printed. The
 * cursor is the cell where the next character goes; cols covers every row and the cursor.
 */
export function drawPrinted(printed: string, fresh = 0): Drawing {
  const rows: DrawCell[][] = [[]];
  const chars = [...printed]; const freshFrom = chars.length - Math.max(0, Math.min(fresh, chars.length));
  chars.forEach((ch, index) => {
    const isFresh = index >= freshFrom; const row = rows[rows.length - 1]!;
    if (ch === '\n') { rows.push([]); return; }
    if (ch === '\r') return;
    if (ch === '\t') { do row.push({ ch: ' ', kind: 'space', fresh: isFresh }); while (row.length % TAB); return; }
    row.push({ ch, kind: ch === ' ' ? 'space' : ch.charCodeAt(0) < 32 ? 'control' : 'mark', fresh: isFresh });
  });
  const cursor = { row: rows.length - 1, col: rows[rows.length - 1]!.length };
  return { rows, cols: Math.max(cursor.col + 1, ...rows.map(row => row.length)), cursor };
}

/** The drawn Screen's paper is wider than the Screen shows, so it scrolls sideways (and only then is it a tab stop). */
export const screenOverflows = (box: { scrollWidth: number; clientWidth: number }) => box.scrollWidth > box.clientWidth;

/**
 * The drawn Screen is a tab stop while the paper is wider than it shows (Relief's 12:23 item 2 and 15:15 P3 5). While it
 * has focus and can scroll sideways, plain left and right are its own: a focused sideways scroller moves with them
 * natively. Home and End stay the replay's Start and End (browsers scroll them up and down, never sideways), and
 * Shift+right stays "Finish this loop" (aria-keyshortcuts), so nothing the replay advertises is lost.
 */
export const screenScrolls = (key: string, shift: boolean, box: { scrollWidth: number; clientWidth: number } | null) =>
  !!box && !shift && screenOverflows(box) && (key === 'ArrowLeft' || key === 'ArrowRight');
