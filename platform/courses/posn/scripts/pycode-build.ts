// Builds a Python coding lesson's server keys from real CPython runs (POSN Python B3).
//   in   src/pycode/lessons/<id>.ts       the lesson (bundled): prose, starter, visible case ids + inputs, hints
//        pycode-keys/<id>.json             NOT bundled: the reference solution, every case (hidden inputs too) with its
//                                          points, and the 'how' model program ("Show me how")
//   out  pycode-keys/<id>.outputs.json     the reference's CPython output per case (not bundled; pycode.test reads it)
//        supabase/seed/20_learning.sql     the lesson's lesson_step_keys rows between its generated markers: a gate
//                                          'case-<n>' per case (input, visible, answer_hash; right_lines for visible
//                                          cases only) and a non-gate 'how' (right_lines = the model program)
// Checks: case ids case-<n>, unique, at most 50; the bundle's visible cases are exactly the keys' visible cases; the
// reference passes every case without an error and inside REFERENCE_MS of CPython time per case; the model program
// prints the same (a lesson with showHow 'partial' shows a plan and key lines instead, which must NOT pass every case); the starter (fix or write mode) fails at least one case; the bundle carries no hidden input and no expected output (codeLessonProblems, also run by pycode.test.ts).
// Run:  node --experimental-strip-types scripts/pycode-build.ts <id>   (from courses/posn)
import { spawnSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { answerHash, normalize } from './py-steps-build.ts';
import type { PyCodeLesson } from '../src/pycode/types.ts';

export type CodeCase = { id: string; input: readonly string[]; visible?: boolean; points: number };
export type CodeKeys = { lessonUuid: string; reference: string; how: string; cases: readonly CodeCase[] };
export type CaseRun = { out: string; error: string | null; ms?: number };
export type Runner = (code: string, input: readonly string[]) => CaseRun;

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

export const pythonVersion = () => spawnSync(process.env.PYTHON ?? 'python', ['-I', '-c', 'import sys; print(sys.version.split()[0])'], { encoding: 'utf8' }).stdout.trim();

/** The reference's CPython time per case: the browser stops a case at 2 s, and Pyodide runs a few times slower. */
export const REFERENCE_MS = 500;

const passes = (run: CaseRun, expected: CaseRun) => !run.error && normalize(run.out) === normalize(expected.out);

/** The forms a hidden input or an expected output would take if it were pasted into a bundled file. */
export function leakForms(text: string): string[] {
  return [text, JSON.stringify(text).slice(1, -1), text.split('\n').join(' ')];
}

/**
 * Every problem with a coding lesson's keys: `outputs` are the reference's runs per case id, `run` re-runs programs
 * (the starter, the model program) and `bundled` is the text of every bundled file of the lesson.
 */
export function codeLessonProblems(lesson: PyCodeLesson, keys: CodeKeys, outputs: Record<string, CaseRun>, run: Runner, bundled: string): string[] {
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
  if (JSON.stringify(visible) !== JSON.stringify(lesson.visibleCases.map(each => ({ id: each.id, input: [...each.input] })))) problems.push('the bundle\'s visible cases must be exactly the keys\' visible cases (ids and inputs, in order)');
  if (keys.how.split('\n').length > 200) problems.push('the model program is over 200 lines');
  let starterFails = false;
  const partial = lesson.showHow === 'partial';
  let howPasses = 0;
  for (const each of keys.cases) {
    const expected = outputs[each.id];
    if (!expected) { problems.push(`${each.id}: not run`); continue; }
    if (expected.error) problems.push(`${each.id}: the reference stops with ${expected.error}`);
    if ((expected.ms ?? 0) > REFERENCE_MS) problems.push(`${each.id}: the reference takes ${expected.ms} ms in CPython (over ${REFERENCE_MS} ms)`);
    const how = run(keys.how, each.input);
    if (passes(how, expected)) howPasses++;
    else if (!partial) problems.push(`${each.id}: the model program prints something else`);
    if (!partial && (how.ms ?? 0) > REFERENCE_MS) problems.push(`${each.id}: the model program takes ${how.ms} ms in CPython (over ${REFERENCE_MS} ms)`);
    if (!passes(run(lesson.starter, each.input), expected)) starterFails = true;
  }
  if (!starterFails) problems.push('the starter must fail at least one case');
  // A partial "Show me how" is a plan and key lines: it must not be the whole working program.
  if (partial && keys.cases.length && howPasses === keys.cases.length) problems.push('a partial "Show me how" passes every case: show a plan and key lines only');
  // shortcut: a one-line output under 6 characters ("5") is not checked (prose says such numbers); a multi-line or
  // longer output is. Upgrade if a lesson's answer is a short word the prose could give away.
  for (const each of keys.cases) {
    if (!each.visible) for (const form of [JSON.stringify(each.input), `[${each.input.map(line => `'${line}'`).join(', ')}]`, ...(each.input.length > 1 ? leakForms(each.input.join('\n')) : [])]) if (bundled.includes(form)) problems.push(`${each.id}: its hidden input is in the bundle`);
    const out = normalize(outputs[each.id]?.out ?? '');
    if (out.includes('\n') || out.length >= 6) for (const form of leakForms(out)) if (bundled.includes(form)) problems.push(`${each.id}: its expected output is in the bundle`);
  }
  return [...new Set(problems)];
}

const sql = (text: string) => `'${text.replace(/'/g, "''")}'`;
const textArray = (items: readonly string[]) => (items.length ? `array[${items.map(sql).join(',')}]` : `'{}'::text[]`);
// Input lines as one E'' literal with \n escapes: a raw newline would become CRLF in the CRLF seed file.
const lines = (input: readonly string[]) => `E'${input.join('\n').replace(/\\/g, '\\\\').replace(/'/g, "''").replace(/\n/g, '\\n')}'`;

/** The lesson's lesson_step_keys rows for its one code step 'code' (20261016130000 CP-A: '<step>:case-<n>' gates, then
 * the non-gate '<step>:how', half of its points on "Show me how"). The case ids stay 'case-<n>' everywhere else. */
export function codeKeyRows(keys: CodeKeys, outputs: Record<string, CaseRun>): string {
  const lesson = `${sql(keys.lessonUuid)}::uuid`, step = 'code';
  const rows = keys.cases.map(each => {
    const right = normalize(outputs[each.id]!.out);
    return `(${lesson},${sql(`${step}:${each.id}`)},${sql(answerHash(right))},${each.points},true,'{}'::jsonb,'{}'::text[],${textArray(each.visible ? right.split('\n') : [])},${lines(each.input)},${!!each.visible})`;
  });
  const how = normalize(keys.how);
  const howPoints = Math.min(20, keys.cases.reduce((sum, each) => sum + each.points, 0));
  rows.push(`(${lesson},${sql(`${step}:how`)},${sql(answerHash(how))},${howPoints},false,'{}'::jsonb,'{}'::text[],${textArray(how.split('\n'))},null,false)`);
  const keep = [...keys.cases.map(each => sql(`${step}:${each.id}`)), sql(`${step}:how`)].join(',');
  return `-- removed cases lose their keys; their answers cascade\ndelete from public.lesson_step_keys where lesson_id=${lesson} and step not in (${keep});\n`
    + `insert into public.lesson_step_keys(lesson_id,step,answer_hash,points,gate,runs,right_ids,right_lines,input,visible) values\n${rows.join(',\n')}\n`
    + `on conflict(lesson_id,step) do update set answer_hash=excluded.answer_hash,points=excluded.points,gate=excluded.gate,runs=excluded.runs,right_ids=excluded.right_ids,right_lines=excluded.right_lines,input=excluded.input,visible=excluded.visible;`;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const id = process.argv[2]!;
  const root = new URL('../', import.meta.url);
  const lessonUrl = new URL(`src/pycode/lessons/${id}.ts`, root);
  const lesson = Object.values((await import(lessonUrl.href)) as Record<string, unknown>).find(value => (value as PyCodeLesson)?.format === 'py-code') as PyCodeLesson;
  const keys = JSON.parse(readFileSync(new URL(`pycode-keys/${id}.json`, root), 'utf8')) as CodeKeys;
  const outputs = Object.fromEntries(keys.cases.map(each => [each.id, cpython(keys.reference, each.input)]));
  const problems = codeLessonProblems(lesson, keys, outputs, cpython, readFileSync(lessonUrl, 'utf8'));
  if (problems.length) { console.error(problems.join('\n')); process.exit(1); }
  const python = pythonVersion();
  const recorded = Object.fromEntries(Object.entries(outputs).map(([key, { out, error }]) => [key, { out, error }])); // no timings: stable diffs
  writeFileSync(new URL(`pycode-keys/${id}.outputs.json`, root), `${JSON.stringify({ python, cases: recorded }, null, 1)}\n`);
  const seedUrl = new URL('../../supabase/seed/20_learning.sql', root);
  const seed = readFileSync(seedUrl, 'utf8'); const eol = seed.includes('\r\n') ? '\r\n' : '\n';
  const begin = `-- py-code keys ${id} (generated by courses/posn/scripts/pycode-build.ts; do not edit)`, end = `-- end py-code keys ${id}`;
  const block = [begin, ...codeKeyRows(keys, outputs).split('\n'), end].join(eol);
  const at = seed.indexOf(begin);
  // A new block goes before the rewards catalog (bootstrap-content.test pins that section to the end of the file).
  const rewards = seed.indexOf('-- Initial cosmetic catalog');
  const next = at >= 0 ? seed.slice(0, at) + block + seed.slice(seed.indexOf(end, at) + end.length) : `${seed.slice(0, rewards)}${block}${eol}${eol}${seed.slice(rewards)}`;
  writeFileSync(seedUrl, next);
  console.log(`${id}: ${keys.cases.length} case keys (${keys.cases.filter(each => each.visible).length} visible) + how, CPython ${python}`);
}
