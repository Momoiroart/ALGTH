// Shared, React-free helpers for the POSN player components.
import { playerCopy, type PlayerCopy } from '../copy.ts';
import { fill, loopChain, type Rounds, type State } from '../trace-core.ts';
import type { CompiledTrace, Locale, TraceColumn, TraceLesson } from '../types.ts';

export type { PlayerCopy };
/** The player copy for one language, with row wording for event rows and the lesson's own rewording when a lesson is given. */
export const copyFor = (locale: Locale, lesson?: Pick<TraceLesson, 'copy'> & Partial<Pick<TraceLesson, 'table' | 'answer' | 'language'>>): PlayerCopy => playerCopy(locale, lesson);

/**
 * Everything a presentational component may read about the lesson being played. With a box in the code (E17) the
 * lesson, trace and code are the boxed ones (box.ts boxed): they show □, never the box's value.
 */
export interface Ctx {
  id: string; locale: Locale; t: PlayerCopy; lesson: TraceLesson; trace: CompiledTrace;
  rounds: Rounds; memory: State[]; code: string[];
}

/**
 * "line 9 → sum", "loop on line 10 ends → sum" (E13 exit), "line 6 prints" (E16 out) or just "x" (the start of a
 * round, or with E15 its end): how the learner reads a column.
 */
export const columnName = (t: PlayerCopy, column: TraceColumn) =>
  (column.at === 'start' || column.at === 'end' ? column.var
    : column.at === 'out' ? fill(t.linePrints, { n: column.line })
      : `${fill(column.at === 'exit' ? t.lineEnds : t.line, { n: column.line })} → ${column.var}`);

/**
 * The code line and highlighted part a column stands for: a start-of-round column points at the loop check, an exit
 * column (E13) at its inner loop's check (its code is that check's text). With sequential loops (E15) a start or end
 * column points at the check of the first loop it is in (the table's loop for a column every loop has).
 */
export function columnLine(lesson: TraceLesson, code: string[], column: TraceColumn): { line: number; hl: [number, number] | null } {
  const loop = loopChain(lesson.table)[column.loops?.[0] ?? 0] ?? lesson.table.round;
  const own = column.at === 'start' || column.at === 'end';
  const line = own ? loop.line : column.line;
  const part = own ? loop.hl : column.code;
  const at = (code[line - 1] ?? '').indexOf(part);
  return { line, hl: at >= 0 ? [at, at + part.length] : null };
}

/** "MSVC 19.51.36248 x64" from cl.exe's banner. */
export function compilerName(trace: CompiledTrace) {
  const match = /Version\s+([\d.]+)\s+for\s+(\w+)/.exec(trace.compiler);
  return match ? `MSVC ${match[1]} ${match[2]}` : trace.compiler;
}

export const pointsText = (t: PlayerCopy, n: number) => fill(n === 1 ? t.point : t.points, { n });

/**
 * A printed line longer than 44 characters (2566m Q5 prints 49): from 760 to 1023 px (iPad portrait) the sheet and the
 * replay stack the code above the rest (data-long-code, trace.css), since beside it the other column is a sliver.
 */
export const longCode = (code: readonly string[]) => code.some(line => line.length > 44);
