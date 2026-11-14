// HOTFIX-E: runs the JavaScript Blockly makes without compiling code at run time, which the site's content security policy
// refuses (script-src has no 'unsafe-eval'). The code is read once into small functions, one per piece, that run it:
// every operator, property read and call is JavaScript's own, so values, text and error messages come out as before.
// It reads what Blockly's generators and their helper functions write: var and function, if, for, for-in and for-of,
// while, do-while, break, continue, return and throw, and expressions with arrow and function values, regular
// expressions, and array and object literals. Anything else stops the program with a SyntaxError, as bad code did.

// The program's values are whatever it makes, so its operators take any value, as JavaScript's own do.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Js = any;

interface Token { kind: 'num' | 'str' | 'name' | 'punc' | 'regex' | 'end'; text: string; value?: unknown; nl: boolean }

const PUNCTUATORS = ['>>>=', '===', '!==', '**=', '<<=', '>>=', '>>>', '=>', '==', '!=', '<=', '>=', '&&', '||', '??', '++', '--',
  '+=', '-=', '*=', '/=', '%=', '&=', '|=', '^=', '**', '<<', '>>', ...'{}()[];,<>+-*/%&|^!~?:=.'];
const NUMBER = /0[xX][\da-fA-F]+|0[oO][0-7]+|0[bB][01]+|(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?/y;
const NAME = /[\p{ID_Start}$_][\p{ID_Continue}$\u200c\u200d]*/uy;
const LINE_END = /[\n\r\u2028\u2029]/;
// A / after these words (or after an operator) starts a regular expression; after a value it divides.
const BEFORE_REGEX = new Set(['return', 'typeof', 'instanceof', 'in', 'of', 'new', 'delete', 'void', 'throw', 'case', 'do', 'else']);
const RESERVED = new Set(('break case catch class const continue debugger default delete do else enum export extends false finally ' +
  'for function if import in instanceof new null return super switch this throw true try typeof var void while with').split(' '));
const BAD_TOKEN = 'Invalid or unexpected token';

function tokenize(code: string): Token[] {
  const tokens: Token[] = [];
  let at = 0, nl = false;
  const push = (kind: Token['kind'], text: string, value?: unknown) => { tokens.push({ kind, text, value, nl }); nl = false; at += text.length; };
  while (at < code.length) {
    const char = code[at]!, next = code[at + 1] ?? '';
    if (LINE_END.test(char)) { nl = true; at++; }
    else if (/\s/.test(char)) at++;
    else if (char === '/' && next === '/') while (at < code.length && !LINE_END.test(code[at]!)) at++;
    else if (char === '/' && next === '*') {
      const end = code.indexOf('*/', at + 2);
      if (end < 0) throw new SyntaxError(BAD_TOKEN);
      if (LINE_END.test(code.slice(at, end))) nl = true;
      at = end + 2;
    } else if (/\d/.test(char) || (char === '.' && /\d/.test(next))) {
      NUMBER.lastIndex = at;
      const text = NUMBER.exec(code)![0];
      push('num', text, Number(text));
    } else if (char === '"' || char === "'") {
      const [value, end] = readString(code, at);
      push('str', code.slice(at, end), value);
    } else if (char === '/' && regexAllowed(tokens.at(-1))) {
      const [body, flags, end] = readRegex(code, at);
      push('regex', code.slice(at, end), [body, flags]);
    } else {
      NAME.lastIndex = at;
      const name = NAME.exec(code)?.[0];
      const text = name ?? PUNCTUATORS.find(each => code.startsWith(each, at));
      if (!text) throw new SyntaxError(BAD_TOKEN);
      push(name ? 'name' : 'punc', text);
    }
  }
  tokens.push({ kind: 'end', text: '', nl: true });
  return tokens;
}

const regexAllowed = (last?: Token) =>
  !last || (last.kind === 'punc' ? ![')', ']', '}'].includes(last.text) : last.kind === 'name' && BEFORE_REGEX.has(last.text));

/** A quoted string's value and the index after its closing quote, with every escape JavaScript reads (a backslash before a
 * line end continues the line: Blockly writes a text block's new line so). */
function readString(code: string, start: number): [string, number] {
  const quote = code[start];
  let at = start + 1, value = '';
  for (;;) {
    const char = code[at++];
    if (char === undefined || char === '\n' || char === '\r') throw new SyntaxError(BAD_TOKEN);
    if (char === quote) return [value, at];
    if (char !== '\\') { value += char; continue; }
    const next = code[at++];
    const hex = (digits: string) => {
      if (!/^[\da-fA-F]+$/.test(digits) || parseInt(digits, 16) > 0x10ffff) throw new SyntaxError('Invalid hexadecimal escape sequence');
      return String.fromCodePoint(parseInt(digits, 16));
    };
    if (next === undefined) throw new SyntaxError(BAD_TOKEN);
    else if (next === 'n') value += '\n';
    else if (next === 't') value += '\t';
    else if (next === 'r') value += '\r';
    else if (next === 'b') value += '\b';
    else if (next === 'f') value += '\f';
    else if (next === 'v') value += '\v';
    else if (next === 'x') { value += hex(code.slice(at, at + 2).padEnd(2, 'g')); at += 2; }
    else if (next === 'u' && code[at] === '{') { const end = code.indexOf('}', at); value += hex(end < 0 ? 'g' : code.slice(at + 1, end)); at = end + 1; }
    else if (next === 'u') { value += hex(code.slice(at, at + 4).padEnd(4, 'g')); at += 4; }
    else if (next === '\r') { if (code[at] === '\n') at++; }
    else if (!LINE_END.test(next)) {
      // \0 and the old octal escapes (\1 to \377) of code that is not strict; any other letter stands for itself
      const octal = /^(?:[0-3][0-7]{0,2}|[4-7][0-7]?)/.exec(code.slice(at - 1, at + 2))?.[0];
      value += octal ? String.fromCharCode(parseInt(octal, 8)) : next;
      if (octal) at += octal.length - 1;
    }
  }
}

/** A regular expression literal's body, flags and end, checked as JavaScript checks it. */
function readRegex(code: string, start: number): [string, string, number] {
  let at = start + 1, inClass = false;
  for (;;) {
    const char = code[at];
    if (char === undefined || LINE_END.test(char)) throw new SyntaxError('Invalid regular expression: missing /');
    if (char === '\\') at++;
    else if (char === '[') inClass = true;
    else if (char === ']') inClass = false;
    else if (char === '/' && !inClass) break;
    at++;
  }
  const body = code.slice(start + 1, at);
  const flags = /^[\p{ID_Continue}$]*/u.exec(code.slice(at + 1))![0];
  new RegExp(body, flags);
  return [body, flags, at + 1 + flags.length];
}

// A statement ends normally (undefined), with a break or a continue, or with a return and its value.
const BREAK = Symbol('break'), CONTINUE = Symbol('continue');
class Return { value: unknown; constructor(value: unknown) { this.value = value; } }
type Signal = typeof BREAK | typeof CONTINUE | Return | undefined;
type Exec = (scope: Scope) => Signal;
type Run = (scope: Scope) => unknown;
/** An expression: how to run it, how JavaScript names it in "… is not a function", and, for one that can be assigned, its
 * variable name or its object and key. */
interface Expr { run: Run; text: string; name?: string; member?: { object: Run; key: Run } }
/** A function's code: its own variables and function declarations, which exist from its start (hoisting). */
interface Fn { vars: Set<string>; funcs: [string, Def][]; loops: number }
interface Def { name?: string; params: string[]; vars: string[]; funcs: [string, Def][]; body: Exec; arrow: boolean }

/** A function call's variables (or the program's); the outermost scope holds the names it sets without var. `this` and
 * `arguments` are kept as variables too: neither can be a var's name. */
class Scope {
  readonly vars = new Map<string, unknown>();
  readonly parent: Scope | undefined;
  readonly root: Scope;
  constructor(parent?: Scope) { this.parent = parent; this.root = parent?.root ?? this; }
  find(name: string) {
    for (let scope: Scope | undefined = this; scope; scope = scope.parent) if (scope.vars.has(name)) return scope.vars;
    return undefined;
  }
}

function lookup(scope: Scope, name: string): unknown {
  const vars = scope.find(name);
  if (vars) return vars.get(name);
  if (name in globalThis) return (globalThis as Js)[name];
  throw new ReferenceError(`${name} is not defined`);
}
const assign = (scope: Scope, name: string, value: unknown) => { (scope.find(name) ?? scope.root.vars).set(name, value); };
const get = (object: Js, key: unknown): unknown => object[key as PropertyKey];
/** A property set as code that is not strict does it: a value with no such property to write (text, a fixed property)
 * ignores it, and only undefined and null stop. */
function put(object: unknown, key: unknown, value: unknown) {
  if (object === undefined || object === null) throw new TypeError(`Cannot set properties of ${object} (setting '${String(key)}')`);
  Reflect.set(Object(object), key as PropertyKey, value, object);
}

function hoist(scope: Scope, vars: readonly string[], funcs: readonly [string, Def][]) {
  for (const name of vars) if (!scope.vars.has(name)) scope.vars.set(name, undefined);
  for (const [name, def] of funcs) scope.vars.set(name, closure(def, scope));
}

/** A real arguments object for the values (it is what `arguments` is in the program's functions). */
function argumentsOf(..._values: unknown[]) { return arguments; }

/** The program's function as a real one, so the page's own code can call it (the block runner's step values). */
function closure(def: Def, outer: Scope) {
  const call = (self: unknown, args: unknown[], fn?: unknown) => {
    const scope = new Scope(outer);
    if (!def.arrow) {
      // code that is not strict gets the global object for a missing `this`, and an object for a plain value
      scope.vars.set('this', self === undefined || self === null ? globalThis : Object(self));
      scope.vars.set('arguments', argumentsOf(...args));
      if (def.name) scope.vars.set(def.name, fn);
    }
    def.params.forEach((name, index) => scope.vars.set(name, args[index]));
    hoist(scope, def.vars, def.funcs);
    const signal = def.body(scope);
    return signal instanceof Return ? signal.value : undefined;
  };
  if (def.arrow) return (...args: unknown[]) => call(undefined, args);
  const fn = function (this: unknown, ...args: unknown[]) { return call(this, args, fn); };
  return fn;
}

const sequence = (list: Exec[]): Exec => scope => {
  for (const run of list) {
    const signal = run(scope);
    if (signal) return signal;
  }
  return undefined;
};

const BINARY = new Map<string, (a: Js, b: Js) => unknown>([
  ['+', (a, b) => a + b], ['-', (a, b) => a - b], ['*', (a, b) => a * b], ['/', (a, b) => a / b], ['%', (a, b) => a % b],
  ['**', (a, b) => a ** b], ['==', (a, b) => a == b], ['!=', (a, b) => a != b], ['===', (a, b) => a === b], ['!==', (a, b) => a !== b],
  ['<', (a, b) => a < b], ['<=', (a, b) => a <= b], ['>', (a, b) => a > b], ['>=', (a, b) => a >= b], ['<<', (a, b) => a << b],
  ['>>', (a, b) => a >> b], ['>>>', (a, b) => a >>> b], ['&', (a, b) => a & b], ['|', (a, b) => a | b], ['^', (a, b) => a ^ b],
  ['in', (a, b) => a in b], ['instanceof', (a, b) => a instanceof b],
]);
const PRECEDENCE = new Map<string, number>([
  ['??', 1], ['||', 2], ['&&', 3], ['|', 4], ['^', 5], ['&', 6], ['==', 7], ['!=', 7], ['===', 7], ['!==', 7],
  ['<', 8], ['<=', 8], ['>', 8], ['>=', 8], ['in', 8], ['instanceof', 8], ['<<', 9], ['>>', 9], ['>>>', 9],
  ['+', 10], ['-', 10], ['*', 11], ['/', 11], ['%', 11], ['**', 12],
]);
const ASSIGN = new Set(['=', '+=', '-=', '*=', '/=', '%=', '**=', '<<=', '>>=', '>>>=', '&=', '|=', '^=']);
const UNARY = new Map<string, (a: Js) => unknown>([['!', a => !a], ['-', a => -a], ['+', a => +a], ['~', a => ~a], ['void', () => undefined]]);

function unexpected(token: Token) {
  if (token.kind === 'end') return new SyntaxError('Unexpected end of input');
  if (token.kind === 'num') return new SyntaxError('Unexpected number');
  if (token.kind === 'str') return new SyntaxError('Unexpected string');
  if (token.kind === 'name' && !RESERVED.has(token.text)) return new SyntaxError(`Unexpected identifier '${token.text}'`);
  return new SyntaxError(`Unexpected token '${token.text}'`);
}

class Parser {
  private readonly tokens: Token[];
  private at = 0;
  private fn: Fn = { vars: new Set(), funcs: [], loops: 0 };
  constructor(tokens: Token[]) { this.tokens = tokens; }

  private peek(ahead = 0) { return this.tokens[Math.min(this.at + ahead, this.tokens.length - 1)]!; }
  private next() { const token = this.peek(); if (token.kind !== 'end') this.at++; return token; }
  private is(text: string, ahead = 0) { const token = this.peek(ahead); return (token.kind === 'punc' || token.kind === 'name') && token.text === text; }
  private eat(text: string) { if (!this.is(text)) return false; this.at++; return true; }
  private expect(text: string) { if (!this.eat(text)) throw unexpected(this.peek()); }
  private name() {
    const token = this.peek();
    if (token.kind !== 'name' || RESERVED.has(token.text)) throw unexpected(token);
    this.at++;
    return token.text;
  }
  /** A statement's end: a semicolon, or a new line, a } or the end before the next token (automatic semicolons). */
  private semicolon() {
    if (this.eat(';')) return;
    const token = this.peek();
    if (!token.nl && token.kind !== 'end' && !this.is('}')) throw unexpected(token);
  }
  private inFunction<T>(parse: () => T): [T, Fn] {
    const outer = this.fn, inner: Fn = this.fn = { vars: new Set(), funcs: [], loops: 0 };
    try { return [parse(), inner]; } finally { this.fn = outer; }
  }

  program(): [Exec, Fn] {
    return this.inFunction(() => {
      const list: Exec[] = [];
      while (this.peek().kind !== 'end') list.push(this.statement());
      return sequence(list);
    });
  }

  private block(): Exec {
    this.expect('{');
    const list: Exec[] = [];
    while (!this.eat('}')) {
      if (this.peek().kind === 'end') throw unexpected(this.peek());
      list.push(this.statement());
    }
    return sequence(list);
  }

  private loopBody(): Exec {
    this.fn.loops++;
    try { return this.statement(); } finally { this.fn.loops--; }
  }

  private statement(): Exec {
    const token = this.peek();
    if (this.is('{')) return this.block();
    if (this.eat(';')) return () => undefined;
    if (token.kind === 'name') switch (token.text) {
      case 'var': case 'let': case 'const': {
        if (token.text === 'let' && this.peek(1).kind !== 'name') break;
        this.next();
        const run = this.declarations();
        this.semicolon();
        return run;
      }
      case 'function': {
        this.next();
        const name = this.name();
        this.fn.funcs.push([name, this.functionRest(name)]);
        return () => undefined;
      }
      case 'if': {
        this.next(); this.expect('(');
        const test = this.expression().run;
        this.expect(')');
        const yes = this.statement(), no = this.eat('else') ? this.statement() : undefined;
        return scope => (test(scope) ? yes(scope) : no?.(scope));
      }
      case 'while': {
        this.next(); this.expect('(');
        const test = this.expression().run;
        this.expect(')');
        const body = this.loopBody();
        return scope => {
          while (test(scope)) {
            const signal = body(scope);
            if (signal === BREAK) break;
            if (signal instanceof Return) return signal;
          }
          return undefined;
        };
      }
      case 'do': {
        this.next();
        const body = this.loopBody();
        this.expect('while'); this.expect('(');
        const test = this.expression().run;
        this.expect(')'); this.eat(';');
        return scope => {
          do {
            const signal = body(scope);
            if (signal === BREAK) break;
            if (signal instanceof Return) return signal;
          } while (test(scope));
          return undefined;
        };
      }
      case 'for': return this.forStatement();
      case 'return': {
        this.next();
        const end = this.is(';') || this.is('}') || this.peek().kind === 'end' || this.peek().nl;
        const value = end ? undefined : this.expression().run;
        this.semicolon();
        return scope => new Return(value?.(scope));
      }
      case 'throw': {
        this.next();
        if (this.peek().nl) throw new SyntaxError('Illegal newline after throw');
        const value = this.expression().run;
        this.semicolon();
        return scope => { throw value(scope); };
      }
      case 'break': case 'continue': {
        this.next();
        if (!this.fn.loops) throw new SyntaxError(token.text === 'break' ? 'Illegal break statement' : 'Illegal continue statement: no surrounding iteration statement');
        this.semicolon();
        const signal = token.text === 'break' ? BREAK : CONTINUE;
        return () => signal;
      }
    }
    const run = this.expression().run;
    this.semicolon();
    return scope => { run(scope); return undefined; };
  }

  private declarations(): Exec {
    const inits: [string, Run][] = [];
    do {
      const name = this.name();
      this.fn.vars.add(name);
      if (this.eat('=')) inits.push([name, this.assignment().run]);
    } while (this.eat(','));
    return scope => {
      for (const [name, value] of inits) assign(scope, name, value(scope));
      return undefined;
    };
  }

  private forStatement(): Exec {
    this.next(); this.expect('(');
    const declared = this.is('var') || this.is('let') || this.is('const') ? 1 : 0;
    if (this.peek(declared).kind === 'name' && (this.is('in', declared + 1) || this.is('of', declared + 1))) {
      this.at += declared;
      const name = this.name();
      if (declared) this.fn.vars.add(name);
      const of = this.next().text === 'of';
      const object = (of ? this.assignment() : this.expression()).run;
      this.expect(')');
      const body = this.loopBody();
      return scope => {
        const value: Js = object(scope);
        if (of) for (const item of value) {
          assign(scope, name, item);
          const signal = body(scope);
          if (signal === BREAK) break;
          if (signal instanceof Return) return signal;
        } else for (const key in value) {
          assign(scope, name, key);
          const signal = body(scope);
          if (signal === BREAK) break;
          if (signal instanceof Return) return signal;
        }
        return undefined;
      };
    }
    let init: Run | undefined;
    if (declared) { this.next(); init = this.declarations(); }
    else if (!this.is(';')) init = this.expression().run;
    this.expect(';');
    const test = this.is(';') ? undefined : this.expression().run;
    this.expect(';');
    const update = this.is(')') ? undefined : this.expression().run;
    this.expect(')');
    const body = this.loopBody();
    return scope => {
      for (init?.(scope); !test || test(scope); update?.(scope)) {
        const signal = body(scope);
        if (signal === BREAK) break;
        if (signal instanceof Return) return signal;
      }
      return undefined;
    };
  }

  private functionRest(name: string | undefined): Def {
    this.expect('(');
    const params: string[] = [];
    while (!this.eat(')')) {
      params.push(this.name());
      if (!this.is(')')) this.expect(',');
    }
    const [body, fn] = this.inFunction(() => this.block());
    return { name, params, vars: [...fn.vars], funcs: fn.funcs, body, arrow: false };
  }

  private expression(): Expr {
    const first = this.assignment();
    if (!this.is(',')) return first;
    const list = [first.run];
    while (this.eat(',')) list.push(this.assignment().run);
    return { text: '(intermediate value)', run: scope => { let value: unknown; for (const run of list) value = run(scope); return value; } };
  }

  /** Is an arrow function next: `x =>` or `(…) =>`? */
  private arrowAhead() {
    if (this.peek().kind === 'name' && !RESERVED.has(this.peek().text)) return this.is('=>', 1);
    if (!this.is('(')) return false;
    for (let at = this.at, depth = 0; at < this.tokens.length; at++) {
      const token = this.tokens[at]!;
      if (token.kind !== 'punc') continue;
      if (token.text === '(') depth++;
      else if (token.text === ')' && --depth === 0) { const after = this.tokens[at + 1]!; return after.kind === 'punc' && after.text === '=>' && !after.nl; }
    }
    return false;
  }

  private assignment(): Expr {
    if (this.arrowAhead()) {
      const params: string[] = [];
      if (this.eat('(')) while (!this.eat(')')) {
        params.push(this.name());
        if (!this.is(')')) this.expect(',');
      } else params.push(this.name());
      this.expect('=>');
      const [body, fn] = this.inFunction((): Exec => {
        if (this.is('{')) return this.block();
        const value = this.assignment().run;
        return scope => new Return(value(scope));
      });
      const def: Def = { params, vars: [...fn.vars], funcs: fn.funcs, body, arrow: true };
      return { text: '(intermediate value)', run: scope => closure(def, scope) };
    }
    const target = this.conditional();
    const token = this.peek();
    if (token.kind !== 'punc' || !ASSIGN.has(token.text)) return target;
    this.next();
    const value = this.assignment().run;
    const apply = token.text === '=' ? undefined : BINARY.get(token.text.slice(0, -1))!;
    const { name, member } = target;
    if (name !== undefined) return { text: '(intermediate value)', run: scope => {
      const result = apply ? apply(lookup(scope, name), value(scope)) : value(scope);
      assign(scope, name, result);
      return result;
    } };
    if (member) return { text: '(intermediate value)', run: scope => {
      const object = member.object(scope), key = member.key(scope);
      const result = apply ? apply(get(object, key), value(scope)) : value(scope);
      put(object, key, result);
      return result;
    } };
    throw new SyntaxError('Invalid left-hand side in assignment');
  }

  private conditional(): Expr {
    const test = this.binary(0);
    if (!this.eat('?')) return test;
    const yes = this.assignment().run;
    this.expect(':');
    const no = this.assignment().run;
    return { text: '(intermediate value)', run: scope => (test.run(scope) ? yes(scope) : no(scope)) };
  }

  /** Operators by precedence climbing: each takes the operators that bind tighter than `min` on its right. */
  private binary(min: number): Expr {
    let left = this.unary();
    for (;;) {
      const token = this.peek();
      const rank = token.kind === 'punc' || token.kind === 'name' ? PRECEDENCE.get(token.text) : undefined;
      if (rank === undefined || rank < min) return left;
      this.next();
      const op = token.text, a = left.run, b = this.binary(op === '**' ? rank : rank + 1).run;
      const apply = BINARY.get(op)!;
      const run: Run = op === '&&' ? scope => a(scope) && b(scope)
        : op === '||' ? scope => a(scope) || b(scope)
          : op === '??' ? scope => a(scope) ?? b(scope)
            : scope => apply(a(scope), b(scope));
      left = { text: '(intermediate value)', run };
    }
  }

  private unary(): Expr {
    const token = this.peek();
    const op = token.kind === 'punc' || token.kind === 'name' ? token.text : '';
    if (op === '++' || op === '--') { this.next(); return this.update(this.unary(), op, true); }
    if (op === 'typeof') {
      this.next();
      const operand = this.unary();
      const { name } = operand;
      // typeof a name that was never declared is 'undefined', not a ReferenceError
      if (name !== undefined) return { text: '(intermediate value)', run: scope => (scope.find(name) || name in globalThis ? typeof lookup(scope, name) : 'undefined') };
      return { text: '(intermediate value)', run: scope => typeof operand.run(scope) };
    }
    if (op === 'delete') {
      this.next();
      const { name, member, run } = this.unary();
      return { text: '(intermediate value)', run: scope => {
        // a var stays (false); a name set without var goes; anything else is only run
        if (name !== undefined) { const vars = scope.find(name); return vars === scope.root.vars ? vars.delete(name) : !vars; }
        if (!member) { run(scope); return true; }
        const object = member.object(scope), key = member.key(scope);
        if (object === undefined || object === null) throw new TypeError('Cannot convert undefined or null to object');
        return Reflect.deleteProperty(Object(object), key as PropertyKey);
      } };
    }
    const apply = token.kind === 'str' ? undefined : UNARY.get(op);
    if (apply) {
      this.next();
      const operand = this.unary().run;
      return { text: '(intermediate value)', run: scope => apply(operand(scope)) };
    }
    const operand = this.call();
    const after = this.peek();
    if (after.kind === 'punc' && (after.text === '++' || after.text === '--') && !after.nl) { this.next(); return this.update(operand, after.text, false); }
    return operand;
  }

  /** ++ and --, run on a copy of the value with JavaScript's own operator, which then goes back. */
  private update(target: Expr, op: string, prefix: boolean): Expr {
    const step = (value: Js): [unknown, unknown] => {
      const result = op === '++' ? (prefix ? ++value : value++) : (prefix ? --value : value--);
      return [value, result];
    };
    const { name, member } = target;
    if (name !== undefined) return { text: '(intermediate value)', run: scope => {
      const [value, result] = step(lookup(scope, name));
      assign(scope, name, value);
      return result;
    } };
    if (member) return { text: '(intermediate value)', run: scope => {
      const object = member.object(scope), key = member.key(scope);
      const [value, result] = step(get(object, key));
      put(object, key, value);
      return result;
    } };
    throw new SyntaxError(`Invalid left-hand side expression in ${prefix ? 'prefix' : 'postfix'} operation`);
  }

  private args(): Run[] {
    this.expect('(');
    const list: Run[] = [];
    while (!this.eat(')')) {
      list.push(this.assignment().run);
      if (!this.is(')')) this.expect(',');
    }
    return list;
  }

  /** `.name` or `[key]` after an expression. */
  private member(object: Expr): Expr | undefined {
    let key: Run, text: string;
    if (this.eat('.')) {
      const token = this.next();
      if (token.kind !== 'name') throw unexpected(token);
      key = () => token.text; text = `${object.text}.${token.text}`;
    } else if (this.eat('[')) {
      const literal = this.peek().kind === 'str' && this.is(']', 1) ? this.peek().value : undefined;
      const inner = this.expression();
      this.expect(']');
      // JavaScript names o['go'] as o.go
      key = inner.run; text = literal === undefined ? `${object.text}[${inner.text}]` : `${object.text}.${String(literal)}`;
    } else return undefined;
    const base = object.run;
    return { text, member: { object: base, key }, run: scope => get(base(scope), key(scope)) };
  }

  private call(): Expr {
    let expr = this.is('new') ? this.construct() : this.primary();
    for (;;) {
      const member = this.member(expr);
      if (member) { expr = member; continue; }
      if (!this.is('(')) return expr;
      const callee = expr, args = this.args();
      expr = { text: `${callee.text}(...)`, run: scope => {
        let self: unknown, fn: unknown;
        if (callee.member) { self = callee.member.object(scope); fn = get(self, callee.member.key(scope)); } else fn = callee.run(scope);
        const values = args.map(arg => arg(scope));
        if (typeof fn !== 'function') throw new TypeError(`${callee.text} is not a function`);
        return Reflect.apply(fn, self, values);
      } };
    }
  }

  private construct(): Expr {
    this.next();
    let callee = this.is('new') ? this.construct() : this.primary();
    for (let member = this.member(callee); member; member = this.member(callee)) callee = member;
    const args = this.is('(') ? this.args() : [];
    const { run, text } = callee;
    return { text: '(intermediate value)', run: scope => {
      const make = run(scope);
      const values = args.map(arg => arg(scope));
      if (typeof make !== 'function') throw new TypeError(`${text} is not a constructor`);
      return Reflect.construct(make, values);
    } };
  }

  private primary(): Expr {
    const token = this.next();
    const value = token.value;
    if (token.kind === 'num') return { text: token.text, run: () => value };
    if (token.kind === 'str') return { text: JSON.stringify(value), run: () => value };
    if (token.kind === 'regex') {
      // a new object each time it runs, as a literal makes (a g flag's lastIndex starts again)
      const [body, flags] = value as [string, string];
      return { text: token.text, run: () => new RegExp(body, flags) };
    }
    if (token.kind === 'punc' && token.text === '(') {
      const inner = this.expression();
      this.expect(')');
      return inner;
    }
    if (token.kind === 'punc' && token.text === '[') {
      const items: (Run | undefined)[] = [];
      while (!this.eat(']')) {
        if (this.eat(',')) { items.push(undefined); continue; }
        items.push(this.assignment().run);
        if (!this.is(']')) this.expect(',');
      }
      return { text: '(intermediate value)', run: scope => {
        const array: unknown[] = [];
        items.forEach((item, index) => { if (item) array[index] = item(scope); });
        array.length = items.length;
        return array;
      } };
    }
    if (token.kind === 'punc' && token.text === '{') {
      const props: [string, Run][] = [];
      while (!this.eat('}')) {
        const key = this.next();
        if (key.kind === 'name' && (this.is(',') || this.is('}'))) {
          if (RESERVED.has(key.text)) throw unexpected(key);
          props.push([key.text, scope => lookup(scope, key.text)]);
        } else {
          if (key.kind !== 'name' && key.kind !== 'str' && key.kind !== 'num') throw unexpected(key);
          this.expect(':');
          props.push([key.kind === 'name' ? key.text : String(key.value), this.assignment().run]);
        }
        if (!this.is('}')) this.expect(',');
      }
      return { text: '(intermediate value)', run: scope => {
        const object: Record<string, unknown> = {};
        for (const [key, run] of props) object[key] = run(scope);
        return object;
      } };
    }
    if (token.kind === 'name') switch (token.text) {
      case 'function': {
        const def = this.functionRest(this.peek().kind === 'name' ? this.name() : undefined);
        return { text: '(intermediate value)', run: scope => closure(def, scope) };
      }
      case 'this': return { text: 'this', run: scope => (scope.find('this') ?? new Map()).get('this') };
      case 'null': return { text: 'null', run: () => null };
      case 'true': return { text: 'true', run: () => true };
      case 'false': return { text: 'false', run: () => false };
      default: {
        if (RESERVED.has(token.text)) throw unexpected(token);
        const name = token.text;
        return { text: name, name, run: scope => lookup(scope, name) };
      }
    }
    throw unexpected(token);
  }
}

/** Runs `code` as the body of a function whose parameters are `globals` (run.ts gives `window`), as compiling it did; a
 * SyntaxError comes before any of it runs. Returns what the code returns. */
export function interpret(code: string, globals: Record<string, unknown> = {}): unknown {
  const [body, fn] = new Parser(tokenize(code)).program();
  const scope = new Scope(new Scope());
  scope.vars.set('this', globalThis);
  scope.vars.set('arguments', argumentsOf(...Object.values(globals)));
  for (const [name, value] of Object.entries(globals)) scope.vars.set(name, value);
  hoist(scope, [...fn.vars], fn.funcs);
  const signal = body(scope);
  return signal instanceof Return ? signal.value : undefined;
}
