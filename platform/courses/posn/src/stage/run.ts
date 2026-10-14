// One row of the child's table as "What the code does" explains it (stage/model.ts), for any language: the family puts
// the child's own numbers into each cell's recipe and works it out. The mark says only whether the child's value fits
// (the Owner, 9 Oct 10:43: "Yes, check each value"); the worked-out value is never returned to the screen.
import { isDash, norm } from '../trace-core.ts';
import type { CellMark, CellView, StageCell, StageEvaluate, StageRecipe } from './model.ts';

/** How a family puts values into an expression for the screen ("mx+my" -> "3+5"); null when a value is missing. */
export type StageFill = (expression: string, values: Readonly<Record<string, string>>, chars: ReadonlySet<string>) => string | null;
/** A family's truth of a check with values put in (C: non-zero), or null when it cannot be worked out. */
export type StageHolds = (check: string, values: Readonly<Record<string, string>>, chars: ReadonlySet<string>) => boolean | null;
export interface StageFamily { evaluate: StageEvaluate; holds: StageHolds; fill: StageFill }

/** The child's values for a recipe's inputs in row `r`, or null when one is blank, a dash, or before the first row. */
export function inputValues(recipe: NonNullable<StageCell['recipe']>, rows: readonly (readonly string[])[], r: number): Record<string, string> | null {
  const values: Record<string, string> = {};
  for (const input of recipe.inputs) {
    const at = r + input.from.row;
    const value = at < 0 ? '' : norm(rows[at]?.[input.from.column]);
    if (value === '' || isDash(value)) return null;
    values[input.name] = value;
  }
  return values;
}

/** A sent box's mark (true: it matched the real run), or null when the box was not sent or has changed since. */
export const sentMark = (recipe: StageRecipe, r: number, column: number): boolean | null => recipe.sent?.[r]?.[column] ?? null;

/** A recipe that only copies one name (`mx = my`, a carry): its filled text would be the value itself (Relief 11:37, P2 3). */
export const isCopy = (recipe: NonNullable<StageCell['recipe']>) => recipe.inputs.length === 1 && recipe.expression.trim() === recipe.inputs[0].name;

/**
 * True when row `r` (an index into rows) is past the loop's end, decided from the row before (Relief 14:19 P2 5): a plain
 * loop's check is false for the value its recipe gives from the row before (never the child's own value in this row, so
 * a wrong 13 is a look again, not an ending); a nested table's inner check is false at the row before's end and so is
 * the outer one (Relief 12:39 P2 2: such a row never runs; how many rows there are is the trap in those lessons).
 */
export function pastEnd(recipe: StageRecipe, family: StageFamily, rows: readonly (readonly string[])[], r: number, chars: ReadonlySet<string>, charTargets: readonly boolean[] = []): boolean {
  const loop = recipe.loop;
  if (!loop || loop.boxed || r < 1) return false;
  const value = (row: number, column: number) => norm(rows[row]?.[column]);
  if (!loop.next) {
    const step = recipe.cells[loop.column]?.recipe;
    if (!step || step.inputs.some(input => input.from.row === 0)) return false;
    const values = inputValues(step, rows, r);
    const due = values && family.evaluate(step.expression, values, chars, !!charTargets[loop.column]);
    return !!due && family.holds(loop.check, { [loop.name]: due }, chars) === false;
  }
  if (!loop.outer || !loop.outerNext) return false;
  const outer = recipe.cells.findIndex(cell => cell.kind === 'start' && cell.target === loop.outer);
  const values = { [loop.name]: value(r - 1, loop.column), [loop.outer]: outer >= 0 ? value(r - 1, outer) : '' };
  if (Object.values(values).some(each => !each || isDash(each))) return false;
  return family.holds(loop.next, values, chars) === false && family.holds(loop.outerNext, values, chars) === false;
}

/**
 * Each cell of row `r` (an index into `rows`, the examples first): its recipe with the child's numbers put in, and the
 * mark of what the child wrote there. `chars`: the names that hold letters; `charTargets[c]`: column c holds a letter.
 * `settled(c)`: false while the child is still typing in that cell, so no mark shows for a half-typed value (P2 6).
 */
export function rowViews(recipe: StageRecipe, family: StageFamily, rows: readonly (readonly string[])[], r: number, chars: ReadonlySet<string>, charTargets: readonly boolean[], settled: (column: number) => boolean = () => true): CellView[] {
  const past = pastEnd(recipe, family, rows, r, chars, charTargets);
  return recipe.cells.map(cell => {
    const none: CellView = { column: cell.column, filled: '', mark: 'none' };
    if (!cell.recipe && r >= 1) {
      // A box the code alone cannot check: its mark comes only from the answer the child sent (recipe.sent), never live.
      const sent = sentMark(recipe, r, cell.column); const mine = norm(rows[r]?.[cell.column]);
      return sent === null || mine === '' || !settled(cell.column) ? none : { ...none, mark: sent ? 'fits' : 'look' };
    }
    if (!cell.recipe || r < 1) return none;
    const copy = isCopy(cell.recipe); const quiet = !!cell.recipe.quiet;
    const shape = copy ? { ...none, from: cell.recipe.inputs[0].from } : none;
    const values = inputValues(cell.recipe, rows, r);
    if (!values) return shape;
    // A copy's filled text would be the value; a quiet recipe's would print the lesson's trap: mark only.
    const filled = copy || quiet ? '' : family.fill(cell.recipe.expression, values, chars) ?? '';
    if (!copy && !quiet && !filled) return shape;
    const mine = norm(rows[r]?.[cell.column]);
    // No mark while the child types in this cell or in a cell of this row it reads (Relief 12:39 P3: no flicker), nor in a
    // row past the loop's end, except a plain loop's own cell: the value that ends the loop is checked too (P2 5).
    const waiting = !settled(cell.column) || cell.recipe.inputs.some(input => input.from.row === 0 && !settled(input.from.column));
    const ends = past && !(recipe.loop && !recipe.loop.next && cell.column === recipe.loop.column);
    // A dash (the line did not run in this row) has no sum to check; with every box checkable (recipe.sent) the real run
    // says whether a dash belongs there, so a row with a dash can be finished right too.
    const dashed = isDash(mine) && !waiting && !ends ? sentMark(recipe, r, cell.column) : null;
    if (dashed !== null) return { ...shape, filled, mark: dashed ? 'fits' : 'look' };
    if (mine === '' || isDash(mine) || waiting || ends) return { ...shape, filled };
    const value = family.evaluate(cell.recipe.expression, values, chars, charTargets[cell.column]);
    const mark: CellMark = value === null ? 'none' : value === mine ? 'fits' : 'look';
    return { ...shape, filled, mark };
  });
}

/**
 * The value a variable holds at column `col` of row `r`: the latest of its cells up to there; before its first cell in
 * the row, that row's own row-start cell (the child's value, or ?); else, only where the code carries it from the row
 * before (recipe.carry), the row before's value (Relief 12:39 P2 1: never a carry the lesson withholds).
 */
export function valueAt(recipe: StageRecipe, rows: readonly (readonly string[])[], name: string, r: number, col: number): { value: string; carried: boolean } {
  for (let c = col; c >= 0; c--) if (recipe.cells[c].target === name) return { value: norm(rows[r]?.[c]), carried: false };
  const start = recipe.cells.findIndex(cell => cell.kind === 'start' && cell.target === name);
  if (start >= 0) return { value: norm(rows[r]?.[start]), carried: false };
  const from = recipe.carry[name];
  return from ? { value: norm(rows[r - 1]?.[from.column]), carried: true } : { value: '', carried: true };
}
