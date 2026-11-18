// Synthetic ids and choices only: no key, no paper content.
import { describe, expect, it, vi } from 'vitest';

vi.mock('../../../lib/backend-client', () => ({ backendConfig: null, getSupabaseClient: vi.fn() }));

import { loadTestMarking, readTestAnswer, readTestState } from './restrictedTestMarking';

const scope = { lessonId: 'f1800000-0000-4000-8000-000000000006', classId: 'c1000000-0000-4000-8000-000000000002' };
const empty = { round: 1, finished: false, score: null, total: 3, best: null, answers: [] };

describe('test state shape', () => {
 it('reads the empty round, an open round and a finished one', () => {
  expect(readTestState(empty)).toEqual(empty);
  const open = { ...empty, answers: [{ step: 1, choice: 'b', correct: false }, { step: 3, choice: 'e', correct: true }] };
  expect(readTestState(open)).toEqual(open);
  const done = { ...open, finished: true, score: 1, best: 1 };
  expect(readTestState(done)).toEqual(done);
 });
 it('refuses anything else, including a right-choice field', () => {
  for (const bad of [
   null, [], { ...empty, right: 'a' }, { ...empty, round: 0 }, { ...empty, total: 101 }, { ...empty, finished: 'no' },
   { ...empty, score: 0 }, { ...empty, finished: true, score: null }, { ...empty, finished: true, score: 4 }, { ...empty, best: 4 },
   { ...empty, answers: [{ step: 4, choice: 'a', correct: true }] }, { ...empty, answers: [{ step: 1, choice: 'f', correct: true }] },
   { ...empty, answers: [{ step: 1, choice: 'a', correct: true }, { step: 1, choice: 'b', correct: false }] },
   { ...empty, answers: [{ step: 1, choice: 'a', correct: true, right: 'a' }] }, { ...empty, answers: {} },
  ]) expect(() => readTestState(bad), JSON.stringify(bad)).toThrow('restricted_payload');
 });
 it('reads a locked answer only for the step that was asked', () => {
  expect(readTestAnswer({ round: 2, step: 3, choice: 'c', correct: true }, 3)).toEqual({ round: 2, step: 3, choice: 'c', correct: true });
  expect(() => readTestAnswer({ round: 2, step: 4, choice: 'c', correct: true }, 3)).toThrow('restricted_payload');
  expect(() => readTestAnswer({ round: 2, step: 3, choice: 'c', correct: true, right: 'c' }, 3)).toThrow('restricted_payload');
  expect(() => readTestAnswer({ round: 2, step: 3, choice: 'C', correct: true }, 3)).toThrow('restricted_payload');
 });
});

describe('loadTestMarking', () => {
 it('calls the four RPCs with the scope and nothing else', async () => {
  const calls: [string, Record<string, unknown>][] = [];
  const replies: Record<string, unknown> = {
   get_test_state: empty,
   check_test_answer: { round: 1, step: 2, choice: 'd', correct: false },
   finish_test_round: { ...empty, finished: true, score: 0, best: 0, answers: [{ step: 2, choice: 'd', correct: false }] },
   start_test_round: { ...empty, round: 2, best: 0 },
  };
  const rpc = vi.fn(async (name: string, args: Record<string, unknown>) => { calls.push([name, args]); return replies[name]; });
  const marking = await loadTestMarking(scope, undefined, rpc);
  expect(marking.state).toEqual(empty);
  expect(await marking.check(2, 'd')).toEqual({ round: 1, step: 2, choice: 'd', correct: false });
  expect((await marking.finish()).score).toBe(0);
  expect((await marking.restart()).round).toBe(2);
  const base = { p_lesson_id: scope.lessonId, p_class_id: scope.classId };
  expect(calls).toEqual([
   ['get_test_state', base], ['check_test_answer', { ...base, p_step: 2, p_choice: 'd' }], ['finish_test_round', base], ['start_test_round', base],
  ]);
 });
 it('refuses a bad scope, a bad choice or step before calling, and an aborted load', async () => {
  const rpc = vi.fn(async () => empty);
  await expect(loadTestMarking({ ...scope, classId: 'nope' }, undefined, rpc)).rejects.toThrow('restricted_unavailable');
  expect(rpc).not.toHaveBeenCalled();
  const marking = await loadTestMarking(scope, undefined, rpc);
  await expect(marking.check(1, 'f')).rejects.toThrow('restricted_payload');
  await expect(marking.check(0, 'a')).rejects.toThrow('restricted_payload');
  await expect(marking.check(1, 'a,b')).rejects.toThrow('restricted_payload');
  expect(rpc).toHaveBeenCalledTimes(1);
  const stop = new AbortController(); stop.abort();
  await expect(loadTestMarking(scope, stop.signal, rpc)).rejects.toThrow('restricted_unavailable');
 });
 it('with no backend, the default transport says unavailable', async () => {
  await expect(loadTestMarking(scope)).rejects.toThrow('restricted_unavailable');
 });
});
