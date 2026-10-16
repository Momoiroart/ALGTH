import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { codeKeyRows, codeLessonProblems, cpython, type CodeKeys, type Runner } from '../scripts/pycode-build.ts';
import { answerHash } from '../scripts/py-steps-build.ts';
import { pyCodeDemo } from './pycode/demo.ts';

// POSN Python B3: a code step's cases live on the server (lesson_step_keys); the bundle holds the visible cases'
// inputs only, never a hidden input or any expected output. The shipped code steps are checked in pysteps.test.ts.

describe('the coding-lesson build checks (demo lesson, a JS stand-in for CPython)', () => {
  // The stand-in: the right program adds the two numbers; the starter joins the texts.
  const fake: Runner = (code, input) => ({ out: code.includes('int(input') ? `${Number(input[0]) + Number(input[1])}\n` : `${input[0]}${input[1]}\n`, error: null });
  const lesson = { ...pyCodeDemo, visibleCases: [{ id: 'case-1', input: ['2', '3'], expected: ['5'] }] };
  const right = 'a = int(input())\nb = int(input())\nprint(a + b)';
  const keys: CodeKeys = { reference: right, how: right, cases: [
    { id: 'case-1', input: ['2', '3'], visible: true, points: 2 }, { id: 'case-2', input: ['10', '25'], points: 3 }, { id: 'case-3', input: ['7', '8'], points: 3 }] };
  const outputs = Object.fromEntries(keys.cases.map(each => [each.id, fake(right, each.input)]));
  const bundled = readFileSync(new URL('./pycode/demo.ts', import.meta.url), 'utf8').replace("id: 'v1'", "id: 'case-1'");

  it('a good lesson has no problems', () => {
    expect(codeLessonProblems(lesson, keys, outputs, fake, bundled)).toEqual([]);
  });
  it('a starter that already passes every case is refused, in fix and in write mode', () => {
    for (const mode of ['fix', 'write'] as const) {
      const task: typeof lesson = { ...lesson, mode, starter: right };
      expect(codeLessonProblems(task, keys, outputs, fake, bundled)).toContain('the starter must fail at least one case');
    }
  });
  it('a reference over 500 ms of CPython time on a case is refused; the real harness reports its time', () => {
    expect(codeLessonProblems(lesson, keys, { ...outputs, 'case-2': { ...outputs['case-2']!, ms: 501 } }, fake, bundled)).toContain('case-2: the reference takes 501 ms in CPython (over 500 ms)');
    expect(codeLessonProblems(lesson, keys, { ...outputs, 'case-2': { ...outputs['case-2']!, ms: 500 } }, fake, bundled)).toEqual([]);
    const run = cpython('print(int(input()) + 1)', ['4']);
    expect(run).toMatchObject({ out: '5\n', error: null });
    expect(run.ms).toBeGreaterThanOrEqual(0);
  });
  it('a model program ("Show me how") over 500 ms of CPython time on a case is refused', () => {
    const slow: Runner = (code, input) => ({ ...fake(code, input), ms: 501 });
    expect(codeLessonProblems(lesson, keys, outputs, slow, bundled)).toContain('case-1: the model program takes 501 ms in CPython (over 500 ms)');
  });
  it('the bundle\'s visible cases must be the keys\' visible cases', () => {
    expect(codeLessonProblems({ ...lesson, visibleCases: [{ id: 'case-1', input: ['2', '4'] }] }, keys, outputs, fake, bundled)).toContain('the bundle\'s visible cases must be exactly the keys\' visible cases (ids and inputs, in order)');
  });
  it('a hidden input or an expected output in the bundle is refused', () => {
    expect(codeLessonProblems(lesson, keys, outputs, fake, `${bundled}\nconst x = ['10', '25'];`)).toContain('case-2: its hidden input is in the bundle');
    const multi = { ...outputs, 'case-3': { out: '15\nfifteen\n', error: null } };
    expect(codeLessonProblems(lesson, keys, multi, fake, `${bundled}\n// 15\\nfifteen`)).toContain('case-3: its expected output is in the bundle');
  });
  it('D2: a visible case ships its expected lines, equal to the reference output; a hidden one never does', () => {
    expect(codeLessonProblems({ ...lesson, visibleCases: [{ id: 'case-1', input: ['2', '3'] }] }, keys, outputs, fake, bundled)).toContain('case-1: a visible case needs its expected lines');
    expect(codeLessonProblems({ ...lesson, visibleCases: [{ id: 'case-1', input: ['2', '3'], expected: ['6'] }] }, keys, outputs, fake, bundled)).toContain('case-1: expected must be the reference\'s output lines ["5"]');
    const visibleTwice = { ...keys, cases: keys.cases.map(each => (each.id === 'case-2' ? { ...each, visible: true } : each)) };
    expect(codeLessonProblems({ ...lesson, visibleCases: [lesson.visibleCases[0]!, { id: 'case-2', input: ['10', '25'] }] }, visibleTwice, outputs, fake, bundled)).toContain('case-2: a visible case needs its expected lines');
    // A visible case's own lines may be in the bundle; the same check still refuses a hidden case's.
    const multi = { ...outputs, 'case-1': { out: '5\nfive\n', error: null }, 'case-3': { out: '15\nfifteen\n', error: null } };
    const shown = { ...lesson, visibleCases: [{ id: 'case-1', input: ['2', '3'], expected: ['5', 'five'] }] };
    const problems = codeLessonProblems(shown, keys, multi, fake, `${bundled}\n// 5\\nfive 5 five\n// 15\\nfifteen`);
    expect(problems).not.toContain('case-1: its expected output is in the bundle');
    expect(problems).toContain('case-3: its expected output is in the bundle');
  });
  it('D2: the skeleton (hint 2) has a ___ blank, is not the model program or the reference, and passes no case', () => {
    const plan = 'a = ___(input())\nb = ___(input())\nprint(a + b)';
    expect(codeLessonProblems({ ...lesson, skeleton: plan }, keys, outputs, fake, bundled)).toEqual([]);
    expect(codeLessonProblems({ ...lesson, skeleton: 'a = input()\nprint(a)' }, keys, outputs, fake, bundled)).toContain('the skeleton needs at least one ___ blank');
    expect(codeLessonProblems({ ...lesson, skeleton: `${right}\n` }, keys, outputs, fake, bundled)).toContain('the skeleton must not be the model program or the reference');
    // The stand-in adds whenever int(input appears, so this plan passes every case.
    expect(codeLessonProblems({ ...lesson, skeleton: 'a = int(input())\nb = ___' }, keys, outputs, fake, bundled)).toContain('case-2: the skeleton passes this case');
  });
  it('a partial "Show me how" (showHow partial) may print something else, but must not be the whole program', () => {
    const partial = { ...lesson, showHow: 'partial' as const };
    // The stand-in runs a program without int(input as joining the texts, so this plan fails every case.
    const plan = '# Plan: turn each input into a number with int()\nprint(a + b)';
    expect(codeLessonProblems(partial, { ...keys, how: plan }, outputs, fake, bundled)).toEqual([]);
    expect(codeLessonProblems(partial, keys, outputs, fake, bundled)).toContain('a partial "Show me how" passes every case: show a plan and key lines only');
    // ...but it may not run forever.
    const hangs: Runner = (code, input) => (code === plan ? { out: '', error: 'timeout' } : fake(code, input));
    expect(codeLessonProblems(partial, { ...keys, how: plan }, outputs, hangs, bundled)).toContain('case-1: the model program times out in CPython');
    expect(codeLessonProblems(lesson, { ...keys, how: plan }, outputs, fake, bundled)).toContain('case-1: the model program prints something else');
  });
  it('a reference that errors, a different model program and bad ids are refused', () => {
    expect(codeLessonProblems(lesson, keys, { ...outputs, 'case-2': { out: '', error: 'ValueError: x' } }, fake, bundled)).toContain('case-2: the reference stops with ValueError: x');
    expect(codeLessonProblems(lesson, { ...keys, how: 'print(1)' }, outputs, fake, bundled)).toContain('case-1: the model program prints something else');
    expect(codeLessonProblems(lesson, { ...keys, cases: [...keys.cases, { id: 'hidden', input: ['1', '1'], points: 1 }] }, { ...outputs, hidden: { out: '2\n', error: null } }, fake, bundled)).toContain('hidden: case ids are case-<n>');
  });
  it('seed rows: case gates carry input and visible; right lines only for a visible case; how is a non-gate with the model program', () => {
    const { ids, rows: list } = codeKeyRows('00000000-0000-4000-8000-0000000000aa', 'code', keys, outputs);
    const rows = list.join('\n');
    expect(ids).toEqual(['code:case-1', 'code:case-2', 'code:case-3', 'code:how']);
    expect(rows).toContain(`'code:case-1','${answerHash('5')}',2,true,'{}'::jsonb,'{}'::text[],array['5'],E'2\\n3',true)`);
    expect(rows).toContain(`'code:case-2','${answerHash('35')}',3,true,'{}'::jsonb,'{}'::text[],'{}'::text[],E'10\\n25',false)`);
    expect(rows).toContain(`'code:how','${answerHash(right)}',8,false,'{}'::jsonb,'{}'::text[],array['a = int(input())','b = int(input())','print(a + b)'],null,false)`);
    expect(rows).not.toContain("'35'");
  });
});

describe('a code step in the step player (CP-B; B4 P2: the Meadow covered the feedback at 1440)', () => {
  it('CodeTask sits inside .py-task, so no part of it flows under the sticky scene from 1024 up; the old pc-player rules are gone', () => {
    const player = readFileSync(new URL('./PyStepsPlayer.tsx', import.meta.url), 'utf8');
    const task = player.indexOf('<div className="py-task">');
    expect(task).toBeGreaterThan(0);
    expect(player.indexOf('<CodeTask ', task)).toBeGreaterThan(task);
    expect(readFileSync(new URL('./pycode/pycode.css', import.meta.url), 'utf8')).not.toContain('.pc-player');
  });
});
