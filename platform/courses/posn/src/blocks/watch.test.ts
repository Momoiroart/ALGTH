import { describe, expect, it } from 'vitest';
import { programLines, runProgram } from './program.ts';
import { get, num, print, program, set, text } from './samples.ts';
import { gateAt, notYetBlock } from './watch.ts';
import type { PyRunnerStep } from '../pysteps/types.ts';

// Synthetic block lines as programLines writes them; a step's line is the block about to run (0: the Run ended).
const code = 'score = 1\nif score > 2 do\n  say "win"\nsay "end"';
const shut: PyRunnerStep[] = [
  { line: 1, vars: {}, out: '' },
  { line: 2, vars: { score: '1' }, out: '' },
  { line: 4, vars: { score: '1' }, out: '' },
  { line: 0, vars: { score: '1' }, out: 'end\n' },
];
const open: PyRunnerStep[] = [
  { line: 1, vars: {}, out: '' },
  { line: 2, vars: { score: '5' }, out: '' },
  { line: 3, vars: { score: '5' }, out: '' },
  { line: 4, vars: { score: '5' }, out: 'win\n' },
  { line: 0, vars: { score: '5' }, out: 'win\nend\n' },
];

describe('gateAt', () => {
  it('waits before the if runs, then opens or stays shut', () => {
    expect(gateAt(code, open, 1)).toEqual({ cond: 'score > 2' });
    expect(gateAt(code, open, 2)).toEqual({ cond: 'score > 2', open: true });
    expect(gateAt(code, shut, 2)).toEqual({ cond: 'score > 2', open: false });
    expect(gateAt(code, shut, 3)).toEqual({ cond: 'score > 2', open: false });
  });
  it('has no gate without an if', () => {
    expect(gateAt('say "hi"', [{ line: 1, vars: {}, out: '' }, { line: 0, vars: {}, out: 'hi\n' }], 1)).toBeNull();
  });
  it('an if with nothing inside is no gate: it cannot show true or false (Relief M4 minor 2)', () => {
    const empty = 'score = 5\nif score > 2 do\nsay "end"';
    const steps: PyRunnerStep[] = [{ line: 1, vars: {}, out: '' }, { line: 2, vars: { score: '5' }, out: '' }, { line: 3, vars: { score: '5' }, out: '' }, { line: 0, vars: { score: '5' }, out: 'end\n' }];
    expect(gateAt(empty, steps, 3)).toBeNull();
    expect(gateAt(empty, [], 0)).toBeNull();
    expect(notYetBlock(empty, steps, 1, 'en')).toEqual({ line: 3, sentence: 'say "end" showed end' });
  });
});

describe('notYetBlock', () => {
  it('names the false if that skipped the missing line, with the box it reads', () => {
    expect(notYetBlock(code, shut, 1, 'en')).toEqual({ line: 2, sentence: 'if score > 2 was false: score is 1' });
    expect(notYetBlock(code, shut, 1, 'th')).toEqual({ line: 2, sentence: 'if score > 2 เป็นเท็จ: score คือ 1' });
  });
  it('names the block that showed a wrong line when no if skipped anything', () => {
    expect(notYetBlock(code, open, 2, 'en')).toEqual({ line: 4, sentence: 'say "end" showed end' });
    expect(notYetBlock(code, open, 2, 'th')).toEqual({ line: 4, sentence: 'say "end" แสดง end' });
  });
  it('names a box whose name has a space (Relief M4 minor 3)', () => {
    const spaced = 'my score = 1\nif my score > 2 do\n  say "win"\nsay "end"';
    const steps = shut.map((step): PyRunnerStep => ({ ...step, vars: 'score' in step.vars ? { 'my score': step.vars.score! } : {} }));
    expect(notYetBlock(spaced, steps, 1, 'en')).toEqual({ line: 2, sentence: 'if my score > 2 was false: my score is 1' });
  });
  it('names a real Blockly box whose name has a space as the blocks show it, not as its code (my_score) (Relief M5 minor 4)', () => {
    const blocks = JSON.stringify(program(['my score'], set('my score', num(1)),
      { type: 'controls_if', inputs: { IF0: { block: { type: 'logic_compare', fields: { OP: 'GT' }, inputs: { A: get('my score'), B: num(2) } } }, DO0: { block: print(text('win')) } } },
      print(text('end'))));
    const run = runProgram(blocks, '', 'blockly', true);
    expect(run.steps![1]!.vars).toEqual({ 'my score': '1' });
    expect(notYetBlock(programLines(blocks), run.steps!, 1, 'en')).toEqual({ line: 2, sentence: 'if my score > 2 was false: my score is 1' });
  });
  it('names nothing when no block can be blamed', () => {
    expect(notYetBlock('x = 1', [{ line: 1, vars: {}, out: '' }, { line: 0, vars: { x: '1' }, out: '' }], 1, 'en')).toBeNull();
  });
});
