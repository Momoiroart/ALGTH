// The renderer's whole input (Lantern Isles v2 plan 3.0 and 5.1): the scene model with every text checked against
// what may be drawn, and the kind of neutral act a commit plays. A 2D, 3D or sprite renderer reads only this, never the
// recipe, the rows or the run. Only type imports: this module has no import path to the trace, the run or the answer
// (stage.test checks it), so nothing a renderer reads can carry a derived value.
import type { SceneModel } from './scene.ts';
import type { StageRecipe } from './model.ts';

export type World = Readonly<Omit<SceneModel, 'allowed'>>;

/**
 * The neutral act a commit plays (plan 3.0): chosen by the column alone, so it is the same act, length, pose and sound for
 * any value, right or wrong. step: the loop's own variable moves on (the garden plants, the train chugs); outer: the
 * outer loop moves on (a new bed's stake); work: any other line runs (one water drip).
 */
export type Act = 'step' | 'outer' | 'work';
export function actOf(recipe: Pick<StageRecipe, 'cells' | 'loop' | 'ends'>, column: number): Act {
  const cell = recipe.cells[column];
  if (!cell) return 'work';
  if (cell.kind === 'start' && recipe.loop?.outer && cell.target === recipe.loop.outer) return 'outer';
  return column === (recipe.loop?.column ?? recipe.ends?.column) ? 'step' : 'work';
}

/** The model as a renderer may see it: any text with a numeral that is neither the child's own nor a code literal reads "?". */
export function worldOf(model: SceneModel): World {
  // A numeral is a run of digits not inside a name (ch1's 1 is part of the name, not a number).
  const safe = (text: string) => ([...text.matchAll(/(?<![A-Za-z_\d])\d+/g)].every(match => model.allowed.has(match[0])) ? text : '?');
  const { allowed: _allowed, ...rest } = model;
  return Object.freeze({
    ...rest,
    holders: model.holders.map(holder => ({ ...holder, text: safe(holder.text) })),
    tray: model.tray && { ...model.tray, text: safe(model.tray.text) },
    index: model.index && { ...model.index, text: safe(model.index.text), values: model.index.values.map(safe) },
    beds: model.beds.map(bed => ({ ...bed, key: safe(bed.key) })),
    plate: safe(model.plate),
  });
}
