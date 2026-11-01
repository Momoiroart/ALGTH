import { runInThisContext } from 'node:vm';
import { describe, expect, it, vi } from 'vitest';
import { interpret } from './interpret.ts';

// Each snippet runs twice: compiled by Node (only here, in the test; it is how the page ran block code before HOTFIX-E)
// and by interpret. The value it returns, or the error it stops with, must be the same.
const outcome = (run: () => unknown) => {
  try {
    return { value: run() };
  } catch (error) {
    return { error: error instanceof Error ? `${error.name}: ${error.message}` : `thrown ${typeof error} ${String(error)}` };
  }
};
const compiled = (code: string) => runInThisContext(`(function () {\n${code}\n})`)();
const compare = (stops: boolean, snippets: string[]) => {
  for (const code of snippets) {
    const before = outcome(() => compiled(code));
    expect('error' in before, code).toBe(stops);
    expect(outcome(() => interpret(code)), code).toEqual(before);
  }
};
const same = (...snippets: string[]) => compare(false, snippets);
const sameError = (...snippets: string[]) => compare(true, snippets);

describe('interpret runs JavaScript as compiling it did', () => {
  it('works out operators with JavaScript precedence and conversions', () => {
    same(
      'return [1 + 2 * 3, (1 + 2) * 3, 2 ** 3 ** 2, 7 % 3, -7 % 3, 10 / 4, 1 - -2, (5 - -2) / 3, 0.1 + 0.2, 1e3, .5, 2.5e-3, 0x1f, 0o17, 0b101];',
      "return [1 + '2', '3' * '4', '5' - 2, true + 1, null + 1, undefined + 1, [] + {}, [1, 2] + '', '' + null, 2 + 3 + 'x', 'x' + 2 + 3];",
      "return [1 == '1', 1 === '1', null == undefined, NaN == NaN, 'a' < 'b', '10' < '9', 10 < '9', '3' != 3, !true || 3 != '3', !(1 >= 3), 2 !== 2];",
      'return [5 & 3, 5 | 3, 5 ^ 3, ~5, 1 << 4, -16 >> 2, -16 >>> 28, 1 + 2 << 1, 6 & 3 == 3];',
      "var a = 0; return [a || 'none', a && 'yes', a ?? 'nil', null ?? 'nil', 1 ? 'y' : 'n', 0 ? 'y' : 0 ? 'z' : 'w', !!'', -'3', +'4.5', +[]];",
      'var n = 0; var hit = () => ++n; false && hit(); true || hit(); 1 ?? hit(); true && hit(); null ?? hit(); return n;',
      "var o = { a: 1 }; return ['a' in o, 'b' in o, [] instanceof Array, o instanceof Array, 0 in [5], void 0, typeof void 0];",
      "return [typeof null, typeof [], typeof function () {}, typeof (() => 1), typeof 'x', typeof 1, typeof undefined, typeof Math.max];",
    );
  });

  it('assigns, counts up and down, and runs commas in order', () => {
    same(
      'var x = 10; x += 5; x -= 3; x *= 2; x /= 4; x %= 4; x **= 3; var y = 6; y <<= 2; y >>= 1; y >>>= 1; y &= 7; y |= 8; y ^= 1; return [x, y];',
      "var i = 5; var a = i++; var b = ++i; var c = i--; var d = --i; var s = '7'; s++; var o = { n: 1 }; o.n++; ++o['n']; var w = 'x'; w += 1; return [a, b, c, d, i, s, o.n, w];",
      'var a, b; a = b = 3; var list = [0, 0]; list[1] = list[0] = 4; return [a, b, list];',
      'var a = (1, 2, 3); for (var i = 0, j = 10; i < j; i += 3, j -= 3); return [a, i, j];',
      "var n; n = (typeof n === 'number' ? n : 0) + 1; n = (typeof n === 'number' ? n : 0) + 1; return n;",
    );
  });

  it('reads strings with every escape, a backslash line end and the old octal escapes', () => {
    same(
      `return ['it\\'s', "c\\\\d\\"e", 'tab\\there', '\\x41\\u0042\\u{1F600}', 'n\\0', '\\101\\7'.length, '\\08', '\\8', '\\q', 'a\\rb\\fc\\vd\\be'];`,
      "return 'line\\\nnext';",
      'return "a\\\r\nb" + \'c\\\rd\';',
      "return ['ไทย', 'emoji 😀'.length, 'a' + \"b\" + 'c'];",
    );
  });

  it('runs regular expressions, new each time, and tells them from division', () => {
    same(
      `return ['a1b22'.replace(/\\d+/g, 'N'), /x/i.test('X'), 'a,b'.split(/,/), (4) / 2 / 1, [/[/]/.source], 'a/b'.split('/')];`,
      'var hits = []; for (var i = 0; i < 3; i++) hits.push(/a/g.test(\'aa\')); return hits;',
      `var needle = 'a.b'; needle = needle.replace(/([-()\\[\\]{}+?*.$\\^|,:#<!\\\\])/g, '\\\\$1').replace(/\\x08/g, '\\\\x08'); return 'a.b axb'.replace(new RegExp(needle, 'g'), '!');`,
      'var x = 6, g = 2; return x / g / 1;',
    );
  });

  it('hoists functions and vars, keeps closures, and calls with this and arguments', () => {
    same(
      'return [f(5), typeof g, g]; function f(n) { return n < 2 ? 1 : n * f(n - 1); } var g = 1;',
      'if (false) { var hidden = 1; } return [typeof hidden, typeof neverDeclared];',
      'var make = function (start) { var n = start; return function () { return n++; }; }; var a = make(5), b = make(1); a(); return [a(), b(), a()];',
      'var add = (a, b) => a + b; var sq = x => x * x; var blk = () => { return \'b\'; }; var none = () => {}; return [add(2, 3), sq(4), blk(), none(), [3, 1, 2].map(x => x * 2), [3, 1, 2].sort((a, b) => b - a)];',
      'var o = { n: 4, get: function () { return this.n; }, arrow: () => this === globalThis }; return [o.get(), o[\'get\'](), (0, o.get)() === undefined, o.arrow(), this === globalThis];',
      "function kind() { return typeof this; } return [kind.call(5), kind.call('s'), kind(), kind.call(null)];",
      'function count() { return [arguments.length, arguments[1]]; } return [count(), count(1, 2, 3)];',
      'var fact = function self(n) { return n ? n * self(n - 1) : 1; }; return [fact(6), typeof self];',
      'function Box(v) { this.v = v; } Box.prototype.twice = function () { return this.v * 2; }; var b = new Box(4); return [b.twice(), b instanceof Box, new Date(0).getTime(), new Array(3).length];',
      'function inner() { return 1; } function outer() { function inner() { return 2; } return inner(); } return [inner(), outer()];',
    );
  });

  it('runs every loop with break, continue and return as JavaScript does', () => {
    same(
      'var out = []; for (var i = 0; i < 10; i++) { if (i % 2) continue; if (i > 6) break; out.push(i); } var w = 0; while (true) { if (++w > 3) break; } var d = 0; do d++; while (d < 5) var k = 0; do { k++; continue; } while (k < 3); return [out, w, d, k];',
      "var keys = []; var o = { b: 1, a: 2, 1: 'x' }; for (var k in o) keys.push(k); var sum = 0; for (var v of [1, 2, 3]) sum += v; var chars = ''; for (const c of 'hey') chars = c + chars; for (let x in [7, 8]) keys.push(x); return [keys, sum, chars];",
      "function find(list, t) { for (var i = 0; i < list.length; i++) { if (list[i] === t) return i; } return -1; } function w() { var n = 0; while (true) { n++; if (n === 4) return n; } } function dw() { do { return 'd'; } while (true); } function fi(o) { for (var k in o) return k; } return [find([4, 5, 6], 6), find([], 1), w(), dw(), fi({ z: 1 })];",
      'var rows = []; for (var i = 1; i <= 3; i++) { for (var j = 1; j <= 3; j++) { if (j === 2) continue; if (i === 3) break; rows.push(i * 10 + j); } } return rows;',
      'var n = 3, w = 0, i_end = n + 1, i_inc = 1; for (var i = n; i_inc >= 0 ? i <= i_end : i >= i_end; i += i_inc) w += i; return [w, i];',
      'var i; var t = 0; for (i = 5; i >= 1; i -= 2) t += i; while (!(t >= 20)) t++; return t;',
    );
  });

  it('builds arrays and objects, and deletes as code that is not strict does', () => {
    same(
      "var k = 'b'; var o = { a: 1, 'q r': 2, 3: 'three', k, nested: { deep: [1, , 3] }, }; return [o, Object.keys(o), o.nested.deep.length, 1 in o.nested.deep, [, ].length, [1, 2, ].length];",
      "var o = { a: 1, b: 2 }; var r = delete o.a; var s = delete o['zz']; var t = 'str'; var u = delete t.length; var v = 1; return [r, s, u, delete v, Object.keys(o)];",
      "var s = 'abc'; s.x = 1; s[0] = 'z'; return [s, s.x, s[1], s.length, s.charAt(2), s.slice(-2).charAt(0)];",
    );
  });

  it('follows automatic semicolons and skips comments', () => {
    same(
      'var a = 1\nvar b = 2\nreturn a + b',
      'var x = 1\nx\n++\nx\nreturn x',
      'function f() { return\n5 } return f();',
      '// hi\nvar a = 1; /* multi\nline */ var b = a /* inline */ + 1; return b; // end',
      'var list = [1]\nlist.push(2)\nreturn list',
    );
  });

  it('stops with the same errors and messages', () => {
    sameError(
      'return notDeclared;',
      'var o = null; return o.x;',
      'var o; o.x = 1;',
      'var o; o[0]++;',
      'var f = 5; f();',
      "var o = {}; o.go();",
      "var o = { a: {} }; o.a.b();",
      "var o = {}; o['go']();",
      'var o = {}, k = 1; o[k]();',
      'function f() { return 1; } f()();',
      'var x = {}; new x();',
      "var o = {}; new o.make();",
      "throw 'boom';",
      "throw new RangeError('r');",
      "return (() => { throw new Error('Fill in every ___ first.'); })();",
      "var w = null; return w.length;",
      'var u; return u.charAt(0);',
      'return [1, 2].x.y;',
      'var v = undefined; return delete v.p;',
    );
  });

  it('runs the helper functions Blockly writes', () => {
    same(
      `function textCount(haystack, needle) {
  if (needle.length === 0) {
    return haystack.length + 1;
  } else {
    return haystack.split(needle).length - 1;
  }
}
function textToTitleCase(str) {
  return str.replace(/\\S+/g,
      function(txt) {return txt[0].toUpperCase() + txt.substring(1).toLowerCase();});
}
function listsGetSortCompare(type, direction) {
  var compareFuncs = {
    'NUMERIC': function(a, b) {
        return Number(a) - Number(b); },
    'TEXT': function(a, b) {
        return String(a) > String(b) ? 1 : -1; },
    'IGNORE_CASE': function(a, b) {
        return String(a).toLowerCase() > String(b).toLowerCase() ? 1 : -1; },
  };
  var compare = compareFuncs[type];
  return function(a, b) { return compare(a, b) * direction; };
}
function mathModes(values) {
  var modes = [];
  var counts = [];
  var maxCount = 0;
  for (var i = 0; i < values.length; i++) {
    var value = values[i];
    var found = false;
    var thisCount;
    for (var j = 0; j < counts.length; j++) {
      if (counts[j][0] === value) {
        thisCount = ++counts[j][1];
        found = true;
        break;
      }
    }
    if (!found) {
      counts.push([value, 1]);
      thisCount = 1;
    }
    maxCount = Math.max(thisCount, maxCount);
  }
  for (var j = 0; j < counts.length; j++) {
    if (counts[j][1] === maxCount) {
        modes.push(counts[j][0]);
    }
  }
  return modes;
}
function mathIsPrime(n) {
  if (n == 2 || n == 3) {
    return true;
  }
  if (isNaN(n) || n <= 1 || n % 1 !== 0 || n % 2 === 0 || n % 3 === 0) {
    return false;
  }
  for (var x = 6; x <= Math.sqrt(n) + 1; x += 6) {
    if (n % (x - 1) === 0 || n % (x + 1) === 0) {
      return false;
    }
  }
  return true;
}
var w = 'banana bread';
return [textCount(w, 'a'), textCount(w, ''), textToTitleCase(w), [10, 9, 'b', 'A'].slice().sort(listsGetSortCompare('NUMERIC', -1)),
  ['b', 'A', 'c'].slice().sort(listsGetSortCompare('IGNORE_CASE', 1)), mathModes([1, 2, 2, 3, 3]),
  [2, 9, 13, 25, 97].map(mathIsPrime), [1, 2, 3].reduce(function(x, y) {return x + y;}, 0) / 3, w.split('').reverse().join('')];`,
    );
  });

  it('runs the globals it is given as parameters, keeping names set without var to itself', () => {
    const said: unknown[] = [];
    const window = { n: 2, alert: (value: unknown) => { said.push(value); } };
    expect(interpret('window.alert(window.n + 1); window.alert(String(arguments.length)); return this === globalThis;', { window })).toBe(true);
    expect(said).toEqual([3, '1']);
    expect(interpret('implicitName = 5; implicitName++; return [implicitName, delete implicitName, typeof implicitName];')).toEqual([6, true, 'undefined']);
    expect('implicitName' in globalThis).toBe(false);
  });

  it('gives a function the page can call back, as the block runner\'s step values are', () => {
    const step = vi.fn();
    interpret('var n, w; window.step(1, () => ({n, w})); n = 3; w = "x"; window.step(2, () => ({n, w}));', { window: { step } });
    expect(step.mock.calls.map(([line, values]) => [line, values()])).toEqual([[1, { n: 3, w: 'x' }], [2, { n: 3, w: 'x' }]]);
  });

  it('refuses code it cannot read before running any of it, with a SyntaxError', () => {
    const alert = vi.fn();
    for (const code of ["alert('a'); var x = ;", 'var = 1', "alert('a'); 'open", 'alert(`a`)', 'break;', 'a: for (;;) {}', 'try {} catch (e) {}',
      'class A {}', 'return (1;', 'alert(1) alert(2)', 'throw\nnew Error()', 'x++ = 1', '1 = 2', '[1, 2', '/* open', '#']) {
      expect(() => interpret(code, { alert }), code).toThrow(SyntaxError);
    }
    expect(alert).not.toHaveBeenCalled();
  });
});
