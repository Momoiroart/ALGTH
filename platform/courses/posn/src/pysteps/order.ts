// The Order line (the Owner 18 Oct via Relief 06:34: "make it has bracket for what calculated first too"): under shown code,
// a line that mixes operators is written again with every inner operation in brackets, by Python's own precedence
// (x = a + c *2 **a**b -> x = a + (c * (2 ** (a ** b)))). A small recursive-descent parser of Python's expression grammar:
// ** binds from the right and tighter than a unary minus on its left (-2**2 = -(2 ** 2)), its right side may be unary (2**-1);
// then unary + -; * / // % and + - from the left; a comparison chain (a < b < c) stays one operation; not; and; or. Brackets
// the code already has are kept. Anything it does not know (lambda, f-strings, slices, tuples, |, in, is, if/while lines…)
// gives no Order line, so it never shows a wrong one. Spaces never change the result. Checked against CPython in order.test.ts.

type Node =
  | { k: 'atom'; text: string }
  | { k: 'paren'; inner: Node }
  | { k: 'call'; fn: Node; args: readonly { name?: string; value: Node }[] }
  | { k: 'attr'; obj: Node; name: string }
  | { k: 'sub'; obj: Node; index: Node }
  | { k: 'bin'; op: string; left: Node; right: Node }
  | { k: 'unary'; op: string; operand: Node }
  | { k: 'chain'; ops: readonly string[]; operands: readonly Node[] };

const KEYWORDS = new Set(['and', 'or', 'not', 'in', 'is', 'if', 'else', 'elif', 'lambda', 'for', 'while', 'def', 'return', 'import', 'from', 'as', 'with', 'yield', 'await', 'async', 'del', 'pass', 'break', 'continue', 'global', 'nonlocal', 'class', 'try', 'except', 'finally', 'raise', 'assert']);
const TOKEN = /\s*(?:(\d[\d_]*(?:\.\d*)?(?:[eE][+-]?\d+)?j?|\.\d+(?:[eE][+-]?\d+)?j?)|([A-Za-z_]\w*)|('(?:[^'\\]|\\.)*'|"(?:[^"\\]|\\.)*")|(\*\*|\/\/|==|!=|<=|>=|[-+*/%<>()[\],.=]))/y;
const COMPARE = new Set(['<', '>', '==', '!=', '<=', '>=']);

function tokenize(src: string): string[] | null {
  const out: string[] = [];
  TOKEN.lastIndex = 0;
  while (TOKEN.lastIndex < src.length) {
    if (/^\s*$/.test(src.slice(TOKEN.lastIndex))) break;
    const at = TOKEN.lastIndex;
    const m = TOKEN.exec(src);
    if (!m) return null;
    // a string prefix (f'…', r'…') reads as a name followed by a string: refuse it
    if (m[3] && /\w$/.test(src.slice(0, at + m[0].length - m[3].length))) return null;
    if (m[3]?.startsWith("''") && m[3].length === 2 && src[TOKEN.lastIndex] === "'") return null; // triple quotes
    if (m[3]?.startsWith('""') && m[3].length === 2 && src[TOKEN.lastIndex] === '"') return null;
    out.push(m[1] ?? m[2] ?? m[3] ?? m[4]!);
  }
  return out;
}

class Parser {
  i = 0;
  arith = false;
  readonly t: readonly string[];
  constructor(tokens: readonly string[]) { this.t = tokens; }
  peek(): string | undefined { return this.t[this.i]; }
  take(want?: string): string {
    const tok = this.t[this.i];
    if (tok === undefined || (want !== undefined && tok !== want)) throw new Error('syntax');
    this.i++;
    return tok;
  }
  expr(): Node { return this.or(); }
  or(): Node { let left = this.and(); while (this.peek() === 'or') { this.i++; left = { k: 'bin', op: 'or', left, right: this.and() }; } return left; }
  and(): Node { let left = this.not(); while (this.peek() === 'and') { this.i++; left = { k: 'bin', op: 'and', left, right: this.not() }; } return left; }
  not(): Node { if (this.peek() === 'not') { this.i++; return { k: 'unary', op: 'not', operand: this.not() }; } return this.compare(); }
  compare(): Node {
    const first = this.sum();
    const ops: string[] = []; const operands = [first];
    while (COMPARE.has(this.peek() ?? '')) { ops.push(this.take()); operands.push(this.sum()); }
    return ops.length ? { k: 'chain', ops, operands } : first;
  }
  sum(): Node { let left = this.term(); while (this.peek() === '+' || this.peek() === '-') { const op = this.take(); this.arith = true; left = { k: 'bin', op, left, right: this.term() }; } return left; }
  term(): Node { let left = this.factor(); while (['*', '/', '//', '%'].includes(this.peek() ?? '')) { const op = this.take(); this.arith = true; left = { k: 'bin', op, left, right: this.factor() }; } return left; }
  factor(): Node {
    if (this.peek() === '-' || this.peek() === '+') { const op = this.take(); this.arith = true; return { k: 'unary', op, operand: this.factor() }; }
    return this.power();
  }
  power(): Node {
    const base = this.primary();
    if (this.peek() !== '**') return base;
    this.i++; this.arith = true;
    return { k: 'bin', op: '**', left: base, right: this.factor() };
  }
  primary(): Node {
    let node = this.atom();
    for (;;) {
      const tok = this.peek();
      if (tok === '(') {
        this.i++;
        const args: { name?: string; value: Node }[] = [];
        while (this.peek() !== ')') {
          const name = /^[A-Za-z_]\w*$/.test(this.peek() ?? '') && this.t[this.i + 1] === '=' ? this.take() : undefined;
          if (name) this.take('=');
          args.push({ name, value: this.expr() });
          if (this.peek() !== ')') this.take(',');
        }
        this.take(')');
        node = { k: 'call', fn: node, args };
      } else if (tok === '.') { this.i++; const name = this.take(); if (!/^[A-Za-z_]\w*$/.test(name) || KEYWORDS.has(name)) throw new Error('syntax'); node = { k: 'attr', obj: node, name }; }
      else if (tok === '[') { this.i++; const index = this.expr(); this.take(']'); node = { k: 'sub', obj: node, index }; }
      else return node;
    }
  }
  atom(): Node {
    const tok = this.take();
    if (tok === '(') { const inner = this.expr(); this.take(')'); return { k: 'paren', inner }; }
    if (/^[A-Za-z_]\w*$/.test(tok) && !KEYWORDS.has(tok)) return { k: 'atom', text: tok };
    if (/^[\d.'"]/.test(tok) && tok !== '.') {
      if (/^['"]/.test(tok) && /^['"]/.test(this.peek() ?? '')) throw new Error('syntax'); // 'a' 'b' joins: not shown
      return { k: 'atom', text: tok };
    }
    throw new Error('syntax');
  }
}

const isOp = (n: Node) => n.k === 'bin' || n.k === 'unary' || n.k === 'chain';
let added = 0;
const wrap = (n: Node): string => { if (!isOp(n)) return show(n); added++; return `(${show(n)})`; };
function show(n: Node): string {
  switch (n.k) {
    case 'atom': return n.text;
    case 'paren': return `(${show(n.inner)})`;
    case 'call': return `${show(n.fn)}(${n.args.map(a => (a.name ? `${a.name}=` : '') + show(a.value)).join(', ')})`;
    case 'attr': return `${show(n.obj)}.${n.name}`;
    case 'sub': return `${show(n.obj)}[${show(n.index)}]`;
    case 'bin': return `${wrap(n.left)} ${n.op} ${wrap(n.right)}`;
    case 'unary': return n.op === 'not' ? `not ${wrap(n.operand)}` : `${n.op}${wrap(n.operand)}`;
    case 'chain': return n.operands.map((o, i) => (i ? ` ${n.ops[i - 1]} ` : '') + wrap(o)).join('');
  }
}

/** The bracketed form of one line of code, or null when the line needs none (fewer than two operations, nothing to bracket,
 * no arithmetic in it) or uses syntax this does not read. Forms: `name = expr`, `name op= expr`, a bare expression. */
export function orderLine(line: string): string | null {
  if (line.includes('#') && /['"]/.test(line)) return null; // a # that may sit inside a string: not worth reading
  const code = line.replace(/#.*$/, '');
  const m = /^\s*([A-Za-z_]\w*)\s*(\*\*|\/\/|[-+*/%])?=(?!=)(.*)$/.exec(code);
  if (m && KEYWORDS.has(m[1]!)) return null;
  const tokens = tokenize(m ? m[3]! : code);
  if (!tokens?.length) return null;
  const p = new Parser(tokens);
  let tree: Node;
  try { tree = p.expr(); } catch { return null; }
  if (p.i !== tokens.length) return null;
  added = 0;
  const text = show(tree);
  if (!added || !p.arith) return null;
  return m ? `${m[1]} ${m[2] ?? ''}= ${text}` : text;
}

/** Every line of a shown program that gets an Order line (line numbers from 1). */
export function orderLines(code: string): { line: number; text: string }[] {
  return code.replace(/\n$/, '').split('\n').flatMap((line, i) => {
    const text = orderLine(line);
    return text ? [{ line: i + 1, text }] : [];
  });
}
