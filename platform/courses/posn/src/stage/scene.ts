// The scene engine's model (Lantern Isles brief, rules R1-R7 and R10; the Owner, 10 Oct 11:13: one engine for every
// course to come). A scene draws only this: what the child has written and how it marks against the code, never the
// computer's run, the answer or the loop's bounds. It reads a StageRecipe (stage/model.ts), so any family that gives one
// (C today; Python, Scratch-style blocks, Blockly and the practical exams later) gets the same scenes. Pure: no React.
import { isDash, norm } from '../trace-core.ts';
import { softMark } from './jump.ts';
import type { CellView, StageRecipe, UnitRef } from './model.ts';
import { rowViews, valueAt, type StageFamily } from './run.ts';

/** Which primitive draws the rounds: a track of stones (one loop), a grid of beds (nested loops), a track with a pointer (an index). */
export type SceneShape = 'track' | 'grid' | 'pointer';
/** A written round: given (an example), walked (every cell fits), saved (no look again, a cell the code cannot check), look. */
export type SlotState = 'given' | 'walked' | 'saved' | 'look';
/**
 * A value's state in the scene (R4): written but not settled or not checkable yet is pending; soft marks say saved or
 * pattern; carried is a value from the row before that this row has not written yet.
 */
export type ValueMark = 'given' | 'pending' | 'fits' | 'look' | 'saved' | 'pattern' | 'carried' | 'empty';
/** The goal (R2): fogged until the child's end-check cell fits; look again shows "?", an unchecked end shows "saved". */
export type GoalState = 'fog' | 'look' | 'saved' | 'reached';

export interface SceneHolder {
  name: string;
  /** The child's own text at the chosen cell ('' when not written): the only value a holder may show. */
  text: string;
  /** 0..1: the child's number over the child's own largest number for this name so far (R5); null when not a number. */
  size: number | null;
  mark: ValueMark;
  /** The variable the chosen cell writes. */
  active: boolean;
}

export interface SceneModel {
  shape: SceneShape;
  /** The chosen round and column (examples first). */
  row: number; col: number;
  /** How many example rounds the table gives. */
  given: number;
  /** The child's committed rounds (every cell written), oldest first, with their state; at most the last six (R10). */
  slots: readonly { row: number; state: SlotState; sprout: boolean }[];
  /** Every committed round with its state (a scene that draws more than the six slots, the garden's beds, reads this). */
  rounds: readonly { row: number; state: SlotState; sprout: boolean }[];
  /** Committed rounds before the six: the "earlier rounds" strip (written rounds only). */
  earlier: readonly number[];
  /** One plain next slot, no number (R2), until the goal is reached. */
  next: boolean;
  /** The round the next slot stands for: the first one after the examples that is not committed, else the one after the table. */
  nextRow: number;
  /** Grid shape: the committed rounds grouped by the child's own outer value, in order (a bed per outer round). */
  beds: readonly { key: string; rows: readonly number[] }[];
  /** Pointer shape: the index variable, its child-written value at the chosen cell, and every value the child wrote for it. */
  index: { name: string; text: string; values: readonly string[] } | null;
  /** Mok's slot: the number of committed rounds, and nothing else (check 16). */
  mok: number;
  goal: GoalState;
  holders: readonly SceneHolder[];
  /** The chosen cell's value on its way into the scene (R4); null while the cell is blank. */
  tray: { name: string; text: string; mark: ValueMark } | null;
  /** What lights up for the chosen column: the static column -> unit map, never the branch that ran (R3). */
  unit: UnitRef | null;
  /** The chosen column's code text (R6: operation plates show code text only). */
  plate: string;
  /** Every cell of the chosen round fits (R7): the only time a round may glow or play its round sound. */
  roundComplete: boolean;
  /** Numerals a scene may draw (R5): the child's own texts and the code's literals. Anything else is derived: never drawn. */
  allowed: ReadonlySet<string>;
  /**
   * The rounds whose loop-variable cell the child has written and settled (v2 plan 3.0: "plant on action"), examples
   * excluded. Only whether the child wrote it counts, never whether it fits.
   */
  planted: readonly number[];
}

export interface SceneInput {
  recipe: StageRecipe; family: StageFamily;
  /** The child's rows, examples first. */
  rows: readonly (readonly string[])[];
  row: number; col: number; example: number;
  chars: ReadonlySet<string>; charTargets: readonly boolean[];
  /** False while the child is still typing in that column (no mark for a half-typed value). */
  settled?: (column: number) => boolean;
  /** The code as shown, one line each: its number literals are drawable (R5). */
  code?: readonly string[];
}

/** The most committed rounds drawn as slots (R10); older ones go to the earlier-rounds strip. */
export const SCENE_SLOTS = 6;

const written = (value: string | undefined) => { const text = norm(value); return text !== '' && !isDash(text); };
/** With every box checkable (recipe.sent) a dash is an answer too: the line did not run in that row. */
const filled = (value: string | undefined) => norm(value) !== '';
const numeric = (text: string) => /^-?\d+$/.test(text);

/** Single loop: a track; nested loops: a grid; a cell that reads or writes through an index: a track with a pointer. */
export function shapeOf(recipe: StageRecipe): SceneShape {
  if (recipe.loop?.next || recipe.loop?.outer) return 'grid';
  return recipe.cells.some(cell => /\w\s*\[/.test(cell.text) || /\w\s*\[/.test(cell.recipe?.expression ?? '')) ? 'pointer' : 'track';
}

/** The number literals in the code as shown (R5), without #include lines and string or char literals. */
export function codeLiterals(code: readonly string[]): Set<string> {
  const found = new Set<string>();
  for (const line of code) {
    if (/^\s*#/.test(line)) continue;
    for (const match of line.replace(/"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'/g, ' ').matchAll(/(?<![\w.])\d+(?![\w.])/g)) found.add(match[0]);
  }
  return found;
}

/** The state of a written round from its marks: look wins; walked only when every cell fits (R7); else saved. */
function slotState(views: readonly CellView[]): SlotState {
  if (views.some(view => view.mark === 'look')) return 'look';
  return views.length > 0 && views.every(view => view.mark === 'fits') ? 'walked' : 'saved';
}

/** Each round's state: examples are given, a committed child round is walked, saved or look, an unfinished one null. */
export function roundStates({ recipe, family, rows, row: r, example, chars, charTargets, settled = () => true }: SceneInput): (SlotState | null)[] {
  return rows.map((each, k) => (k < example ? 'given'
    : each.length > 0 && each.every(recipe.sent ? filled : written) ? slotState(rowViews(recipe, family, rows, k, chars, charTargets, k === r ? settled : undefined)) : null));
}

export function sceneModel(input: SceneInput): SceneModel {
  const { recipe, family, rows, row: r, col, example, chars, charTargets, settled = () => true, code = [] } = input;
  const viewsOf = (row: number) => rowViews(recipe, family, rows, row, chars, charTargets, row === r ? settled : undefined);
  const states = roundStates(input);
  // A seed sprouts (brief 1.2) when every box the code can check fits (and there is one); a look again never sprouts. The
  // boxes it cannot check are the printed answer and values only an inner loop decides (2564 Q1's x): R7's walked waits for
  // them, the plant does not. A line that reads them is checked with the child's own values (stage/c.ts sameRowSource: 2564
  // Q1's sum = sum + x), so a wrong sum is a look again, never a sprout (Relief 16:39 P2 17 and 21).
  const checkable = recipe.cells.filter(cell => cell.recipe).map(cell => cell.column);
  // The chosen round sprouts only once every one of its boxes has settled: a box still being typed (even one the code cannot
  // check, such as a printed letter) never grows the plant at the keystroke (Relief 00:28 P2 52: grow, vanish, regrow).
  const sproutOf = (k: number, state: SlotState) => (k !== r || recipe.cells.every(cell => settled(cell.column))) && (state === 'walked'
    || (state === 'saved' && checkable.length > 0 && checkable.every(c => viewsOf(k)[c]?.mark === 'fits')));
  const committed = states.flatMap((state, k) => (k >= example && state ? [{ row: k, state, sprout: sproutOf(k, state) }] : []));

  // The goal (R2): the first round whose loop cell the child wrote and whose check, with the child's values, is false.
  const loop = recipe.loop;
  let goal: GoalState = 'fog';
  if (loop && !loop.boxed) {
    const outer = loop.outer ? recipe.cells.findIndex(cell => cell.kind === 'start' && cell.target === loop.outer) : -1;
    for (let k = example; k < rows.length; k++) {
      const values: Record<string, string> = { [loop.name]: norm(rows[k]?.[loop.column]) };
      if (loop.outer && outer >= 0) values[loop.outer] = norm(rows[k]?.[outer]);
      if (Object.values(values).some(value => !value || isDash(value)) || (k === r && !settled(loop.column))) continue;
      const holds = family.holds(loop.next ?? loop.check, values, chars);
      const outerHolds = loop.next && loop.outerNext ? family.holds(loop.outerNext, values, chars) : false;
      if (holds !== false || outerHolds !== false) continue;
      const mark = viewsOf(k)[loop.column]?.mark;
      goal = !recipe.cells[loop.column]?.recipe ? 'saved' : mark === 'fits' ? 'reached' : mark === 'look' ? 'look' : 'fog';
      break;
    }
  } else if (recipe.ends) {
    // An event-row table (2560 Q3): the first row whose own counter fails the printed check. The counter there is never
    // checked, so the goal stays fogged with the saved chip and the hand-in decides (Relief 20:29).
    const { check, name, column } = recipe.ends;
    for (let k = example; k < rows.length; k++) {
      const value = norm(rows[k]?.[column]);
      if (!value || isDash(value) || (k === r && !settled(column))) continue;
      if (family.holds(check, { [name]: value }, chars) === false) { goal = 'saved'; break; }
    }
  }

  // Holders: each variable's value at the chosen cell, sized against the child's own largest number so far.
  const views = r >= 0 && r < rows.length ? viewsOf(r) : [];
  const current = recipe.cells[col];
  const names = [...new Set(recipe.cells.map(cell => cell.target).filter(Boolean))];
  const markOf = (column: number): ValueMark => {
    const text = norm(rows[r]?.[column]);
    if (r < example) return 'given';
    if (!written(text)) return 'empty';
    const view = views[column];
    if (view?.mark === 'fits' || view?.mark === 'look') return view.mark;
    if (!recipe.cells[column]?.recipe && settled(column)) return softMark(rows, r, column) ?? 'saved';
    return 'pending';
  };
  const holders: SceneHolder[] = names.map(name => {
    const text = valueAt(recipe, rows, name, r, col).value;
    const columns = recipe.cells.filter(cell => cell.target === name).map(cell => cell.column);
    const mine = rows.slice(0, r + 1).flatMap(each => columns.map(c => norm(each[c]))).filter(numeric).map(each => Math.abs(Number(each)));
    const most = Math.max(0, ...mine);
    const size = numeric(text) ? (most === 0 ? 0 : Math.min(1, Math.abs(Number(text)) / most)) : null;
    const active = current?.target === name;
    const own = active ? col : columns.filter(c => c <= col).at(-1) ?? -1;
    return { name, text, size, mark: own >= 0 ? markOf(own) : r < example ? 'given' : text ? 'carried' : 'empty', active };
  });

  const mine = norm(rows[r]?.[col]);
  const open = states.findIndex((state, k) => k >= example && !state);
  const nextRow = open >= 0 ? open : rows.length;
  // Beds: committed rounds grouped by the child's outer value (its row-start cell), a new bed whenever it changes.
  const outer = recipe.loop?.outer ? recipe.cells.findIndex(cell => cell.kind === 'start' && cell.target === recipe.loop!.outer) : -1;
  const beds: { key: string; rows: number[] }[] = [];
  if (outer >= 0) for (const slot of committed) {
    const key = norm(rows[slot.row][outer]);
    if (beds.at(-1)?.key === key) beds.at(-1)!.rows.push(slot.row); else beds.push({ key, rows: [slot.row] });
  }
  // The index: the first name used inside [ ] by a cell's code; its values only as the child wrote them.
  const indexName = recipe.cells.map(cell => /\w\s*\[\s*([A-Za-z_]\w*)/.exec(`${cell.text} ${cell.recipe?.expression ?? ''}`)?.[1]).find(Boolean) ?? '';
  const indexColumns = recipe.cells.filter(cell => cell.target === indexName).map(cell => cell.column);
  const index = indexName ? {
    name: indexName, text: valueAt(recipe, rows, indexName, r, col).value,
    values: [...new Set(committed.flatMap(slot => indexColumns.map(c => norm(rows[slot.row][c]))).filter(Boolean))],
  } : null;
  // Planted: the loop's own variable (or an event table's counter, else the first row-start cell) written and settled.
  const plantAt = recipe.loop?.column ?? recipe.ends?.column ?? Math.max(0, recipe.cells.findIndex(cell => cell.kind === 'start'));
  const planted = rows.flatMap((each, k) => (k >= example && written(each[plantAt]) && (k !== r || settled(plantAt)) ? [k] : []));
  const allowed = codeLiterals(code);
  for (const each of rows) for (const cell of each) for (const match of norm(cell).matchAll(/\d+/g)) allowed.add(match[0]);

  return {
    shape: shapeOf(recipe), row: r, col, given: example,
    slots: committed.slice(-SCENE_SLOTS), rounds: committed, earlier: committed.slice(0, -SCENE_SLOTS).map(slot => slot.row),
    next: goal !== 'reached', nextRow, beds, index, mok: committed.length, goal, holders,
    tray: written(mine) ? { name: current?.target ?? '', text: mine, mark: markOf(col) } : null,
    unit: current?.unit ?? null, plate: current?.text ?? '',
    roundComplete: views.length > 0 && views.every(view => view.mark === 'fits'),
    allowed, planted,
  };
}

/** True when every numeral in `text` may be drawn (R5): each is the child's own or a code literal. */
export const drawable = (model: Pick<SceneModel, 'allowed'>, text: string) => [...text.matchAll(/\d+/g)].every(match => model.allowed.has(match[0]));

/** One step of "Run my answers": a box the child wrote and its mark (fits, look again, or saved when the code cannot check it). */
export interface RunStep { row: number; col: number; mark: 'fits' | 'look' | 'saved' }
/**
 * "Run my answers" (the Owner, 10 Oct 13:39): the child's own written boxes in order, round by round, each with its
 * mark, stopping at the first look again ('look') or where the writing ends ('end'). Marks only: no value, no count and
 * no rule of the computer's run; a dash (the line did not run) plays through as saved.
 */
export function runPlan({ recipe, family, rows, example, chars, charTargets }: Omit<SceneInput, 'row' | 'col'>): { steps: RunStep[]; stop: 'look' | 'end' } {
  const steps: RunStep[] = [];
  for (let r = example; r < rows.length; r++) {
    const views = rowViews(recipe, family, rows, r, chars, charTargets);
    for (let c = 0; c < rows[r].length; c++) {
      const text = norm(rows[r][c]);
      if (!text) return { steps, stop: 'end' };
      // A dash (the line did not run) plays through as saved, unless the sent answer was checked there (recipe.sent).
      const mark = views[c]?.mark === 'look' ? 'look' : isDash(text) ? 'saved' : views[c]?.mark === 'fits' ? 'fits' : 'saved';
      steps.push({ row: r, col: c, mark });
      if (mark === 'look') return { steps, stop: 'look' };
    }
  }
  return { steps, stop: 'end' };
}

/** A line of the run log: the box, what the child wrote there, and the child's own values the line reads. */
export interface RunLogLine extends RunStep {
  target: string; wrote: string;
  /** Each name the line reads, once, with the child's value ('' when blank); `before`: from the round before ("was"). */
  inputs: readonly { name: string; value: string; before: boolean }[];
}
/**
 * The run log (the Owner, 10 Oct 14:22: "give back the console log too, so they know how and why"): for each step of a
 * run, the child's own values plugged into its line and what the child wrote. Never the value the code gives: at a look
 * again the child works the sum out from the values shown (Relief's guard).
 */
export function runLog({ recipe, rows }: Pick<SceneInput, 'recipe' | 'rows'>, steps: readonly RunStep[]): RunLogLine[] {
  return steps.map(step => {
    const cell = recipe.cells[step.col]; const seen = new Set<string>();
    const inputs = (cell?.recipe?.inputs ?? []).filter(input => !seen.has(input.name) && !!seen.add(input.name))
      .map(input => ({ name: input.name, value: norm(rows[step.row + input.from.row]?.[input.from.column]), before: input.from.row === -1 }));
    return { ...step, target: cell?.target ?? '', wrote: norm(rows[step.row]?.[step.col]), inputs };
  });
}
