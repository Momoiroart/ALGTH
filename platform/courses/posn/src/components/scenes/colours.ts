// One colour per variable, shared by the game's characters and the table's column heads (Relief's 07:06 notes from the
// reference videos: the same value shows in the same colour in both views). In the order the variables appear.
import type { StageRecipe } from '../../stage/model.ts';

export const VAR_COLOURS = ['#b9a2ff', '#7ee2c6', '#ffb38a', '#8fc4ff', '#ffd36e', '#f59fcf'];

/** Each variable's colour, by its first appearance among the recipe's cells (the game's own order). */
export function colourMap(recipe: StageRecipe): Map<string, string> {
  const names = [...new Set(recipe.cells.map(cell => cell.target).filter(Boolean))];
  return new Map(names.map((name, k) => [name, VAR_COLOURS[k % VAR_COLOURS.length]]));
}
