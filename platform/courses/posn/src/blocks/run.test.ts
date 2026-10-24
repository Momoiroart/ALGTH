import { describe, expect, it } from 'vitest';
import { blockCode, blockText, runBlocks, traceBlocks } from './run.ts';
import { chain, get, num, print, program, samples, set, text } from './samples.ts';


describe('runBlocks', () => {
  it('runs a counting loop and records every print', () => {
    const run = runBlocks(program(['x'], set('x', num(0)), {
      type: 'controls_repeat_ext', inputs: { TIMES: num(3), DO: { block: chain({ type: 'math_change', fields: { VAR: { id: 'x' } }, inputs: { DELTA: num(2) } }, print(get('x'))) } },
    }));
    expect(run).toMatchObject({ output: ['2', '4', '6'] });
    expect(run.error).toBeUndefined();
    expect(run.code).toContain('window.alert(x);');
    expect(run.code).not.toContain('loopLeft');
  });

  it('answers prompts from the case input, in order', () => {
    const ask = (id: string) => set(id, { block: { type: 'text_prompt_ext', fields: { TYPE: 'NUMBER' }, inputs: { TEXT: text('n?') } } });
    const sum = { block: { type: 'math_arithmetic', fields: { OP: 'ADD' }, inputs: { A: get('a'), B: get('b') } } };
    expect(runBlocks(program(['a', 'b'], ask('a'), ask('b'), print(sum)), ['4', '5']).output).toEqual(['9']);
    expect(runBlocks(program(['a', 'b'], ask('a'), ask('b'), print(sum)), ['4']).error).toBe('No input left for a prompt.');
  });

  it('stops a loop that never ends and keeps what it printed', () => {
    const run = runBlocks(program([], { type: 'controls_whileUntil', fields: { MODE: 'WHILE' }, inputs: { BOOL: { block: { type: 'logic_boolean', fields: { BOOL: 'TRUE' } } }, DO: { block: print(text('hi')) } } }));
    expect(run.error).toMatch(/more than 10000 times/);
    expect(run.output).toHaveLength(10_000);
  });

  it('prints lists and text the way the browser alert shows them', () => {
    const list = { block: { type: 'lists_create_with', extraState: { itemCount: 3 }, inputs: { ADD0: num(1), ADD1: num(2), ADD2: num(3) } } };
    const joined = { block: { type: 'text_join', extraState: { itemCount: 2 }, inputs: { ADD0: text('ab'), ADD1: num(7) } } };
    expect(runBlocks(program([], print(list), print(joined))).output).toEqual(['1,2,3', 'ab7']);
  });
});

it.each(samples)('sample $id prints what the preview says', ({ program: sample, output }) => {
  expect(runBlocks(sample)).toEqual(expect.objectContaining({ output }));
  expect(runBlocks(sample).error).toBeUndefined();
});

describe('blockText', () => {
  it('writes nested blocks as indented lines', () => {
    const ifElse = {
      type: 'controls_if', extraState: { hasElse: true },
      inputs: {
        IF0: { block: { type: 'logic_compare', fields: { OP: 'GT' }, inputs: { A: get('x'), B: num(3) } } },
        DO0: { block: print(text('big')) }, ELSE: { block: print(text('small')) },
      },
    };
    const lines = blockText(program(['x'], set('x', num(5)), ifElse));
    expect(lines).toEqual(['set x to 5', 'if x > 3 do', '  print "big"', 'else', '  print "small"']);
    expect(blockCode(program(['x'], set('x', num(5)), ifElse))).toContain('if (x > 3)');
  });
});

describe('traceBlocks', () => {
  it('records the state before each block on its blockText line, then the end', () => {
    const ifElse = {
      type: 'controls_if', extraState: { hasElse: true },
      inputs: { IF0: { block: { type: 'logic_compare', fields: { OP: 'GT' }, inputs: { A: get('x'), B: num(3) } } }, DO0: { block: print(text('big')) }, ELSE: { block: print(text('small')) } },
    };
    const sample = program(['x', 'w'], set('x', num(5)), set('w', text('hi')), ifElse);
    expect(blockText(sample)).toEqual(['set x to 5', 'set w to "hi"', 'if x > 3 do', '  print "big"', 'else', '  print "small"']);
    expect(traceBlocks(sample)).toEqual([
      { line: 1, vars: {}, out: '' },
      { line: 2, vars: { x: '5' }, out: '' },
      { line: 3, vars: { x: '5', w: '"hi"' }, out: '' },
      { line: 4, vars: { x: '5', w: '"hi"' }, out: '' },
      { line: 0, vars: { x: '5', w: '"hi"' }, out: 'big\n' },
    ]);
    expect(runBlocks(sample).code).not.toContain('window.step');
  });
});
