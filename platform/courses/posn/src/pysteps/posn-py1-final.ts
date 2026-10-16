// PY1 final (CP-C scaffold): module 1's closing lesson. TODO(content agent): replace every step, hint, recap and the trap
// with the real lesson; keep the challenge a code step (its reference, model program and cases go in
// pysteps-keys/posn-py1-final.json under code.challenge), then run scripts/py-run-steps.py and scripts/py-steps-build.ts.
import type { PyStepsLesson } from './types.ts';

const todo = { en: 'TODO: the content agent writes this.', th: 'TODO: ผู้เขียนเนื้อหาจะเขียนส่วนนี้' };

export const posnPy1Final: PyStepsLesson = {
  format: 'py-steps', id: 'posn-py1-final', module: 'posn-py-values', order: 6, time: 20, language: 'python',
  title: { en: 'Module 1 final challenge', th: 'โจทย์ท้าทายท้ายบทที่ 1' },
  story: todo,
  steps: [
    { id: 'predict', phase: 'predict', points: 0, prompt: todo, ask: { kind: 'choice', mode: 'output', options: [
      { id: 'a', text: { en: 'A', th: 'A' }, note: todo },
      { id: 'b', text: { en: 'B', th: 'B' }, note: todo },
    ] } },
    { id: 'learn', phase: 'learn', points: 2, prompt: todo, ask: { kind: 'choice', mode: 'true', many: true, count: 1, options: [
      { id: 'a', text: { en: 'A', th: 'A' }, note: todo },
      { id: 'b', text: { en: 'B', th: 'B' }, note: todo },
    ] } },
    { id: 'challenge', phase: 'challenge', points: 5, prompt: todo,
      ask: { kind: 'code', mode: 'write', starter: '# TODO\n', visibleCases: [{ id: 'case-1', input: ['3'] }] } },
  ],
  hints: [todo, todo],
  recap: todo,
  notePrompt: todo,
  trap: { line: 1, code: '# TODO', habit: null, trap: todo, rule: todo },
};
