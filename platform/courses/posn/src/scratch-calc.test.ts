// The scratch paper's calculator (the Owner, 3 Oct: "a field for calculating ... under the table in the middle").
// Every answer below is what a C program printing the same expression gives with MSVC cl /TC and gcc (32-bit int,
// signed char); where C has no defined answer (signed overflow) the paper keeps the true value and says so.
import { describe, expect, it } from 'vitest';
import { evaluate, formatValue, readLine, type CValue, type LineRead } from './scratch-calc.ts';

/** One calculation as the paper shows it: the value, "(logic)" for a true/false result, [notes]; or error / null. */
const shown = (expression: string) => {
  const out = evaluate(expression);
  if (out === null) return 'null';
  if ('error' in out) return `error: ${out.error}`;
  return `${formatValue(out.value)}${out.value.logic ? ' (logic)' : ''}${out.notes.length ? ` [${out.notes.join(', ')}]` : ''}`;
};
/** One line as the paper shows it: its kind, then = value, ✓ or ✗ = value, the error, plus (logic) and [notes]. */
const line = (text: string) => {
  const read: LineRead = readLine(text);
  const value = (v: CValue) => `${formatValue(v)}${v.logic ? ' (logic)' : ''}`;
  switch (read.kind) {
    case 'empty': case 'note': return read.kind;
    case 'error': return `error: ${read.error}`;
    case 'answer': return `= ${value(read.value)}${read.notes.length ? ` [${read.notes.join(', ')}]` : ''}`;
    case 'check': return `${read.right ? '✓' : '✗'} = ${value(read.value)}${read.notes.length ? ` [${read.notes.join(', ')}]` : ''}`;
  }
};

describe('evaluate: C rules', () => {
  it.each([
    // arithmetic and precedence
    ['17 % 5', '2'], ['2 + 3 * 4', '14'], ['(2 + 3) * 4', '20'], ['2 * 3 % 4', '2'], ['14 - 2 * 3 + 1', '9'],
    ['1 << 2 + 1', '8'], ['1 + 2 << 1', '6'], ['16 >> 1 + 1', '4'], ['5 & 3 == 3', '1'], ['6 | 1 ^ 3 & 2', '7'],
    ['1 || 0 && 0', '1 (logic)'], ['1 < 2 == 1', '1 (logic)'], ['2 + 3 > 4', '1 (logic)'], ['1 | 2 && 0', '0 (logic)'],
    ['1 ^ 1 | 1', '1'], ['3 & 1 ^ 1', '0'], ['6 & 3 | 8', '10'], ['1 << 1 < 3', '1 (logic)'],
    // left to right
    ['10 - 4 - 3', '3'], ['100 / 10 / 5', '2'], ['64 >> 2 >> 1', '8'], ['2 - 3 + 4', '3'], ['7 % 4 % 2', '1'],
    // / truncates toward zero; % takes the dividend's sign
    ['7 / 2', '3'], ['-7 / 2', '-3'], ['7 / -2', '-3'], ['-7 / -2', '3'], ['1 / 3', '0'],
    ['-7 % 3', '-1'], ['7 % -3', '1'], ['-7 % -3', '-1'], ['7 % 3', '1'], ['-6 % 3', '0'],
    // int and double
    ['7.0 / 2', '3.5'], ['7 / 2.0', '3.5'], ['(double) 7 / 2', '3.5'], ['(double)(7 / 2)', '3.0'], ['1 + 0.5', '1.5'],
    ['.5 + 1', '1.5'], ['3. * 2', '6.0'], ['1e3', '1000.0'], ['2.5e-1', '0.25'], ['1.5f * 2', '3.0'], ['2.5L', '2.5'],
    ['09.5', '9.5'], ['10.0 / 3', '3.333333'], ['2.0 / 3', '0.666667'], ['0.1 + 0.2', '0.3'], ['-0.0', '0.0'], ['-4.0', '-4.0'],
    // char literals and escapes
    ["'A'", "65 'A'"], ["'A' + 2", "67 'C'"], ["'a' - 'A'", '32'], ["'0' + 5", "53 '5'"], ["'!'", "33 '!'"], ["' '", '32'],
    ["'z' + 4", "126 '~'"], ["'z' + 5", '127'], ["'A' * 2", '130'], ["'\"'", `34 '"'`], ["'\\''", "39 '\\''"],
    ["'\\\\'", "92 '\\\\'"], ["'\\n'", '10'], ["'\\t'", '9'], ["'\\r'", '13'], ["'\\0'", '0'], ["'\\a'", '7'], ["'\\b'", '8'],
    ["'\\f'", '12'], ["'\\v'", '11'], ["'\\101'", "65 'A'"], ["'\\x41'", "65 'A'"], ["'\\x7e'", "126 '~'"], ["'\\377'", '-1'],
    ["'\\xFF' + 1", '0'], ["''", 'error: char-literal'], ["'ab'", 'error: char-literal'], ["'ก'", 'error: char-literal'],
    ["'A", 'error: char-literal'], ["'\\q'", 'error: char-literal'], ["'\\400'", 'error: char-literal'], ["'\\x'", 'error: char-literal'],
    ['67', '67'], ["'A' < 'B'", '1 (logic)'],
    // octal and hex
    ['010', '8 [octal]'], ['0', '0'], ['00', '0 [octal]'], ['0777', '511 [octal]'], ['010 + 0x10', '24 [octal]'],
    ['08', 'error: octal-digit'], ['019', 'error: octal-digit'], ['0x1F', '31'], ['0XFF', '255'], ['0x1e3', '483'],
    ['10L', '10'], ['10ll', '10'], ['10u', 'error: unsupported'], ['10UL', 'error: unsupported'], ['10lu', 'error: unsupported'],
    // casts
    ['(int) 3.9', '3'], ['(int) -3.9', '-3'], ['(int) -0.5', '0'], ['(long) 2.5', '2'], ['( int )7.5', '7'], ['(short) 40000', '-25536'],
    ['(short) -32769', '32767'], ['(short) 3.9', '3'], ['(char) 200', '-56'], ['(char) 65', "65 'A'"], ['(char) 321', "65 'A'"],
    ['(char) 32', '32'], ['(char) 65.7', "65 'A'"], ['(float) 1 / 4', '0.25'], ['(double) 1', '1.0'], ['(int) 7 / 2.0', '3.5'],
    ['(int)(7 / 2.0)', '3'], ['-(int) 2.5', '-2'], ['(unsigned) 5', 'error: unsupported'], ['(long long) 5', 'error: unsupported'],
    ['(int)', 'error: incomplete'],
    // comparisons, ==, !=, logic
    ['3 > 2 > 1', '0 (logic)'], ['2 <= 2', '1 (logic)'], ['2 < 2', '0 (logic)'], ['2 >= 3', '0 (logic)'], ['3 > 3', '0 (logic)'],
    ['2 == 2.0', '1 (logic)'], ['2 != 2', '0 (logic)'], ['2 != 3', '1 (logic)'], ['2.5 > 2', '1 (logic)'], ['!5', '0 (logic)'],
    ['!0', '1 (logic)'], ['!0.0', '1 (logic)'], ['!!7', '1 (logic)'], ['-(3 > 2)', '-1'], ['(3 > 2) + 0', '1'], ['0.5 && 2', '1 (logic)'],
    // short-circuit exactly like C
    ['0 && 1 / 0', '0 (logic)'], ['1 || 1 / 0', '1 (logic)'], ['1 && 1 / 0', 'error: divide-by-zero'], ['0 || 1 % 0', 'error: divide-by-zero'],
    ['0 && 1 << 40', '0 (logic)'], ['1 && 1 << 40', 'error: shift-range'],
    // a type error is C's compile error, even in a branch that never runs
    ['0 && 7.0 % 2', 'error: modulo-double'], ['1 ? 2 : 1.0 << 2', 'error: unsupported'],
    // ?: (right to left, only the branch C runs, double when either branch is)
    ['1 ? 2 : 1 / 0', '2'], ['0 ? 1 / 0 : 3', '3'], ['1 ? 0 : 1 ? 4 : 5', '0'], ['0 ? 1 : 0 ? 4 : 5', '5'], ['1 ? 2 : 3.0', '2.0'],
    ['0 ? 2.5 : 3', '3.0'], ['0.5 ? 1 : 2', '1'], ['0.0 ? 1 : 2', '2'], ['1 ? 1 ? 6 : 7 : 8', '6'], ['2 > 1 ? 10 : 20', '10'],
    // bitwise: 32-bit two's complement, ints only
    ['~0', '-1'], ['~5', '-6'], ['-1 & 255', '255'], ['6 ^ 3', '5'], ['6 | 1', '7'], ['12 & 10', '8'],
    ['2147483647 + 1 & -1', '-2147483648 [overflow]'], ['1.0 & 1', 'error: unsupported'], ['1 | 2.0', 'error: unsupported'],
    ['1 ^ 2.5', 'error: unsupported'], ['~1.5', 'error: unsupported'],
    // shifts
    ['1 << 30', '1073741824'], ['-8 >> 1', '-4'], ['-1 >> 31', '-1'], ['-7 >> 1', '-4'], ['5 << 0', '5'], ['1 << 32', 'error: shift-range'],
    ['1 << -1', 'error: shift-range'], ['1 >> 32', 'error: shift-range'], ['1.0 << 2', 'error: unsupported'], ['1 << 2.0', 'error: unsupported'],
    // overflow keeps the true value
    ['2147483647', '2147483647'], ['2147483647 + 1', '2147483648 [overflow]'], ['2147483648', '2147483648 [overflow]'],
    ['-2147483647 - 1', '-2147483648'], ['-2147483647 - 2', '-2147483649 [overflow]'], ['100000 * 100000', '10000000000 [overflow]'],
    ['46341 * 46341', '2147488281 [overflow]'], ['46340 * 46340', '2147395600'], ['1 << 31', '2147483648 [overflow]'],
    ['-(-2147483647 - 1)', '2147483648 [overflow]'], ['(-2147483647 - 1) / -1', '2147483648 [overflow]'], ['(int) 3e9', '3000000000 [overflow]'],
    ['(int) -3e9', '-3000000000 [overflow]'], ['0xFFFFFFFF', '4294967295 [overflow]'], ['2147483647 * 2 / 2', '2147483647 [overflow]'],
    ['(short)(2147483647 + 1)', '0 [overflow]'], ['017777777777 + 1', '2147483648 [octal, overflow]'],
    // division by zero
    ['5 / 0', 'error: divide-by-zero'], ['5 % 0', 'error: divide-by-zero'], ['5.0 / 0', 'error: divide-by-zero'], ['5 / 0.0', 'error: divide-by-zero'],
    ['5 / (3 - 3)', 'error: divide-by-zero'], ['7.0 % 2', 'error: modulo-double'], ['7 % 2.0', 'error: modulo-double'],
    // Unicode operators
    ['17 × 2', '34'], ['17 ÷ 2', '8'], ['5 − 7', '-2'], ['5 – 7', '-2'], ['2 ≤ 3', '1 (logic)'], ['2 ≥ 3', '0 (logic)'], ['2 ≠ 3', '1 (logic)'],
    // not calculations: names (any language), strings, words, signs C has no use for here
    ['x + 1', 'null'], ['sum', 'null'], ['ผลรวม', 'null'], ['"hi"', 'null'], ['sizeof(int)', 'null'], ['f(2)', 'null'], ['', 'null'],
    ['   ', 'null'], ['5x', 'null'], ['2nd', 'null'], ['1, 2', 'null'], ['17 % 5;', 'null'], ['a[0]', 'null'], ['i++', 'null'], ['3.5x', 'null'],
    ['int', 'null'], ['(int) x', 'null'], ["don't", 'null'], ['1 + 2 ...', 'null'], ['5 รอบ', 'null'],
    // what C has but a calculation cannot use
    ['1 = 1', 'error: unsupported'], ['5++', 'error: unsupported'], ['5--3', 'error: unsupported'], ['5 += 1', 'error: unsupported'],
    ['5 - -3', '8'], ['5 + +3', '8'], ['-+-3', '3'], ['1e400', 'error: unsupported'], ['1e308 * 10', 'error: unsupported'],
    // not whole yet
    ['17 %', 'error: incomplete'], ['(1 + 2', 'error: incomplete'], ['1 + 2)', 'error: incomplete'], ['1 ? 2', 'error: incomplete'],
    ['* 3', 'error: incomplete'], ['3 4', 'error: incomplete'], ['()', 'error: incomplete'], ['?', 'error: incomplete'], ["'A' +", 'error: incomplete'],
  ])('%s -> %s', (expression, expected) => expect(shown(expression)).toBe(expected));

  it('flags a letter only for a char literal or a (char) cast with an int result 33..126', () => {
    expect(evaluate("'A' + 2")).toEqual({ value: { type: 'int', value: 67, letter: true }, notes: [] });
    expect(evaluate('67')).toEqual({ value: { type: 'int', value: 67 }, notes: [] });
    expect(evaluate("'A' + 2.0")).toEqual({ value: { type: 'double', value: 67 }, notes: [] });
    expect(evaluate("' '")).toEqual({ value: { type: 'int', value: 32 }, notes: [] });
    expect(evaluate("'~' + 1")).toEqual({ value: { type: 'int', value: 127 }, notes: [] });
  });
  it('flags logic only when the top operator is a comparison, ==, !=, &&, || or !', () => {
    expect(evaluate('3 > 2')).toEqual({ value: { type: 'int', value: 1, logic: true }, notes: [] });
    expect(evaluate('(3 > 2)')).toEqual({ value: { type: 'int', value: 1, logic: true }, notes: [] });
    expect(evaluate('(3 > 2) * 1')).toEqual({ value: { type: 'int', value: 1 }, notes: [] });
    expect(evaluate('3 > 2 ? 1 : 0')).toEqual({ value: { type: 'int', value: 1 }, notes: [] });
  });
  it('works long ints out exactly (BigInt), not as doubles', () => {
    // 99999^4 = 99996000059999600001 is past 2^53: a double cannot tell it from ...600000.
    expect(readLine('99999 * 99999 * 99999 * 99999 = 99996000059999600001')).toMatchObject({ kind: 'check', right: true, notes: ['overflow'] });
    expect(readLine('99999 * 99999 * 99999 * 99999 = 99996000059999600000')).toMatchObject({ kind: 'check', right: false });
    expect(readLine('(99999 * 99999 * 99999 * 99999 + 1) % 10 = 2')).toMatchObject({ kind: 'check', right: true });
  });
  it('stops at nesting deeper than any line of the paper', () => {
    expect(shown(`${'('.repeat(25)}1${')'.repeat(25)}`)).toBe('1');
    expect(shown(`${'('.repeat(150)}1${')'.repeat(150)}`)).toBe('error: unsupported');
    expect(shown(`${'- '.repeat(150)}1`)).toBe('error: unsupported');
    expect(shown(`1${'+1'.repeat(200)}`)).toBe('error: unsupported');
    expect(shown(`${'1 ? '.repeat(150)}1${' : 0'.repeat(150)}`)).toBe('error: unsupported');
    expect(shown(`${'(int)'.repeat(150)}1`)).toBe('error: unsupported');
    expect(shown('('.repeat(100_000))).toBe('error: unsupported');
  });
});

describe('formatValue', () => {
  it.each<[CValue, string]>([
    [{ type: 'int', value: 3 }, '3'], [{ type: 'int', value: -3 }, '-3'], [{ type: 'int', value: 0 }, '0'], [{ type: 'int', value: -0 }, '0'],
    [{ type: 'int', value: 67, letter: true }, "67 'C'"], [{ type: 'int', value: 39, letter: true }, "39 '\\''"],
    [{ type: 'int', value: 92, letter: true }, "92 '\\\\'"], [{ type: 'int', value: 33, letter: true }, "33 '!'"],
    [{ type: 'int', value: 126, letter: true }, "126 '~'"], [{ type: 'int', value: 32, letter: true }, '32'],
    [{ type: 'int', value: 127, letter: true }, '127'], [{ type: 'int', value: 200, letter: true }, '200'], [{ type: 'int', value: 1, logic: true }, '1'],
    [{ type: 'int', value: 1e22 }, '10000000000000000000000'],
    [{ type: 'double', value: 4 }, '4.0'], [{ type: 'double', value: -4 }, '-4.0'], [{ type: 'double', value: 3.5 }, '3.5'],
    [{ type: 'double', value: 10 / 3 }, '3.333333'], [{ type: 'double', value: 0.25 }, '0.25'], [{ type: 'double', value: -0 }, '0.0'],
    [{ type: 'double', value: -2.5 }, '-2.5'], [{ type: 'double', value: 2.9999999 }, '3.0'], [{ type: 'double', value: 1e-7 }, '0.0'],
    [{ type: 'double', value: -1e-7 }, '0.0'], [{ type: 'double', value: 0.1234567 }, '0.123457'], [{ type: 'double', value: 999999999999999 }, '999999999999999.0'],
    [{ type: 'double', value: 1e15 }, '1000000000000000'], [{ type: 'double', value: 1e15 + 0.5 }, '1000000000000000.5'],
    [{ type: 'double', value: 1e21 }, '1e+21'], [{ type: 'double', value: 1e30 }, '1e+30'], [{ type: 'double', value: 100 }, '100.0'],
  ])('%j -> %s', (value, expected) => expect(formatValue(value)).toBe(expected));
});

describe('readLine: every kind of line', () => {
  it.each([
    // empty and notes
    ['', 'empty'], ['   ', 'empty'], ['\t', 'empty'], ['x goes up 2 each round', 'note'], ['ผลรวมเพิ่มทีละ 2', 'note'], ['รอบที่ 3', 'note'],
    ["don't = 5", 'note'], ['(int) +', 'note'], ['17 % 5;', 'note'],
    // answers
    ['17 % 5', '= 2'], ["'A' + 2", "= 67 'C'"], ['3 > 2', '= 1 (logic)'], ['1 == 1', '= 1 (logic)'], ['5 ≠ 3', '= 1 (logic)'], ['2 ≤ 2', '= 1 (logic)'],
    ['010 + 1', '= 9 [octal]'], ['  7 / 2  ', '= 3'], ["'=' + 0", "= 61 '='"],
    // a bare = at the end
    ['17 % 5 =', '= 2'], ['17 % 5 = ', '= 2'], ['7.0 / 2=', '= 3.5'], ['2147483647 + 1 =', '= 2147483648 [overflow]'],
    // label lines
    ['sum = 2 + 4 + 6', '= 12'], ['ผลรวม = 2+4+6', '= 12'], ['ผลรวม = 2 × 3', '= 6'], ['x = 7 / 2', '= 3'], [' = 5', '= 5'],
    ['avg = (2 + 3) / 2.0', '= 2.5'], ['x = 08', 'error: octal-digit'], ['sum = 2 +', 'error: incomplete'], ['y = 1 / 0', 'error: divide-by-zero'],
    // checks
    ['3 * 4 + 2 = 14', '✓ = 14'], ['3 * 4 + 2 = 15', '✗ = 14'], ['14 = 3 * 4 + 2', '✓ = 14'], ['15 = 3 * 4 + 2', '✗ = 14'],
    ["'A' + 2 = 'C'", "✓ = 67 'C'"], ["'A' + 2 = 67", "✓ = 67 'C'"], ["'A' + 2 = 'D'", "✗ = 67 'C'"], ["'C' = 'A' + 2", "✓ = 67 'C'"],
    ['3 - 5 = -2', '✓ = -2'], ['-3 = 3 - 5', '✗ = -2'], ['3 - 5 = - 2', '✓ = -2'], ['5 − 7 = −2', '✓ = -2'], ['6 × 7 = 42', '✓ = 42'],
    ['2 + 2 = 1 + 3', '✓ = 4'], ['2 + 2 = 1 + 4', '✗ = 4'], ['3 = 3', '✓ = 3'], ['3 = 4', '✗ = 3'], ['8 = 010', '✓ = 8 [octal]'],
    ['3 > 2 = 1', '✓ = 1 (logic)'], ['3 > 2 = 0', '✗ = 1 (logic)'], ['1 == 1 = 1', '✓ = 1 (logic)'], ['2 != 3 = 1', '✓ = 1 (logic)'],
    ['2 <= 3 = 1', '✓ = 1 (logic)'], ['3 >= 2 = 1', '✓ = 1 (logic)'], ["'=' = 61", "✓ = 61 '='"], ["'A' == 65 = 1", '✓ = 1 (logic)'],
    ['2147483647 + 1 = 2147483648', '✓ = 2147483648 [overflow]'], ['2147483647 + 1 = -2147483648', '✗ = 2147483648 [overflow]'],
    // int answers are exact, a written answer with decimals is right to its decimals when C's side is a double
    ['20 / 3 = 6.67', '✗ = 6'], ['20 / 3 = 6', '✓ = 6'], ['7 / 2 = 3.5', '✗ = 3'], ['7 / 2 = 3.0', '✓ = 3'], ['7 / 2 = 3', '✓ = 3'], ['7 / 2 = 3.0000000001', '✗ = 3'],
    ['7.0 / 2 = 3', '✗ = 3.5'], ['7.0 / 2 = 3.5', '✓ = 3.5'], ['7.0 / 2 = 3.50', '✓ = 3.5'], ['10.0 / 3 = 3.33', '✓ = 3.333333'],
    ['10.0 / 3 = 3.4', '✗ = 3.333333'], ['10.0 / 3 = 3.3', '✓ = 3.333333'], ['10.0 / 3 = 3.333', '✓ = 3.333333'], ['10.0 / 3 = 3.334', '✗ = 3.333333'],
    ['10.0 / 3 = 3', '✗ = 3.333333'], ['10.0 / 3 = 3.', '✗ = 3.333333'], ['3.33 = 10.0 / 3', '✓ = 3.333333'], ['2.0 / 3 = 0.67', '✓ = 0.666667'],
    ['2.0 / 3 = 0.66', '✗ = 0.666667'], ['2.0 / 3 = .67', '✓ = 0.666667'], ['1.0 / 8 = 0.13', '✓ = 0.125'], ['1.0 / 8 = 0.12', '✓ = 0.125'],
    ['1.0 / 8 = 0.14', '✗ = 0.125'], ['-10.0 / 3 = -3.33', '✓ = -3.333333'], ['0.1 + 0.2 = 0.3', '✓ = 0.3'], ['1.0 / 3 = 0.333333', '✓ = 0.333333'],
    ['10.0 / 3 = 1.0 * 3.33', '✗ = 3.333333'], ['(double) 1 / 4 = 0.25', '✓ = 0.25'],
    // errors on either side
    ['17 % 0 =', 'error: divide-by-zero'], ['1 / 0 = 5', 'error: divide-by-zero'], ['5 = 1 / 0', 'error: divide-by-zero'], ['7.0 % 2', 'error: modulo-double'],
    ['1 << 32', 'error: shift-range'], ['08 + 1', 'error: octal-digit'], ["'ab'", 'error: char-literal'], ["'ก' + 1", 'error: char-literal'],
    ['17 %', 'error: incomplete'], ["'A' +", 'error: incomplete'], ['(unsigned) 3', 'error: unsupported'], ['08 = 8', 'error: octal-digit'],
    // anything else, and two or more =
    ['=', 'note'], ['10 = ten', 'note'], ['x = y', 'note'], ['คำตอบ = ยังไม่รู้', 'note'], ['a = b = 3', 'note'], ['1 = 1 = 1', 'note'],
    ['x = 1, y = 2', 'note'], ['= =', 'note'],
  ])('%s -> %s', (text, expected) => expect(line(text)).toBe(expected));

  it('gives the check the calculation side and both sides\' notes', () => {
    expect(readLine('15 = 3 * 4 + 2')).toEqual({ kind: 'check', right: false, value: { type: 'int', value: 14 }, notes: [] });
    expect(readLine('9 - 1 = 010')).toEqual({ kind: 'check', right: true, value: { type: 'int', value: 8 }, notes: ['octal'] });
    expect(readLine('17 % 5 =')).toEqual({ kind: 'answer', value: { type: 'int', value: 2 }, notes: [] });
    expect(readLine('nope')).toEqual({ kind: 'note' });
    expect(readLine('')).toEqual({ kind: 'empty' });
    expect(readLine('5 / 0')).toEqual({ kind: 'error', error: 'divide-by-zero' });
  });
});

describe('never throws', () => {
  // A seeded generator (mulberry32): the same strings on every run.
  const random = (seed: number) => () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const pieces = [
    ...'0123456789+-*/%<>=!~&|^?:().\'"\\ eExXfFlLuU_abc,;#[]{}', '×', '÷', '−', '–', '≤', '≥', '≠', 'ก', 'ข', 'ผลรวม', 'รอบ', 'ั', '่', '😀',
    '(int)', '(char)', '(double)', '(short)', '(unsigned)', '0x', '1e', '1e+', '010', '08', "'\\x", "'\\0", "'A'", '==', '<<', '>>', '&&', '||', ' ',
  ];
  // Every other string from a few calculation pieces only, so checks and answers come up as often as junk does.
  const sums = ['1', '2', '7', '3.5', "'A'", ' + ', ' - ', ' * ', ' / ', ' % ', ' = ', ' > ', '(', ')'];
  const next = random(20261003);
  const pick = (from: readonly string[]) => from[Math.floor(next() * from.length)];
  const strings = Array.from({ length: 4000 }, (_, i) =>
    Array.from({ length: Math.floor(next() * (i % 2 ? 12 : i % 10 === 0 ? 300 : 60)) }, () => pick(i % 2 ? sums : pieces)).join(''));
  it('reads 4000 seeded random lines without throwing, every result well formed', () => {
    const kinds = new Set<string>();
    for (const text of strings) {
      const read = readLine(text); kinds.add(read.kind);
      expect(['empty', 'note', 'answer', 'check', 'error']).toContain(read.kind);
      if (read.kind === 'answer' || read.kind === 'check') expect(formatValue(read.value)).toMatch(/^-?\d/);
      const out = evaluate(text);
      if (out && 'value' in out) expect(formatValue(out.value).length).toBeGreaterThan(0);
    }
    // The strings reach every kind, so the run means something.
    expect([...kinds].sort()).toEqual(['answer', 'check', 'empty', 'error', 'note']);
  });
});
