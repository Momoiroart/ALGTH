// "Too many rounds to write? Jump" (the Owner, 9 Oct 11:53): a far round's value, checked against the child's own
// rows run forward by the recipes ("tell them if they get it right but not giving it away. considers self learning").
// The worked-out far value never leaves this file: checkJump returns right, look, fix or none, nothing else. It runs
// only the child's rows and the code's recipes (stage/model.ts), never the computer's run, for any family, and never
// reads the loop's check (Relief 14:19 P1 1: where the loop stops is the trap in several lessons).
import { isDash, norm } from '../trace-core.ts';
import type { StageRecipe } from './model.ts';
import { rowViews, type StageFamily } from './run.ts';

/** The most rounds the check runs forward: a far round past this is not checked. */
export const JUMP_LIMIT = 1000;

/** Every column has a recipe, so a whole row can be worked out from the row before (and, in a row, from earlier cells). */
export const canJump = (recipe: StageRecipe) => recipe.cells.length > 0 && recipe.cells.every(cell => !!cell.recipe);

/** The last row the child filled in completely (an index into rows, examples first), or -1. */
export function lastFull(rows: readonly (readonly string[])[]): number {
  for (let r = rows.length - 1; r >= 0; r--) if (rows[r].every(cell => { const value = norm(cell); return value !== '' && !isDash(value); })) return r;
  return -1;
}

/** Each column's change from row to row over the child's last few full rows, for the jump panel ("+1 +1 +2"); '' when not numbers. */
export function changes(rows: readonly (readonly string[])[], upTo: number, count = 3): string[][] {
  const width = rows[0]?.length ?? 0;
  return Array.from({ length: width }, (_, c) => {
    const out: string[] = [];
    for (let r = Math.max(1, upTo - count + 1); r <= upTo; r++) {
      const a = norm(rows[r - 1]?.[c]), b = norm(rows[r]?.[c]);
      if (!/^-?\d+$/.test(a) || !/^-?\d+$/.test(b)) return [];
      const d = Number(b) - Number(a); out.push(d > 0 ? `+${d}` : d < 0 ? `−${-d}` : '0');
    }
    return out;
  });
}

/**
 * 'right' / 'look': the far value fits, or not; 'fix': a row the child wrote needs a look again first (the run would start
 * from a wrong row); 'none': it cannot be worked out here (no recipe for a column, a value the family cannot work out, or
 * too far). Never "past the end": the loop's check is never evaluated here (Relief 14:19 P1 1, the round count is the
 * trap in several lessons), so no answer depends on where the loop stops.
 */
export type JumpResult = 'right' | 'look' | 'fix' | 'none';

/** The first of the child's rows (examples excluded) up to `upTo` with a value marked look again, or -1. */
export function firstLook(recipe: StageRecipe, family: StageFamily, rows: readonly (readonly string[])[], example: number, upTo: number, chars: ReadonlySet<string>, charTargets: readonly boolean[]): number {
  for (let r = Math.max(1, example); r <= upTo; r++) if (rowViews(recipe, family, rows, r, chars, charTargets).some(view => view.mark === 'look')) return r;
  return -1;
}

/**
 * The rows after `base` as the recipes work them out from the child's row `base`, `steps` of them (each a row of
 * values), or null when a value cannot be worked out. The loop's check is not read: the rows go on past its end.
 */
export function runForward(recipe: StageRecipe, family: StageFamily, rows: readonly (readonly string[])[], base: number, steps: number, chars: ReadonlySet<string>, charTargets: readonly boolean[]): string[][] | null {
  if (!canJump(recipe) || base < 0) return null;
  const out: string[][] = [];
  let before = rows[base].map(cell => norm(cell));
  for (let step = 0; step < steps; step++) {
    const row: string[] = [];
    for (const cell of recipe.cells) {
      const values: Record<string, string> = {};
      for (const input of cell.recipe!.inputs) values[input.name] = input.from.row === -1 ? before[input.from.column] : row[input.from.column];
      if (Object.values(values).some(each => each === undefined || each === '')) return null;
      const next = family.evaluate(cell.recipe!.expression, values, chars, charTargets[cell.column]);
      if (next === null) return null;
      row[cell.column] = next;
    }
    out.push(row);
    before = row;
  }
  return out;
}

/**
 * Whether `value` is what column `column` holds in round `round` (1-based), running the child's rows forward from their
 * last full row through the recipes. Only from rows that fit (Relief 14:19 P2 4): a wrong row gives 'fix'.
 */
export function checkJump(recipe: StageRecipe, family: StageFamily, rows: readonly (readonly string[])[], example: number, round: number, column: number, value: string, chars: ReadonlySet<string>, charTargets: readonly boolean[]): JumpResult {
  const mine = norm(value);
  const base = lastFull(rows);
  if (!canJump(recipe) || base < 0 || !mine || round < 1 || round - 1 - base > JUMP_LIMIT) return 'none';
  if (firstLook(recipe, family, rows, example, base, chars, charTargets) >= 0) return 'fix';
  if (round - 1 <= base) return norm(rows[round - 1][column]) === mine ? 'right' : 'look';
  const ahead = runForward(recipe, family, rows, base, round - 1 - base, chars, charTargets);
  if (!ahead) return 'none';
  return ahead[ahead.length - 1][column] === mine ? 'right' : 'look';
}

/**
 * The rule a column's values follow in the child's own rows (the Owner, 9 Oct 12:40: "the Math solution that help
 * finding the value between loop is now must be telling"): a steady change, the two before added, a change that grows
 * by the same step each round, or a steady multiply; null when no such rule shows in the last few rows. Else a cycle
 * (Relief's 21:28 audit: 2564 Q2, Q6, 2567m Q6): the changes repeat every k rounds (2 to 6), seen twice in a row in the
 * child's rows; `deltas` is one cycle of changes, starting with the change to the next round.
 */
export type JumpRule =
  | { kind: 'step'; d: number }
  | { kind: 'two' }
  | { kind: 'grow'; c: number; e: number }
  | { kind: 'times'; r: number }
  | { kind: 'cycle'; deltas: number[] };
export function ruleOf(values: readonly number[]): JumpRule | null {
  // A cycle first (Relief 23:23 P2 1): +1, +1, +1, +1, -4 repeated must not read as "+1 each round" off the last five.
  // cycleOf never matches a steady change, the two before added, a growing change or a multiply.
  const cycle = cycleOf(values);
  if (cycle) return cycle;
  const v = values.slice(-5);
  if (v.length < 3) return null;
  const d = v.slice(1).map((x, k) => x - v[k]);
  if (d.every(x => x === d[0])) return { kind: 'step', d: d[0] };
  if (v.length >= 4 && v.slice(2).every((x, k) => x === v[k] + v[k + 1])) return { kind: 'two' };
  const e = d.slice(1).map((x, k) => x - d[k]);
  if (v.length >= 4 && e.every(x => x === e[0]) && e[0] !== 0) return { kind: 'grow', c: d[d.length - 1], e: e[0] };
  if (v.every(x => x !== 0) && v.slice(1).every((x, k) => x % v[k] === 0)) {
    const r = v[1] / v[0];
    if (r !== 1 && v.slice(1).every((x, k) => x === v[k] * r)) return { kind: 'times', r };
  }
  return null;
}
/** The shortest cycle of 2 to 6 changes that the child's last two cycles both follow (not one steady change). */
function cycleOf(values: readonly number[]): JumpRule | null {
  const d = values.slice(1).map((x, k) => x - values[k]);
  for (let k = 2; k <= 6; k++) {
    if (d.length < 2 * k) break;
    const last = d.slice(-k), before = d.slice(-2 * k, -k);
    if (last.every((x, i) => x === before[i]) && last.some(x => x !== last[0])) return { kind: 'cycle', deltas: last };
  }
  return null;
}
/**
 * The far round's value as a sum the child can work out on the scratch paper, from their last full row: `last` is that
 * row's value, `k` the jumps from it. In C's own operators (the scratch paper reads them); null for a rule with no
 * short sum (the two before added, a multiply: the scratch paper cannot raise to a power).
 */
export function farSum(rule: JumpRule, last: number, k: number): string | null {
  const signed = (n: number) => (n < 0 ? `(${n})` : String(n));
  // Brackets show what is worked out first (the Owner, 10 Oct 12:57): "4 + (61 × 1)".
  if (rule.kind === 'step') return `${signed(last)} + (${k} * ${signed(rule.d)})`;
  if (rule.kind === 'grow') return `${signed(last)} + (${k} * ${signed(rule.c)}) + (${signed(rule.e)} * ${k} * ${k + 1} / 2)`;
  if (rule.kind === 'cycle') {
    // Whole cycles of the changes, then the first few changes of one more cycle.
    const n = rule.deltas.length, whole = Math.floor(k / n), rest = rule.deltas.slice(0, k % n);
    const cycle = rule.deltas.reduce((total, x) => total + x, 0);
    return [signed(last), ...(whole ? [`(${whole} * ${signed(cycle)})`] : []), ...rest.map(signed)].join(' + ');
  }
  return null;
}

/** The values a rule gives for the `k` rounds after the child's `values` (numbers, as C would print them when exact). */
export function ruleAhead(rule: JumpRule, values: readonly number[], k: number): number[] {
  const out: number[] = [];
  let a = values[values.length - 2] ?? 0, b = values[values.length - 1] ?? 0, change = b - a;
  for (let step = 0; step < k; step++) {
    const next = rule.kind === 'step' ? b + rule.d
      : rule.kind === 'two' ? a + b
      : rule.kind === 'grow' ? b + (change += rule.e)
      : rule.kind === 'cycle' ? b + rule.deltas[step % rule.deltas.length]
      : b * rule.r;
    out.push(next); a = b; b = next;
  }
  return out;
}

/**
 * True only when the code, run forward by the recipes from the child's last full row, gives the rule's value in column
 * `column` at every round up to `k` rounds on (Relief 14:19 P1 3): then the card may say "So". A rule read off the
 * child's numbers alone can miss the loop's shape (a nested loop starting over), so otherwise it is a guess to test.
 */
export function ruleAgrees(recipe: StageRecipe, family: StageFamily, rows: readonly (readonly string[])[], example: number, column: number, rule: JumpRule, values: readonly number[], k: number, chars: ReadonlySet<string>, charTargets: readonly boolean[]): boolean {
  const base = lastFull(rows);
  if (k < 1 || k > JUMP_LIMIT || firstLook(recipe, family, rows, example, base, chars, charTargets) >= 0) return false;
  const ahead = runForward(recipe, family, rows, base, k, chars, charTargets);
  if (!ahead) return false;
  const expected = ruleAhead(rule, values, k);
  return expected.every((value, step) => Number.isSafeInteger(value) && ahead[step][column] === String(value));
}

/**
 * Feedback for a box the stage cannot check (the Owner, 10 Oct 06:45: never silence a child): 'saved' for any value, the
 * same sign whatever is typed (so it is never an answer oracle), or 'pattern' when the value continues the child's OWN
 * earlier rows in that column by a rule (ruleOf on their numbers: a steady step, a cycle, ...). It never uses the computer's
 * run and never says right; null for a blank box.
 */
export function softMark(rows: readonly (readonly string[])[], row: number, col: number): 'saved' | 'pattern' | null {
  const value = norm(rows[row]?.[col]);
  if (!value) return null;
  const before = rows.slice(0, row).map(each => norm(each[col]));
  if (/^-?\d+$/.test(value) && before.length >= 3 && before.every(each => /^-?\d+$/.test(each))) {
    const numbers = before.map(Number); const rule = ruleOf(numbers);
    if (rule && String(ruleAhead(rule, numbers, 1)[0]) === value) return 'pattern';
  }
  return 'saved';
}
