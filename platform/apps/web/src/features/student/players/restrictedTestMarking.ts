// Scored full tests (OWNER APPROVAL 2026-11-18 23:12): the server holds the key and marks each locked choice.
// The browser keeps nothing in storage and never sees a right choice, only right/wrong for a choice already locked.
// Unmarked questions (OWNER APPROVAL 2026-11-19 06:41, Set 7 Q8 and Q9) lock like the others with correct = null.
import type { TestAnswer, TestMarking, TestState } from '@algorithmics/posn';
import { backendConfig, getSupabaseClient } from '../../../lib/backend-client';

export type TestScope = { lessonId: string; classId: string };
/** Rejects with Error('restricted_closed') when the server says the test is not open (42501), otherwise
 * Error('restricted_unavailable') for any failure, including a call that takes longer than RPC_TIMEOUT_MS. */
export type TestRpc = (name: string, args: Record<string, unknown>, signal?: AbortSignal) => Promise<unknown>;

/** A marking call never keeps the player busy longer than this. */
export const RPC_TIMEOUT_MS = 15_000;

const uuid = /^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i;
const choiceId = /^[a-e]$/;
const record = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);
const int = (v: unknown, min: number, max: number): v is number => Number.isSafeInteger(v) && (v as number) >= min && (v as number) <= max;
const exact = (v: Record<string, unknown>, wanted: readonly string[]) => {
 const have = Object.keys(v).sort(); const want = [...wanted].sort();
 if (have.length !== want.length || have.some((k, i) => k !== want[i])) throw Error('restricted_payload');
};

export function readTestState(value: unknown): TestState {
 if (!record(value)) throw Error('restricted_payload');
 exact(value, ['round', 'finished', 'score', 'total', 'questions', 'unmarked', 'best', 'answers']);
 const { round, finished, score, total, questions, unmarked, best, answers } = value;
 if (!int(round, 1, 10000) || typeof finished !== 'boolean' || !int(questions, 0, 100) || !int(total, 0, questions)) throw Error('restricted_payload');
 if (finished ? !int(score, 0, total) : score !== null) throw Error('restricted_payload');
 if (best !== null && !int(best, 0, total)) throw Error('restricted_payload');
 if (!Array.isArray(unmarked) || !Array.isArray(answers)) throw Error('restricted_payload');
 const open = new Set<number>();
 for (const step of unmarked) {
  if (!int(step, 1, questions) || open.has(step)) throw Error('restricted_payload');
  open.add(step);
 }
 // The total counts the marked questions only, so it never reaches into the unmarked ones.
 if (total + open.size > questions) throw Error('restricted_payload');
 const seen = new Set<number>();
 const list = answers.map(each => {
  if (!record(each)) throw Error('restricted_payload');
  exact(each, ['step', 'choice', 'correct']);
  if (!int(each.step, 1, questions) || seen.has(each.step) || typeof each.choice !== 'string' || !choiceId.test(each.choice)) throw Error('restricted_payload');
  // Right or wrong on a marked question; null, and only null, on an unmarked one.
  if (open.has(each.step) ? each.correct !== null : typeof each.correct !== 'boolean') throw Error('restricted_payload');
  seen.add(each.step);
  return { step: each.step, choice: each.choice, correct: each.correct as boolean | null };
 });
 return { round, finished, score: finished ? score as number : null, total, questions, unmarked: [...open].sort((a, b) => a - b), best: best as number | null, answers: list };
}

export function readTestAnswer(value: unknown, step: number): TestAnswer {
 if (!record(value)) throw Error('restricted_payload');
 exact(value, ['round', 'step', 'choice', 'correct']);
 if (!int(value.round, 1, 10000) || value.step !== step || typeof value.choice !== 'string' || !choiceId.test(value.choice) || (value.correct !== null && typeof value.correct !== 'boolean')) throw Error('restricted_payload');
 return { round: value.round, step, choice: value.choice, correct: value.correct as boolean | null };
}

type RpcReply = { data: unknown; error: { code?: string } | null };
export type RpcClient = { rpc(name: string, args: Record<string, unknown>): { abortSignal(signal: AbortSignal): PromiseLike<RpcReply> } };

/** One signal that aborts when the caller's does or after the time limit. Built by hand: AbortSignal.any (Chrome 116,
 * Safari 17.4) and AbortSignal.timeout (Chrome 103, Safari 16) are missing on older school browsers, where calling them
 * threw and every test showed "not ready" (Relief 19 Nov 09:53, item 2). `done` clears the timer and the listener. */
export function timedSignal(signal: AbortSignal | undefined, timeoutMs: number): { signal: AbortSignal; done(): void } {
 const controller = new AbortController();
 let timer: ReturnType<typeof setTimeout> | undefined;
 const abort = () => { clearTimeout(timer); controller.abort(); };
 timer = setTimeout(abort, timeoutMs);
 if (signal?.aborted) abort();
 else signal?.addEventListener('abort', abort, { once: true });
 return { signal: controller.signal, done: () => { clearTimeout(timer); signal?.removeEventListener('abort', abort); } };
}

/** The transport over a Supabase client: a time limit on every call, and the "not open" code kept apart. */
export function supabaseRpc(client: () => Promise<RpcClient>, timeoutMs = RPC_TIMEOUT_MS): TestRpc {
 return async (name, args, signal) => {
  const timed = timedSignal(signal, timeoutMs);
  try { return await call(name, args, timed.signal); } finally { timed.done(); }
 };
 async function call(name: string, args: Record<string, unknown>, stop: AbortSignal): Promise<unknown> {
  // The race does not rely on the client honouring the signal: an abort (time limit or caller) always ends the wait,
  // also when it came before the request started.
  const stopped = new Promise<never>((_, reject) => {
   if (stop.aborted) reject(Error('restricted_unavailable'));
   else stop.addEventListener('abort', () => reject(Error('restricted_unavailable')), { once: true });
  });
  let reply: RpcReply;
  try { reply = await Promise.race([(async () => (await client()).rpc(name, args).abortSignal(stop))(), stopped]); }
  catch { throw Error('restricted_unavailable'); }
  if (reply.error) throw Error(reply.error.code === '42501' ? 'restricted_closed' : 'restricted_unavailable');
  return reply.data;
 }
}

const defaultRpc = supabaseRpc(async () => {
 if (!backendConfig) throw Error('restricted_unavailable');
 return await getSupabaseClient() as unknown as RpcClient;
});

/** The test's marking for this student in this class. Rejects with 'restricted_closed' when the test is not open, and
 * with 'restricted_unavailable' when it cannot be read; the caller never opens the test unscored on either. */
export async function loadTestMarking(scope: TestScope, signal?: AbortSignal, rpc: TestRpc = defaultRpc): Promise<TestMarking> {
 if (![scope.lessonId, scope.classId].every(v => typeof v === 'string' && uuid.test(v))) throw Error('restricted_unavailable');
 const args = { p_lesson_id: scope.lessonId, p_class_id: scope.classId };
 const live = () => { if (signal?.aborted) throw Error('restricted_unavailable'); };
 live();
 const state = readTestState(await rpc('get_test_state', args, signal));
 live();
 return {
  state,
  async reload() { return readTestState(await rpc('get_test_state', args)); },
  async check(step, choice) {
   if (!int(step, 1, 100) || !choiceId.test(choice)) throw Error('restricted_payload');
   return readTestAnswer(await rpc('check_test_answer', { ...args, p_step: step, p_choice: choice }), step);
  },
  async finish() { return readTestState(await rpc('finish_test_round', args)); },
  async restart() { return readTestState(await rpc('start_test_round', args)); },
 };
}
