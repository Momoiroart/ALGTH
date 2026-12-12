import { expect, it } from 'vitest';
import { get, num, print, program, set, spriteSamples } from '../blocks/samples.ts';
import { executePractice, inspectRun } from './practiceRun.ts';

it('steps an invented Blockly program before showing the print', async () => {
  const code = JSON.stringify(program(['x'], set('x', num(8)), print(get('x'))));
  const start = await executePractice('blockly', code, '', true);
  expect(inspectRun(start)).toMatchObject({ count: 2, end: false, output: '' });
  const end = inspectRun({ ...start, position: 2 });
  expect(end.end).toBe(true);
  expect(end.output.trim()).toBe('8');
  expect(end.rows[0].code).not.toBe('');
});

it('replays the Scratch sprite independently of all exam inputs', async () => {
  const sample = spriteSamples[0];
  const replay = await executePractice('scratch', JSON.stringify(sample.program), '', false);
  const end = inspectRun(replay);
  expect(end.count).toBeGreaterThan(1);
  expect(end.frame?.sprite.saying).toBe(sample.end.saying);
  expect(inspectRun({ ...replay, position: 1 }).end).toBe(false);
});

it('does not assume line 0 is present when the runtime stops on an error', () => {
  const end = inspectRun({ position:1, lines:['bad()'], result: {
    kind:'error', error:'failure', out:'', timedOut:false, truncated:false, line:1,
    steps:[{line:1, vars:{}, out:''}],
  } });
  expect(end).toMatchObject({ count:1, end:true, rows:[{number:1, code:'bad()'}] });
});
