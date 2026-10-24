// The scratch paper (กระดาษทด) under the working table (the Owner, 3 Oct: "a field for calculating ... like you're note
// and calculating by hand"). Pure: no React, no DOM. A line is a calculation, a calculation with the learner's own
// answer after = to check, a label line (sum = 2 + 4 + 6), or a note. Answers follow C's rules (the Owner chose "C
// rules"): C99/C11 with a 32-bit int and a signed 8-bit char, what MSVC cl /TC and gcc both print for the lesson's
// program, so 7 / 2 is 3, -7 % 3 is -1 and 'A' + 2 is 67 ('C'). Int math is exact (BigInt): a result outside int's
// range keeps its true value with an 'overflow' note (signed overflow is undefined in C), plus what compilers usually
// print there (each int step wrapped to 32 bits), which a check accepts too (Relief, 4 Oct); C's conversions wrap
// ((short), (char)). float is refused: the lessons use int and double. Nothing here throws, whatever the text.

/** letter: a char literal or a (char) cast was used and the int is 33..126. logic: the top operator is a comparison,
 *  ==, !=, &&, || or !, so the UI adds "(true)" / "(false)". digits: an int's exact digits when value (a double) cannot
 *  hold them, past 2^53 (99999 * 99999 * 99999 * 99999 is 99996000059999600001). wrapped: after an int overflow, what
 *  MSVC and gcc print when it differs from the exact value: every int step kept to 32 bits (2147483647 + 1 prints
 *  -2147483648, 1 << 31 >> 31 prints -1). */
export interface CValue { type: 'int' | 'double'; value: number; letter?: boolean; logic?: boolean; digits?: string; wrapped?: string;
  /** The value as its language prints it, when not C (a Python lesson's scratch paper: 5.0, True). */
  shown?: string }
// times-sign: 3 x 4, 3 · 4, 2(3) or 3 4 (C writes times as *). decrement: ++ or -- (C reads 5--3 as 5 -- 3, not 5 - -3).
// float: an f suffix (0.1f) or a (float) cast: float rounds to 24 bits, which the paper does not model (Relief, 4 Oct).
export type CalcError = 'divide-by-zero' | 'modulo-double' | 'octal-digit' | 'char-literal' | 'shift-range' | 'unsupported' | 'incomplete' | 'times-sign' | 'decrement' | 'float' | 'conversion';
// whole-division: a ÷ (the hints' sign, C's / here) between ints dropped a remainder (99 ÷ 5 is 19, not 19.8).
export type CalcNote = 'octal' | 'overflow' | 'whole-division';
export type LineRead =
  | { kind: 'empty' }
  | { kind: 'note' }
  | { kind: 'answer'; value: CValue; notes: CalcNote[] }
  // value: the calculation side's value (C's answer).
  | { kind: 'check'; right: boolean; value: CValue; notes: CalcNote[] }
  | { kind: 'error'; error: CalcError };

type Val = { t: 'int'; v: bigint } | { t: 'double'; v: number };
type Type = Val['t'];
type Node = { t: Type; d: number } & (
  | { k: 'lit'; val: Val }
  | { k: 'un'; op: string; a: Node }
  | { k: 'cast'; to: string; a: Node }
  | { k: 'bin'; op: string; a: Node; b: Node }
  | { k: 'if'; c: Node; a: Node; b: Node });
// word: a name, a string or a sign C has no use for here: the text is not a calculation (a note or a label).
// big: an int literal above INT_MAX, which only a learner's own written answer may be (see run).
type Tok = { k: 'val'; val: Val; chr?: true; big?: true } | { k: 'op'; s: string } | { k: 'cast'; to: string } | { k: 'word'; s: string } | { k: 'bad'; error: CalcError };
type Stop = { stop: CalcError };
// big: a plain literal above INT_MAX, a learner's own number: never C's side, never answered on its own line.
type Run = { val: Val; value: CValue; notes: CalcNote[]; plain: boolean; big: boolean } | { error: CalcError } | null;

const INT_MAX = 2147483647n; const INT_MIN = -2147483648n; const SAFE = BigInt(Number.MAX_SAFE_INTEGER);
const NOTES: readonly CalcNote[] = ['octal', 'overflow', 'whole-division'];
// Nesting deeper than any 60-character line can reach: a longer text stops here instead of overflowing the stack.
const MAX_DEPTH = 100;
const stop = (error: CalcError): never => { throw { stop: error } satisfies Stop; };
const isStop = (e: unknown): e is Stop => typeof e === 'object' && e !== null && 'stop' in e;

// What a phone keyboard or the hints may type for C's operators. ÷ stays itself up to the sum: it is C's / there, but a
// ÷ that drops a remainder says so (the hints write 99 ÷ 5 = 19.8, C gives 19).
const UNICODE: Record<string, string> = { '×': '*', '−': '-', '–': '-', '≤': '<=', '≥': '>=', '≠': '!=' };
const normalise = (text: string) => text.replace(/[×−–≤≥≠]/g, c => UNICODE[c]);

// Longest first. C has the assignments, ++, -- and ->, but a calculation without names cannot use them.
const OPS = ['<<=', '>>=', '||', '&&', '==', '!=', '<=', '>=', '<<', '>>', '++', '--', '->', '+=', '-=', '*=', '/=', '%=', '&=', '|=', '^=', ...'+-*/÷%<>!~&|^?:()='];
const NOT_HERE = new Set(['<<=', '>>=', '->', '+=', '-=', '*=', '/=', '%=', '&=', '|=', '^=', '=']);
// ++ and -- add or take 1 from a variable: C reads 1--1 as 1 -- 1 (not 1 - -1), so the paper says that, not "unsupported".
const STEPS = new Set(['++', '--']);
// Times as the school writes it (3 x 4, 3 · 4); C only has *.
const TIMES = /^[xX·⋅]$/;
const CASTS = new Set(['int', 'long', 'short', 'char', 'float', 'double']);
const TYPE_WORD = /^(?:int|long|short|char|float|double|signed|unsigned)$/;
// C's preprocessing number (1e+5 and 0x1F are one token, so 5x and 2nd are one word-like token too).
const NUMBER = /\.?\d(?:[eEpP][+-]|[\w.])*/y;
const WORD = /[\p{L}\p{M}_][\p{L}\p{M}\p{N}_]*/uy;
const ESCAPES = new Map([['n', 10], ['t', 9], ['r', 13], ['\\', 92], ["'", 39], ['"', 34], ['?', 63], ['a', 7], ['b', 8], ['f', 12], ['v', 11]]);

/** The index of the quote that closes the literal opened at i (a backslash escapes the next character), or ≥ length. */
function closeQuote(s: string, i: number, quote = "'") {
  let j = i + 1;
  while (j < s.length && s[j] !== quote) j += s[j] === '\\' ? 2 : 1;
  return j;
}
/** A char literal's code: one ASCII character 32..126 but ' and \, or an escape; null when C would refuse it. */
function charCode(body: string): number | null {
  if (body.length === 1) { const code = body.charCodeAt(0); return code >= 32 && code <= 126 && body !== '\\' ? code : null; }
  if (body[0] !== '\\') return null;
  const esc = body.slice(1);
  if (ESCAPES.has(esc)) return ESCAPES.get(esc)!;
  if (/^[0-7]{1,3}$/.test(esc)) { const code = parseInt(esc, 8); return code <= 0o377 ? code : null; }
  // \x takes every hex digit after it, and a char must hold the value: '\x0041' is 'A', '\x100' does not compile.
  const code = /^x[0-9A-Fa-f]+$/.test(esc) ? parseInt(esc.slice(1), 16) : 256;
  return code <= 0xff ? code : null;
}
// '\377' and '\xFF' are -1: char is signed in MSVC and gcc.
const charTok = (body: string): Tok => {
  const code = charCode(body);
  return code === null ? { k: 'bad', error: 'char-literal' } : { k: 'val', val: { t: 'int', v: BigInt(code > 127 ? code - 256 : code) }, chr: true };
};
/** An int literal's suffix: l, L, ll or LL is fine (int-sized here); a u makes it unsigned, which the paper does not do.
 *  Above INT_MAX it is marked big (see run). */
function intTok(v: bigint, suffix: string): Tok {
  if (/^(?:[uU](?:l|L|ll|LL)?|(?:l|L|ll|LL)[uU])$/.test(suffix)) return { k: 'bad', error: 'unsupported' };
  if (!/^(?:|l|L|ll|LL)$/.test(suffix)) return { k: 'word', s: suffix };
  return v > INT_MAX ? { k: 'val', val: { t: 'int', v }, big: true } : { k: 'val', val: { t: 'int', v } };
}
function numberTok(p: string, notes: Set<CalcNote>): Tok {
  let m = /^0[xX]([0-9A-Fa-f]+)([uUlL]*)$/.exec(p);
  if (m) return intTok(BigInt(`0x${m[1]}`), m[2]);
  m = /^((?:\d+\.\d*|\.\d+)(?:[eE][+-]?\d+)?|\d+[eE][+-]?\d+)([fFlL]?)$/.exec(p);
  if (m) {
    // 0.1f is a float: 0.1f == 0.1 is 0 in C. The paper refuses it rather than show a double's answer (Relief, 4 Oct).
    if (/[fF]/.test(m[2])) return { k: 'bad', error: 'float' };
    const v = Number(m[1]); return Number.isFinite(v) ? { k: 'val', val: { t: 'double', v } } : { k: 'bad', error: 'unsupported' };
  }
  m = /^(\d+)([uUlL]*)$/.exec(p);
  if (!m) return { k: 'word', s: p };
  const digits = m[1];
  if (digits.length < 2 || digits[0] !== '0') return intTok(BigInt(digits), m[2]);
  // A leading 0 is base 8 in C: 010 is 8, and 08 does not compile.
  if (/[89]/.test(digits)) return { k: 'bad', error: 'octal-digit' };
  const tok = intTok(BigInt(`0o${digits}`), m[2]);
  if (tok.k === 'val') notes.add('octal');
  return tok;
}

function lex(s: string, notes: Set<CalcNote>): Tok[] {
  const toks: Tok[] = [];
  for (let i = 0; i < s.length;) {
    const c = s[i];
    if (/\s/.test(c)) { i++; continue; }
    if (c === "'" || c === '"') {
      const end = closeQuote(s, i, c);
      toks.push(c === '"' ? { k: 'word', s: c } : end < s.length ? charTok(s.slice(i + 1, end)) : { k: 'bad', error: 'char-literal' });
      i = end + 1; continue;
    }
    NUMBER.lastIndex = i; WORD.lastIndex = i;
    const m = NUMBER.exec(s) ?? WORD.exec(s);
    if (m) { toks.push(/^[.\d]/.test(m[0]) ? numberTok(m[0], notes) : { k: 'word', s: m[0] }); i += m[0].length; continue; }
    const op = OPS.find(o => s.startsWith(o, i));
    toks.push(!op ? { k: 'word', s: c } : STEPS.has(op) ? { k: 'bad', error: 'decrement' } : NOT_HERE.has(op) ? { k: 'bad', error: 'unsupported' } : { k: 'op', s: op });
    i += op?.length ?? 1;
  }
  // ( type ) is a cast; its type's words are not names. (unsigned) or (long long) is C, but not on the paper; (float)
  // is refused like an f suffix.
  const word = (tok: Tok | undefined) => (tok?.k === 'word' ? tok.s : '');
  const out: Tok[] = [];
  for (let i = 0; i < toks.length; i++) {
    const tok = toks[i]; let j = i + 1;
    if (tok.k === 'op' && tok.s === '(') while (TYPE_WORD.test(word(toks[j]))) j++;
    const end = toks[j];
    if (j > i + 1 && end?.k === 'op' && end.s === ')') {
      const words = toks.slice(i + 1, j).map(word);
      const to = words.length === 1 && CASTS.has(words[0]) ? words[0] : '';
      out.push(to === 'float' ? { k: 'bad', error: 'float' } : to ? { k: 'cast', to } : { k: 'bad', error: 'unsupported' });
      i = j; continue;
    }
    out.push(tok);
  }
  return out;
}

const isNumber = (tok: Tok | 'x' | undefined) => typeof tok === 'object' && tok.k === 'val' && !tok.chr;
const isOpen = (tok: Tok | 'x' | undefined) => typeof tok === 'object' && tok.k === 'op' && tok.s === '(';
/** Times written the school way: 3 x 4, 3x4, 3 · 4, 3 x (2) (an x after a number) or 2(3) (a number then a bracket),
 *  when * in those places leaves no word: x goes up 2, max 3 (x) and 0x1F stay. Numbers side by side are a row the
 *  program prints (1 2 3 4), a note, never a times sign (recheck, 3 Oct). */
function timesSign(toks: Tok[]): boolean {
  const parts = toks.flatMap((tok): (Tok | 'x')[] => {
    if (tok.k !== 'word') return [tok];
    // 3x4, 3x and x4 are one word to C (a preprocessing number, a name): its pieces must be x and numbers.
    const pieces = /^0[xX]/.test(tok.s) ? [tok.s] : tok.s.split(/(?=[xX·⋅])|(?<=[xX·⋅])/);
    const split = pieces.map(p => (TIMES.test(p) ? 'x' : numberTok(p, new Set())));
    return split.every(p => p === 'x' || isNumber(p)) ? split : [tok];
  });
  const out: Tok[] = []; let found = false;
  parts.forEach((tok, i) => {
    if (tok === 'x') { const between = isNumber(parts[i - 1]) && (isNumber(parts[i + 1]) || isOpen(parts[i + 1])); found ||= between; out.push(between ? { k: 'op', s: '*' } : { k: 'word', s: tok }); return; }
    if (isNumber(out[out.length - 1]) && isOpen(tok)) { found = true; out.push({ k: 'op', s: '*' }); }
    out.push(tok);
  });
  return found && !out.some(tok => tok.k === 'word');
}

// Lowest to highest precedence; each level reads left to right. ÷ is C's / (see UNICODE).
const LEVELS = [['||'], ['&&'], ['|'], ['^'], ['&'], ['==', '!='], ['<', '<=', '>', '>='], ['<<', '>>'], ['+', '-'], ['*', '/', '÷', '%']];
const ARITH = new Set(['+', '-', '*', '/', '÷', '%']);
const INT_ONLY = new Set(['<<', '>>', '&', '|', '^']);
const LOGIC = new Set(['||', '&&', '==', '!=', '<', '<=', '>', '>=']);

/** Tokens -> a typed tree. A type error C reports while compiling (7.0 % 2, 1.0 << 2) holds in a branch that never
 *  runs too, so it is found here, not while evaluating. */
function parse(toks: Tok[]): Node {
  let at = 0; let nest = 0; let compile: CalcError | null = null;
  const peek = () => { const tok = toks[at]; return tok?.k === 'op' ? tok.s : ''; };
  const make = (node: Node) => (node.d > MAX_DEPTH ? stop('unsupported') : node);
  const deeper = <T>(f: () => T): T => { if (++nest > MAX_DEPTH) stop('unsupported'); const out = f(); nest--; return out; };
  const ternary = (): Node => {
    const c = binary(0);
    if (peek() !== '?') return c;
    at++; const a = deeper(ternary);
    if (peek() !== ':') stop('incomplete');
    at++; const b = deeper(ternary);
    return make({ k: 'if', c, a, b, t: a.t === 'double' || b.t === 'double' ? 'double' : 'int', d: 1 + Math.max(c.d, a.d, b.d) });
  };
  const binary = (level: number): Node => {
    if (level === LEVELS.length) return unary();
    let a = binary(level + 1);
    while (LEVELS[level].includes(peek())) {
      const op = peek(); at++; const b = binary(level + 1);
      const either = a.t === 'double' || b.t === 'double' ? 'double' : 'int';
      if (either === 'double' && op === '%') compile ??= 'modulo-double';
      if (either === 'double' && INT_ONLY.has(op)) compile ??= 'unsupported';
      a = make({ k: 'bin', op, a, b, t: ARITH.has(op) ? either : 'int', d: 1 + Math.max(a.d, b.d) });
    }
    return a;
  };
  const unary = (): Node => {
    const tok = toks[at];
    if (tok?.k === 'op' && '+-!~'.includes(tok.s) && tok.s.length === 1) {
      at++; const a = deeper(unary);
      if (tok.s === '~' && a.t === 'double') compile ??= 'unsupported';
      return make({ k: 'un', op: tok.s, a, t: tok.s === '!' || tok.s === '~' ? 'int' : a.t, d: a.d + 1 });
    }
    if (tok?.k === 'cast') { at++; const a = deeper(unary); return make({ k: 'cast', to: tok.to, a, t: tok.to === 'double' ? 'double' : 'int', d: a.d + 1 }); }
    at++;
    if (tok?.k === 'val') return { k: 'lit', val: tok.val, t: tok.val.t, d: 1 };
    if (tok?.k !== 'op' || tok.s !== '(') return stop('incomplete');
    const inner = deeper(ternary);
    if (peek() !== ')') stop('incomplete');
    at++; return inner;
  };
  const root = ternary();
  if (at < toks.length) stop('incomplete');
  return compile ? stop(compile) : root;
}

const num = (x: Val) => (x.t === 'int' ? Number(x.v) : x.v);
const truthy = (x: Val) => (x.t === 'int' ? x.v !== 0n : x.v !== 0);
const bool = (b: boolean): Val => ({ t: 'int', v: b ? 1n : 0n });
// & | ^ ~ work on the 32 bits C holds (two's complement): ~0 is -1, -1 & 255 is 255.
const bits = (x: Val) => BigInt.asIntN(32, x.t === 'int' ? x.v : 0n);

/** wrap: work it out as the compiled program usually does after an overflow: every int step kept to 32 bits (two's
 *  complement), while a literal keeps its value (C reads 4294967296 as a long long, not as 0). */
function evaluateTree(root: Node, notes: Set<CalcNote>, wrap = false): Val {
  const int = (v: bigint): Val => {
    if (wrap) return { t: 'int', v: BigInt.asIntN(32, v) };
    if (v > INT_MAX || v < INT_MIN) notes.add('overflow');
    return { t: 'int', v };
  };
  // C would print inf or nan; the paper does not go there (1e308 * 10).
  const dbl = (v: number): Val => (Number.isFinite(v) ? { t: 'double', v } : stop('unsupported'));
  const binary = (op: string, x: Val, y: Val): Val => {
    if (x.t === 'int' && y.t === 'int') {
      const a = x.v; const b = y.v;
      switch (op) {
        case '+': return int(a + b);
        case '-': return int(a - b);
        case '*': return int(a * b);
        // BigInt division truncates toward zero and its remainder takes the dividend's sign, as C99 does.
        case '/': case '÷':
          if (b === 0n) return stop('divide-by-zero');
          if (op === '÷' && a % b !== 0n) notes.add('whole-division');
          return int(a / b);
        case '%':
          if (b === 0n) return stop('divide-by-zero');
          // INT_MIN % -1 is undefined in C (its quotient, INT_MIN / -1, is outside int): exact math says 0 (Relief, 4 Oct).
          if (a === INT_MIN && b === -1n) notes.add('overflow');
          return int(a % b);
        // >> of a negative is arithmetic in MSVC and gcc (BigInt's >> too).
        case '<<': case '>>': return b < 0n || b > 31n ? stop('shift-range') : int(op === '<<' ? a << b : a >> b);
        case '&': return int(bits(x) & bits(y));
        case '|': return int(bits(x) | bits(y));
        case '^': return int(bits(x) ^ bits(y));
        case '<': return bool(a < b);
        case '<=': return bool(a <= b);
        case '>': return bool(a > b);
        case '>=': return bool(a >= b);
        case '==': return bool(a === b);
        case '!=': return bool(a !== b);
      }
      return stop('unsupported');
    }
    const a = num(x); const b = num(y);
    switch (op) {
      case '+': return dbl(a + b);
      case '-': return dbl(a - b);
      case '*': return dbl(a * b);
      // Undefined only for ints in C, but a learner's 7.0 / 0 is a slip, not inf.
      case '/': case '÷': return b === 0 ? stop('divide-by-zero') : dbl(a / b);
      case '<': return bool(a < b);
      case '<=': return bool(a <= b);
      case '>': return bool(a > b);
      case '>=': return bool(a >= b);
      case '==': return bool(a === b);
      case '!=': return bool(a !== b);
    }
    return stop('unsupported');
  };
  const ev = (n: Node): Val => {
    switch (n.k) {
      case 'lit': return n.val;
      // Only the branch C runs is worked out (1 ? 2 : 1 / 0 is 2); a double in either branch makes the result double.
      case 'if': { const x = ev(truthy(ev(n.c)) ? n.a : n.b); return n.t === 'double' ? dbl(num(x)) : x; }
      case 'cast': {
        const x = ev(n.a);
        if (n.to === 'double') return dbl(num(x));
        const whole = x.t === 'int' ? x.v : BigInt(Math.trunc(x.v));
        // A double outside the type's range is undefined in C, with no usual answer: gcc's folding saturates, x86 at
        // run time gives INT_MIN ((int)3e9, (short)3e9). Not worked out at all, so no value goes on as a fact ((int)3e9
        // > 0; Relief, 4 Oct 02:19 and 02:39).
        const width = n.to === 'short' ? 16 : n.to === 'char' ? 8 : 32;
        if (x.t === 'double' && BigInt.asIntN(width, whole) !== whole) return stop('conversion');
        if (n.to !== 'short' && n.to !== 'char') return int(whole);
        // An int wraps into a short or a char.
        return { t: 'int', v: BigInt.asIntN(width, whole) };
      }
      case 'un': {
        const x = ev(n.a);
        if (n.op === '!') return bool(!truthy(x));
        if (n.op === '~') return int(~bits(x));
        if (n.op === '-') return x.t === 'int' ? int(-x.v) : dbl(-x.v);
        return x;
      }
      case 'bin': {
        const x = ev(n.a);
        // && and || stop as C does: 0 && 1 / 0 is 0.
        if (n.op === '&&') return bool(truthy(x) && truthy(ev(n.b)));
        if (n.op === '||') return bool(truthy(x) || truthy(ev(n.b)));
        return binary(n.op, x, ev(n.b));
      }
    }
  };
  return ev(root);
}
/** What the compiled program usually prints for an int calculation that overflowed (MSVC and gcc wrap), or null when
 *  that run stops where the exact one did not (65536 * 65536 becomes 0, then 1 / it). */
function wrappedRun(root: Node): bigint | null {
  try { const w = evaluateTree(root, new Set(), true); return w.t === 'int' ? BigInt.asIntN(32, w.v) : null; } catch { return null; }
}

/** The whole text as one calculation, with what the line reader needs: the exact value and whether it is a plain
 *  number or char literal (-3, (3.33), +3.33, 'C'), which is the learner's answer rather than a calculation. */
function run(text: string): Run {
  try {
    const notes = new Set<CalcNote>();
    const toks = lex(normalise(text), notes);
    if (timesSign(toks)) return { error: 'times-sign' };
    if (!toks.length || toks.some(tok => tok.k === 'word')) return null;
    // A row of numbers with nothing between them (1 2 3 4, 4  2  6) is output written down: a note.
    if (toks.length > 1 && toks.every(isNumber)) return null;
    const bad = toks.find(tok => tok.k === 'bad');
    if (bad?.k === 'bad') return { error: bad.error };
    // Brackets do not make a calculation: ((7)) and (-2) are plain too (the parse matches them).
    const core = toks.filter(tok => tok.k !== 'op' || (tok.s !== '(' && tok.s !== ')'));
    const [first, second] = core;
    const plain = core.length === 1 ? first.k === 'val' : core.length === 2 && first.k === 'op' && (first.s === '-' || first.s === '+') && second.k === 'val';
    // Above INT_MAX a literal is another type in C: 0x80000000..0xFFFFFFFF are unsigned (0xFFFFFFFF == -1 is 1), and
    // MSVC and gcc type 2147483648 differently. Only the learner's own written answer may be one (2147483647 + 1 =
    // -2147483648); in a calculation the paper does not work it out (Relief, 4 Oct 02:19).
    if (!plain && toks.some(tok => tok.k === 'val' && tok.big)) return { error: 'unsupported' };
    const root = parse(toks);
    const val = evaluateTree(root, notes);
    const value: CValue = { type: val.t, value: num(val) };
    if (val.t === 'int' && val.v >= 33n && val.v <= 126n && toks.some(tok => (tok.k === 'val' && tok.chr) || (tok.k === 'cast' && tok.to === 'char'))) value.letter = true;
    if ((root.k === 'bin' && LOGIC.has(root.op)) || (root.k === 'un' && root.op === '!')) value.logic = true;
    if (val.t === 'int' && (val.v > SAFE || val.v < -SAFE)) value.digits = val.v.toString();
    // 2147483647 + 1 = -2147483648 is the program's own output: the check accepts it next to the exact value.
    const big = toks.some(tok => tok.k === 'val' && tok.big);
    if (big) notes.delete('overflow'); // the learner's own written number (-9007199254740993), not C's
    const w = val.t === 'int' && notes.has('overflow') ? wrappedRun(root) : null;
    if (w !== null && w !== val.v) value.wrapped = w.toString();
    return { val, value, notes: NOTES.filter(note => notes.has(note)), plain, big };
  } catch (e) {
    return { error: isStop(e) ? e.stop : 'unsupported' };
  }
}

/** One calculation. null: not a calculation (a name, a word in any language, a string). */
export function evaluate(expression: string): { value: CValue; notes: CalcNote[] } | { error: CalcError } | null {
  const out = run(expression);
  return out && 'val' in out ? { value: out.value, notes: out.notes } : out;
}

/** The = signs that stand alone: not in ==, !=, <=, >= and not inside a char literal ('='). */
function equalsSigns(s: string): number[] {
  const at: number[] = [];
  for (let i = 0; i < s.length; i++) {
    if (s[i] === "'") i = closeQuote(s, i);
    else if (s[i] === '=') { if (s[i + 1] === '=') i++; else at.push(i); }
    else if ('!<>'.includes(s[i]) && s[i + 1] === '=') i++;
  }
  return at;
}
/** Decimals a plain number is written with, through its brackets, sign and suffix ((3.33) and 3.33L -> 2; 3.33f is a
 *  float, refused before this); 0 for anything else (with the brackets gone, only a plain number is left to match). */
const decimals = (text: string) => /^[+-]?\d*\.(\d+)[lL]?$/.exec(text.replace(/[\s()]/g, ''))?.[1].length ?? 0;
const same = (a: Val, b: Val) => (a.t === 'int' && b.t === 'int' ? a.v === b.v : num(a) === num(b));
type Done = Extract<Run, { val: Val }>;
/** x's wrapped value (what the program prints after an overflow) is y's int: 2147483647 + 1 = -2147483648. */
const wraps = (x: Done, y: Done) => x.value.wrapped !== undefined && y.val.t === 'int' && BigInt(x.value.wrapped) === y.val.v;
const isPlain = (out: Run) => !!out && 'val' in out && out.plain;

/** L = R: a check when both sides work out, a label line when only R does, a bare = when R is blank. */
function sides(L: string, R: string): LineRead {
  const l = run(L); const r = R ? run(R) : null;
  if (l && 'val' in l && r && 'val' in r) {
    // C's side is the one that is not a plain number (14 = 3 * 4 + 2); with two calculations it is the left one.
    const swap = l.plain && !r.plain; const calc = swap ? r : l; const mine = swap ? l : r;
    // Two written numbers, one above INT_MAX, either way round: nothing of C's to check (Relief, 4 Oct 02:39).
    if (calc.big || (calc.plain && mine.big)) return { kind: 'note' };
    // The decimals written on a plain side (a calculation has none) set how close is right; between two plain numbers
    // the one with fewer sets it, so 3.33 = 3.333 and 3.333 = 3.33 agree.
    const dl = decimals(L); const dr = decimals(R);
    const d = l.plain && r.plain ? Math.min(dl, dr) : Math.max(dl, dr);
    // C prints an int calculation without a decimal point and a double one with it: 7 / 2 = 3.0 and 6.0 / 2 = 3 are
    // not what it prints (Relief, 4 Oct). Two plain numbers (3 = 3.0) and two calculations compare by value.
    const typed = mine.plain && !calc.plain && calc.val.t !== mine.val.t;
    // Written decimals (d > 0) mean a double side by now: typed has taken an int one. After an int overflow the exact
    // value and the program's printed one are both right, on either side.
    // Only C's side wraps: a learner's 4294967298 is not 2 (1 + 1 = 4294967298 is ✗).
    const close = d > 0 ? Math.abs(num(calc.val) - num(mine.val)) <= 0.5 * 10 ** -d + 1e-9 : same(calc.val, mine.val) || wraps(calc, mine);
    // An overflow note speaks of C's side, never of the learner's own big number (1 + 1 = 4294967298; Relief, 4 Oct).
    const notes = NOTES.filter(note => calc.notes.includes(note) || (note !== 'overflow' && mine.notes.includes(note)));
    // An int overflow that goes on into a double ((2147483647 + 1) * 1.0) prints what the compiler happened to do: the
    // paper shows the value with its note and judges nothing (recheck, 4 Oct).
    if (calc.val.t === 'double' && calc.notes.includes('overflow')) return { kind: 'answer', value: calc.value, notes };
    return { kind: 'check', right: close && !typed, value: calc.value, notes };
  }
  if (l && 'error' in l) return { kind: 'error', error: l.error };
  if (r && 'error' in r) return { kind: 'error', error: r.error };
  // A number above INT_MAX on its own side is never C's answer: int x = 0xFFFFFFFF; prints -1 (Relief, 4 Oct 02:39).
  if (!R && l) return l.big ? { kind: 'note' } : { kind: 'answer', value: l.value, notes: l.notes };
  // A label answers a calculation, never the learner's own number back (x = 5, = 5, 1,000 + 1 = 5 are notes). A literal
  // C reads differently from how it looks is answered (ch1 = 'A' is 65, m = 010 is 8, x = 0x1F, x = 1e3).
  if (!l && r && !r.big && (!r.plain || r.notes.length > 0 || !/^[+-]?\d+(\.\d+)?$/.test(R.replace(/[\s()]/g, '')))) return { kind: 'answer', value: r.value, notes: r.notes };
  return { kind: 'note' };
}

/**
 * One line of the scratch paper (the Owner chose "Lines with answers", 3 Oct). A calculation shows its answer; with the
 * learner's answer after = it is checked; words before = are a label (ผลรวม = 2+4+6); a bare = at the end asks for the
 * answer (17 % 5 =); the hints' chain label = calculation = answer (sum = 2 × 55 = 110) checks the calculation;
 * anything else is a note. A written answer with d decimals is right when it is the double rounded to d places
 * (10.0 / 3 = 3.33), but an int answer must be exact and written as C prints it (7 / 2 = 3.5 and 7 / 2 = 3.0 are not:
 * C gives 3).
 */
export function readLine(text: string): LineRead {
  if (!text.trim()) return { kind: 'empty' };
  const line = normalise(text); const signs = equalsSigns(line);
  // A sentence never gets here as a calculation: any word in it makes run() null, so it is a note.
  if (!signs.length) {
    const out = run(line);
    if (!out) return { kind: 'note' };
    if (!('val' in out)) return { kind: 'error', error: out.error };
    return out.big ? { kind: 'note' } : { kind: 'answer', value: out.value, notes: out.notes };
  }
  const parts = [...signs, line.length].map((end, i) => line.slice(i ? signs[i - 1] + 1 : 0, end).trim());
  if (signs.length === 1) return sides(parts[0], parts[1]);
  const [label, calc, answer] = parts;
  if (signs.length === 2 && !run(label) && calc && !isPlain(run(calc)) && isPlain(run(answer))) return sides(calc, answer);
  return { kind: 'note' };
}

/** '3', '-3', "67 'C'", '4.0', '3.5', '3.333333', '99996000059999600001': at most 6 decimals, a whole double keeps .0
 *  (no true/false words: the UI adds them from its copy). */
export function formatValue(value: CValue): string {
  if (value.shown !== undefined) return value.shown;
  const v = value.value;
  if (value.type === 'int') {
    const digits = value.digits ?? (Number.isInteger(v) ? BigInt(v).toString() : String(Math.trunc(v)));
    if (!value.letter || v < 33 || v > 126) return digits;
    const ch = String.fromCharCode(v);
    return `${digits} '${ch === "'" || ch === '\\' ? `\\${ch}` : ch}'`;
  }
  if (!Number.isFinite(v) || Math.abs(v) >= 1e21) return String(v);
  const micro = millionths(v); const whole = micro / 1000000n; const part = micro % 1000000n;
  const sign = v < 0 && micro > 0n ? '-' : '';
  if (part === 0n && whole < 10n ** 15n) return `${sign}${whole}.0`;
  return `${sign}${whole}.${part.toString().padStart(6, '0')}`.replace(/0+$/, '').replace(/\.$/, '');
}
/** |v| in millionths, rounded as C's printf("%.6f") does: from the double's exact binary value, a tie to even
 *  (1.0 / 128 = 0.0078125 prints 0.007812; toFixed would say 0.007813; Relief, 4 Oct). */
function millionths(v: number): bigint {
  const view = new DataView(new ArrayBuffer(8)); view.setFloat64(0, Math.abs(v));
  const raw = view.getBigUint64(0); const exponent = Number(raw >> 52n); const fraction = raw & ((1n << 52n) - 1n);
  // |v| = mantissa * 2^power exactly (a subnormal has no hidden 1 bit).
  const mantissa = exponent ? fraction | (1n << 52n) : fraction; const power = Math.max(exponent, 1) - 1075;
  if (power >= 0) return (mantissa << BigInt(power)) * 1000000n;
  const scaled = mantissa * 1000000n; const unit = 1n << BigInt(-power);
  const q = scaled / unit; const twice = (scaled % unit) * 2n;
  return twice > unit || (twice === unit && q % 2n === 1n) ? q + 1n : q;
}
