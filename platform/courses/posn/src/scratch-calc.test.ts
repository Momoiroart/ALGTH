// The scratch paper's calculator (the Owner, 3 Oct: "a field for calculating ... under the table in the middle").
// Every answer below is what a C program printing the same expression gives with MSVC cl /TC and gcc (32-bit int,
// signed char); where C has no defined answer (signed overflow) the paper keeps the true value and says so.
import { describe, expect, it } from 'vitest';
import { evaluate, formatValue, readLine, type CValue, type LineRead } from './scratch-calc.ts';

/** After an int overflow, what the compiled program prints when that is not the exact value. */
const printed = (v: CValue) => (v.wrapped === undefined ? '' : ` (prints ${v.wrapped})`);
/** One calculation as the paper shows it: the value, "(logic)" for a true/false result, [notes]; or error / null. */
const shown = (expression: string) => {
  const out = evaluate(expression);
  if (out === null) return 'null';
  if ('error' in out) return `error: ${out.error}`;
  return `${formatValue(out.value)}${out.value.logic ? ' (logic)' : ''}${out.notes.length ? ` [${out.notes.join(', ')}]` : ''}${printed(out.value)}`;
};
/** One line as the paper shows it: its kind, then = value, ✓ or ✗ = value, the error, plus (logic) and [notes]. */
const line = (text: string) => {
  const read: LineRead = readLine(text);
  const value = (v: CValue) => `${formatValue(v)}${v.logic ? ' (logic)' : ''}`;
  switch (read.kind) {
    case 'empty': case 'note': return read.kind;
    case 'error': return `error: ${read.error}`;
    case 'answer': return `= ${value(read.value)}${read.notes.length ? ` [${read.notes.join(', ')}]` : ''}${printed(read.value)}`;
    case 'check': return `${read.right ? '✓' : '✗'} = ${value(read.value)}${read.notes.length ? ` [${read.notes.join(', ')}]` : ''}${printed(read.value)}`;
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
    ['.5 + 1', '1.5'], ['3. * 2', '6.0'], ['1e3', '1000.0'], ['2.5e-1', '0.25'], ['2.5L', '2.5'], ['2.5l', '2.5'], ['1e3L', '1000.0'],
    ['1.0 / 128', '0.007812'], ['5.0 / 128', '0.039062'], ['3.0 / 128', '0.023438'], ['-1.0 / 128', '-0.007812'],
    ['09.5', '9.5'], ['10.0 / 3', '3.333333'], ['2.0 / 3', '0.666667'], ['0.1 + 0.2', '0.3'], ['-0.0', '0.0'], ['-4.0', '-4.0'],
    // char literals and escapes
    ["'A'", "65 'A'"], ["'A' + 2", "67 'C'"], ["'a' - 'A'", '32'], ["'0' + 5", "53 '5'"], ["'!'", "33 '!'"], ["' '", '32'],
    ["'z' + 4", "126 '~'"], ["'z' + 5", '127'], ["'A' * 2", '130'], ["'\"'", `34 '"'`], ["'\\''", "39 '\\''"],
    ["'\\\\'", "92 '\\\\'"], ["'\\n'", '10'], ["'\\t'", '9'], ["'\\r'", '13'], ["'\\0'", '0'], ["'\\a'", '7'], ["'\\b'", '8'],
    ["'\\f'", '12'], ["'\\v'", '11'], ["'\\101'", "65 'A'"], ["'\\x41'", "65 'A'"], ["'\\x7e'", "126 '~'"], ["'\\377'", '-1'],
    ["'\\xFF' + 1", '0'], ["''", 'error: char-literal'], ["'ab'", 'error: char-literal'], ["'ก'", 'error: char-literal'],
    ["'A", 'error: char-literal'], ["'\\q'", 'error: char-literal'], ["'\\400'", 'error: char-literal'], ["'\\x'", 'error: char-literal'],
    // \? is C's too; \x takes every hex digit after it, up to what a char holds
    ["'\\?'", "63 '?'"], ["'\\x0041'", "65 'A'"], ["'\\x00000000000000000000041'", "65 'A'"], ["'\\x07e'", "126 '~'"], ["'\\x0FF'", '-1'],
    ["'\\x100'", 'error: char-literal'], ["'\\xfff'", 'error: char-literal'], ["'\\xG'", 'error: char-literal'],
    ['67', '67'], ["'A' < 'B'", '1 (logic)'],
    // octal and hex
    ['010', '8 [octal]'], ['0', '0'], ['00', '0 [octal]'], ['0777', '511 [octal]'], ['010 + 0x10', '24 [octal]'],
    ['08', 'error: octal-digit'], ['019', 'error: octal-digit'], ['0x1F', '31'], ['0XFF', '255'], ['0x1e3', '483'],
    ['10L', '10'], ['10ll', '10'], ['10u', 'error: unsupported'], ['10UL', 'error: unsupported'], ['10lu', 'error: unsupported'],
    // casts
    ['(int) 3.9', '3'], ['(int) -3.9', '-3'], ['(int) -0.5', '0'], ['(long) 2.5', '2'], ['( int )7.5', '7'], ['(short) 40000', '-25536'],
    ['(short) -32769', '32767'], ['(short) 3.9', '3'], ['(char) 200', '-56'], ['(char) 65', "65 'A'"], ['(char) 321', "65 'A'"],
    ['(char) 32', '32'], ['(char) 65.7', "65 'A'"], ['(double) 1', '1.0'], ['(int) 7 / 2.0', '3.5'],
    ['(int)(7 / 2.0)', '3'], ['-(int) 2.5', '-2'], ['(unsigned) 5', 'error: unsupported'], ['(long long) 5', 'error: unsupported'],
    ['(int)', 'error: incomplete'],
    // a double outside a short or a char is undefined in C: the wrapped value with a note; an int just wraps
    ['(short) 3e9', 'error: conversion'], ['(short) 32768.0', 'error: conversion'], ['(short) -32768.9', '-32768'], ['(short) 32767.9', '32767'],
    ['(short) 70000', '4464'], ['(char) 300.5', 'error: conversion'], ['(char) -129.0', 'error: conversion'], ['(char) 127.9', '127'],
    ['(char) -128.5', '-128'], ['(char) 300', "44 ','"],
    // float is refused, everywhere (0.1f == 0.1 is 0 in C: float rounds to 24 bits); l and L on a double stay
    ['(float)0.1 == 0.1', 'error: float'], ['0.1f == 0.1', 'error: float'], ['(float)0.7 < 0.7', 'error: float'], ['(float)16777217', 'error: float'],
    ['(float) 1 / 4', 'error: float'], ['1.5f * 2', 'error: float'], ['1e3F', 'error: float'], ['.5f', 'error: float'], ['3.f', 'error: float'],
    ['0 && (float) 1', 'error: float'], ['0 ? 0.1f : 1', 'error: float'], ['( float )2', 'error: float'], ['(float) x', 'null'], ['0x1f', '31'],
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
    // overflow keeps the true value, plus what the program prints (every int step wrapped to 32 bits) when that differs
    ['2147483647', '2147483647'], ['2147483647 + 1', '2147483648 [overflow] (prints -2147483648)'], ['2147483648', '2147483648'],
    ['-2147483647 - 1', '-2147483648'], ['-2147483647 - 2', '-2147483649 [overflow] (prints 2147483647)'], ['100000 * 100000', '10000000000 [overflow] (prints 1410065408)'],
    ['46341 * 46341', '2147488281 [overflow] (prints -2147479015)'], ['46340 * 46340', '2147395600'], ['1 << 31', '2147483648 [overflow] (prints -2147483648)'],
    ['-(-2147483647 - 1)', '2147483648 [overflow] (prints -2147483648)'], ['(-2147483647 - 1) / -1', '2147483648 [overflow] (prints -2147483648)'],
    ['(int) 3e9', 'error: conversion'], ['(int) -3e9', 'error: conversion'],
    // evaluate() alone: a number above INT_MAX written on its own is the learner's own number, not a C fact; readLine
    // makes such a line a note (Relief, 4 Oct 02:39).
    ['0xFFFFFFFF', '4294967295'], ['2147483647 * 2 / 2', '2147483647 [overflow] (prints -1)'], ['1 << 31 >> 31', '1 [overflow] (prints -1)'],
    ['(short)(2147483647 + 1)', '0 [overflow]'], ['017777777777 + 1', '2147483648 [octal, overflow] (prints -2147483648)'],
    ['2147483647 + 1 > 0', '1 (logic) [overflow] (prints 0)'], ['2147483647 + 1 - 1', '2147483647 [overflow]'], ['(2147483647 + 1) * 1.0', '2147483648.0 [overflow]'],
    // ... a literal keeps its value in that run (C reads 4294967296 as a long long, not 0); a run that stops says nothing
    ['4294967296 / 2', 'error: unsupported'], ['0xFFFFFFFF / 2', 'error: unsupported'], ['1 / (65536 * 65536)', '0 [overflow]'],
    // INT_MIN % -1 is undefined in C (INT_MIN / -1 is outside int)
    ['(-2147483647 - 1) % -1', '0 [overflow]'], ['(-2147483647 - 1) % 1', '0'], ['-2147483647 % -1', '0'], ['(-2147483647 - 1) % -2', '0'],
    // a literal above INT_MAX is not an int in C, but -2147483648 written out is INT_MIN
    ['-2147483648', '-2147483648'], ['- 2147483648', '-2147483648'], ['-2147483648L', '-2147483648'], ['(int)-2147483648', 'error: unsupported'], ['1 + -2147483648', 'error: unsupported'],
    ['-2147483648 < 0', 'error: unsupported'], ['-(2147483648)', '-2147483648'], ['1 -2147483648', 'error: unsupported'], ['(1) -2147483648', 'error: unsupported'],
    ['- -2147483648', 'error: unsupported'], ['-2147483649', '-2147483649'], ['-0x80000000', '-2147483648'],
    ['-020000000000', '-2147483648 [octal]'], ['+2147483648', '2147483648'],
    ['1 + 2147483648', 'error: unsupported'], ['2147483648 - 1', 'error: unsupported'], ['0xFFFFFFFF == -1', 'error: unsupported'], ['4294967296', '4294967296'],
    // past 2^53 the digits are still the exact ones (a double would print 99996000059999600000)
    ['99999 * 99999 * 99999 * 99999', '99996000059999600001 [overflow] (prints -935903871)'], ['-99999 * 99999 * 99999 * 99999', '-99996000059999600001 [overflow] (prints 935903871)'],
    ['9007199254740993', '9007199254740993'], ['-9007199254740993', '-9007199254740993'],
    ['123456789012345678901234567890123456789012345678901234567890', '123456789012345678901234567890123456789012345678901234567890'],
    // division by zero
    ['5 / 0', 'error: divide-by-zero'], ['5 % 0', 'error: divide-by-zero'], ['5.0 / 0', 'error: divide-by-zero'], ['5 / 0.0', 'error: divide-by-zero'],
    ['5 / (3 - 3)', 'error: divide-by-zero'], ['7.0 % 2', 'error: modulo-double'], ['7 % 2.0', 'error: modulo-double'],
    // Unicode operators; ÷ is C's /, and says so when it drops a remainder (typed / does not)
    ['17 × 2', '34'], ['17 ÷ 2', '8 [whole-division]'], ['5 − 7', '-2'], ['5 – 7', '-2'], ['2 ≤ 3', '1 (logic)'], ['2 ≥ 3', '0 (logic)'], ['2 ≠ 3', '1 (logic)'],
    ['16 ÷ 2', '8'], ['17 / 2', '8'], ['-7 ÷ 2', '-3 [whole-division]'], ['7.0 ÷ 2', '3.5'], ['1 + 6 ÷ 4 * 2', '3 [whole-division]'], ['5 ÷ 0', 'error: divide-by-zero'],
    ['5.0 ÷ 0', 'error: divide-by-zero'], ['0 && 7 ÷ 2', '0 (logic)'], ['010 ÷ 3', '2 [octal, whole-division]'],
    // times written the school way: C only has *
    ['3 x 4', 'error: times-sign'], ['3X4', 'error: times-sign'], ['3x4', 'error: times-sign'], ['3 · 4', 'error: times-sign'], ['3·4', 'error: times-sign'],
    ['3 ⋅ 4', 'error: times-sign'], ['2(3)', 'error: times-sign'], ['2 (1 + 2)', 'error: times-sign'], ['3 4', 'null'], ['1 2 3 4', 'null'], ['4  2  6', 'null'], ['3 x4', 'error: times-sign'],
    ['3x 4', 'error: times-sign'], ['2x3x4', 'error: times-sign'], ['1.5x2', 'error: times-sign'], ['3 x (2)', 'error: times-sign'], ['0x10 x 2', 'error: times-sign'],
    ['-3 x 2', 'error: times-sign'], ['2(3', 'error: times-sign'],
    // ... but not hex, words or char literals
    ['0x1F', '31'], ['0x1F + 0X2', '33'], ["'x'", "120 'x'"], ["'x' + 1", "121 'y'"], ["'X' * 1", "88 'X'"], ['3 x', 'null'], ['x 3', 'null'], ['3x', 'null'],
    ['max 3', 'null'], ['round 3 (last)', 'null'], ['3 x -2', 'null'], ['0x 5', 'null'], ['3 xx 4', 'null'], ['3 x 4 cm', 'null'], ["'x' 3", 'error: incomplete'],
    // not calculations: names (any language), strings, words, signs C has no use for here
    ['x + 1', 'null'], ['sum', 'null'], ['ผลรวม', 'null'], ['"hi"', 'null'], ['sizeof(int)', 'null'], ['f(2)', 'null'], ['', 'null'],
    ['   ', 'null'], ['5x', 'null'], ['2nd', 'null'], ['1, 2', 'null'], ['17 % 5;', 'null'], ['a[0]', 'null'], ['i++', 'null'], ['3.5x', 'null'],
    ['int', 'null'], ['(int) x', 'null'], ["don't", 'null'], ['1 + 2 ...', 'null'], ['5 รอบ', 'null'],
    // what C has but a calculation cannot use
    ['1 = 1', 'error: unsupported'], ['5 += 1', 'error: unsupported'], ['1 -> 2', 'error: unsupported'],
    ['5 - -3', '8'], ['5 + +3', '8'], ['-+-3', '3'], ['1e400', 'error: unsupported'], ['1e308 * 10', 'error: unsupported'],
    // ++ and -- are one sign each in C (add or take 1 from a variable), not two
    ['5++', 'error: decrement'], ['5--3', 'error: decrement'], ['--3', 'error: decrement'], ['1--1', 'error: decrement'], ['3+++4', 'error: decrement'],
    ['++3', 'error: decrement'], ['i++', 'null'], ['x--', 'null'],
    // not whole yet
    ['17 %', 'error: incomplete'], ['(1 + 2', 'error: incomplete'], ['1 + 2)', 'error: incomplete'], ['1 ? 2', 'error: incomplete'],
    ['* 3', 'error: incomplete'], ['()', 'error: incomplete'], ['?', 'error: incomplete'], ["'A' +", 'error: incomplete'],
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
    // ... and shows them: the digits ride along only where the double cannot hold them.
    expect(evaluate('99999 * 99999 * 99999 * 99999')).toEqual({ value: { type: 'int', value: Number('99996000059999600001'), digits: '99996000059999600001', wrapped: '-935903871' }, notes: ['overflow'] });
    // A written number above INT_MAX is the learner's own (no C type, no note); its digits still ride along.
    expect(evaluate('9007199254740991')).toEqual({ value: { type: 'int', value: 9007199254740991 }, notes: [] });
    expect(evaluate('-9007199254740991')).toEqual({ value: { type: 'int', value: -9007199254740991 }, notes: [] });
    expect(evaluate('9007199254740992')).toEqual({ value: { type: 'int', value: 9007199254740992, digits: '9007199254740992' }, notes: [] });
    expect(readLine('9007199254740992')).toEqual({ kind: 'note' });
    expect(line('99999 * 99999 * 99999 * 99999 = 5')).toBe('✗ = 99996000059999600001 [overflow] (prints -935903871)');
    expect(line('5 = 99999 * 99999 * 99999 * 99999')).toBe('✗ = 99996000059999600001 [overflow] (prints -935903871)');
    expect(readLine('(99999 * 99999 * 99999 * 99999 + 1) % 10 = 0')).toMatchObject({ kind: 'check', right: true, value: { wrapped: '0' } });
  });
  it('stops at nesting deeper than any line of the paper', () => {
    expect(shown(`${'('.repeat(25)}1${')'.repeat(25)}`)).toBe('1');
    expect(shown(`${'('.repeat(150)}1${')'.repeat(150)}`)).toBe('error: unsupported');
    expect(shown(`${'- '.repeat(150)}1`)).toBe('error: unsupported');
    expect(shown(`1${'+1'.repeat(200)}`)).toBe('error: unsupported');
    expect(shown(`${'1 ? '.repeat(150)}1${' : 0'.repeat(150)}`)).toBe('error: unsupported');
    expect(shown(`${'(int)'.repeat(150)}1`)).toBe('error: unsupported');
    expect(shown('('.repeat(100_000))).toBe('error: unsupported');
    // The guard counts brackets open at once, not brackets in all: 120 of them side by side (no 60-character line
    // holds that many) still work out.
    expect(shown(Array(60).fill('((1))').join('+'))).toBe('60');
    expect(shown(Array(60).fill('-(-1)').join('+'))).toBe('60');
  });
});

describe('formatValue', () => {
  it.each<[CValue, string]>([
    [{ type: 'int', value: 3 }, '3'], [{ type: 'int', value: -3 }, '-3'], [{ type: 'int', value: 0 }, '0'], [{ type: 'int', value: -0 }, '0'],
    [{ type: 'int', value: 67, letter: true }, "67 'C'"], [{ type: 'int', value: 39, letter: true }, "39 '\\''"],
    [{ type: 'int', value: 92, letter: true }, "92 '\\\\'"], [{ type: 'int', value: 33, letter: true }, "33 '!'"],
    [{ type: 'int', value: 126, letter: true }, "126 '~'"], [{ type: 'int', value: 32, letter: true }, '32'],
    [{ type: 'int', value: 127, letter: true }, '127'], [{ type: 'int', value: 200, letter: true }, '200'], [{ type: 'int', value: 1, logic: true }, '1'],
    [{ type: 'int', value: 1e22 }, '10000000000000000000000'], [{ type: 'int', value: 1e20, digits: '99996000059999600001' }, '99996000059999600001'],
    [{ type: 'double', value: 4 }, '4.0'], [{ type: 'double', value: -4 }, '-4.0'], [{ type: 'double', value: 3.5 }, '3.5'],
    [{ type: 'double', value: 10 / 3 }, '3.333333'], [{ type: 'double', value: 0.25 }, '0.25'], [{ type: 'double', value: -0 }, '0.0'],
    [{ type: 'double', value: -2.5 }, '-2.5'], [{ type: 'double', value: 2.9999999 }, '3.0'], [{ type: 'double', value: 1e-7 }, '0.0'],
    [{ type: 'double', value: -1e-7 }, '0.0'], [{ type: 'double', value: 0.1234567 }, '0.123457'], [{ type: 'double', value: 999999999999999 }, '999999999999999.0'],
    [{ type: 'double', value: 1e15 }, '1000000000000000'], [{ type: 'double', value: 1e15 + 0.5 }, '1000000000000000.5'],
    [{ type: 'double', value: 1e21 }, '1e+21'], [{ type: 'double', value: 1e30 }, '1e+30'], [{ type: 'double', value: 100 }, '100.0'],
    // six decimals round like C's printf("%.6f"): the double's exact value, a tie to even (Relief, 4 Oct)
    [{ type: 'double', value: 1 / 128 }, '0.007812'], [{ type: 'double', value: 5 / 128 }, '0.039062'], [{ type: 'double', value: 3 / 128 }, '0.023438'],
    [{ type: 'double', value: -1 / 128 }, '-0.007812'], [{ type: 'double', value: 0.5 }, '0.5'], [{ type: 'double', value: 2.5e-7 }, '0.0'],
    [{ type: 'double', value: -2.5e-7 }, '0.0'], [{ type: 'double', value: 7.5e-7 }, '0.000001'], [{ type: 'double', value: 0.0000035 }, '0.000003'],
    [{ type: 'double', value: 0.0000025 }, '0.000003'], [{ type: 'double', value: 0.1234565 }, '0.123456'], [{ type: 'double', value: 123456.0000005 }, '123456.000001'],
    [{ type: 'double', value: 5e-324 }, '0.0'], [{ type: 'double', value: 2 ** 60 }, '1152921504606846976'], [{ type: 'double', value: 999999.9999996 }, '1000000.0'],
    [{ type: 'double', value: 999999.9999995 }, '999999.999999'],
  ])('%j -> %s', (value, expected) => expect(formatValue(value)).toBe(expected));
});

describe('readLine: every kind of line', () => {
  it.each([
    // empty and notes
    ['', 'empty'], ['   ', 'empty'], ['\t', 'empty'], ['x goes up 2 each round', 'note'], ['ผลรวมเพิ่มทีละ 2', 'note'], ['รอบที่ 3', 'note'],
    ["don't = 5", 'note'], ['17 % 5;', 'note'], ['x goes up 2 (each round)', 'note'], ['max 3', 'note'],
    // C's own letters (a cast, hex, an exponent) are a calculation still being written, not a sentence
    ['(int) +', 'error: incomplete'], ['0x1F +', 'error: incomplete'], ['1e3 *', 'error: incomplete'],
    // answers
    ['17 % 5', '= 2'], ["'A' + 2", "= 67 'C'"], ['3 > 2', '= 1 (logic)'], ['1 == 1', '= 1 (logic)'], ['5 ≠ 3', '= 1 (logic)'], ['2 ≤ 2', '= 1 (logic)'],
    ['010 + 1', '= 9 [octal]'], ['  7 / 2  ', '= 3'], ["'=' + 0", "= 61 '='"],
    // a bare = at the end
    ['17 % 5 =', '= 2'], ['17 % 5 = ', '= 2'], ['7.0 / 2=', '= 3.5'], ['2147483647 + 1 =', '= 2147483648 [overflow] (prints -2147483648)'],
    // label lines
    ['sum = 2 + 4 + 6', '= 12'], ['ผลรวม = 2+4+6', '= 12'], ['ผลรวม = 2 × 3', '= 6'], ['x = 7 / 2', '= 3'], [' = 5 + 0', '= 5'],
    ['avg = (2 + 3) / 2.0', '= 2.5'], ['x = 08', 'error: octal-digit'], ['sum = 2 +', 'error: incomplete'], ['y = 1 / 0', 'error: divide-by-zero'],
    ['x = -(1 + 1)', '= -2'], ['x = (int) 7', '= 7'], ['x = - -2', '= 2'], ['x = 99 ÷ 5', '= 19 [whole-division]'],
    // ... but never the learner's own number said back
    [' = 5', 'note'], ['= 5', 'note'], ['x = 5', 'note'], ['x == 3 = 7', 'note'], ['1,000 + 1 = 5', 'note'], ['sum = +5', 'note'], ['x = -2', 'note'],
    ['x = (5)', 'note'], ['x = ((-2))', 'note'], ['x = -(2)', 'note'], ["x = 'A'", "= 65 'A'"], ["x = '\\?'", "= 63 '?'"], ['x = 3.33f', 'error: float'], ['x = 3.33L', '= 3.33'], ["ch1 = 'Z'", "= 90 'Z'"], ['m = 010', '= 8 [octal]'], ['x = 0x1F', '= 31'], ['x = 1e3', '= 1000.0'], ['x = 5', 'note'], ['x = 5.0', 'note'], ['i = 1 2 3 4', 'note'], ['y = 4 7 10 13', 'note'], ['1 2 3 4', 'note'], ['3 x 4 = 13', 'error: times-sign'],
    ['3 x 4 =', 'error: times-sign'], ['12 = 3 x 4', 'error: times-sign'],
    // checks
    ['3 * 4 + 2 = 14', '✓ = 14'], ['3 * 4 + 2 = 15', '✗ = 14'], ['14 = 3 * 4 + 2', '✓ = 14'], ['15 = 3 * 4 + 2', '✗ = 14'],
    ["'A' + 2 = 'C'", "✓ = 67 'C'"], ["'A' + 2 = 67", "✓ = 67 'C'"], ["'A' + 2 = 'D'", "✗ = 67 'C'"], ["'C' = 'A' + 2", "✓ = 67 'C'"],
    ['3 - 5 = -2', '✓ = -2'], ['-3 = 3 - 5', '✗ = -2'], ['3 - 5 = - 2', '✓ = -2'], ['5 − 7 = −2', '✓ = -2'], ['6 × 7 = 42', '✓ = 42'],
    ['2 + 2 = 1 + 3', '✓ = 4'], ['2 + 2 = 1 + 4', '✗ = 4'], ['3 = 3', '✓ = 3'], ['3 = 4', '✗ = 3'], ['8 = 010', '✓ = 8 [octal]'],
    ['3 > 2 = 1', '✓ = 1 (logic)'], ['3 > 2 = 0', '✗ = 1 (logic)'], ['1 == 1 = 1', '✓ = 1 (logic)'], ['2 != 3 = 1', '✓ = 1 (logic)'],
    ['2 <= 3 = 1', '✓ = 1 (logic)'], ['3 >= 2 = 1', '✓ = 1 (logic)'], ["'=' = 61", "✓ = 61 '='"], ["'A' == 65 = 1", '✓ = 1 (logic)'],
    // after an int overflow the exact value and the program's printed one are both right (Relief, 4 Oct)
    ['2147483647 + 1 = 2147483648', '✓ = 2147483648 [overflow] (prints -2147483648)'], ['2147483647 + 1 = -2147483648', '✓ = 2147483648 [overflow] (prints -2147483648)'],
    ['2147483647 + 1 = 0', '✗ = 2147483648 [overflow] (prints -2147483648)'], ['1 << 31 = -2147483648', '✓ = 2147483648 [overflow] (prints -2147483648)'],
    ['(int)3e9 = -1294967296', 'error: conversion'], ['(int)3e9 = 3000000000', 'error: conversion'],
    ['1 << 31 >> 31 = -1', '✓ = 1 [overflow] (prints -1)'], ['1 << 31 >> 31 = 1', '✓ = 1 [overflow] (prints -1)'], ['1 << 31 >> 31 = 0', '✗ = 1 [overflow] (prints -1)'],
    ['-2147483648 = 2147483647 + 1', '✓ = 2147483648 [overflow] (prints -2147483648)'], ['2147483648 = -2147483648', 'note'],
    ['-2147483648 = 2147483648', 'note'], ['1 + 1 = 4294967298', '✗ = 2'], ['0xFFFFFFFF == -1 = 1', 'error: unsupported'], ['-0x80000000 < 0', 'error: unsupported'], ['-1 < 0x80000000', 'error: unsupported'], ['0x80000000 / -1', 'error: unsupported'], ['037777777777 == -1', 'error: unsupported'], ['(int)-3e9 = -2147483648', 'error: conversion'], ['(short)3e9 = 0', 'error: conversion'], ['2147483647 + 1 = -2147483648', '✓ = 2147483648 [overflow] (prints -2147483648)'], ['6.0 / 2 = 3', '✗ = 3.0'], ['6.0 / 2 = 3.0', '✓ = 3.0'], ['-2147483648', 'note'], ['1 + 1 = 2147483647 + 1', '✗ = 2'], ['x = 0xFFFFFFFF', 'note'], ['0xFFFFFFFF =', 'note'], ['x = 2147483648L', 'note'], ['x = 0x80000000', 'note'], ['x = 037777777777', 'note'], ['-1 = 0xFFFFFFFF', 'note'], ['0xFFFFFFFF = -1', 'note'], ['(int)3e9 > 0', 'error: conversion'], ['(char)200.0 == -56', 'error: conversion'], ['1 + 1 = (int)3e9', 'error: conversion'], ['0 && (int)3e9', '= 0 (logic)'], ['(int)3.9e9 / 0', 'error: conversion'], ['0 = 4294967296', 'note'], ['(2147483647 + 1) * 1.0 = -2147483648.0', '= 2147483648.0 [overflow]'], ['(1 << 31) / 2.0 = 1.5', '= 1073741824.0 [overflow]'], ['2147483647 + 1 = -2147483648.0', '✗ = 2147483648 [overflow] (prints -2147483648)'],
    ['2147483647 + 1 & -1 = -2147483648', '✓ = -2147483648 [overflow]'], ['2147483647 + 1 - 1 = 2147483647', '✓ = 2147483647 [overflow]'],
    ['(-2147483647 - 1) % -1 = 0', '✓ = 0 [overflow]'], ['(short) 3e9 = 24064', 'error: conversion'], ['x = -2147483648', 'note'], ['x = 2147483648', 'note'],
    // int answers are exact, a written answer with decimals is right to its decimals when C's side is a double
    ['20 / 3 = 6.67', '✗ = 6'], ['20 / 3 = 6', '✓ = 6'], ['7 / 2 = 3.5', '✗ = 3'], ['7 / 2 = 3.0', '✗ = 3'], ['7 / 2 = 3', '✓ = 3'], ['7 / 2 = 3.0000000001', '✗ = 3'],
    // C prints an int calculation without a decimal point (Relief, 4 Oct); two plain numbers or two calculations compare by value
    ['6 / 2 = 3.0', '✗ = 3'], ['6 / 2 = 3', '✓ = 3'], ['7 / 2 = 3.', '✗ = 3'], ['7 / 2 = 3e0', '✗ = 3'], ['3.0 = 7 / 2', '✗ = 3'], ["'A' + 2 = 67.0", "✗ = 67 'C'"],
    ['3 > 2 = 1.0', '✗ = 1 (logic)'], ['sum = 7 / 2 = 3.0', '✗ = 3'], ['2 + 2 = 8 / 2.0', '✓ = 4'], ['8 / 2.0 = 2 + 2', '✓ = 4.0'], ['1e-7 = 0', '✗ = 0.0'],
    ['7.0 / 2 = 3', '✗ = 3.5'], ['7.0 / 2 = 3.5', '✓ = 3.5'], ['7.0 / 2 = 3.50', '✓ = 3.5'], ['10.0 / 3 = 3.33', '✓ = 3.333333'],
    ['10.0 / 3 = 3.4', '✗ = 3.333333'], ['10.0 / 3 = 3.3', '✓ = 3.333333'], ['10.0 / 3 = 3.333', '✓ = 3.333333'], ['10.0 / 3 = 3.334', '✗ = 3.333333'],
    ['10.0 / 3 = 3', '✗ = 3.333333'], ['10.0 / 3 = 3.', '✗ = 3.333333'], ['3.33 = 10.0 / 3', '✓ = 3.333333'], ['2.0 / 3 = 0.67', '✓ = 0.666667'],
    ['2.0 / 3 = 0.66', '✗ = 0.666667'], ['2.0 / 3 = .67', '✓ = 0.666667'], ['1.0 / 8 = 0.13', '✓ = 0.125'], ['1.0 / 8 = 0.12', '✓ = 0.125'],
    ['1.0 / 8 = 0.14', '✗ = 0.125'], ['-10.0 / 3 = -3.33', '✓ = -3.333333'], ['0.1 + 0.2 = 0.3', '✓ = 0.3'], ['1.0 / 3 = 0.333333', '✓ = 0.333333'],
    ['10.0 / 3 = 1.0 * 3.33', '✗ = 3.333333'], ['(double) 1 / 4 = 0.25', '✓ = 0.25'],
    // a plain answer may have brackets, a sign or a suffix; its decimals count through them
    ['(3.33) = 10.0 / 3', '✓ = 3.333333'], ['+3.33 = 10.0 / 3', '✓ = 3.333333'], ['10.0 / 3 = +3.33', '✓ = 3.333333'], ['10.0 / 3 = (3.33)', '✓ = 3.333333'],
    ['10.0 / 3 = 3.33f', 'error: float'], ['10.0 / 3 = 3.33F', 'error: float'], ['10.0 / 3 = 3.33L', '✓ = 3.333333'], ['10.0 / 3 = 3.33l', '✓ = 3.333333'], ['-10.0 / 3 = (-3.33)', '✓ = -3.333333'],
    ['-10.0 / 3 = -(3.33)', '✓ = -3.333333'], ['10.0 / 3 = 3.4L', '✗ = 3.333333'], ['(float)0.1 == 0.1 = 0', 'error: float'], ['0 = 0.1f == 0.1', 'error: float'], ['(-2) = 1 - 3', '✓ = -2'], ['((7)) = 3 + 4', '✓ = 7'], ['-(2) = 1 - 3', '✓ = -2'],
    // two plain numbers: the one with fewer decimals sets how close is right, whichever side it is on
    ['3.33 = 3.333', '✓ = 3.33'], ['3.333 = 3.33', '✓ = 3.333'], ['3.33 = 3.34', '✗ = 3.33'], ['3.34 = 3.33', '✗ = 3.34'], ['3.3 = 3.333', '✓ = 3.3'],
    ['3.333 = 3.3', '✓ = 3.333'], ['3 = 3.0', '✓ = 3'], ['3.0 = 3', '✓ = 3.0'], ['3.5 = 3', '✗ = 3.5'], ['3 = 3.5', '✗ = 3'], ['(3.33) = 3.333L', '✓ = 3.33'], ['(3.33) = 3.333f', 'error: float'],
    // ÷ from the hints: C's /, with a note when a remainder was dropped
    ['99 ÷ 5 = 19.8', '✗ = 19 [whole-division]'], ['99 ÷ 5', '= 19 [whole-division]'], ['10 × (10 + 1) ÷ 2 = 55', '✓ = 55'], ['7 / 2', '= 3'],
    ['99 / 5 = 19.8', '✗ = 19'], ['99.0 ÷ 5 = 19.8', '✓ = 19.8'], ['19 = 99 ÷ 5', '✓ = 19 [whole-division]'],
    // the hints' chains: label = calculation = answer checks the calculation
    ['sum = 2 × 55 = 110', '✓ = 110'], ['ผลรวม = 2 + 4 = 7', '✗ = 6'], ['= 2 + 4 = 6', '✓ = 6'], ['sum = 10.0 / 3 = 3.33', '✓ = 3.333333'],
    ['sum = 99 ÷ 5 = 19.8', '✗ = 19 [whole-division]'], ['sum = 2 x 55 = 110', 'error: times-sign'], ['sum = 1 / 0 = 5', 'error: divide-by-zero'],
    ['sum = 2 + 4 = (6)', '✓ = 6'], ['sum = 2 + 4 =', 'note'], ['x = 3 = 3', 'note'], ['sum = 2 + 4 = 1 + 5', 'note'], ['3 = 2 + 1 = 3', 'note'],
    ['sum = y = 3', 'note'], ['sum = 2 + 4 = six', 'note'], ['a = b = c = 3', 'note'], ['sum = 2 + 4 = 6 = 6', 'note'],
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
