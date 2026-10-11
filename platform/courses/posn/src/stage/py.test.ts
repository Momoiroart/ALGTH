import { describe, expect, it } from 'vitest';
import { blockOf, evaluatePy, evaluatePython, fillPython, holdsPy, readLinePy, showPython, statementValuePy, writesPy } from './py.ts';
import { calcSays } from '../components/ScratchPaper.tsx';
import { playerCopy } from '../copy.ts';
import { formatValue } from '../scratch-calc.ts';
import { codeLines } from '../trace-core.ts';

// Expected values were printed by CPython 3.14.6 (python -I) for exactly these expressions on 12 Oct 2026.
const CPYTHON: readonly (readonly [string, string])[] = [
  ['2*3**3+10/2', '59.0'], ['-7 // 2', '-4'], ['-7 % 2', '1'], ['7 % -2', '-1'], ['-2 ** 2', '-4'], ['2 ** -1', '0.5'],
  ['10/2', '5.0'], ['1 < 3 < 5', 'True'], ['1 < 6 < 5', 'False'], ['4 * 3 % 2 == 0', 'True'], ['0 or 5', '5'], ['3 and 0', '0'],
  ['not 0', 'True'], ['7.5 // 2', '3.0'], ['-7.5 % 2', '0.5'], ['True + 2', '3'], ['"ab" * 3', 'ababab'], ['"a" + "b"', 'ab'],
  ['2 ** 10', '1024'], ['(5 - 8) % 3', '0'], ['17 // -5', '-4'], ['0.1 + 0.2', '0.30000000000000004'], ['3 != 3.0', 'False'],
  ['10 - 2 - 3', '5'], ['2 ** 3 ** 2', '512'], ['not 1 == 2', 'True'],
];

describe('the Python family: Python\'s own arithmetic (fastxpson)', () => {
  it('gives what CPython gives for every expression it was checked against', () => {
    for (const [expression, expected] of CPYTHON) expect(showPython(evaluatePython(expression)!), expression).toBe(expected);
  });

  it('gives null, never a guess, for what it does not evaluate', () => {
    for (const expression of ['1 / 0', '5 // 0', '5 % 0', 'len(a)', 'a[0]', 'x +', '"open', 'y', '2 ** 99999']) expect(evaluatePython(expression), expression).toBeNull();
  });

  it('works a cell out from the child\'s values, and a check\'s truth', () => {
    expect(evaluatePy('x + 3', { x: '1' }, new Set(), false)).toBe('4');
    expect(evaluatePy('x - 4', { x: '-3' }, new Set(), false)).toBe('-7');
    expect(evaluatePy('s + c', { s: 'ab', c: 'C' }, new Set(['s', 'c']), false)).toBe('abC');
    expect(evaluatePy('x + 1', { x: '1.5' }, new Set(), false)).toBe('2.5');
    expect(evaluatePy('x + 1', { x: 'one' }, new Set(), false)).toBeNull();
    expect(holdsPy('x < 5', { x: '4' }, new Set())).toBe(true);
    expect(holdsPy('x % 3 == 0', { x: '4' }, new Set())).toBe(false);
    expect(holdsPy('x < 5', { x: '' }, new Set())).toBeNull();
  });

  it('puts the child\'s values into an expression as Python writes them', () => {
    expect(fillPython('x % 3 == 0', { x: '6' }, new Set())).toBe('6 % 3 == 0');
    expect(fillPython('x - 4', { x: '-1' }, new Set())).toBe('(-1) - 4');
    expect(fillPython("s + 'x'", { s: "it's" }, new Set(['s']))).toBe("'it\\'s' + 'x'");
    expect(fillPython('x and y', { x: '1' }, new Set())).toBeNull();
  });

  it('reads statements, writes and blocks by Python\'s own rules (indentation, op=, tuple targets)', () => {
    expect(statementValuePy('x = x + 3', 'x')).toBe('x + 3');
    expect(statementValuePy('x += 2', 'x')).toBe('x + (2)');
    expect(statementValuePy('x //= 2', 'x')).toBe('x // (2)');
    expect(statementValuePy('x **= 2', 'x')).toBe('x ** (2)');
    expect(statementValuePy('x == 3', 'x')).toBeNull();
    expect(statementValuePy('y = 3', 'x')).toBeNull();
    expect(writesPy('a, b = b, a + b', 'b')).toBe(true);
    expect(writesPy('for i in range(3):', 'i')).toBe(true);
    expect(writesPy('if x == 3:', 'x')).toBe(false);
    expect(writesPy('print(x)', 'x')).toBe(false);
    const code = codeLines('x = 1\nwhile x < 5:\n    x = x + 3\n\n    if x % 3 == 0:\n        continue\n    x = x - 4\nprint(x)');
    expect(blockOf(code, 2)).toEqual([2, 7]);
    expect(blockOf(code, 5)).toEqual([5, 6]);
    expect(blockOf(code, 8)).toEqual([8, 8]);
  });

  it("works the scratch paper out with Python's rules in a Python lesson, and says so", () => {
    const shown = (text: string) => { const read = readLinePy(text); return read.kind === 'answer' || read.kind === 'check' ? formatValue(read.value) : read.kind; };
    expect(shown('7 / 2')).toBe('3.5');
    expect(shown('7 // 2')).toBe('3');
    expect(shown('-7 % 2')).toBe('1');
    expect(shown('3 > 2')).toBe('True');
    expect(shown('x = 3')).toBe('note');
    expect(shown('x goes up by 3')).toBe('note');
    expect(readLinePy('7 // 2 = 3')).toMatchObject({ kind: 'check', right: true });
    expect(readLinePy('7 / 2 = 3')).toMatchObject({ kind: 'check', right: false });
    expect(readLinePy('10 / 2 = 5')).toMatchObject({ kind: 'check', right: true });
    expect(readLinePy('sum = 2 + 4 = 6')).toMatchObject({ kind: 'check', right: true });
    const t = playerCopy('en', { copy: {}, language: 'python' });
    expect(t.calcWrong).toBe('not right: Python gives {value}');
    expect(calcSays(t, 2, '7 / 2 = 3', readLinePy)).toBe('Line 2: not right: Python gives 3.5');
    expect(playerCopy('th', { copy: {}, language: 'python' }).replaySource).toContain('Python');
    // A C lesson keeps C's words and C's rules.
    expect(playerCopy('en', { copy: {} }).calcWrong).toBe('not right: C gives {value}');
  });
});
