import { readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { codeKeyRows, codeLessonProblems, cpython, type CaseRun, type CodeKeys, type Runner } from '../scripts/pycode-build.ts';
import { answerHash } from '../scripts/py-steps-build.ts';
import { pyCodeDemo } from './pycode/demo.ts';
import { pyCodeLessons } from './pycode/index.ts';

// POSN Python B3: a coding lesson's cases live on the server (lesson_step_keys); the bundle holds the visible cases'
// inputs only, never a hidden input or any expected output.
const read = (path: string) => JSON.parse(readFileSync(new URL(path, import.meta.url), 'utf8'));

describe('Python coding lessons (shipped)', () => {
  for (const lesson of pyCodeLessons) it(`${lesson.id}: keys built with CPython, visible cases match, nothing hidden in the bundle`, () => {
    const keys = read(`../pycode-keys/${lesson.id}.json`) as CodeKeys;
    const outputs = read(`../pycode-keys/${lesson.id}.outputs.json`) as { python: string; cases: Record<string, CaseRun> };
    expect(outputs.python).toMatch(/^3\.\d+\.\d+$/);
    // The recorded runs stand in for CPython here: the starter and model program are re-run by the build itself.
    const recorded: Runner = (code, input) => (code === keys.reference || code === keys.how ? outputs.cases[keys.cases.find(each => each.input === input)!.id]! : { out: '', error: 'not run' });
    const bundled = readFileSync(new URL(`./pycode/lessons/${lesson.id}.ts`, import.meta.url), 'utf8');
    expect(codeLessonProblems(lesson, keys, outputs.cases, recorded, bundled)).toEqual([]);
  });
  it('no recorded outputs inside src, and no app source imports the keys', () => {
    const names = (dir: URL): string[] => readdirSync(dir, { withFileTypes: true }).flatMap(entry => entry.isDirectory() ? names(new URL(`${entry.name}/`, dir)) : [new URL(entry.name, dir).href]);
    expect(names(new URL('./', import.meta.url)).some(name => name.endsWith('.outputs.json'))).toBe(false);
    for (const dir of ['./', '../../../apps/web/src/']) for (const name of names(new URL(dir, import.meta.url))) {
      if (!/\.(ts|tsx)$/.test(name) || /\.test\.tsx?$/.test(name)) continue;
      expect(readFileSync(new URL(name), 'utf8'), name).not.toMatch(/(?:from|import\()\s*['"][^'"]*pycode-keys/);
    }
  });
});

describe('the coding-lesson build checks (demo lesson, a JS stand-in for CPython)', () => {
  // The stand-in: the right program adds the two numbers; the starter joins the texts.
  const fake: Runner = (code, input) => ({ out: code.includes('int(input') ? `${Number(input[0]) + Number(input[1])}\n` : `${input[0]}${input[1]}\n`, error: null });
  const lesson = { ...pyCodeDemo, visibleCases: [{ id: 'case-1', input: ['2', '3'] }] };
  const right = 'a = int(input())\nb = int(input())\nprint(a + b)';
  const keys: CodeKeys = { lessonUuid: '00000000-0000-4000-8000-0000000000aa', reference: right, how: right, cases: [
    { id: 'case-1', input: ['2', '3'], visible: true, points: 2 }, { id: 'case-2', input: ['10', '25'], points: 3 }, { id: 'case-3', input: ['7', '8'], points: 3 }] };
  const outputs = Object.fromEntries(keys.cases.map(each => [each.id, fake(right, each.input)]));
  const bundled = readFileSync(new URL('./pycode/demo.ts', import.meta.url), 'utf8').replace("id: 'v1'", "id: 'case-1'");

  it('a good lesson has no problems', () => {
    expect(codeLessonProblems(lesson, keys, outputs, fake, bundled)).toEqual([]);
  });
  it('a starter that already passes every case is refused, in fix and in write mode', () => {
    for (const mode of ['fix', 'write'] as const) expect(codeLessonProblems({ ...lesson, mode, starter: right }, keys, outputs, fake, bundled)).toContain('the starter must fail at least one case');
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
  it('a reference that errors, a different model program and bad ids are refused', () => {
    expect(codeLessonProblems(lesson, keys, { ...outputs, 'case-2': { out: '', error: 'ValueError: x' } }, fake, bundled)).toContain('case-2: the reference stops with ValueError: x');
    expect(codeLessonProblems(lesson, { ...keys, how: 'print(1)' }, outputs, fake, bundled)).toContain('case-1: the model program prints something else');
    expect(codeLessonProblems(lesson, { ...keys, cases: [...keys.cases, { id: 'hidden', input: ['1', '1'], points: 1 }] }, { ...outputs, hidden: { out: '2\n', error: null } }, fake, bundled)).toContain('hidden: case ids are case-<n>');
  });
  it('seed rows: case gates carry input and visible; right lines only for a visible case; how is a non-gate with the model program', () => {
    const rows = codeKeyRows(keys, outputs);
    expect(rows).toContain(`'case-1','${answerHash('5')}',2,true,'{}'::jsonb,'{}'::text[],array['5'],E'2\\n3',true)`);
    expect(rows).toContain(`'case-2','${answerHash('35')}',3,true,'{}'::jsonb,'{}'::text[],'{}'::text[],E'10\\n25',false)`);
    expect(rows).toContain(`'how','${answerHash(right)}',8,false,'{}'::jsonb,'{}'::text[],array['a = int(input())','b = int(input())','print(a + b)'],null,false)`);
    expect(rows).toContain("step not in ('case-1','case-2','case-3','how')");
    expect(rows).not.toContain("'35'");
  });
});
