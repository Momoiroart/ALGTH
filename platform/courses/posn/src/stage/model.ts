// "What the code does" (the Owner, 9 Oct: the code's consequence shown on top of the table; the base for every lesson
// family: POSN C now, Python, Scratch and Blockly later). This file has no C in it: a family's adapter (stage/c.ts for
// C) turns its lesson into a StageRecipe, and the stage (components/CodeStage.tsx) reads only that.

/** The lesson's language. Each has its own adapter and evaluator; the stage, table, gates and hints are shared. */
export type StageLanguage = 'c' | 'python' | 'scratch' | 'blockly';

/**
 * What lights up when a step runs: a line of a text language, or a block of a block language (Scratch, Blockly).
 * The code view lights a line; a block view (later) lights the block with this id.
 */
export type UnitRef = { kind: 'line'; line: number } | { kind: 'block'; id: string };

/** Where a value comes from in the child's own table: this row (0) or the row before (-1), and the column. */
export interface CellSource { row: 0 | -1; column: number }

/**
 * What a column holds: the value a unit leaves ('line'), a variable as the row starts or ends, a value when an inner
 * loop ends ('exit'), or what a unit prints ('out'). Only a 'line' or 'out' cell names its unit as the writer; the
 * others say "at the start of the round" and so on, since no single unit writes them (Relief 9 Oct 11:37, P2 4).
 */
export type CellKind = 'line' | 'start' | 'end' | 'exit' | 'out';

/**
 * One table column, as the stage explains it: the unit that writes it and, when the family can check it, the recipe
 * that works the value out from the child's own earlier cells.
 */
export interface StageCell {
  column: number;
  kind: CellKind;
  unit: UnitRef;
  /** The unit as shown (the code line as printed, boxes as boxes, or a block's label); '' for start, end and exit. */
  text: string;
  /** The variable written; '' for a printed value. */
  target: string;
  /**
   * The check, when there is one: `expression` in the family's language with each `inputs[k].name` taken from the
   * child's cell at `inputs[k].from`. Whether a column gets one is decided from the code alone (the family's adapter);
   * a test proves every recipe on the real run. A ✓ means "this fits the code, with your numbers", never more.
   */
  recipe?: {
    expression: string; inputs: readonly { name: string; from: CellSource }[];
    /** Mark only: the filled expression would print what the lesson keeps as its trap (a nested loop's restart). */
    quiet?: boolean;
  };
}

/**
 * The table's loop check, with the child's numbers. `name` and `column`: the loop's variable and its row-start cell.
 * `next` (nested tables): the check as it runs at the row's end, with the loop's update put in, so the stage can say
 * "false, so `outer` moves on"; without it the check is read at the row's start.
 */
export interface StageLoop {
  unit: UnitRef; text: string; check: string; name: string; column: number; boxed: boolean; next?: string; outer?: string;
  /** Nested tables: the outer check with the outer variable's step put in, read when `next` is false (Relief 12:39 P2 2). */
  outerNext?: string;
}

export interface StageRecipe {
  /**
   * After the answer is sent (the Owner 14 Oct: "after i send the answer ... not checking it right or wrong"): for each
   * row and column, whether the value SENT there matched the real run; null where nothing was sent or the box has changed
   * since. Only this lets a box with no recipe get a mark, so nothing is told before sending, and an edited box goes back
   * to saved until it is sent again. Absent before the first send.
   */
  sent?: readonly (readonly (boolean | null)[])[];
  language: StageLanguage;
  /** One per table column, in the table's order (the order the units run in a row). */
  cells: readonly StageCell[];
  loop: StageLoop | null;
  /**
   * Where each variable stands before its first cell in a row, when the code carries it from the row before (no write
   * between rows): its last cell in the row before. A variable missing here is not carried (Relief 12:39 P2 1).
   */
  carry: Readonly<Record<string, CellSource>>;
  /**
   * A table whose rows are not its loop's rounds (event rows, then rows: 2560 Q3) has no loop above, but its printed loop
   * check still says when the child's counter has run past the end: only the scene's goal reads it, with the child's own
   * values, and it never marks a cell (Relief 10 Oct 20:29: at most saved, never reached).
   */
  ends?: { check: string; name: string; column: number };
}

/**
 * A family's evaluator: the value of `expression` with `values` put in (each name's value as the child wrote it),
 * as the language's own text for a cell, or null when it cannot be worked out. `char` names hold letters.
 */
export type StageEvaluate = (expression: string, values: Readonly<Record<string, string>>, chars: ReadonlySet<string>, targetIsChar: boolean) => string | null;

/** A check of one cell the child wrote: it fits the code with the child's numbers, or not; never the right value. */
export type CellMark = 'fits' | 'look' | 'none';

/** What the stage shows for one cell of a row: the inputs put in, and the mark of what the child wrote. */
export interface CellView {
  column: number;
  /**
   * The expression with the child's values put in ("3 + 5"), or '' when an input is still blank or there is no check.
   * A copy or a carry (the expression is one name) has no filled text: it would be the value itself (P2 3).
   */
  filled: string;
  /** For a copy or a carry: the cell its value comes from, so the stage can point there instead. */
  from?: CellSource;
  mark: CellMark;
}
