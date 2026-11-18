// Scored full tests (OWNER APPROVAL 2026-11-18 23:12): the server holds the key and marks each locked choice.
// The browser keeps nothing in storage and never sees a right choice, only right/wrong for a choice already locked.
import type { TestAnswer, TestMarking, TestState } from '@algorithmics/posn';
import { backendConfig, getSupabaseClient } from '../../../lib/backend-client';

export type TestScope = { lessonId: string; classId: string };
export type TestRpc = (name: string, args: Record<string, unknown>) => Promise<unknown>;

const uuid = /^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i;
const choiceId = /^[a-e]$/;
const record = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);
const int = (v: unknown, min: number, max: number): v is number => Number.isSafeInteger(v) && (v as number) >= min && (v as number) <= max;
const exact = (v: Record<string, unknown>, wanted: readonly string[]) => {
 const have = Object.keys(v).sort();
 if (have.length !== wanted.length || have.some((k, i) => k !== [...wanted].sort()[i])) throw Error('restricted_payload');
};

export function readTestState(value: unknown): TestState {
 if (!record(value)) throw Error('restricted_payload');
 exact(value, ['round', 'finished', 'score', 'total', 'best', 'answers']);
 const { round, finished, score, total, best, answers } = value;
 if (!int(round, 1, 10000) || typeof finished !== 'boolean' || !int(total, 0, 100)) throw Error('restricted_payload');
 if (finished ? !int(score, 0, total) : score !== null) throw Error('restricted_payload');
 if (best !== null && !int(best, 0, total)) throw Error('restricted_payload');
 if (!Array.isArray(answers)) throw Error('restricted_payload');
 const seen = new Set<number>();
 const list = answers.map(each => {
  if (!record(each)) throw Error('restricted_payload');
  exact(each, ['step', 'choice', 'correct']);
  if (!int(each.step, 1, total) || seen.has(each.step) || typeof each.choice !== 'string' || !choiceId.test(each.choice) || typeof each.correct !== 'boolean') throw Error('restricted_payload');
  seen.add(each.step);
  return { step: each.step, choice: each.choice, correct: each.correct };
 });
 return { round, finished, score: finished ? score as number : null, total, best: best as number | null, answers: list };
}

export function readTestAnswer(value: unknown, step: number): TestAnswer {
 if (!record(value)) throw Error('restricted_payload');
 exact(value, ['round', 'step', 'choice', 'correct']);
 if (!int(value.round, 1, 10000) || value.step !== step || typeof value.choice !== 'string' || !choiceId.test(value.choice) || typeof value.correct !== 'boolean') throw Error('restricted_payload');
 return { round: value.round, step, choice: value.choice, correct: value.correct };
}

const defaultRpc: TestRpc = async (name, args) => {
 if (!backendConfig) throw Error('restricted_unavailable');
 const client = await getSupabaseClient();
 const { data, error } = await client.rpc(name, args);
 if (error) throw Error('restricted_unavailable');
 return data;
};

/** The test's marking for this student in this class. Rejects when the test is not open or not keyed. */
export async function loadTestMarking(scope: TestScope, signal?: AbortSignal, rpc: TestRpc = defaultRpc): Promise<TestMarking> {
 if (![scope.lessonId, scope.classId].every(v => typeof v === 'string' && uuid.test(v))) throw Error('restricted_unavailable');
 const args = { p_lesson_id: scope.lessonId, p_class_id: scope.classId };
 const live = () => { if (signal?.aborted) throw Error('restricted_unavailable'); };
 const state = readTestState(await rpc('get_test_state', args));
 live();
 return {
  state,
  async check(step, choice) {
   if (!int(step, 1, 100) || !choiceId.test(choice)) throw Error('restricted_payload');
   return readTestAnswer(await rpc('check_test_answer', { ...args, p_step: step, p_choice: choice }), step);
  },
  async finish() { return readTestState(await rpc('finish_test_round', args)); },
  async restart() { return readTestState(await rpc('start_test_round', args)); },
 };
}
