// Patterns in a long loop (Owner, 8 Oct: "we need more way to teach a pattern recognizing than textdump ... the one that
// need more than 10 times loop"). The replay draws each column of the computer's table as a strip, one bar per pass,
// and, once the whole loop has played, names the rule the values follow (Relief 8 Oct 23:50 U: a rule read from the
// passes so far can be broken by the next pass, right where a learner is checking their paper).
// Every value comes from the compiled trace; this file only compares them.

/** Strips and patterns appear from this many passes on: a short table is easy to read as it is. */
export const PATTERN_MIN_PASSES = 11;
/** A rule is named only once it has held this many times in a row. */
export const PATTERN_MIN_VALUES = 4;

export type Pattern =
  | { kind: 'same'; value: number }
  | { kind: 'step'; by: number }
  | { kind: 'adds'; column: string; shift: 0 | 1 }
  | { kind: 'growing'; first: number; change: number }
  | { kind: 'times'; by: number }
  | { kind: 'cycle'; period: number; values: number[] };

const allNumbers = (values: (number | null)[]): values is number[] => values.every(value => value !== null);
const diffs = (values: number[]) => values.slice(1).map((value, k) => value - values[k]);
const sameAll = (values: number[]) => values.every(value => value === values[0]);

/**
 * Whether a short run of known values (one outer pass, in order) follows a rule named inside each outer pass. 'same'
 * there means each outer pass keeps its own value. 'adds' is never named inside an outer pass.
 */
export function followsWithin(pattern: Pattern, values: number[]): boolean {
  switch (pattern.kind) {
    case 'same': return sameAll(values);
    case 'step': return values.every((value, k) => k === 0 || value - values[k - 1] === pattern.by);
    case 'growing': return values.every((value, k) => k === 0 || value - values[k - 1] === pattern.first + (k - 1) * pattern.change);
    case 'times': return values.every((value, k) => k === 0 || value === values[k - 1] * pattern.by);
    case 'cycle': return values.every((value, k) => value === pattern.values[k % pattern.period]);
    case 'adds': return false;
  }
}

/**
 * The rule the known values follow, or null. `values` are one column's values pass by pass (null where the pass had
 * none); `others` are the other columns' by column id, for "adds i each pass". Every known value counts: a gap is skipped, never
 * read as the end, so a rule is never named from the first passes alone. "adds" needs no gap, since it pairs passes.
 */
export function findPattern(values: (number | null)[], others: Record<string, (number | null)[]> = {}): Pattern | null {
  const lastKnown = values.reduce<number>((last, value, k) => (value === null ? last : k), -1);
  const firstKnown = values.findIndex(value => value !== null);
  // A pass without a value inside the run: "each pass" would be untrue there, so only "stays" may be named (Relief P3).
  const gaps = firstKnown >= 0 && values.slice(firstKnown, lastKnown + 1).includes(null);
  // "adds" pairs pass k with the other column's pass k, so it needs a value from the first pass on.
  const aligned = firstKnown === 0 && !gaps;
  const known = values.filter((value): value is number => value !== null);
  if (known.length < PATTERN_MIN_VALUES || !allNumbers(known)) return null;
  if (sameAll(known)) return { kind: 'same', value: known[0] };
  if (gaps) return null;
  const d = diffs(known);
  if (sameAll(d)) return { kind: 'step', by: d[0] };
  // Adds another column: the change each pass is that column's value in the same pass or the pass before.
  for (const [column, other] of aligned ? Object.entries(others) : []) {
    for (const shift of [0, 1]) {
      const fits = d.every((change, k) => { const value = other[k + 1 - shift]; return value !== null && value !== undefined && value === change; });
      if (fits && !sameAll(d)) return { kind: 'adds', column, shift: shift as 0 | 1 };
    }
  }
  const dd = diffs(d);
  if (d.length >= PATTERN_MIN_VALUES - 1 && sameAll(dd)) return { kind: 'growing', first: d[0], change: dd[0] };
  if (known.every(value => value !== 0)) {
    const ratio = known[1] / known[0];
    if (Number.isInteger(ratio) && Math.abs(ratio) > 1 && known.every((value, k) => k === 0 || value === known[k - 1] * ratio)) return { kind: 'times', by: ratio };
  }
  for (let period = 2; period <= 6 && period * 2 <= known.length; period++) {
    if (known.every((value, k) => k < period || value === known[k - period])) return { kind: 'cycle', period, values: known.slice(0, period) };
  }
  return null;
}
