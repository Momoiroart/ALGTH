import { describe, expect, it } from 'vitest';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { PyRunLog, runLog, type LogRow } from './PyRunLog.tsx';
import { pyCopy } from '../pysteps/copy.ts';
import type { PyRunnerStep } from '../pysteps/types.ts';

// E3: the run log beside the replay says what each line did, from the recorded steps only.
const t = pyCopy.en; const th = pyCopy.th;
const s = (line: number, vars: Record<string, string>, out = '', frame?: number, depth?: number, name?: string): PyRunnerStep => ({ line, vars, out, ...(frame ? { frame, depth } : {}), ...(name ? { name } : {}) });
const said = (rows: LogRow[]) => rows.map(row => [row.line, row.parts.map(part => part.text)]);

describe('the run log (runLog)', () => {
  it('an assignment shows the box that changed, a print what it put on the screen; the end step has no row', () => {
    const rows = runLog([s(1, {}), s(2, { gift: '8' }), s(0, { gift: '8' }, '20\n')], 'gift = 8\nprint(gift + 12)\n', undefined, t);
    expect(rows).toEqual([
      { step: 0, line: 1, code: 'gift = 8', parts: [{ text: 'gift = 8', code: true }] },
      { step: 1, line: 2, code: 'print(gift + 12)', parts: [{ text: 'printed 20' }] },
    ]);
  });

  it('a loop: each pass gets its own rows, the header shows the new value, an unchanged line says nothing more', () => {
    const steps = [s(1, {}), s(2, { i: '0' }), s(1, { i: '0' }, '0\n'), s(2, { i: '1' }, '0\n'), s(1, { i: '1' }, '0\n1\n'), s(0, { i: '1' }, '0\n1\n')];
    expect(said(runLog(steps, 'for i in range(2):\n    print(i)', undefined, t))).toEqual([
      [1, ['i = 0']], [2, ['printed 0']], [1, ['i = 1']], [2, ['printed 1']], [1, []],
    ]);
  });

  it('a function call enters it with its boxes and the return goes back to the calling line with the result', () => {
    // the real trace of this program (runtime.test.ts: frames and depth from the tracer)
    const code = 'def double(n):\n    m = n * 2\n    return m\nx = double(3)\nprint(x)\nprint(x + 1)';
    const steps = [s(1, {}, '', 1, 1), s(4, {}, '', 1, 1), s(2, { n: '3' }, '', 2, 2), s(3, { n: '3', m: '6' }, '', 2, 2), s(5, { x: '6' }, '', 1, 1), s(6, { x: '6' }, '6\n', 1, 1), s(0, { x: '6' }, '6\n7\n', 1, 1)];
    expect(said(runLog(steps, code, undefined, t))).toEqual([
      [1, []], [4, ['enters double(n=3)']], [2, ['m = 6']], [3, ['returns to line 4', 'x = 6']], [5, ['printed 6']], [6, ['printed 7']],
    ]);
  });

  it('two calls on one line (f(1) + f(2)) and a recursion that unwinds several calls at once', () => {
    const twice = [s(1, {}, '', 1, 1), s(3, {}, '', 1, 1), s(2, { n: '1' }, '', 2, 2), s(2, { n: '2' }, '', 3, 2), s(0, {}, '6\n', 1, 1)];
    expect(said(runLog(twice, 'def f(n):\n    return n * 2\nprint(f(1) + f(2))', undefined, t))).toEqual([
      [1, []], [3, ['enters f(n=1)']], [2, ['returns to line 3', 'enters f(n=2)']], [2, ['returns to line 3', 'printed 6']],
    ]);
    const down = [s(1, {}, '', 1, 1), s(5, {}, '', 1, 1), s(2, { n: '1' }, '', 2, 2), s(4, { n: '1' }, '', 2, 2), s(2, { n: '0' }, '', 3, 3), s(3, { n: '0' }, '', 3, 3), s(0, {}, '0\n', 1, 1)];
    expect(said(runLog(down, 'def down(n):\n    if n == 0:\n        return 0\n    return down(n - 1)\nprint(down(1))', undefined, t))).toEqual([
      [1, []], [5, ['enters down(n=1)']], [2, []], [4, ['enters down(n=0)']], [2, []], [3, ['returns to line 5', 'printed 0']],
    ]);
  });

  it('a box that goes (del) is said, not hidden; an empty print and a prompt are shown as printed', () => {
    expect(said(runLog([s(1, { x: '1' }), s(2, {}), s(0, {}, '\n')], 'del x\nprint()', undefined, t))).toEqual([[1, ['box x no longer shown']], [2, ['printed an empty line']]]);
  });

  it('a crash ends with the stopping line, what it printed first and the error in plain words', () => {
    const steps = [s(1, {}), s(2, { coins: "'12'" }), s(3, { coins: "'12'", gift: '8' })];
    const rows = runLog(steps, 'coins = input()\ngift = int(input())\ntotal = coins + gift', { line: 3, text: 'Python stopped with an error on line 3' }, t);
    expect(rows.at(-1)).toEqual({ step: 2, line: 3, code: 'total = coins + gift', parts: [{ text: 'Python stopped with an error on line 3' }], kind: 'error' });
    expect(rows).toHaveLength(3);
    // with Python's traceback the row carries Python's own error line, as code
    const detail = 'Traceback (most recent call last):\n  File "my_program.py", line 3, in <module>\n    total = coins + gift\nTypeError: can only concatenate str (not "int") to str\n';
    expect(runLog(steps, 'coins = input()\ngift = int(input())\ntotal = coins + gift', { line: 3, text: 'stopped', detail }, t).at(-1)!.parts)
      .toEqual([{ text: 'TypeError: can only concatenate str (not "int") to str', code: true }]);
    const prompt = runLog([s(1, {})], "name = input('Name: ')", { line: 1, text: 'stopped', out: 'Name: ' }, t);
    expect(said(prompt)).toEqual([[1, ['printed Name: ', 'stopped']]]);
  });

  it('a cut trace ends with the cut note; no steps, no rows', () => {
    const rows = runLog([s(1, {}), s(2, { a: '1' })], 'a = 1\nwhile True: a += 1', undefined, t, true);
    expect(rows.at(-1)).toEqual({ step: 1, line: 2, code: 'while True: a += 1', parts: [{ text: t.traceCut }], kind: 'note' });
    expect(runLog([], 'x = 1', undefined, t)).toEqual([]);
  });

  it('E3 review: a program of comments only (line 0 at its start and end) has no "Line 0" row', () => {
    // the real trace of a comments-only write starter (runtime.test.ts)
    expect(runLog([s(0, {}, '', 1, 1, '<module>'), s(0, {}, '', 1, 1)], '# write here\n# and here\n', undefined, t)).toEqual([]);
    expect(said(runLog([s(0, {}, '', 1, 1, '<module>'), s(3, {}, '', 1, 1, '<module>'), s(0, { a: '1' }, '', 1, 1)], '# a\n\na = 1', undefined, t))).toEqual([[3, ['a = 1']]]);
  });

  it('E3 review: the step cap never shows its internal RuntimeError; a message over several lines shows its error line', () => {
    const steps = [s(1, {}), s(2, { n: '0' }), s(3, { n: '1' })];
    const code = 'n = 0\nwhile True:\n    n += 1';
    const capped = runLog(steps, code, { line: 3, text: 'Stopped on line 3: more than 1000 steps', detail: 'Traceback (most recent call last):\n  File "my_program.py", line 3, in <module>\n    n += 1\nRuntimeError: STEP_CAP' }, t);
    expect(capped.at(-1)!.parts).toEqual([{ text: 'Stopped on line 3: more than 1000 steps' }]);
    const many = 'Traceback (most recent call last):\n  File "my_program.py", line 3, in <module>\n    raise ValueError("bad\\nvalue")\nValueError: bad\nvalue';
    expect(runLog(steps, code, { line: 3, text: 'stopped', detail: many }, t).at(-1)!.parts).toEqual([{ text: 'ValueError: bad', code: true }]);
    // a bare exception name is an error line too
    expect(runLog(steps, code, { line: 3, text: 'stopped', detail: 'Traceback (most recent call last):\n  File "my_program.py", line 3, in <module>\nKeyboardInterrupt' }, t).at(-1)!.parts)
      .toEqual([{ text: 'KeyboardInterrupt', code: true }]);
  });

  it('E3 review: real function names from the tracer; a generator that resumes does not enter again; a class body is "class NAME"', () => {
    // real Pyodide traces (runtime.test.ts records the same frames and names)
    const genexpr = [s(1, {}, '', 1, 1, '<module>'), s(1, {}, '', 2, 2, '<genexpr>'), s(1, { x: '0' }, '', 2, 2, '<genexpr>'), s(1, { x: '1' }, '', 2, 2, '<genexpr>'), s(1, { x: '2' }, '', 2, 2, '<genexpr>'), s(0, {}, '5\n', 1, 1)];
    expect(said(runLog(genexpr, 'print(sum(x*x for x in range(3)))', undefined, t))).toEqual([
      [1, ['enters <genexpr>()']], [1, ['x = 0']], [1, ['x = 1']], [1, ['x = 2']], [1, ['returns to line 1', 'printed 5']],
    ]);
    const box = [s(1, {}, '', 1, 1, '<module>'), s(1, {}, '', 2, 2, 'Box'), s(2, {}, '', 2, 2, 'Box'), s(3, { size: '2' }, '', 2, 2, 'Box'), s(5, {}, '', 1, 1, '<module>'), s(6, {}, '', 1, 1, '<module>'), s(4, {}, '', 3, 2, 'grow'), s(0, {}, '3\n', 1, 1)];
    expect(said(runLog(box, 'class Box:\n    size = 2\n    def grow(self):\n        return 3\nb = Box()\nprint(b.grow())', undefined, t))).toEqual([
      [1, ['enters class Box']], [1, []], [2, ['size = 2']], [3, ['returns to line 1']], [5, []], [6, ['enters grow()']], [4, ['returns to line 6', 'printed 3']],
    ]);
    const gen = [s(1, {}, '', 1, 1, '<module>'), s(4, {}, '', 1, 1, '<module>'), s(2, {}, '', 2, 2, 'gen'), s(5, { v: '1' }, '', 1, 1, '<module>'), s(4, { v: '1' }, '1\n', 1, 1, '<module>'), s(3, {}, '1\n', 2, 2, 'gen'), s(5, { v: '2' }, '1\n', 1, 1, '<module>'), s(4, { v: '2' }, '1\n2\n', 1, 1, '<module>'), s(0, { v: '2' }, '1\n2\n', 1, 1)];
    expect(said(runLog(gen, 'def gen():\n    yield 1\n    yield 2\nfor v in gen():\n    print(v)', undefined, t))).toEqual([
      [1, []], [4, ['enters gen()']], [2, ['returns to line 4', 'v = 1']], [5, ['printed 1']], [4, []], [3, ['v = 2']], [5, ['printed 2']], [4, []],
    ]);
  });

  it('a function or object box says what it is, never where Python keeps it (Relief 31 Oct 07:02)', () => {
    const steps = [s(1, {}), s(3, { double: '<function double at 0x7f3a2c1e5b80>' }), s(4, { double: '<function double at 0x7f3a2c1e5b80>', b: '<__main__.Box object at 0x7f3a2c1e5c10>' }), s(0, {})];
    const parts = said(runLog(steps, 'def double(n):\n    return n * 2\nb = Box()\nprint(1)', undefined, t)).flatMap(([, text]) => text as string[]);
    expect(parts).toContain('double = function double');
    expect(parts.join(' ')).not.toMatch(/0x[0-9a-f]+/);
  });

  it('REWORK shows only the lines that have run: a row past the replay is marked ahead (Relief 31 Oct 07:02)', () => {
    const rows = runLog([s(1, {}), s(2, { a: '1' }), s(3, { a: '1', b: '2' }), s(0, { a: '1', b: '2' })], 'a = 1\nb = 2\nprint(a)', undefined, t);
    const ahead = (at: number) => [...renderToStaticMarkup(createElement(PyRunLog, { rows, at, t, onJump: () => {} })).matchAll(/<li[^>]*>/g)].map(li => li[0].includes('data-ahead'));
    expect(ahead(0)).toEqual([false, true, true]);
    expect(ahead(1)).toEqual([false, false, true]);
    expect(ahead(9)).toEqual([false, false, false]);
  });

  it('Thai rows use the Thai templates, pronoun-free; code stays as written', () => {
    const code = 'def double(n):\n    return n * 2\nx = double(3)\nprint(x)';
    const steps = [s(1, {}, '', 1, 1), s(3, {}, '', 1, 1), s(2, { n: '3' }, '', 2, 2), s(4, { x: '6' }, '', 1, 1), s(0, { x: '6' }, '6\n', 1, 1)];
    expect(said(runLog(steps, code, undefined, th))).toEqual([
      [1, []], [3, ['เข้าไปทำงานใน double(n=3)']], [2, ['กลับไปที่บรรทัด 3', 'x = 6']], [4, ['จอขึ้น 6']],
    ]);
    for (const text of [th.logTitle, th.logLine, th.logPrinted, th.logPrintedEmpty, th.logGone, th.logEnters, th.logReturns, th.pyDetail]) {
      expect(text).not.toMatch(/คุณ|เธอ|หนู|น้อง|ผม|ฉัน/);
    }
  });
});
