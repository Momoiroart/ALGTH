import { describe, expect, it } from 'vitest';
import { programLines, runProgram } from './program.ts';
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
describe('the Scratch look palette and words (Stage FIX, Relief 27 Oct 20:41)', async () => {
  const { CATEGORY_TH, stageSays, toolboxFor, toolboxes } = await import('./engine.tsx');
  it('names the category column in the lesson language; the Blockly look keeps its English palette', () => {
    const names = (locale: 'en' | 'th') => toolboxFor('scratch', locale).contents.map(each => (each as { name: string; kind: string }));
    expect(names('en').map(each => each.name)).toEqual(['Motion', 'Looks', 'Pen', 'Control', 'Operators', 'Variables']);
    expect(names('th').map(each => each.name)).toEqual(['การเคลื่อนที่', 'รูปลักษณ์', 'ปากกา', 'ควบคุม', 'ตัวดำเนินการ', 'ตัวแปร']);
    expect(names('th').every(each => each.kind === 'scratch_category')).toBe(true);
    expect(Object.keys(CATEGORY_TH)).toHaveLength(6);
    expect(toolboxFor('blockly', 'th')).toBe(toolboxes.blockly);
  });
  it('says the ribbon in plain words, with no English in the Thai', async () => {
    const { fill } = await import('../trace-core.ts');
    // {b} is the Check button's words on the screen, filled by CodeTask (Relief 14 Nov P1 #1).
    const say = (verdict: 'run' | 'pass' | 'notyet', locale: 'en' | 'th', miss?: Parameters<typeof stageSays>[4]) =>
      fill(stageSays(verdict, 'posn-hkico-x', 'step', locale, miss), { b: locale === 'th' ? 'ตรวจโค้ด' : 'Check my code' });
    for (const verdict of ['run', 'pass', 'notyet'] as const) {
      for (const miss of [undefined, { got: 'x: 0, y: 0, direction: 90\n', want: ['x: 10, y: 0, direction: 90\n'] }]) {
        expect(say(verdict, 'th', miss)).not.toMatch(/[A-Za-z]/);
        expect(say(verdict, 'en', miss)).not.toMatch(/printed|output/i);
      }
    }
    expect(say('run', 'en')).toBe("Your screen matches the example. Press 'Check my code' to try the hidden tests.");
    expect(say('run', 'th')).toContain("กด 'ตรวจโค้ด'");
  });
});
