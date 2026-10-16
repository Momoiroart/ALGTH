// The Python family for "What the code does" (stage/model.ts) and the Python lessons (fastxpson; the Owner 11 Oct:
// "Teach them in Python"). Python's own arithmetic, not C's: / always gives a float, // and % floor toward minus
// infinity (-7 // 2 is -4, -7 % 2 is 1), ** binds tighter than a leading minus (-2 ** 2 is -4), comparisons chain
// (1 < x < 5), and `and`/`or` give one of their operands. Ints are exact (bigint). Values are written as print() shows
// them (32.0, True). Lists and calls are not evaluated here (no recipe uses them yet): those give null, never a guess.
import type { TraceLesson } from '../types.ts';
import { cFamily, cRecipe, recipeFrom, type RecipeSyntax } from './c.ts';
import type { LineRead } from '../scratch-calc.ts';
import type { StageEvaluate, StageRecipe } from './model.ts';
import type { StageFamily, StageHolds } from './run.ts';

type PyVal = { t: 'int'; v: bigint } | { t: 'float'; v: number } | { t: 'bool'; v: boolean } | { t: 'str'; v: string };
type Tok = { k: 'num'; v: PyVal } | { k: 'str'; v: string } | { k: 'name'; v: string } | { k: 'op'; v: string };

const OPS = ['**', '//', '<=', '>=', '==', '!=', '<', '>', '+', '-', '*', '/', '%', '(', ')'];
const KEYWORDS = new Set(['and', 'or', 'not', 'True', 'False', 'in', 'is', 'None', 'if', 'else', 'lambda']);

function lex(text: string): Tok[] | null {
  const out: Tok[] = []; let i = 0;
  while (i < text.length) {
    const ch = text[i]!;
    if (/\s/.test(ch)) { i++; continue; }
    const number = /^(?:\d+\.\d*|\.\d+|\d+)(?:[eE][-+]?\d+)?/.exec(text.slice(i));
    if (number && /[\d.]/.test(ch)) {
      const raw = number[0]; i += raw.length;
      out.push({ k: 'num', v: /[.eE]/.test(raw) ? { t: 'float', v: Number(raw) } : { t: 'int', v: BigInt(raw) } });
      continue;
    }
    if (ch === "'" || ch === '"') {
      let j = i + 1, s = '';
      for (; j < text.length && text[j] !== ch; j++) { if (text[j] === '\\') { j++; s += text[j] ?? ''; } else s += text[j]; }
      if (j >= text.length) return null;
      out.push({ k: 'str', v: s }); i = j + 1; continue;
    }
    const name = /^[A-Za-z_]\w*/.exec(text.slice(i));
    if (name) { out.push({ k: 'name', v: name[0] }); i += name[0].length; continue; }
    const op = OPS.find(each => text.startsWith(each, i));
    if (!op) return null;
    out.push({ k: 'op', v: op }); i += op.length;
  }
  return out;
}

class Fail extends Error {}
const fail = (): never => { throw new Fail(); };
const isNum = (x: PyVal): x is Extract<PyVal, { t: 'int' | 'float' | 'bool' }> => x.t !== 'str';
/** bool counts as an int in arithmetic, as in Python. */
const asInt = (x: PyVal): bigint => (x.t === 'int' ? x.v : x.t === 'bool' ? (x.v ? 1n : 0n) : fail());
const asFloat = (x: PyVal): number => (x.t === 'float' ? x.v : Number(asInt(x)));
const truthy = (x: PyVal) => (x.t === 'str' ? x.v !== '' : x.t === 'float' ? x.v !== 0 : asInt(x) !== 0n);
const anyFloat = (a: PyVal, b: PyVal) => a.t === 'float' || b.t === 'float';
const floorDiv = (a: bigint, b: bigint) => { const q = a / b; return a % b !== 0n && (a < 0n) !== (b < 0n) ? q - 1n : q; };

function arith(op: string, a: PyVal, b: PyVal): PyVal {
  if (op === '+' && a.t === 'str' && b.t === 'str') return { t: 'str', v: a.v + b.v };
  if (op === '*' && (a.t === 'str' || b.t === 'str')) {
    const [s, n] = a.t === 'str' ? [a.v, b] : [(b as { v: string }).v, a];
    if (n.t === 'str' || n.t === 'float') fail();
    const times = Number(asInt(n)); return { t: 'str', v: times > 0 && times * s.length <= 10_000 ? s.repeat(times) : '' };
  }
  if (!isNum(a) || !isNum(b)) fail();
  if (op === '/') { const d = asFloat(b); if (d === 0) fail(); return { t: 'float', v: asFloat(a) / d }; }
  if (anyFloat(a, b)) {
    const x = asFloat(a), y = asFloat(b);
    if ((op === '//' || op === '%') && y === 0) fail();
    switch (op) {
      case '+': return { t: 'float', v: x + y }; case '-': return { t: 'float', v: x - y }; case '*': return { t: 'float', v: x * y };
      case '//': return { t: 'float', v: Math.floor(x / y) }; case '%': return { t: 'float', v: x - y * Math.floor(x / y) };
      case '**': return { t: 'float', v: x ** y };
    }
    return fail();
  }
  const x = asInt(a), y = asInt(b);
  switch (op) {
    case '+': return { t: 'int', v: x + y }; case '-': return { t: 'int', v: x - y }; case '*': return { t: 'int', v: x * y };
    case '//': if (y === 0n) fail(); return { t: 'int', v: floorDiv(x, y) };
    case '%': if (y === 0n) fail(); return { t: 'int', v: x - y * floorDiv(x, y) };
    case '**':
      if (y < 0n) return { t: 'float', v: Number(x) ** Number(y) };
      if (y > 4096n) fail();
      return { t: 'int', v: x ** y };
  }
  return fail();
}

function compare(op: string, a: PyVal, b: PyVal): boolean {
  if (a.t === 'str' || b.t === 'str') {
    if (op === '==') return a.t === b.t && a.v === b.v;
    if (op === '!=') return !(a.t === b.t && a.v === b.v);
    if (a.t !== 'str' || b.t !== 'str') fail();
    const x = (a as { v: string }).v, y = (b as { v: string }).v;
    return op === '<' ? x < y : op === '<=' ? x <= y : op === '>' ? x > y : x >= y;
  }
  // Exact for ints; a float on either side compares as numbers.
  const [x, y] = anyFloat(a, b) ? [asFloat(a), asFloat(b)] : [asInt(a), asInt(b)];
  switch (op) { case '<': return x < y; case '<=': return x <= y; case '>': return x > y; case '>=': return x >= y; case '==': return x === y; case '!=': return x !== y; }
  return fail();
}

/** Evaluates a Python expression of numbers, strings, names in `scope`, arithmetic, comparisons and and/or/not. */
export function evaluatePython(text: string, scope: Readonly<Record<string, PyVal>> = {}): PyVal | null {
  const toks = lex(text); if (!toks || !toks.length) return null;
  let at = 0;
  const peek = () => toks[at]; const takeOp = () => (toks[at++] as { k: 'op'; v: string }).v; const isOp = (v: string) => peek()?.k === 'op' && peek()!.v === v; const isWord = (v: string) => peek()?.k === 'name' && peek()!.v === v;
  const expr = (): PyVal => or();
  const or = (): PyVal => { let a = and(); while (isWord('or')) { at++; const b = and(); a = truthy(a) ? a : b; } return a; };
  const and = (): PyVal => { let a = not(); while (isWord('and')) { at++; const b = not(); a = truthy(a) ? b : a; } return a; };
  const not = (): PyVal => { if (isWord('not')) { at++; return { t: 'bool', v: !truthy(not()) }; } return comparison(); };
  const comparison = (): PyVal => {
    let left = sum(); let result: boolean | null = null;
    while (peek()?.k === 'op' && ['<', '<=', '>', '>=', '==', '!='].includes((peek() as { v: string }).v)) {
      const op = takeOp(); const right = sum();
      result = (result ?? true) && compare(op, left, right); left = right;
    }
    return result === null ? left : { t: 'bool', v: result };
  };
  const sum = (): PyVal => { let a = term(); while (isOp('+') || isOp('-')) { const op = takeOp(); a = arith(op, a, term()); } return a; };
  const term = (): PyVal => { let a = factor(); while (isOp('*') || isOp('/') || isOp('//') || isOp('%')) { const op = takeOp(); a = arith(op, a, factor()); } return a; };
  const factor = (): PyVal => {
    if (isOp('-')) { at++; const x = factor(); return x.t === 'float' ? { t: 'float', v: -x.v } : { t: 'int', v: -asInt(x) }; }
    if (isOp('+')) { at++; const x = factor(); return x.t === 'float' ? x : { t: 'int', v: asInt(x) }; }
    return power();
  };
  // ** is right-associative and its right side may start with a minus: 2 ** -1, -2 ** 2 = -(2 ** 2).
  const power = (): PyVal => { const base = atom(); if (isOp('**')) { at++; return arith('**', base, factor()); } return base; };
  const atom = (): PyVal => {
    const tok = toks[at++]; if (!tok) return fail();
    if (tok.k === 'num') return tok.v;
    if (tok.k === 'str') return { t: 'str', v: tok.v };
    if (tok.k === 'op' && tok.v === '(') { const x = expr(); if (!isOp(')')) fail(); at++; return x; }
    if (tok.k === 'name') {
      if (tok.v === 'True' || tok.v === 'False') return { t: 'bool', v: tok.v === 'True' };
      if (KEYWORDS.has(tok.v) || isOp('(')) return fail();
      return scope[tok.v] ?? fail();
    }
    return fail();
  };
  try { const out = expr(); return at === toks.length ? out : null; } catch (error) { if (error instanceof Fail || error instanceof RangeError) return null; throw error; }
}

/** A value as print() shows it: 32.0 for a whole float, True/False, the text of a str. */
export function showPython(value: PyVal): string {
  if (value.t === 'int') return value.v.toString();
  if (value.t === 'bool') return value.v ? 'True' : 'False';
  if (value.t === 'str') return value.v;
  return Number.isInteger(value.v) && Math.abs(value.v) < 1e16 ? value.v.toFixed(1) : String(value.v);
}

/** The child's text for a name as a Python value: an int, a float, True/False, or (for a str name) the text itself. */
function childValue(text: string, word: boolean): PyVal | null {
  if (word) return text === 'True' || text === 'False' ? { t: 'bool', v: text === 'True' } : { t: 'str', v: text };
  if (/^-?(?:0|[1-9]\d*)$/.test(text)) return { t: 'int', v: BigInt(text) };
  if (/^-?\d+\.\d+$/.test(text)) return { t: 'float', v: Number(text) };
  return text === 'True' || text === 'False' ? { t: 'bool', v: text === 'True' } : null;
}
const scopeOf = (values: Readonly<Record<string, string>>, words: ReadonlySet<string>) => {
  const scope: Record<string, PyVal> = {};
  for (const [name, text] of Object.entries(values)) { const value = childValue(text, words.has(name)); if (!value) return null; scope[name] = value; }
  return scope;
};
const NAME = /[A-Za-z_]\w*/g;

/** `expression` with each name's value put in (a str quoted, a negative number in brackets), or null when one is missing. */
export function fillPython(expression: string, values: Readonly<Record<string, string>>, words: ReadonlySet<string>): string | null {
  let missing = false;
  // Names inside a string literal stay as written.
  const parts = expression.split(/('(?:[^'\\]|\\.)*'|"(?:[^"\\]|\\.)*")/);
  const out = parts.map((part, k) => (k % 2 ? part : part.replace(NAME, name => {
    if (KEYWORDS.has(name)) return name;
    const text = values[name]; if (text === undefined || text === '') { missing = true; return name; }
    const value = childValue(text, words.has(name)); if (!value) { missing = true; return name; }
    const shown = value.t === 'str' ? `'${value.v.replace(/\\/g, '\\\\').replace(/'/g, "\\'")}'` : showPython(value);
    return /^-/.test(shown) ? `(${shown})` : shown;
  }))).join('');
  return missing ? null : out;
}

/** Python's value of the expression with the child's values, as a cell shows it, or null. */
export const evaluatePy: StageEvaluate = (expression, values, words) => {
  const scope = scopeOf(values, words); if (!scope) return null;
  const out = evaluatePython(expression, scope);
  return out ? showPython(out) : null;
};
/** Python's truth of a check with the child's values: true, false, or null when it cannot be worked out. */
export const holdsPy: StageHolds = (check, values, words) => {
  const scope = scopeOf(values, words); if (!scope) return null;
  const out = evaluatePython(check, scope);
  return out ? (out.t === 'str' ? out.v !== '' : out.t === 'float' ? out.v !== 0 : out.t === 'bool' ? out.v : out.v !== 0n) : null;
};

/** The lines a Python block spans from its header: every following line indented deeper (blank lines inside count). */
export function blockOf(code: readonly string[], line: number): readonly [number, number] {
  const indent = (text: string) => text.length - text.trimStart().length;
  const own = indent(code[line - 1] ?? ''); let end = line;
  for (let l = line + 1; l <= code.length; l++) {
    const text = code[l - 1] ?? ''; if (!text.trim()) continue;
    if (indent(text) <= own) break;
    end = l;
  }
  return [line, end];
}
/** A Python statement as "what it gives its variable": `s = s + i` -> `s + i`, `x += 2` -> `x + (2)`, `x //= 2` -> `x // (2)`. */
export function statementValuePy(statement: string, target: string): string | null {
  const s = statement.trim();
  const compound = /^(\w+)\s*(\*\*|\/\/|[-+*/%])=\s*(.+)$/.exec(s);
  if (compound) return compound[1] === target ? `${target} ${compound[2]} (${compound[3]!.trim()})` : null;
  const plain = /^(\w+)\s*=(?!=)\s*(.+)$/.exec(s);
  return plain && plain[1] === target ? plain[2]!.trim() : null;
}
/** The statement on a line writes `name`: an assignment (also one target of a, b = ...), an op=, or a for over it. */
export function writesPy(text: string, name: string): boolean {
  const s = text.trim();
  const loop = /^for\s+(.+?)\s+in\b/.exec(s);
  if (loop) return loop[1]!.split(',').map(each => each.trim()).includes(name);
  const assign = /^([\w\s,]+?)\s*(?:\*\*|\/\/|[-+*/%])?=(?!=)/.exec(s);
  return !!assign && assign[1]!.split(',').map(each => each.trim()).includes(name);
}

/** Python as a stage family: its evaluator, its truth of a check, and how it shows values put into an expression. */
export const pyFamily: StageFamily = { evaluate: evaluatePy, holds: holdsPy, fill: fillPython };

/** Python's syntax for a recipe: indentation blocks, Python statements, and no for(init; check; update) parts. */
export const PY_SYNTAX: RecipeSyntax = { language: 'python', loopBody: blockOf, statementValue: statementValuePy, forParts: () => null, writes: writesPy, isLoop: line => /^\s*(?:for|while)\b/.test(line) };
/** The Python lesson as the stage reads it, from its code alone. */
export const pyRecipe = (lesson: TraceLesson, code: string[]): StageRecipe => recipeFrom(lesson, code, PY_SYNTAX);

/** The lesson's stage adapter by its language: Python (fastxpson) or C. */
export const stageFor = (lesson: TraceLesson) => (lesson.language === 'python' ? { recipe: pyRecipe, family: pyFamily } : { recipe: cRecipe, family: cFamily });

/** A number, True/False result as the scratch paper holds it, printed as Python prints it; null for a str. */
function calcValue(value: PyVal): Extract<LineRead, { kind: 'answer' }>['value'] | null {
  if (value.t === 'str') return null;
  const n = value.t === 'int' ? Number(value.v) : value.t === 'bool' ? Number(value.v) : value.v;
  return { type: value.t === 'float' ? 'double' : 'int', value: n, shown: showPython(value), ...(value.t === 'int' && !Number.isSafeInteger(n) ? { digits: value.v.toString() } : {}) };
}
/**
 * The scratch paper's line in a Python lesson (Python's arithmetic: 7 / 2 is 3.5, 7 // 2 is 3, -7 % 2 is 1): a
 * calculation, a calculation = the learner's answer (checked as Python's == would), label = calculation = answer, or a note.
 */
export function readLinePy(text: string): LineRead {
  if (!text.trim()) return { kind: 'empty' };
  const line = text.replace(/×/g, '*').trim();
  const signs = [...line.matchAll(/(?<![=!<>])=(?!=)/g)].map(match => match.index!);
  const calc = (part: string) => { const value = evaluatePython(part); return value ? calcValue(value) && value : null; };
  if (!signs.length) { const value = calc(line); return value ? { kind: 'answer', value: calcValue(value)!, notes: [] } : { kind: 'note' }; }
  const parts = [...signs, line.length].map((end, i) => line.slice(i ? signs[i - 1]! + 1 : 0, end).trim());
  let [left, right] = [parts[0]!, parts[1]!];
  if (signs.length === 2 && !calc(parts[0]!)) [left, right] = [parts[1]!, parts[2]!];
  else if (signs.length > 1) return { kind: 'note' };
  const value = calc(left); const answer = calc(right);
  if (!value || !answer) return { kind: 'note' };
  const right_ = value.t === answer.t ? showPython(value) === showPython(answer) : evaluatePython(`(${left}) == (${right})`)?.v === true;
  return { kind: 'check', right: right_, value: calcValue(value)!, notes: [] };
}
