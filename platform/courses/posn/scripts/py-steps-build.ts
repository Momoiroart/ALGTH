// Builds a Python step lesson's server keys and public runner traces from its CPython recordings (fastx phase 1).
//   in   src/pysteps/<id>.ts (the lesson), src/pysteps/<id>.programs.json, pysteps-keys/<id>.json (right answers),
//        pysteps-keys/<id>.outputs.json (scripts/py-run-steps.py)
//   out  src/pysteps/<id>.runner.json   the line runner's recorded states, for runner programs only (bundled)
//        supabase/seed/20_learning.sql  the lesson's lesson_step_keys rows, between its generated markers
// Checks (stepLessonProblems, also run by pysteps.test.ts): every step has a key and every key a step; choice keys name
// real options; console answers are the recorded output of a program that ran without an error; recordings are fresh
// (code + input hash); each tile/program run differs from the right one's; a runner program is never the source of a
// graded answer or run, and the bundle never carries a right answer (outputs and keys stay outside src).
// Run:  node --experimental-strip-types scripts/py-steps-build.ts <id>   (from courses/posn)
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import type { PyStepsLesson } from '../src/pysteps/types.ts';

export type Program = { code: string; input?: readonly string[]; trace?: boolean; show?: boolean };
export type Recording = { hash: string; out: string; error: string | null; steps?: { line: number; vars: Record<string, string>; out: string }[] };
export type Keys = { lessonUuid: string; gate: string; answers: Record<string, string | { program: string }>; runs?: Record<string, Record<string, string>> };

/** The same normalisation as public.normalize_step_answer: CRLF -> LF, trailing newlines dropped, spaces kept. */
export const normalize = (answer: string) => answer.replace(/\r\n/g, '\n').replace(/\n+$/, '');
export const answerHash = (answer: string) => createHash('sha256').update(normalize(answer), 'utf8').digest('hex');
const recordingHash = (program: Program) => createHash('sha256').update(JSON.stringify([program.code, program.input ?? []])).digest('hex');

/** The right answer a step's key stands for, as the client would send it. */
export function rightAnswer(keys: Keys, step: string, outputs: Record<string, Recording>): string {
  const key = keys.answers[step]!;
  return typeof key === 'string' ? key : outputs[key.program]!.out;
}

export function stepLessonProblems(lesson: PyStepsLesson, programs: Record<string, Program>, outputs: Record<string, Recording | string>, keys: Keys): string[] {
  const problems: string[] = []; const rec = outputs as Record<string, Recording>;
  const stepIds = new Set(lesson.steps.map(step => step.id));
  for (const id of Object.keys(keys.answers)) if (!stepIds.has(id)) problems.push(`key for a missing step: ${id}`);
  if (!stepIds.has(keys.gate) || lesson.steps.find(step => step.id === keys.gate)?.phase !== 'challenge') problems.push('the gate must be the challenge step');
  for (const [name, program] of Object.entries(programs)) {
    if (program.show) continue;
    if (!rec[name]) problems.push(`not recorded: ${name}`);
    else if (rec[name]!.hash !== recordingHash(program)) problems.push(`stale recording: ${name}`);
  }
  const runners = new Set(lesson.steps.flatMap(step => (step.runner ? [step.runner] : [])));
  for (const step of lesson.steps) {
    // shortcut: a code step's keys are its cases (check_code_cases), built by the code-case builder (CP-C), not here.
    if (step.ask.kind === 'code') continue;
    const key = keys.answers[step.id];
    if (key === undefined) { problems.push(`no key: ${step.id}`); continue; }
    if (step.program && !programs[step.program]) problems.push(`${step.id}: unknown program ${step.program}`);
    if (step.runner && !rec[step.runner]?.steps) problems.push(`${step.id}: runner ${step.runner} has no recorded steps`);
    if (step.ask.kind === 'console') {
      if (typeof key === 'string' || !rec[key.program]) { problems.push(`${step.id}: a console key names a recorded program`); continue; }
      if (rec[key.program]!.error) problems.push(`${step.id}: its program stops with ${rec[key.program]!.error}`);
      if (runners.has(key.program)) problems.push(`${step.id}: its answer program is shown in a runner`);
      continue;
    }
    if (typeof key !== 'string') { problems.push(`${step.id}: a choice key is option ids`); continue; }
    const ids = key.split(','); const options = new Set(step.ask.options.map(option => option.id));
    if (ids.some(id => !options.has(id))) problems.push(`${step.id}: key names an unknown option`);
    if (!step.ask.many && ids.length !== 1) problems.push(`${step.id}: one answer expected`);
    if (step.ask.many && step.ask.count !== ids.length) problems.push(`${step.id}: count must say how many are true (${ids.length})`);
    if ([...ids].sort().join(',') !== key) problems.push(`${step.id}: key ids must be sorted`);
    if (step.ask.options.some(option => !option.note.en || !option.note.th)) problems.push(`${step.id}: every option needs a note`);
    const runs = keys.runs?.[step.id];
    if (runs) {
      for (const program of Object.values(runs)) {
        if (!rec[program]) problems.push(`${step.id}: run ${program} not recorded`);
        if (step.points > 0 && runners.has(program)) problems.push(`${step.id}: run ${program} is shown in a runner`);
      }
      if (step.ask.mode === 'tile' || step.ask.mode === 'program') {
        if (Object.keys(runs).sort().join(',') !== [...options].sort().join(',')) problems.push(`${step.id}: every option needs its run`);
        const right = rec[runs[key]!]; const show = (r?: Recording) => `${r?.out}|${r?.error}`;
        for (const [id, program] of Object.entries(runs)) if (id !== key && show(rec[program]) === show(right)) problems.push(`${step.id}: option ${id} runs the same as the right one`);
      } else if (step.phase !== 'predict' && runs['*']) problems.push(`${step.id}: only a predict step replays its own program before it is right`);
    }
  }
  return problems;
}

const sql = (text: string) => `'${text.replace(/'/g, "''")}'`;
const textArray = (items: readonly string[]) => (items.length ? `array[${items.map(sql).join(',')}]` : `'{}'::text[]`);

/** The lesson's lesson_step_keys rows (upsert by lesson and step). */
export function keyRows(lesson: PyStepsLesson, outputs: Record<string, Recording>, keys: Keys): string {
  const rows = lesson.steps.map(step => {
    const runs = Object.fromEntries(Object.entries(keys.runs?.[step.id] ?? {}).map(([id, program]) => [id, { out: outputs[program]!.out, error: outputs[program]!.error }]));
    // Server-only rescue data (clarity list §4): a choice step's right ids, a console step's right output by line.
    const right = normalize(rightAnswer(keys, step.id, outputs));
    const typed = step.ask.kind === 'console';
    return `(${sql(keys.lessonUuid)}::uuid,${sql(step.id)},${sql(answerHash(right))},${step.points},${step.id === keys.gate},${sql(JSON.stringify(runs))}::jsonb,`
      + `${textArray(typed ? [] : right.split(','))},${textArray(typed ? right.split('\n') : [])})`;
  });
  // A step that is gone (renamed or removed) loses its key, so a stale gate can never block the lesson (Relief 07:57 #5);
  // its learners' answers go with it (lesson_step_answers references the key on delete cascade).
  const keep = lesson.steps.map(step => sql(step.id)).join(',');
  return `-- removed steps lose their keys; their answers cascade\ndelete from public.lesson_step_keys where lesson_id=${sql(keys.lessonUuid)}::uuid and step not in (${keep});\n`
    + `insert into public.lesson_step_keys(lesson_id,step,answer_hash,points,gate,runs,right_ids,right_lines) values\n${rows.join(',\n')}\non conflict(lesson_id,step) do update set answer_hash=excluded.answer_hash,points=excluded.points,gate=excluded.gate,runs=excluded.runs,right_ids=excluded.right_ids,right_lines=excluded.right_lines;`;
}

/** The public runner traces: only programs a step steps through. */
export const runnerTraces = (lesson: PyStepsLesson, outputs: Record<string, Recording>) =>
  Object.fromEntries([...new Set(lesson.steps.flatMap(step => (step.runner ? [step.runner] : [])))].map(name => [name, outputs[name]!.steps]));

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const id = process.argv[2]!;
  const root = new URL('../', import.meta.url);
  const read = (path: string) => JSON.parse(readFileSync(new URL(path, root), 'utf8'));
  const exportName = (await import(new URL(`src/pysteps/${id}.ts`, root).href)) as Record<string, unknown>;
  const lesson = Object.values(exportName).find(value => (value as PyStepsLesson)?.format === 'py-steps') as PyStepsLesson;
  const programs = read(`src/pysteps/${id}.programs.json`); const outputs = read(`pysteps-keys/${id}.outputs.json`); const keys = read(`pysteps-keys/${id}.json`);
  const problems = stepLessonProblems(lesson, programs, outputs, keys);
  if (problems.length) { console.error(problems.join('\n')); process.exit(1); }
  writeFileSync(new URL(`src/pysteps/${id}.runner.json`, root), `${JSON.stringify(runnerTraces(lesson, outputs))}\n`);
  const seedUrl = new URL('../../supabase/seed/20_learning.sql', root);
  const seed = readFileSync(seedUrl, 'utf8'); const eol = seed.includes('\r\n') ? '\r\n' : '\n';
  const begin = `-- py-step keys ${id} (generated by courses/posn/scripts/py-steps-build.ts; do not edit)`, end = `-- end py-step keys ${id}`;
  const block = [begin, ...keyRows(lesson, outputs, keys).split('\n'), end].join(eol);
  const at = seed.indexOf(begin);
  // A new block goes before the rewards catalog (bootstrap-content.test pins that section to the end of the file).
  const rewards = seed.indexOf('-- Initial cosmetic catalog');
  const next = at >= 0 ? seed.slice(0, at) + block + seed.slice(seed.indexOf(end, at) + end.length) : `${seed.slice(0, rewards)}${block}${eol}${eol}${seed.slice(rewards)}`;
  writeFileSync(seedUrl, next);
  console.log(`${id}: ${lesson.steps.length} step keys, ${Object.keys(runnerTraces(lesson, outputs)).length} runner traces, CPython ${outputs.python}`);
}
