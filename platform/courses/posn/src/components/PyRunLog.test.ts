import { describe, expect, it } from 'vitest';
import { runLog, type LogRow } from './PyRunLog.tsx';
import { pyCopy } from '../pysteps/copy.ts';
import type { PyRunnerStep } from '../pysteps/types.ts';

// E3: the run log beside the replay says what each line did, from the recorded steps only.
const t = pyCopy.en; const th = pyCopy.th;
const s = (line: number, vars: Record<string, string>, out = '', frame?: number, depth?: number): PyRunnerStep => ({ line, vars, out, ...(frame ? { frame, depth } : {}) });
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
