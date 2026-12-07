// Synthetic ids and choices only: no key, no paper content.
import { describe, expect, it, vi } from 'vitest';

vi.mock('../../../lib/backend-client', () => ({ backendConfig: null, getSupabaseClient: vi.fn() }));

import { loadTestMarking, readTestAnswer, readTestState, supabaseRpc, type RpcClient } from './restrictedTestMarking';

const scope = { lessonId: 'f1800000-0000-4000-8000-000000000006', classId: 'c1000000-0000-4000-8000-000000000002' };
// 4 questions, question 4 unmarked: the score is out of 3.
const empty = { round: 1, finished: false, score: null, total: 3, questions: 4, unmarked: [4], best: null, answers: [] };

describe('test state shape', () => {
 it('reads the empty round, an open round and a finished one, with the unmarked question locked as null', () => {
  expect(readTestState(empty)).toEqual(empty);
  const open = { ...empty, answers: [{ step: 1, choice: 'b', correct: false }, { step: 3, choice: 'e', correct: true }, { step: 4, choice: 'a', correct: null }] };
  expect(readTestState(open)).toEqual(open);
  const done = { ...open, finished: true, score: 1, best: 1 };
  expect(readTestState(done)).toEqual(done);
  // No key loaded at all reads as 0 questions; the player then refuses to open the test.
  expect(readTestState({ ...empty, total: 0, questions: 0, unmarked: [] }).questions).toBe(0);
 });
 it('refuses anything else, including a right-choice field', () => {
  for (const bad of [
   null, [], { ...empty, right: 'a' }, { ...empty, round: 0 }, { ...empty, total: 101 }, { ...empty, finished: 'no' },
   { ...empty, score: 0 }, { ...empty, finished: true, score: null }, { ...empty, finished: true, score: 4 }, { ...empty, best: 4 },
   { ...empty, answers: [{ step: 5, choice: 'a', correct: true }] }, { ...empty, answers: [{ step: 1, choice: 'f', correct: true }] },
   { ...empty, answers: [{ step: 1, choice: 'a', correct: true }, { step: 1, choice: 'b', correct: false }] },
   { ...empty, answers: [{ step: 1, choice: 'a', correct: true, right: 'a' }] }, { ...empty, answers: {} },
   // questions and unmarked: missing, out of range, repeated, or not adding up with the total.
   { round: 1, finished: false, score: null, total: 3, best: null, answers: [] }, { ...empty, questions: 2 }, { ...empty, questions: 101 },
   { ...empty, unmarked: [5] }, { ...empty, unmarked: [4, 4] }, { ...empty, unmarked: [3, 4] }, { ...empty, unmarked: 4 },
   // A marked question never comes back null; an unmarked one never comes back right or wrong.
   { ...empty, answers: [{ step: 1, choice: 'a', correct: null }] }, { ...empty, answers: [{ step: 4, choice: 'a', correct: true }] },
  ]) expect(() => readTestState(bad), JSON.stringify(bad)).toThrow('restricted_payload');
 });
 it('reads a locked answer only for the step that was asked', () => {
  expect(readTestAnswer({ round: 2, step: 3, choice: 'c', correct: true }, 3)).toEqual({ round: 2, step: 3, choice: 'c', correct: true });
  expect(readTestAnswer({ round: 2, step: 4, choice: 'c', correct: null }, 4)).toEqual({ round: 2, step: 4, choice: 'c', correct: null });
  expect(() => readTestAnswer({ round: 2, step: 4, choice: 'c', correct: true }, 3)).toThrow('restricted_payload');
  expect(() => readTestAnswer({ round: 2, step: 3, choice: 'c', correct: true, right: 'c' }, 3)).toThrow('restricted_payload');
  expect(() => readTestAnswer({ round: 2, step: 3, choice: 'C', correct: true }, 3)).toThrow('restricted_payload');
  expect(() => readTestAnswer({ round: 2, step: 3, choice: 'c', correct: 'yes' }, 3)).toThrow('restricted_payload');
 });
});

describe('loadTestMarking', () => {
 it('calls the five RPCs with the scope and nothing else', async () => {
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
  expect(await marking.reload()).toEqual(empty);
  const base = { p_lesson_id: scope.lessonId, p_class_id: scope.classId };
  expect(calls).toEqual([
   ['get_test_state', base], ['check_test_answer', { ...base, p_step: 2, p_choice: 'd' }], ['finish_test_round', base], ['start_test_round', base], ['get_test_state', base],
  ]);
 });
 // HKICO (Director 13:56): a paper with no class asks with p_class_id null; SET 6–7 with no class never call.
 it('asks for an HKICO paper with no class as p_class_id null, and refuses SET 6 with no class', async () => {
  const rpc = vi.fn(async () => empty);
  await loadTestMarking({ lessonId: 'f1810000-0000-4000-8000-000000003005', classId: '' }, undefined, rpc);
  expect(rpc).toHaveBeenCalledWith('get_test_state', { p_lesson_id: 'f1810000-0000-4000-8000-000000003005', p_class_id: null }, undefined);
  rpc.mockClear();
  await expect(loadTestMarking({ ...scope, classId: '' }, undefined, rpc)).rejects.toThrow('restricted_unavailable');
  expect(rpc).not.toHaveBeenCalled();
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

describe('the Supabase transport', () => {
 const client = (reply: (signal: AbortSignal) => Promise<{ data: unknown; error: { code?: string } | null }>) => {
  const seen: { name: string; signal?: AbortSignal }[] = [];
  const fake: RpcClient = { rpc: name => ({ abortSignal: signal => { seen.push({ name, signal }); return reply(signal); } }) };
  return { seen, get: async () => fake };
 };
 it('returns the data, keeps "not open" (42501) apart from every other error', async () => {
  const ok = client(async () => ({ data: empty, error: null }));
  expect(await supabaseRpc(ok.get)('get_test_state', {})).toEqual(empty);
  expect(ok.seen[0].signal).toBeInstanceOf(AbortSignal);
  await expect(supabaseRpc(client(async () => ({ data: null, error: { code: '42501' } })).get)('check_test_answer', {})).rejects.toThrow('restricted_closed');
  await expect(supabaseRpc(client(async () => ({ data: null, error: { code: '22023' } })).get)('check_test_answer', {})).rejects.toThrow('restricted_unavailable');
  await expect(supabaseRpc(client(async () => { throw Error('network'); }).get)('finish_test_round', {})).rejects.toThrow('restricted_unavailable');
 });
 it('gives up after the time limit, so a call never keeps the player busy', async () => {
  const slow = client(signal => new Promise((_, reject) => signal.addEventListener('abort', () => reject(Error('AbortError')))));
  await expect(supabaseRpc(slow.get, 20)('check_test_answer', {})).rejects.toThrow('restricted_unavailable');
  const stop = new AbortController();
  const pending = supabaseRpc(slow.get, 60_000)('get_test_state', {}, stop.signal);
  stop.abort();
  await expect(pending).rejects.toThrow('restricted_unavailable');
 });
 // Relief 19 Nov 09:53 item 2: an older school browser has no AbortSignal.any or AbortSignal.timeout.
 it('works on a browser without AbortSignal.any and AbortSignal.timeout', async () => {
  const keep = { any: (AbortSignal as { any?: unknown }).any, timeout: (AbortSignal as { timeout?: unknown }).timeout };
  Object.assign(AbortSignal, { any: undefined, timeout: undefined });
  try {
   expect(await supabaseRpc(client(async () => ({ data: empty, error: null })).get)('get_test_state', {}, new AbortController().signal)).toEqual(empty);
   const slow = client(signal => new Promise((_, reject) => signal.addEventListener('abort', () => reject(Error('AbortError')))));
   await expect(supabaseRpc(slow.get, 20)('check_test_answer', {})).rejects.toThrow('restricted_unavailable');
   const stop = new AbortController();
   const pending = supabaseRpc(slow.get, 60_000)('get_test_state', {}, stop.signal);
   stop.abort();
   await expect(pending).rejects.toThrow('restricted_unavailable');
  } finally { Object.assign(AbortSignal, keep); }
 });
});
