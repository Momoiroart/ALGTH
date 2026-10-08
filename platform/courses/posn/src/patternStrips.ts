// The data behind the pattern strips: one entry per column of the computer's table, with the values the table shows
// at replay step `at` (null where it shows none yet, or the pass had none) and the rule they follow so far.
import { isCharVar, type Round, type Rounds } from './trace-core.ts';
import { findPattern, followsWithin, PATTERN_MIN_VALUES, type Pattern } from './patterns.ts';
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
/** Letters only move along the alphabet, stay or repeat: a growing or multiplied character code says nothing (Relief P3 3). */
const letterRule = (pattern: Pattern | null) => (pattern && ['same', 'step', 'cycle'].includes(pattern.kind) ? pattern : null);
/** Two passes follow the same rule: equal rules, or both 'same' (each pass keeps its own value, like the outer variable). */
const sameRule = (a: Pattern, b: Pattern) => (a.kind === 'same' && b.kind === 'same') || JSON.stringify(a) === JSON.stringify(b);

/** A cell as a number: an integer, or one letter as its character code; null for anything else. */
export function readCell(value: string, letters: boolean): number | null {
  const text = value.trim();
  // '?' (unset) and '□' (a boxed value not shown yet, E21) are never values to draw.
  if (text === '' || text === '?' || text === '□') return null;
  if (letters || (text.length === 1 && !/[0-9]/.test(text))) return text.length === 1 ? text.charCodeAt(0) : null;
  const n = Number(text);
  return Number.isInteger(n) ? n : null;
}

/**
 * Where a value sits between the strip's lowest and highest, from 0 to 1: numbers from 0 (or below it), letters from just
 * under the lowest letter shown, so a run of letters is not drawn flat. The replay's strips and the lesson's "Crack the
 * pattern" bars share it, so the two drawings never disagree.
 */
export function barScale(known: readonly number[], letters: boolean): (value: number) => number {
  const low = letters && known.length ? Math.min(...known) - 1 : Math.min(0, ...known), high = Math.max(low + 1, ...known);
  return value => (value - low) / (high - low || 1);
}

export function columnPatterns(lesson: TraceLesson, trace: CompiledTrace, rounds: Rounds, at: number): ColumnStrip[] {
  const shown = rounds.rows.filter(round => round.start < at);
  const breaks = shown.map((round, r) => r > 0 && group(round) !== group(shown[r - 1]));
  const strips: ColumnStrip[] = lesson.table.columns.map(column => {
    const charVar = column.at !== 'out' && isCharVar(trace, column.var);
    const texts = shown.map(round => { const cell = round.cells[column.id]; return !cell || cell.revealAt >= at ? null : cell.value.trim(); });
    const values = texts.map(text => (text === null ? null : readCell(text, charVar)));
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
    // Keyed by column id: two columns of one variable ("sum (line 9)", "sum (line 12)") stay apart (Relief P3).
    const others = strip.letters ? {} : Object.fromEntries(strips.filter(other => other !== strip && !other.letters && other.label).map(other => [other.id, other.values]));
    const found = findPattern(strip.values, others), whole = strip.letters ? letterRule(found) : found;
    if (whole && (!grouped || whole.kind === 'cycle' || whole.kind === 'same')) { strip.pattern = whole; continue; }
    if (!nested) continue;
    // Inside each outer pass: the same rule in every pass that has enough values (and at least two such passes). A pass
  // with no value inside the run keeps its gap, so "each pass" is never said across it.
    const starts = [0, ...breaks.flatMap((b, r) => (b ? [r] : []))];
    const all = starts.map((from, k) => strip.values.slice(from, starts[k + 1] ?? strip.values.length));
    const parts = all.filter(part => part.filter(v => v !== null).length >= PATTERN_MIN_VALUES);
    const rules = parts.map(part => (strip.letters ? letterRule(findPattern(part)) : findPattern(part)));
    const rule = rules[0];
    if (!rule || rules.length < 2 || !rules.every(other => other && sameRule(other, rule))) continue;
    // Every outer pass with two or more values must follow it too, not only the long ones (Relief 9 Oct 00:30 P3 1);
    // a pass with no value inside its run allows only "stays".
    const holds = all.every(part => {
      const known = part.filter((v): v is number => v !== null);
      if (known.length < 2) return true;
      const first = part.findIndex(v => v !== null), last = part.length - 1 - [...part].reverse().findIndex(v => v !== null);
      return (rule.kind === 'same' || !part.slice(first, last + 1).includes(null)) && followsWithin(rule, known);
    });
    if (holds) { strip.pattern = rule; strip.within = true; }
  }
  return strips;
}
