// The C family's adapter for "What the code does" (stage/model.ts): a POSN lesson's table columns as StageCells, each
// with the recipe that works its value out from the child's own earlier cells, and C's own arithmetic for it (the
// scratch paper's evaluator, scratch-calc.ts).
// Which columns get a recipe is decided from the code alone (Relief 9 Oct 11:37, P1 2): a line every write of whose
// inputs is a plain column of the table, outside any if/else body and any inner loop, and never on a box (P1 1) or in a
// column the lesson gives no guide (its formula is the question). proveRecipe stays as a test (stage.test.ts): every
// recipe gives the real run's own cell in every row. The real run never decides anything here.
import { BOX } from '../box.ts';
import { evaluate } from '../scratch-calc.ts';
import { isCharVar, loopChain, norm, type Rounds } from '../trace-core.ts';
import type { CompiledTrace, LineSpan, TraceColumn, TraceLesson } from '../types.ts';
import type { CellKind, CellSource, StageCell, StageEvaluate, StageLoop, StageRecipe } from './model.ts';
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
/** `expression` with each name in `swap` replaced by its text (bracketed), the rest as written. */
const substitute = (expression: string, swap: Readonly<Record<string, string>>) =>
  tokens(expression).map(token => (token.name && swap[token.text] !== undefined ? `(${swap[token.text]})` : token.text)).join('');

/** A value as it goes into C text: a letter as a char literal, a number below 0 in brackets. */
const asC = (value: string, char: boolean) => (char ? `'${value === "'" || value === '\\' ? `\\${value}` : value}'` : /^-/.test(value) ? `(${value})` : value);
/**
 * `expression` with each name's value put in, or null when a name has no value or the child's text is not a plain
 * value: a whole number in decimal (no 010, 0x1F or 3+4 in a cell), or one letter for a char (Relief 11:37, P3).
 */
export function fillC(expression: string, values: Readonly<Record<string, string>>, chars: ReadonlySet<string>): string | null {
  let out = '';
  for (const token of tokens(expression)) {
    if (!token.name) { out += token.text; continue; }
    const value = values[token.text];
    if (value === undefined || value === '') return null;
    const char = chars.has(token.text);
    if (char ? [...value].length !== 1 : !/^-?(?:0|[1-9]\d*)$/.test(value)) return null;
    out += asC(value, char);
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
/** C's truth of a check with values put in: true, false, or null when it cannot be worked out. */
export const holdsC = (check: string, values: Readonly<Record<string, string>>, chars: ReadonlySet<string>): boolean | null => {
  const text = fillC(check, values, chars);
  if (text === null || text.includes(BOX)) return null;
  const out = evaluate(text);
  return out && !('error' in out) ? out.value.value !== 0 : null;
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

/** The three parts of a for line: `for(x=0;x<=10;x++)` -> init 'x=0', check 'x<=10', update 'x++'. */
const forParts = (line: string) => {
  const match = /\bfor\s*\(([^;]*);([^;]*);([^)]*)\)/.exec(line);
  return match ? { init: match[1].trim(), check: match[2].trim(), update: match[3].trim() } : null;
};
/** The lines a loop's body spans, from the loop's own line: to its matching brace, or the one statement after it. */
export function loopBody(code: readonly string[], line: number): readonly [number, number] {
  let depth = 0, opened = false, header = true, parens = 0;
  for (let l = line; l <= code.length; l++) {
    const text = code[l - 1] ?? '';
    for (const ch of text) {
      if (header) { if (ch === '(') parens++; else if (ch === ')' && --parens === 0) header = false; continue; }
      if (ch === '{') { depth++; opened = true; }
      else if (ch === '}' && opened && --depth === 0) return [line, l];
    }
    // A body of one statement: when that statement is itself a loop or an if, the body runs to its end (2567m Q7's
    // brace-less for around a for; Relief 12:39 P3).
    if (!header && !opened && l > line && text.trim() && text.trim() !== '{') return [line, /^\s*(?:for|while|if)\s*\(/.test(text) ? loopBody(code, l)[1] : l];
  }
  return [line, code.length];
}
const within = (span: LineSpan, line: number) => (typeof span === 'number' ? span === line : line >= span[0] && line <= span[1]);
/** The lines a statement on `line` writes `name` on: an assignment, an op= or a ++/--. */
export const writes = (text: string, name: string) => new RegExp(`(?:^|[^\\w.])${name}\\s*(?:(?:<<|>>|[-+*/%&|^])?=(?!=)|\\+\\+|--)|(?:\\+\\+|--)\\s*${name}\\b`).test(text);

/**
 * What a recipe needs from a language's syntax: a loop's body from its header line, what a statement gives its
 * variable, a for line's init/check/update (C only), whether a line writes a name, and whether a line is a loop.
 */
export interface RecipeSyntax {
  language: StageRecipe['language'];
  loopBody: (code: readonly string[], line: number) => readonly [number, number];
  statementValue: (statement: string, target: string) => string | null;
  forParts: (line: string) => { init: string; check: string; update: string } | null;
  writes: (text: string, name: string) => boolean;
  isLoop: (line: string) => boolean;
}
/** C's syntax: braces or one statement for a body, ++/--/op= and for(init; check; update). */
export const C_SYNTAX: RecipeSyntax = { language: 'c', loopBody, statementValue, forParts, writes, isLoop: line => /\b(?:for|while)\s*\(/.test(line) };

/** The C lesson as the stage reads it, from its code alone (the trace only says which names hold letters). */
export const cRecipe = (lesson: TraceLesson, code: string[]): StageRecipe => recipeFrom(lesson, code, C_SYNTAX);

/** A lesson as the stage reads it, from its code alone, in the given language's syntax. */
export function recipeFrom(lesson: TraceLesson, code: string[], syntax: RecipeSyntax): StageRecipe {
  const { loopBody, statementValue, forParts, writes } = syntax;
  const { table } = lesson;
  // E17/E21: a line as the paper prints it, its boxes drawn as boxes, whichever code the caller passes (the player's is
  // boxed already): a box's value is never shown, put in or read (P1 1).
  const covers = [...(lesson.blank ? [lesson.blank] : []), ...(lesson.boxes ?? [])];
  const shown = (line: number) => covers.reduce((text, box) => (box.line === line ? text.replace(box.text, BOX) : text), (code[line - 1] ?? '').trim());
  const covered = (text: string) => text.includes(BOX) || covers.some(box => box.text.trim() && text.includes(box.text.trim()));
  const round = table.round; const [, roundEnd] = loopBody(code, round.line);
  // The other loops: an inner loop (inside the row's loop) makes its lines run several times in a row, or not at all.
  const loops = [...new Set([...(lesson.conditions ?? []).filter(entry => entry.role === 'loop').map(entry => entry.line), ...loopChain(table).map(loop => loop.line), ...(table.outer ? [table.outer.line] : [])])]
    .filter(line => line !== round.line);
  const inner = (line: number) => loops.some(at => at > round.line && at <= roundEnd && line >= at && line <= loopBody(code, at)[1]);
  const inIf = (line: number) => (lesson.conditions ?? []).some(entry => entry.role !== 'loop' && (within(entry.then, line) || (entry.else !== undefined && within(entry.else, line))));
  /** A column whose value is the plain result of its line, once per row. */
  const plainLine = (c: number) => {
    const column = table.columns[c];
    return column.at === undefined && !column.sparse && !column.loops && column.guide !== '' && column.line > round.line && column.line <= roundEnd
      && !inIf(column.line) && !inner(column.line) && !covered(column.code) && !covered(shown(column.line));
  };
  // Every write of `name` inside the row's loop is a plain column of the table: then the latest such column is its value.
  const tabled = (name: string) => {
    for (let line = round.line + 1; line <= roundEnd; line++) {
      if (!writes(code[line - 1] ?? '', name)) continue;
      if (!table.columns.some((column, c) => column.var === name && column.line === line && plainLine(c))) return false;
    }
    return true;
  };
  // A row-start cell holds the child's own value whatever its guide: it can feed another cell's recipe.
  const startOf = (name: string) => table.columns.findIndex(column => column.at === 'start' && column.var === name && !column.loops);
  // Between two rows of a nested table the outer loop's own lines run: a variable written there is not carried.
  const between = (name: string) => {
    if (!table.outer) return false;
    const [, outerEnd] = loopBody(code, table.outer.line);
    for (let line = table.outer.line + 1; line <= outerEnd; line++) if ((line < round.line || line > roundEnd) && writes(code[line - 1] ?? '', name)) return true;
    return name === table.outer.var;
  };
  /** Where `name` stood when the row before ended: its last column, if that is a plain line or its row-start cell. */
  const endOf = (name: string): CellSource | null => {
    // The loop's own variable is moved on by the for line between rows: only its row-start cell holds it.
    if (name === round.var || !tabled(name) || between(name)) return null;
    for (let k = table.columns.length - 1; k >= 0; k--) if (table.columns[k].var === name) return plainLine(k) || k === startOf(name) ? { row: -1, column: k } : null;
    return null;
  };
  /**
   * An earlier column of this row that holds `name` as column `c`'s line reads it, even when its own line is inside an inner
   * loop or an if (2564 Q1's x++, read by sum = sum + x: Relief 10 Oct 16:39 P2 21): no line between the two writes `name`,
   * and the column is a plain line column (not sparse, not another loop's). In a row where its line never ran, the child's
   * cell is blank or a dash, so no mark shows. proveRecipe (stage.test.ts) checks every such recipe on every lesson's run.
   */
  const sameRowSource = (name: string, c: number): CellSource | null => {
    const at = table.columns[c];
    for (let k = c - 1; k >= 0; k--) {
      const column = table.columns[k];
      if (column.var !== name) continue;
      if (column.at !== undefined || column.sparse || column.loops || column.line >= at.line || covered(column.code)) return null;
      for (let line = column.line + 1; line < at.line; line++) if (writes(code[line - 1] ?? '', name)) return null;
      return { row: 0, column: k };
    }
    return null;
  };
  /** Where `name` stands before column `c` of a row: the latest plain column before it or the row's start, else the row before's end. */
  const sourceOf = (name: string, c: number): CellSource | null => {
    if (!tabled(name)) return sameRowSource(name, c);
    for (let k = c - 1; k >= 0; k--) {
      if (table.columns[k].var !== name) continue;
      return plainLine(k) || k === startOf(name) ? { row: 0, column: k } : null;
    }
    return endOf(name);
  };
  const plainTable = !table.rowsWhen && !table.then;
  const recipeFor = (c: number): StageCell['recipe'] | undefined => {
    const column = table.columns[c];
    // No guide means the lesson keeps that value's rule to itself (2566m Q3's line, 2567m Q7's carry): no recipe (P1 1,
    // P2 3). A nested table's two start cells are the exception (P2 7): they get a quiet recipe, a mark and no formula.
    const nestedStart = !!table.outer && column.at === 'start' && (column.var === round.var || column.var === table.outer.var);
    if ((column.guide === '' && !nestedStart) || column.loops) return undefined;
    let expression: string | null = null; let inputs: { name: string; from: CellSource }[] = [];
    if (plainLine(c) && plainTable) {
      expression = statementValue(column.code, column.var);
      if (!expression) return undefined;
      for (const name of namesIn(expression)) { const from = sourceOf(name, c); if (!from) return undefined; inputs.push({ name, from }); }
    } else if (column.at === 'start' && plainTable && c === startOf(column.var)) {
      const parts = forParts(shown(round.line));
      if (!table.outer) {
        // A plain loop: its own variable moves on by the update; any other variable carries the row before's end value.
        if (column.var === round.var) { expression = parts ? statementValue(parts.update, column.var) : null; inputs = [{ name: column.var, from: { row: -1, column: c } }]; }
        else { const from = endOf(column.var); if (!from) return undefined; expression = column.var; inputs = [{ name: column.var, from }]; }
      } else {
        // A nested table (P2 7): the inner variable steps while the inner check still holds, else restarts at its init
        // and the outer variable moves on, as one C conditional on the row before's two start cells.
        const outer = table.outer; const outerParts = forParts(shown(outer.line)); const inStart = startOf(round.var); const outStart = startOf(outer.var);
        if (!parts || !outerParts || inStart < 0 || outStart < 0 || covered(parts.check) || covered(parts.update) || covered(parts.init) || covered(outerParts.update)) return undefined;
        const step = statementValue(parts.update, round.var); const outerStep = statementValue(outerParts.update, outer.var); const init = statementValue(parts.init, round.var);
        if (!step || !outerStep || !init) return undefined;
        const holds = substitute(round.hl, { [round.var]: step });
        const restart = substitute(init, { [outer.var]: outerStep });
        if (column.var === round.var) expression = `(${holds}) ? (${step}) : (${restart})`;
        else if (column.var === outer.var) expression = `(${holds}) ? ${outer.var} : (${outerStep})`;
        else return undefined;
        const names = namesIn(expression);
        if (names.some(name => name !== round.var && name !== outer.var)) return undefined;
        inputs = names.map(name => ({ name, from: { row: -1, column: name === round.var ? inStart : outStart } }));
      }
    }
    if (!expression || covered(expression)) return undefined;
    return nestedStart ? { expression, inputs, quiet: true } : { expression, inputs };
  };
  const kindOf = (column: TraceColumn): CellKind => (column.at === undefined ? 'line' : column.at);
  const cells = table.columns.map((column, c): StageCell => {
    const kind = kindOf(column);
    const loop = loopChain(table)[column.loops?.[0] ?? 0] ?? round;
    // A row-start cell of its loop's own variable is that loop's for line; any other start, end or exit cell is named by
    // what it is, not by a line that does not write it (P2 4).
    const line = kind === 'start' || kind === 'end' ? (column.var === table.outer?.var ? table.outer.line : loop.line) : column.line;
    // Only a for line that sets or steps the variable is its own line (posn-2566m-q7's round is an if).
    const parts = forParts(shown(line));
    const own = kind === 'start' && (column.var === loop.var || column.var === table.outer?.var) && !!parts
      && (namesIn(parts.init).includes(column.var) || namesIn(parts.update).includes(column.var));
    const recipe = recipeFor(c);
    return { column: c, kind, unit: { kind: 'line', line }, text: kind === 'line' || kind === 'out' || own ? shown(line) : '', target: column.var, ...(recipe ? { recipe } : {}) };
  });
  // The loop check with the child's numbers: a real for or while (posn-2566m-q7's older form counts an if as its round).
  const start = startOf(round.var);
  const isLoop = syntax.isLoop(code[round.line - 1] ?? '');
  const boxedCheck = covers.reduce((check, box) => (box.line === round.line ? check.replace(box.text.trim(), BOX) : check), round.hl);
  let loop: StageLoop | null = null;
  if (isLoop && plainTable && start >= 0) {
    loop = { unit: { kind: 'line', line: round.line }, text: shown(round.line), check: boxedCheck, name: round.var, column: start, boxed: boxedCheck.includes(BOX) };
    // Nested: the inner check as it runs at the row's end, with the update put in ("y<=4 -> 5<=4: false, so x moves on").
    const step = forParts(shown(round.line)); const update = step && statementValue(step.update, round.var);
    if (table.outer && update && !loop.boxed) {
      // With the inner check false the outer loop steps; its check then says whether a next row exists at all (P2 2).
      const outerParts = forParts(shown(table.outer.line)); const outerStep = outerParts && statementValue(outerParts.update, table.outer.var);
      const outerCheck = covers.reduce((check, box) => (box.line === table.outer!.line ? check.replace(box.text.trim(), BOX) : check), table.outer.hl);
      loop = { ...loop, next: substitute(boxedCheck, { [round.var]: update }), outer: table.outer.var,
        ...(outerStep && !outerCheck.includes(BOX) ? { outerNext: substitute(outerCheck, { [table.outer.var]: outerStep }) } : {}) };
    }
  }
  const carry: Record<string, CellSource> = {};
  for (const name of new Set(table.columns.map(column => column.var).filter(Boolean))) { const from = endOf(name); if (from) carry[name] = from; }
  // An event-row or then table: its rows are not the loop's rounds, so no loop above; the printed check, when it is the
  // child's own (no box, no outer loop to step), still tells the scene's goal that the counter ran past the end.
  const ends = !plainTable && isLoop && start >= 0 && !table.outer && !boxedCheck.includes(BOX) ? { check: boxedCheck, name: round.var, column: start } : null;
  return { language: syntax.language, cells, loop, carry, ...(ends ? { ends } : {}) };
}

/** True when the recipe gives the real run's own cell in every row after the first (a test of the adapter, never used to decide). */
export function proveRecipe(lesson: TraceLesson, trace: CompiledTrace, rounds: Rounds, c: number, recipe: NonNullable<StageCell['recipe']>, evaluate: StageEvaluate = evaluateC): { ok: boolean; row?: number } {
  const { table } = lesson; const column = table.columns[c];
  const rows = rounds.rows.map(round => table.columns.map(each => round.cells[each.id]?.value ?? ''));
  const chars = new Set(recipe.inputs.filter(input => isCharVar(trace, input.name)).map(input => input.name));
  const targetIsChar = isCharVar(trace, column.var);
  for (let r = 1; r < rows.length; r++) {
    const values = inputValues(recipe, rows, r);
    if (!values || rows[r][c] === '' || evaluate(recipe.expression, values, chars, targetIsChar) !== norm(rows[r][c])) return { ok: false, row: r };
  }
  return { ok: true };
}

/** C as a stage family: its evaluator, its truth of a check, and how it shows values put into an expression. */
export const cFamily: StageFamily = { evaluate: evaluateC, holds: holdsC, fill: fillC };
