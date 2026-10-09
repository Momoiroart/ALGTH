// The C family's adapter for "What the code does" (stage/model.ts): a POSN lesson's table columns as StageCells, each
// with the recipe that works its value out from the child's own earlier cells, and C's own arithmetic for it (the
// scratch paper's evaluator, scratch-calc.ts). A recipe is kept only when it gives the real compiled run's own value in
// every row (proveRecipe): the computer's values decide that yes or no and are never shown.
import { BOX } from '../box.ts';
import { evaluate } from '../scratch-calc.ts';
import { isCharVar, loopChain, norm, type Rounds } from '../trace-core.ts';
import type { CompiledTrace, TraceColumn, TraceLesson } from '../types.ts';
import type { CellSource, StageCell, StageEvaluate, StageLoop, StageRecipe } from './model.ts';
import { inputValues, type StageFamily } from './run.ts';

/** C words that may stand in an expression without being a variable: a cast's type. */
const TYPE_WORDS = new Set(['int', 'char', 'long', 'short', 'unsigned', 'signed', 'double', 'float']);
const NAME = /[A-Za-z_]\w*/y;

/** Each name in `expression` (outside char literals and cast types), with the text around it, in order. */
function tokens(expression: string): { text: string; name: boolean }[] {
  const out: { text: string; name: boolean }[] = [];
  let i = 0, plain = '';
  while (i < expression.length) {
    const ch = expression[i];
    if (ch === "'") {
      const end = expression.indexOf("'", i + (expression[i + 1] === '\\' ? 3 : 2));
      if (end < 0) return [{ text: expression, name: false }];
      plain += expression.slice(i, end + 1); i = end + 1; continue;
    }
    NAME.lastIndex = i;
    const match = /[A-Za-z_]/.test(ch) && !/\w/.test(expression[i - 1] ?? '') ? NAME.exec(expression) : null;
    if (match && !TYPE_WORDS.has(match[0])) {
      if (plain) { out.push({ text: plain, name: false }); plain = ''; }
      out.push({ text: match[0], name: true }); i += match[0].length; continue;
    }
    plain += match ? match[0] : ch; i += match ? match[0].length : 1;
  }
  if (plain) out.push({ text: plain, name: false });
  return out;
}
/** The names an expression reads, once each, in order. */
export const namesIn = (expression: string) => [...new Set(tokens(expression).filter(token => token.name).map(token => token.text))];

/** A value as it goes into C text: a letter as a char literal, a number below 0 in brackets. */
const asC = (value: string, char: boolean) => (char ? `'${value === "'" || value === '\\' ? `\\${value}` : value}'` : /^-/.test(value) ? `(${value})` : value);
/** `expression` with each name's value put in, or null when a name has no value. */
export function fillC(expression: string, values: Readonly<Record<string, string>>, chars: ReadonlySet<string>): string | null {
  let out = '';
  for (const token of tokens(expression)) {
    if (!token.name) { out += token.text; continue; }
    const value = values[token.text];
    if (value === undefined || value === '') return null;
    out += asC(value, chars.has(token.text));
  }
  return out;
}

/** C's value of the expression, as a cell shows it (a letter for a char target), or null. */
export const evaluateC: StageEvaluate = (expression, values, chars, targetIsChar) => {
  const text = fillC(expression, values, chars);
  if (text === null) return null;
  const out = evaluate(text);
  if (!out || 'error' in out || out.value.type !== 'int') return null;
  const n = out.value.wrapped !== undefined ? Number(out.value.wrapped) : out.value.value;
  if (!targetIsChar) return out.value.wrapped ?? out.value.digits ?? String(n);
  // A char holds one byte: what C keeps of an int (signed char on MSVC), shown as the letter when it prints as one.
  const byte = ((n % 256) + 256) % 256; const signed = byte > 127 ? byte - 256 : byte;
  return signed >= 33 && signed <= 126 ? String.fromCharCode(signed) : null;
};

/** A statement as "what it gives its variable": `sum = sum + y;` -> `sum + y`, `x++` -> `x + 1`, `m += 2` -> `m + (2)`. */
export function statementValue(statement: string, target: string): string | null {
  const s = statement.trim().replace(/;$/, '').trim().replace(/^(?:(?:unsigned|signed|long|short)\s+)*(?:int|char|long|short|double|float)\s+/, '');
  const step = /^(\w+)\s*(\+\+|--)$/.exec(s) ?? /^(\+\+|--)\s*(\w+)$/.exec(s);
  if (step) {
    const name = step[1] === '++' || step[1] === '--' ? step[2] : step[1]; const op = s.includes('++') ? '+' : '-';
    return name === target ? `${name} ${op} 1` : null;
  }
  const compound = /^(\w+)\s*([-+*/%])=\s*(.+)$/.exec(s);
  if (compound) return compound[1] === target ? `${target} ${compound[2]} (${compound[3].trim()})` : null;
  const plain = /^(\w+)\s*=(?!=)\s*(.+)$/.exec(s);
  return plain && plain[1] === target ? plain[2].trim() : null;
}

/** The update part of a for line: `for(x=0;x<=10;x++)` -> `x++`. */
const forUpdate = (line: string) => /\bfor\s*\(([^;]*);([^;]*);([^)]*)\)/.exec(line)?.[3]?.trim() ?? null;

/** Where `name` was last written before column `column` of a row: earlier in the row, else anywhere in the row before. */
function sourceOf(columns: readonly TraceColumn[], name: string, column: number, carry: boolean): CellSource | null {
  const writes = (c: TraceColumn) => c.var === name && (c.at === undefined || c.at === 'start' || c.at === 'end');
  if (!carry) for (let c = column - 1; c >= 0; c--) if (writes(columns[c])) return { row: 0, column: c };
  for (let c = columns.length - 1; c >= 0; c--) if (writes(columns[c])) return { row: -1, column: c };
  return null;
}

/** The recipe a column would have, before it is proved on the real run. */
export function candidateFor(lesson: TraceLesson, code: string[], c: number): StageCell['recipe'] | undefined {
  const { table } = lesson; const column = table.columns[c];
  let expression: string | null = null; let carry = false;
  if (column.at === undefined) expression = statementValue(column.code, column.var);
  else if (column.at === 'start') {
    const loop = loopChain(table)[column.loops?.[0] ?? 0] ?? table.round;
    // The loop's own variable: the row before's value, moved on by the for line's update (x++, y=y+3).
    if (column.var === loop.var) { const update = forUpdate(code[loop.line - 1] ?? ''); expression = update ? statementValue(update, column.var) : null; carry = true; }
    // Any other variable at the start of a row: what the row before left in it.
    else { expression = column.var; carry = true; }
  }
  if (!expression) return undefined;
  const inputs: { name: string; from: CellSource }[] = [];
  for (const name of namesIn(expression)) {
    // In a row-start column the loop's own variable comes from the row before; in a line column, the latest write.
    const from = sourceOf(table.columns, name, c, carry);
    if (!from) return undefined;
    inputs.push({ name, from });
  }
  return { expression, inputs };
}

/** True when the recipe gives the real run's own cell in every row after the first (at least two rows). */
export function proveRecipe(lesson: TraceLesson, trace: CompiledTrace, rounds: Rounds, c: number, recipe: NonNullable<StageCell['recipe']>, evaluate: StageEvaluate = evaluateC): boolean {
  const { table } = lesson; const column = table.columns[c];
  const rows = rounds.rows.map(round => table.columns.map(each => round.cells[each.id]?.value ?? ''));
  if (rows.length < 3) return false;
  const chars = new Set(recipe.inputs.filter(input => isCharVar(trace, input.name)).map(input => input.name));
  const targetIsChar = isCharVar(trace, column.var);
  for (let r = 1; r < rows.length; r++) {
    const values = inputValues(recipe, rows, r);
    if (!values || rows[r][c] === '') return false;
    if (evaluate(recipe.expression, values, chars, targetIsChar) !== norm(rows[r][c])) return false;
  }
  return true;
}

/** The C lesson as the stage reads it. `rounds` is the real run's (deriveRounds), used only to prove each recipe. */
export function cRecipe(lesson: TraceLesson, code: string[], trace: CompiledTrace, rounds: Rounds): StageRecipe {
  const { table } = lesson;
  // E17/E21: a line as the paper prints it, its boxes drawn as boxes, whichever code the caller passes (the player's is
  // boxed already): a box's value is never shown before the worked answer.
  const covers = [...(lesson.blank ? [lesson.blank] : []), ...(lesson.boxes ?? [])];
  const shown = (line: number) => covers.reduce((text, box) => (box.line === line ? text.replace(box.text, BOX) : text), (code[line - 1] ?? '').trim());
  const cells = table.columns.map((column, c): StageCell => {
    const loop = loopChain(table)[column.loops?.[0] ?? 0] ?? table.round;
    const line = column.at === 'start' || column.at === 'end' ? loop.line : column.line;
    const recipe = candidateFor(lesson, code, c);
    return { column: c, unit: { kind: 'line', line }, text: shown(line), target: column.var,
      ...(recipe && proveRecipe(lesson, trace, rounds, c, recipe) ? { recipe } : {}) };
  });
  // The loop check with the child's numbers: only for a plain loop whose variable has a row-start column.
  const start = table.columns.findIndex(column => column.at === 'start' && column.var === table.round.var);
  // E17: the paper's box stays a box in the check (2567m Q4's x< □): its value is never put in or shown.
  const blank = lesson.blank?.line === table.round.line ? lesson.blank.text : null;
  const boxedCheck = blank && table.round.hl.includes(blank) ? table.round.hl.replace(blank, BOX) : table.round.hl;
  // posn-2566m-q7's older form counts an if as its round: only a real for or while line is a loop check.
  const isLoop = /\b(?:for|while)\s*\(/.test(code[table.round.line - 1] ?? '');
  const loop: StageLoop | null = isLoop && !table.rowsWhen && !table.outer && !table.then && start >= 0
    ? { unit: { kind: 'line', line: table.round.line }, text: shown(table.round.line), check: boxedCheck, name: table.round.var, column: start, boxed: boxedCheck.includes(BOX) }
    : null;
  return { language: 'c', cells, loop };
}

/** The loop check with one value put in, and C's answer: true, false, or null (a box in it, or no value). */
export function loopCheck(loop: StageLoop, value: string, chars: ReadonlySet<string>): { filled: string; holds: boolean | null } {
  const filled = fillC(loop.check, { [loop.name]: norm(value) }, chars) ?? '';
  if (!filled || loop.boxed) return { filled, holds: null };
  const out = evaluate(filled);
  return { filled, holds: out && !('error' in out) ? out.value.value !== 0 : null };
}

/** C as a stage family: its evaluator and how it shows values put into an expression. */
export const cFamily: StageFamily = { evaluate: evaluateC, fill: fillC };
