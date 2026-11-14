import { describe, expect, it } from 'vitest';
import { pyCopy } from '../pysteps/copy.ts';
import type { PyRunnerStep } from '../pysteps/types.ts';
import { lineGuess } from './guessFirst.ts';

// P9 (Owner 13 Nov GO): "guess first" takes every choice from the recorded trace, never a made-up value.
const step = (line: number, vars: Record<string, string>, extra: Partial<PyRunnerStep> = {}): PyRunnerStep => ({ line, vars, out: '', ...extra });
const loop: PyRunnerStep[] = [
  step(1, {}),
  step(2, { total: '0' }),
  step(3, { total: '0', i: '1' }),
  step(2, { total: '1', i: '1' }),
  step(3, { total: '1', i: '2' }),
  step(4, { total: '3', i: '2' }),
];

describe('lineGuess', () => {
  it('asks about the box the shown line changes, with the right value among 2 or 3 choices from the trace', () => {
    const guess = lineGuess(loop, 2)!;
    expect(guess).toMatchObject({ line: 3, name: 'total', right: '1' });
    expect(guess.options).toContain('1');
    expect(guess.options.length).toBeGreaterThanOrEqual(2); expect(guess.options.length).toBeLessThanOrEqual(3);
    expect(new Set(guess.options).size).toBe(guess.options.length);
    const traced = new Set(loop.flatMap(item => Object.values(item.vars)).flatMap(value => [value, `'${value}'`]));
    for (const option of guess.options) expect(traced, option).toContain(option);
  });
  it('puts the box\'s value now among the choices, so "nothing changes" is a real pick', () => {
    expect(lineGuess(loop, 2)!.options).toContain('0');
  });
  it('sets the text-or-number trap: \'5\' beside 5', () => {
    const guess = lineGuess([step(1, {}), step(2, { age: "'5'" })], 0)!;
    expect(guess.right).toBe("'5'");
    expect(guess.options).toEqual(expect.arrayContaining(["'5'", '5']));
  });
  it('keeps the same order on every visit', () => {
    expect(lineGuess(loop, 4)!.options).toEqual(lineGuess(loop, 4)!.options);
  });
  it('asks nothing at the last step, on a line that changes no box, or across a call', () => {
    expect(lineGuess(loop, loop.length - 1)).toBeUndefined();
    expect(lineGuess([step(1, { a: '1' }), step(2, { a: '1' })], 0)).toBeUndefined();
    expect(lineGuess([step(1, { a: '1' }), step(5, { a: '2' }, { frame: 1, depth: 1 })], 0)).toBeUndefined();
  });
  it('skips values a child cannot guess: functions, objects and very long ones', () => {
    expect(lineGuess([step(1, {}), step(2, { f: '<function f at 0x7f00aa>' })], 0)).toBeUndefined();
    expect(lineGuess([step(1, {}), step(2, { s: `'${'a'.repeat(40)}'` })], 0)).toBeUndefined();
  });
});

describe('guess-first copy', () => {
  it('has every line in English and Thai, with the line and box filled in', () => {
    for (const key of ['guessFirst', 'guessOn', 'guessOff', 'guessPractice', 'guessAsk', 'guessRight', 'guessWrong'] as const) {
      expect(pyCopy.en[key].length, key).toBeGreaterThan(1); expect(pyCopy.th[key].length, key).toBeGreaterThan(1);
    }
    for (const locale of ['en', 'th'] as const) {
      expect(pyCopy[locale].guessAsk).toContain('{n}'); expect(pyCopy[locale].guessAsk).toContain('{name}');
      expect(pyCopy[locale].guessWrong).toContain('{name}');
    }
  });
});
