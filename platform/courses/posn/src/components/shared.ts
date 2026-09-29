// Shared, React-free helpers for the POSN player components.
import { playerCopy, type PlayerCopy } from '../copy.ts';
import { fill, type Rounds, type State } from '../trace-core.ts';
import type { CompiledTrace, Locale, TraceColumn, TraceLesson } from '../types.ts';

export type { PlayerCopy };
/** The player copy for one language, with row wording for event rows and the lesson's own rewording when a lesson is given. */
export const copyFor = (locale: Locale, lesson?: Pick<TraceLesson, 'copy'> & Partial<Pick<TraceLesson, 'table'>>): PlayerCopy => playerCopy(locale, lesson);

/** Everything a presentational component may read about the lesson being played. */
export interface Ctx {
  id: string; locale: Locale; t: PlayerCopy; lesson: TraceLesson; trace: CompiledTrace;
  rounds: Rounds; memory: State[]; code: string[];
}

/** "line 9 → sum", "loop on line 10 ends → sum" (E13 exit) or just "x" (the start of a round): how the learner reads a column. */
export const columnName = (t: PlayerCopy, column: TraceColumn) =>
  (column.at === 'start' ? column.var : `${fill(column.at === 'exit' ? t.lineEnds : t.line, { n: column.line })} → ${column.var}`);

/**
 * The code line and highlighted part a column stands for: a start-of-round column points at the loop check, an exit
 * column (E13) at its inner loop's check (its code is that check's text).
 */
export function columnLine(lesson: TraceLesson, code: string[], column: TraceColumn): { line: number; hl: [number, number] | null } {
  const line = column.at === 'start' ? lesson.table.round.line : column.line;
  const part = column.at === 'start' ? lesson.table.round.hl : column.code;
  const at = (code[line - 1] ?? '').indexOf(part);
  return { line, hl: at >= 0 ? [at, at + part.length] : null };
}

/** "MSVC 19.51.36248 x64" from cl.exe's banner. */
export function compilerName(trace: CompiledTrace) {
  const match = /Version\s+([\d.]+)\s+for\s+(\w+)/.exec(trace.compiler);
  return match ? `MSVC ${match[1]} ${match[2]}` : trace.compiler;
}

export const pointsText = (t: PlayerCopy, n: number) => fill(n === 1 ? t.point : t.points, { n });
