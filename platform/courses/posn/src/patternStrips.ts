// The data behind the pattern strips: one entry per column of the computer's table, with the values the table shows
// at replay step `at` (null where it shows none yet, or the pass had none) and the rule they follow so far.
import { isCharVar, type Round, type Rounds } from './trace-core.ts';
import { findPattern, PATTERN_MIN_VALUES, type Pattern } from './patterns.ts';
import type { CompiledTrace, TraceLesson } from './types.ts';

export interface ColumnStrip {
  id: string;
  /** The column's variable, or its code for a printed column. */
  label: string;
  /** A letter column: values are character codes, shown as letters. */
  letters: boolean;
  /** Pass by pass: the value the table shows, or null. */
  values: (number | null)[];
  /** Where each pass starts a new outer pass or loop (E13/E15): the strip leaves a gap there. */
  breaks: boolean[];
  pattern: Pattern | null;
  /** The rule holds inside every outer pass (or loop) that has enough values, not across them. */
  within: boolean;
}

const group = (round: Round) => round.band ?? round.loop ?? 0;
/** Two passes follow the same rule: equal rules, or both 'same' (each pass keeps its own value, like the outer variable). */
const sameRule = (a: Pattern, b: Pattern) => (a.kind === 'same' && b.kind === 'same') || JSON.stringify(a) === JSON.stringify(b);

/** A cell as a number: an integer, or one letter as its character code; null for anything else. */
function read(value: string, letters: boolean): number | null {
  const text = value.trim();
  // '?' (unset) and '□' (a boxed value not shown yet, E21) are never values to draw.
  if (text === '' || text === '?' || text === '□') return null;
  if (letters || (text.length === 1 && !/[0-9]/.test(text))) return text.length === 1 ? text.charCodeAt(0) : null;
  const n = Number(text);
  return Number.isInteger(n) ? n : null;
}

export function columnPatterns(lesson: TraceLesson, trace: CompiledTrace, rounds: Rounds, at: number): ColumnStrip[] {
  const shown = rounds.rows.filter(round => round.start < at);
  const breaks = shown.map((round, r) => r > 0 && group(round) !== group(shown[r - 1]));
  const strips: ColumnStrip[] = lesson.table.columns.map(column => {
    const charVar = column.at !== 'out' && isCharVar(trace, column.var);
    const texts = shown.map(round => { const cell = round.cells[column.id]; return !cell || cell.revealAt >= at ? null : cell.value.trim(); });
    const values = texts.map(text => (text === null ? null : read(text, charVar)));
    // A printed column is letters when every value it shows is one character that is not a digit (Relief P3: a
    // printed number over 57 is still a number).
    const printed = texts.filter((text): text is string => text !== null && text !== '' && text !== '?' && text !== '□');
    const letters = charVar || (column.at === 'out' && printed.length > 0 && printed.every(text => [...text].length === 1 && !/[0-9]/.test(text)));
    return { id: column.id, label: column.var || column.code, letters, values, breaks, pattern: null, within: false };
  });
  const grouped = !!lesson.table.outer || !!lesson.table.then;
  // "Inside each pass of the outer loop" is true only for a nested loop, not for two loops in sequence (Relief W).
  const nested = !!lesson.table.outer;
  for (const strip of strips) {
    // Keyed by column id: two columns of one variable ("line 9 -> sum", "line 12 -> sum") stay apart (Relief P3).
    const others = strip.letters ? {} : Object.fromEntries(strips.filter(other => other !== strip && !other.letters && other.label).map(other => [other.id, other.values]));
    const whole = findPattern(strip.values, others);
    if (whole && (!grouped || whole.kind === 'cycle' || whole.kind === 'same')) { strip.pattern = whole; continue; }
    if (!nested) continue;
    // Inside each outer pass: the same rule in every pass that has enough values (and at least two such passes). A pass
  // with no value inside the run keeps its gap, so "each pass" is never said across it.
    const starts = [0, ...breaks.flatMap((b, r) => (b ? [r] : []))];
    const parts = starts.map((from, k) => strip.values.slice(from, starts[k + 1] ?? strip.values.length)).filter(part => part.filter(v => v !== null).length >= PATTERN_MIN_VALUES);
    const rules = parts.map(part => findPattern(part));
    if (rules.length >= 2 && rules.every(rule => rule && sameRule(rule, rules[0]!))) { strip.pattern = rules[0]; strip.within = true; }
  }
  return strips;
}
