// The code-step checks and seed rows of a Python step lesson (POSN Python B3, CP-C): a 'code' step's reference solution,
// cases and "Show me how" model program live in pysteps-keys/<id>.json under code.<step> (never bundled); py-steps-build.ts
// runs them with real CPython and calls these. Seed rows per code step <step>: a gate '<step>:case-<n>' per case (input,
// visible, answer_hash; right_lines for visible cases only) and a non-gate '<step>:how' (right_lines = the model program).
// Checks: case ids case-<n>, unique, at most 50; the bundle's visible cases are exactly the keys' visible cases; the
// reference passes every case without an error and inside REFERENCE_MS of CPython time per case; the model program
// prints the same (a step with showHow 'partial' shows a plan and key lines instead, which must NOT pass every case); the
// starter (fix or write mode) fails at least one case; the bundle carries no hidden input and no hidden case's expected
// output. D2: each visible case ships its expected lines, equal to the reference's output (normalised like the server);
// the skeleton (hint 2) has a ___, passes no case and is neither the reference nor the model program.
import { spawnSync } from 'node:child_process';
import { answerHash, normalize } from './py-steps-build.ts';
import type { PyVisibleCase } from '../src/pycode/types.ts';

export type CodeCase = { id: string; input: readonly string[]; visible?: boolean; points: number };
/** One code step's server keys (pysteps-keys/<id>.json code.<step>). */
export type CodeKeys = { reference: string; how: string; cases: readonly CodeCase[] };
export type CaseRun = { out: string; error: string | null; ms?: number };
export type Runner = (code: string, input: readonly string[]) => CaseRun;
/** What the bundle shows of a code step (the step's ask, or the B2 demo lesson). */
export type CodeTaskShape = { starter: string; visibleCases: readonly PyVisibleCase[]; showHow?: 'partial'; skeleton?: string; skeletonTh?: string };

// Each program runs in its own `python -I` subprocess with a fresh namespace, input on stdin, a 5 s timeout
// (scripts/py-run-steps.py's harness without the tracer).
const HARNESS = String.raw`
import io, json, sys, time
code = json.loads(sys.argv[1])
real, buf, error = sys.stdout, io.StringIO(), None
sys.stdout = buf
start = time.perf_counter()
try:
    exec(compile(code, 'my_program.py', 'exec'), {'__name__': '__main__'})
except BaseException as exc:
    error = f'{type(exc).__name__}: {exc}'
finally:
    sys.stdout = real
real.write(json.dumps({'out': buf.getvalue(), 'error': error, 'ms': round((time.perf_counter() - start) * 1000)}))
`;

export const cpython: Runner = (code, input) => {
  const run = spawnSync(process.env.PYTHON ?? 'python', ['-I', '-c', HARNESS, JSON.stringify(code)], {
    input: input.map(line => `${line}\n`).join(''), encoding: 'utf8', timeout: 5000, env: { ...process.env, PYTHONIOENCODING: 'utf-8' },
  });
  if (run.error && (run.error as NodeJS.ErrnoException).code === 'ETIMEDOUT') return { out: '', error: 'timeout' };
  if (run.status !== 0 || !run.stdout) throw new Error(`CPython harness failed: ${run.stderr || run.error?.message}`);
  return JSON.parse(run.stdout) as CaseRun;
};

/** The reference's CPython time per case: the browser stops a case at 2 s, and Pyodide runs a few times slower. */
export const REFERENCE_MS = 500;

const passes = (run: CaseRun, expected: CaseRun) => !run.error && normalize(run.out) === normalize(expected.out);
/** The screen as the server's right_lines hold it (codeKeyRows): normalised, then split by line. */
export const screenLines = (out: string) => normalize(out).split('\n');

/** The forms a hidden input or an expected output would take if it were pasted into a bundled file. */
export function leakForms(text: string): string[] {
  return [text, JSON.stringify(text).slice(1, -1), text.split('\n').join(' ')];
}

/**
 * Every problem with one code step's keys: `outputs` are the reference's runs per case id, `run` re-runs programs
 * (the starter, the model program) and `bundled` is the text of every bundled file of the lesson.
 */
export function codeLessonProblems(task: CodeTaskShape, keys: CodeKeys, outputs: Record<string, CaseRun>, run: Runner, bundled: string): string[] {
  const problems: string[] = [];
  const ids = keys.cases.map(each => each.id);
  if (!keys.cases.length || keys.cases.length > 50) problems.push('a coding lesson has 1 to 50 cases');
  if (new Set(ids).size !== ids.length) problems.push('case ids repeat');
  for (const each of keys.cases) {
    if (!/^case-[1-9]\d?$/.test(each.id)) problems.push(`${each.id}: case ids are case-<n>`);
    if (!Number.isInteger(each.points) || each.points < 0 || each.points > 20) problems.push(`${each.id}: points 0-20`);
    if (Buffer.byteLength(each.input.join('\n')) > 4000) problems.push(`${each.id}: input over 4000 bytes`);
  }
  const visible = keys.cases.filter(each => each.visible).map(each => ({ id: each.id, input: [...each.input] }));
  if (JSON.stringify(visible) !== JSON.stringify(task.visibleCases.map(each => ({ id: each.id, input: [...each.input] })))) problems.push('the bundle\'s visible cases must be exactly the keys\' visible cases (ids and inputs, in order)');
  if (keys.how.split('\n').length > 200) problems.push('the model program is over 200 lines');
  for (const each of task.visibleCases) {
    const key = keys.cases.find(one => one.id === each.id);
    if (each.expected && !key?.visible) problems.push(`${each.id}: expected is only for a visible case`);
    else if (!each.expected) problems.push(`${each.id}: a visible case needs its expected lines`);
    else if (outputs[each.id] && JSON.stringify(each.expected) !== JSON.stringify(screenLines(outputs[each.id]!.out))) problems.push(`${each.id}: expected must be the reference's output lines ${JSON.stringify(screenLines(outputs[each.id]!.out))}`);
  }
  // The plan (hint 2) and its Thai copy: each has a ___, is neither program and passes no case; Thai changes only comments.
  const plans: [string, string][] = [];
  if (task.skeleton !== undefined) plans.push(['skeleton', task.skeleton]);
  if (task.skeletonTh !== undefined) plans.push(['Thai skeleton', task.skeletonTh]);
  for (const [name, plan] of plans) {
    // A block plan's gap is a blank block (blocks/run.ts), which shows ___.
    if (!plan.includes('___') && !plan.includes('"type":"blank"')) problems.push(`the ${name} needs at least one ___ blank`);
    if ([keys.how, keys.reference].some(program => normalize(program) === normalize(plan))) problems.push(`the ${name} must not be the model program or the reference`);
  }
  // shortcut: a # inside a string literal would be cut as a comment; no plan has one. Upgrade with a tokenizer if one does.
  const codeOnly = (plan: string) => plan.split('\n').map(line => line.replace(/\s*#.*$/, '')).filter(line => line.trim()).join('\n');
  if (task.skeleton !== undefined && task.skeletonTh !== undefined && codeOnly(task.skeleton) !== codeOnly(task.skeletonTh)) problems.push('the Thai skeleton must be the skeleton\'s code with only its comments changed');
  let starterFails = false;
  const partial = task.showHow === 'partial';
  let howPasses = 0;
  for (const each of keys.cases) {
    const expected = outputs[each.id];
    if (!expected) { problems.push(`${each.id}: not run`); continue; }
    if (expected.error) problems.push(`${each.id}: the reference stops with ${expected.error}`);
    if ((expected.ms ?? 0) > REFERENCE_MS) problems.push(`${each.id}: the reference takes ${expected.ms} ms in CPython (over ${REFERENCE_MS} ms)`);
    const how = run(keys.how, each.input);
    if (passes(how, expected)) howPasses++;
    else if (!partial) problems.push(`${each.id}: the model program prints something else`);
    // A partial plan may fail a case, but never by running forever: the browser would stop it too.
    if (how.error === 'timeout') problems.push(`${each.id}: the model program times out in CPython`);
    else if (!partial && (how.ms ?? 0) > REFERENCE_MS) problems.push(`${each.id}: the model program takes ${how.ms} ms in CPython (over ${REFERENCE_MS} ms)`);
    if (!passes(run(task.starter, each.input), expected)) starterFails = true;
    // A ___ stops Python (NameError or SyntaxError), which is fine: the plan must just never pass a case.
    for (const [name, plan] of plans) if (passes(run(plan, each.input), expected)) problems.push(`${each.id}: the ${name} passes this case`);
  }
  if (!starterFails) problems.push('the starter must fail at least one case');
  // A partial "Show me how" is a plan and key lines: it must not be the whole working program.
  if (partial && keys.cases.length && howPasses === keys.cases.length) problems.push('a partial "Show me how" passes every case: show a plan and key lines only');
  // shortcut: a one-line output under 6 characters ("5") is not checked (prose says such numbers); a multi-line or
  // longer output is. Upgrade if a lesson's answer is a short word the prose could give away.
  for (const each of keys.cases) {
    if (!each.visible) for (const form of [JSON.stringify(each.input), `[${each.input.map(line => `'${line}'`).join(', ')}]`, ...(each.input.length > 1 ? leakForms(each.input.join('\n')) : [])]) if (bundled.includes(form)) problems.push(`${each.id}: its hidden input is in the bundle`);
    // A visible case's own expected lines ship with it (D2); a hidden case's output never does.
    const out = normalize(outputs[each.id]?.out ?? '');
    if (!each.visible && (out.includes('\n') || out.length >= 6)) for (const form of leakForms(out)) if (bundled.includes(form)) problems.push(`${each.id}: its expected output is in the bundle`);
  }
  return [...new Set(problems)];
}

const sql = (text: string) => `'${text.replace(/'/g, "''")}'`;
const textArray = (items: readonly string[]) => (items.length ? `array[${items.map(sql).join(',')}]` : `'{}'::text[]`);
// Input lines as one E'' literal with \n escapes: a raw newline would become CRLF in the CRLF seed file.
const lines = (input: readonly string[]) => `E'${input.join('\n').replace(/\\/g, '\\\\').replace(/'/g, "''").replace(/\n/g, '\\n')}'`;

/** One code step's lesson_step_keys rows (20261016130000 CP-A): '<step>:case-<n>' gates, then the non-gate '<step>:how'
 * (its points: the cases' total, at most 20), as values of the 10-column insert; `ids` are their step ids. */
export function codeKeyRows(lessonUuid: string, step: string, keys: CodeKeys, outputs: Record<string, CaseRun>): { ids: string[]; rows: string[] } {
  const lesson = `${sql(lessonUuid)}::uuid`;
  const rows = keys.cases.map(each => {
    const right = normalize(outputs[each.id]!.out);
    return `(${lesson},${sql(`${step}:${each.id}`)},${sql(answerHash(right))},${each.points},true,'{}'::jsonb,'{}'::text[],${textArray(each.visible ? right.split('\n') : [])},${lines(each.input)},${!!each.visible})`;
  });
  const how = normalize(keys.how);
  const howPoints = Math.min(20, keys.cases.reduce((sum, each) => sum + each.points, 0));
  rows.push(`(${lesson},${sql(`${step}:how`)},${sql(answerHash(how))},${howPoints},false,'{}'::jsonb,'{}'::text[],${textArray(how.split('\n'))},null,false)`);
  return { ids: [...keys.cases.map(each => `${step}:${each.id}`), `${step}:how`], rows };
}
