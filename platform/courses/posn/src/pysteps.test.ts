import { readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { answerHash, normalize, rightAnswer, stepLessonProblems, type Keys, type Recording } from '../scripts/py-steps-build.ts';
import { pyStepLessons } from './pysteps/lessons.ts';

// fastx phase 1 (the Owner 16 Oct; Relief 07:26 conditions 3 and 4): every option and output is recorded with real
// CPython, the server checks every step, and the app bundle never holds a right answer.
const read = (path: string) => JSON.parse(readFileSync(new URL(path, import.meta.url), 'utf8'));

describe('Python step lessons', () => {
  for (const lesson of pyStepLessons) describe(lesson.id, () => {
    const programs = read(`./pysteps/${lesson.id}.programs.json`);
    const outputs = read(`../pysteps-keys/${lesson.id}.outputs.json`) as Record<string, Recording> & { python: string };
    const keys = read(`../pysteps-keys/${lesson.id}.json`) as Keys;
    it('is recorded with CPython 3 and passes every build check', () => {
      expect(outputs.python).toMatch(/^3\.\d+\.\d+$/);
      expect(stepLessonProblems(lesson, programs, outputs, keys)).toEqual([]);
    });
    it('has the fixed steps: a predict first, a guided step, and the challenge last as the only gate', () => {
      expect(lesson.steps[0]!.phase).toBe('predict');
      expect(lesson.steps.some(step => step.phase === 'learn')).toBe(true);
      expect(lesson.steps.at(-1)!.phase).toBe('challenge');
      expect(keys.gate).toBe(lesson.steps.at(-1)!.id);
    });
    it('never ships a graded answer in the bundle: no right output in the lesson, its programs or its runner traces', () => {
      const bundled = [readFileSync(new URL(`./pysteps/${lesson.id}.ts`, import.meta.url), 'utf8'), readFileSync(new URL(`./pysteps/${lesson.id}.runner.json`, import.meta.url), 'utf8')].join('\n');
      for (const step of lesson.steps) {
        if (step.ask.kind !== 'console' || step.id === keys.gate) continue;
        // Practice console answers (multi-line output) never appear in the bundle; the challenge's appears only in hint 2.
        expect(bundled, step.id).not.toContain(normalize(rightAnswer(keys, step.id, outputs)).replace(/\n/g, '\\n'));
      }
      expect(readdirSync(new URL('./pysteps/', import.meta.url)).some(name => name.endsWith('.outputs.json'))).toBe(false);
    });
  });
  it('the hash rule is the server\'s: CRLF becomes LF and trailing newlines go, spaces stay', () => {
    expect(normalize('a b\r\nc\n\n')).toBe('a b\nc');
    expect(answerHash('57\n')).toBe(answerHash('57'));
    expect(answerHash('5 7')).not.toBe(answerHash('57'));
  });
  it('no app source imports the keys or the recorded outputs', () => {
    const files = (dir: URL): string[] => readdirSync(dir, { withFileTypes: true }).flatMap(entry =>
      entry.isDirectory() ? files(new URL(`${entry.name}/`, dir)) : /\.(ts|tsx)$/.test(entry.name) && !/\.test\.tsx?$/.test(entry.name) ? [readFileSync(new URL(entry.name, dir), 'utf8')] : []);
    for (const text of files(new URL('./', import.meta.url))) expect(text).not.toMatch(/(?:from|import\()\s*['"][^'"]*(?:pysteps-keys|\.outputs\.json)/);
  });
});
