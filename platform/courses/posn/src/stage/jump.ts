// "Too many rounds to write? Jump" (the Owner, 9 Oct 11:53): a far round's value, checked against the child's own
// rows run forward by the recipes ("tell them if they get it right but not giving it away. considers self learning").
// The worked-out far value never leaves this file: checkJump returns right, look, past or none, nothing else. It runs
// only the child's rows and the code's recipes (stage/model.ts), never the computer's run, for any family.
import { isDash, norm } from '../trace-core.ts';
import type { StageRecipe } from './model.ts';
import type { StageFamily } from './run.ts';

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

export type JumpResult = 'right' | 'look' | 'past' | 'none';

/**
 * Whether `value` is what column `column` holds in round `round` (1-based), running the child's rows forward from their
 * last full row through the recipes. 'past': the loop's check is false before that round; 'none': it cannot be worked
 * out here (no recipe for a column, a value the family cannot work out, or too far).
 */
export function checkJump(recipe: StageRecipe, family: StageFamily, rows: readonly (readonly string[])[], round: number, column: number, value: string, chars: ReadonlySet<string>, charTargets: readonly boolean[]): JumpResult {
  const mine = norm(value);
  const base = lastFull(rows);
  if (!canJump(recipe) || base < 0 || !mine || round < 1 || round - 1 - base > JUMP_LIMIT) return 'none';
  if (round - 1 <= base) return norm(rows[round - 1][column]) === mine ? 'right' : 'look';
  let before = rows[base].map(cell => norm(cell));
  for (let r = base + 1; r <= round - 1; r++) {
    const row: string[] = [];
    for (const cell of recipe.cells) {
      const values: Record<string, string> = {};
      for (const input of cell.recipe!.inputs) values[input.name] = input.from.row === -1 ? before[input.from.column] : row[input.from.column];
      if (Object.values(values).some(each => each === undefined || each === '')) return 'none';
      const next = family.evaluate(cell.recipe!.expression, values, chars, charTargets[cell.column]);
      if (next === null) return 'none';
      row[cell.column] = next;
    }
    // The loop's check at the new row's start: a round the loop never reaches.
    const loop = recipe.loop;
    if (loop && !loop.boxed && !loop.next) {
      const holds = family.holds(loop.check, { [loop.name]: row[loop.column] }, chars);
      if (holds === false) return 'past';
    }
    before = row;
  }
  return before[column] === mine ? 'right' : 'look';
}

/**
 * The rule a column's values follow in the child's own rows (the Owner, 9 Oct 12:40: "the Math solution that help
 * finding the value between loop is now must be telling"): a steady change, the two before added, a change that grows
 * by the same step each round, or a steady multiply; null when no such rule shows in the last few rows.
 */
export type JumpRule =
  | { kind: 'step'; d: number }
  | { kind: 'two' }
  | { kind: 'grow'; c: number; e: number }
  | { kind: 'times'; r: number };
export function ruleOf(values: readonly number[]): JumpRule | null {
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
/**
 * The far round's value as a sum the child can work out on the scratch paper, from their last full row: `last` is that
 * row's value, `k` the jumps from it. In C's own operators (the scratch paper reads them); null for a rule with no
 * short sum (the two before added, a multiply: the scratch paper cannot raise to a power).
 */
export function farSum(rule: JumpRule, last: number, k: number): string | null {
  const signed = (n: number) => (n < 0 ? `(${n})` : String(n));
  if (rule.kind === 'step') return `${signed(last)} + ${k} * ${signed(rule.d)}`;
  if (rule.kind === 'grow') return `${signed(last)} + ${k} * ${signed(rule.c)} + ${signed(rule.e)} * ${k} * ${k + 1} / 2`;
  return null;
}
