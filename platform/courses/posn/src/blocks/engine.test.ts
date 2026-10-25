import { describe, expect, it } from 'vitest';
import { programLines, runProgram } from './engine.tsx';
import { chain, num, print, program, text } from './samples.ts';

const save = (value: unknown) => JSON.stringify(value);
const block = (type: string, inputs: Record<string, unknown> = {}, fields?: Record<string, unknown>) => ({ type, inputs, ...(fields ? { fields } : {}) });

describe('runProgram: the block workspace runner', () => {
  it('runs a Blockly program: its output, a replay a block at a time, the end last', () => {
    const run = runProgram(save(program([], print(text('hi')), print(num(2)))), '', 'blockly', true);
    expect(run).toMatchObject({ kind: 'ok', out: 'hi\n2\n', error: null, timedOut: false });
    expect(run.steps!.map(step => step.line)).toEqual([1, 2, 0]);
    expect(run.steps!.at(-1)!.out).toBe('hi\n2\n');
  });
  it('gives no replay to Check (untraced) and reads the case input one answer per line', () => {
    const ask = block('text_print', { TEXT: { block: block('text_prompt_ext', { TEXT: text('?') }) } });
    const run = runProgram(save(program([], ask, ask)), 'a\nb', 'blockly');
    expect(run).toMatchObject({ kind: 'ok', out: 'a\nb\n' });
    expect(run.steps).toBeUndefined();
  });
  it('stops on the block that failed', () => {
    const ask = block('text_print', { TEXT: { block: block('text_prompt_ext', { TEXT: text('?') }) } });
    const run = runProgram(save(program([], print(text('first')), ask)), '', 'blockly', true);
    expect(run).toMatchObject({ kind: 'error', out: 'first\n', error: 'No input left for a prompt.', line: 2 });
  });
  it('calls a loop past the limit a timeout, as Python', () => {
    const forever = block('controls_whileUntil', { BOOL: { block: block('logic_boolean', {}, { BOOL: 'TRUE' }) } }, { MODE: 'WHILE' });
    expect(runProgram(save(program([], forever)), '', 'blockly')).toMatchObject({ kind: 'timeout', timedOut: true, error: null });
  });
  it('says so when the text is not a program', () => {
    expect(runProgram('not blocks', '', 'blockly')).toMatchObject({ kind: 'error', error: 'The blocks could not be read.' });
    expect(programLines('not blocks')).toBe('');
  });
  it('ends a Scratch-look output with where the sprite stopped, with a stage frame for each replay step', () => {
    const moves = program([], block('sprite_move', { STEPS: num(10) }), block('sprite_say', { MESSAGE: text('hi') }));
    const run = runProgram(save(moves), '', 'scratch', true);
    expect(run.out).toBe('hi\nx: 10, y: 0, direction: 90\n');
    expect(run.steps!.at(-1)!.out).toBe(run.out);
    expect(run.frames!.map(frame => frame.sprite.x)).toEqual([0, 10, 10]);
    expect(run.frames).toHaveLength(run.steps!.length);
    expect(runProgram(save(moves), '', 'scratch').out).toBe(run.out);
  });
  it('gives the replay log the program as text lines', () => {
    expect(programLines(save(program([], chain(print(text('hi')), print(num(2))))))).toBe('print "hi"\nprint 2');
  });
});
