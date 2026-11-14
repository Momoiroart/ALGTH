// P9 (Owner 13 Nov GO): "guess first" trace practice in the line runner. Before the next line runs, the child may guess
// what one box will hold after it. Every choice is a value from the recorded CPython trace (the box's value now, its
// value as text or as a number, other values it takes in this run, another box's value), never a made-up one. Practice
// only: nothing is graded, scored or saved.
import { shownValue } from '../trace-core.ts';
import type { PyRunnerStep } from '../pysteps/types.ts';

export interface LineGuess {
  /** The line that runs next (the line shown now). */
  line: number;
  /** The box the question asks about. */
  name: string;
  /** What the box holds after the line, as the boxes show it. */
  right: string;
  /** 2 or 3 choices, the right one among them, in a fixed shuffled order. */
  options: readonly string[];
}

const MAX_VALUE = 32;
/** Values a child cannot guess from the code: functions, classes and objects (their addresses change by run). */
const guessable = (value: string) => value.length <= MAX_VALUE && !/^(function |class )|object$/.test(value);
/** The classic HKICO trap: '5' (text) and 5 (a number) look alike in a box but are not the same. */
function twin(value: string): string | undefined {
  const text = /^'(-?\d+(?:\.\d+)?)'$/.exec(value);
  if (text) return text[1];
  if (/^-?\d+(?:\.\d+)?$/.test(value)) return `'${value}'`;
  return undefined;
}
/** A small stable hash, so the order is the same on every visit and the right choice is not always first. */
function rank(value: string, seed: number) {
  let hash = seed * 31 + 7;
  for (let i = 0; i < value.length; i++) hash = (hash * 33 + value.charCodeAt(i)) % 1_000_003;
  return hash;
}

/** The guess before step `at` moves to `at + 1`, or nothing when the line changes no box worth guessing. */
export function lineGuess(steps: readonly PyRunnerStep[], at: number): LineGuess | undefined {
  const now = steps[at];
  const after = steps[at + 1];
  if (!now || !after || !now.line) return undefined;
  // A call or a return swaps the boxes for another frame's: the change is not this line's alone.
  if ((now.frame ?? 0) !== (after.frame ?? 0) || (now.depth ?? 0) !== (after.depth ?? 0)) return undefined;
  const name = Object.keys(after.vars).find(key => now.vars[key] !== after.vars[key] && guessable(shownValue(after.vars[key]!)));
  if (!name) return undefined;
  const right = shownValue(after.vars[name]!);
  const others: string[] = [];
  const add = (value: string | undefined) => {
    if (value === undefined) return;
    const shown = shownValue(value);
    if (shown !== right && guessable(shown) && !others.includes(shown)) others.push(shown);
  };
  add(now.vars[name]);
  const pair = twin(right);
  if (pair !== undefined) add(pair);
  // The box's other values in this run, nearest step first.
  const seen = steps.map((step, index) => ({ value: step.vars[name], distance: Math.abs(index - at) }))
    .filter(item => item.value !== undefined).sort((a, b) => a.distance - b.distance);
  for (const item of seen) add(item.value);
  for (const [key, value] of Object.entries(after.vars)) if (key !== name) add(value);
  if (!others.length) return undefined;
  const options = [right, ...others.slice(0, 2)].sort((a, b) => rank(a, at) - rank(b, at));
  return { line: now.line, name, right, options };
}

const KEY = 'algth.guessFirst';
/** The switch is the child's own choice, kept on this device (off by default; private windows simply forget it). */
export function guessFirstSaved(): boolean {
  try { return typeof localStorage !== 'undefined' && localStorage.getItem(KEY) === '1'; } catch { return false; }
}
export function saveGuessFirst(on: boolean) {
  try { if (typeof localStorage !== 'undefined') localStorage.setItem(KEY, on ? '1' : '0'); } catch { /* storage blocked: the switch still works for this visit */ }
}
