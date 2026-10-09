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

/** A recipe that only copies one name (`mx = my`, a carry): its filled text would be the value itself (Relief 11:37, P2 3). */
export const isCopy = (recipe: NonNullable<StageCell['recipe']>) => recipe.inputs.length === 1 && recipe.expression.trim() === recipe.inputs[0].name;

/**
 * Each cell of row `r` (an index into `rows`, the examples first): its recipe with the child's numbers put in, and the
 * mark of what the child wrote there. `chars`: the names that hold letters; `charTargets[c]`: column c holds a letter.
 * `settled(c)`: false while the child is still typing in that cell, so no mark shows for a half-typed value (P2 6).
 */
export function rowViews(recipe: StageRecipe, family: StageFamily, rows: readonly (readonly string[])[], r: number, chars: ReadonlySet<string>, charTargets: readonly boolean[], settled: (column: number) => boolean = () => true): CellView[] {
  return recipe.cells.map(cell => {
    const none: CellView = { column: cell.column, filled: '', mark: 'none' };
    if (!cell.recipe || r < 1) return none;
    const copy = isCopy(cell.recipe); const quiet = !!cell.recipe.quiet;
    const shape = copy ? { ...none, from: cell.recipe.inputs[0].from } : none;
    const values = inputValues(cell.recipe, rows, r);
    if (!values) return shape;
    // A copy's filled text would be the value; a quiet recipe's would print the lesson's trap: mark only.
    const filled = copy || quiet ? '' : family.fill(cell.recipe.expression, values, chars) ?? '';
    if (!copy && !quiet && !filled) return shape;
    const mine = norm(rows[r]?.[cell.column]);
    if (mine === '' || isDash(mine) || !settled(cell.column)) return { ...shape, filled };
    const value = family.evaluate(cell.recipe.expression, values, chars, charTargets[cell.column]);
    const mark: CellMark = value === null ? 'none' : value === mine ? 'fits' : 'look';
    return { ...shape, filled, mark };
  });
}
