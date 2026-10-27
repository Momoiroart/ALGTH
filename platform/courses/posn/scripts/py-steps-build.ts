// Builds a Python step lesson's server keys and public runner traces from its CPython recordings (fastx phase 1).
//   in   src/pysteps/<id>.ts (the lesson), src/pysteps/<id>.programs.json, pysteps-keys/<id>.json (right answers; a code
//        step's reference, "Show me how" and cases under code.<step>), pysteps-keys/<id>.outputs.json (scripts/py-run-steps.py)
//   out  src/pysteps/<id>.runner.json   the line runner's recorded states, for runner programs only (bundled)
//        pysteps-keys/<id>.outputs.json  + code.<step>.<case>: the reference's CPython run per case (a lesson with code steps)
//        supabase/seed/20_learning.sql  the lesson's lesson_step_keys rows, between its generated markers
// Checks (stepLessonProblems + codeStepProblems, also run by pysteps.test.ts): every step has a key and every key a step;
// choice keys name real options; console answers are the recorded output of a program that ran without an error;
// recordings are fresh (code + input hash); each tile/program run differs from the right one's; a runner program is never
// the source of a graded answer or run, and the bundle never carries a right answer (outputs and keys stay outside src);
// a code step passes pycode-build.ts codeLessonProblems (re-run with CPython here).
// Run:  node --experimental-strip-types scripts/py-steps-build.ts <id>   (from courses/posn; after scripts/py-run-steps.py,
//       which rewrites the outputs file without the code runs)
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { codeKeyRows, codeLessonProblems, cpython, type CaseRun, type CodeKeys, type Runner } from './pycode-build.ts';
import type { PyStepsLesson } from '../src/pysteps/types.ts';
import { blockRunner } from '../src/blocks/program.ts';

export type Program = { code: string; input?: readonly string[]; trace?: boolean; show?: boolean };
export type Recording = { hash: string; out: string; error: string | null; steps?: { line: number; vars: Record<string, string>; out: string }[] };
export type Keys = { lessonUuid: string; gate: string; answers: Record<string, string | { program: string }>; runs?: Record<string, Record<string, string>>;
  /** Code steps: reference, model program and cases (pycode-build.ts CodeKeys), by step id. */
  code?: Record<string, CodeKeys>;
  /** HKICO paper cards that are not the output exactly (cardMatches), by step id. */
  cards?: Record<string, CardRule> };
/** 'loose': curly quotes and spaces beside punctuation ignored; 'set': the same items in any order; 'error:<Name>[:<phrase>]': the program
 * stops with that error and the card says so (and holds <phrase> when several cards name an error but give different reasons). */
export type CardRule = 'loose' | 'set' | `error:${string}`;
/** The reference's run per case of each code step (outputs.json `code`), by step id then case id. */
export type CodeOutputs = Record<string, Record<string, CaseRun>>;

/** The same normalisation as public.normalize_step_answer: CRLF -> LF, trailing newlines dropped, spaces kept. */
export const normalize = (answer: string) => answer.replace(/\r\n/g, '\n').replace(/\n+$/, '');
export const answerHash = (answer: string) => createHash('sha256').update(normalize(answer), 'utf8').digest('hex');
const recordingHash = (program: Program) => createHash('sha256').update(JSON.stringify([program.code, program.input ?? []])).digest('hex');

/** Whether an HKICO right card is what CPython did (the module 2 plan's card rules; no rule = the printed output exactly,
 * curly double quotes as printed dropped). A set's print order changes from run to run, so 'set' compares the items. */
export function cardMatches(card: string, run: Pick<Recording, 'out' | 'error'>, rule?: CardRule): boolean {
  if (rule?.startsWith('error:')) {
    const [name, ...rest] = rule.slice(6).split(':'); const phrase = rest.join(':');
    // A card saying "No, ... error" or "runs without errors" denies the error, and a card naming another exception is
    // another answer, so neither matches (Relief 05:35 and 14:44 P3s). The phrase may hold a colon of its own.
    const denies = /^no\b/i.test(card.trim()) || /\b(without|no) errors?\b/i.test(card);
    const named = [...card.matchAll(/\b[A-Z]\w*(?:Error|Exception)\b/g)].map(match => match[0]);
    return (run.error?.startsWith(`${name}: `) ?? false) && /error/i.test(card) && !denies && named.every(each => each === name) && (!phrase || card.includes(phrase));
  }
  if (run.error) return false;
  const out = normalize(run.out); const plain = (text: string) => text.replace(/[“”]/g, '').replace(/[‘’]/g, "'");
  // Line breaks and each line's leading indent stay: only the spaces and tabs inside a line are squeezed (Relief 05:35 and
  // 14:44 P3s).
  const squeezeLine = (line: string) => { const lead = /^[ \t]*/.exec(line)![0]; return lead + line.slice(lead.length).replace(/[ \t]*([,:[\](){}])[ \t]*/g, '$1').replace(/[ \t]+/g, ' ').trimEnd(); };
  const squeeze = (text: string) => plain(text).split('\n').map(squeezeLine).join('\n').replace(/^\n+|\n+$/g, '');
  if (rule === 'loose') return squeeze(card) === squeeze(out);
  // Split at top-level commas only, so a tuple or list inside the set stays one item.
  const items = (text: string) => {
    const parts = ['']; let depth = 0;
    for (const ch of plain(text).trim().replace(/^\{|\}$/g, '')) {
      if ('([{'.includes(ch)) depth++; else if (')]}'.includes(ch)) depth--;
      if (ch === ',' && !depth) parts.push(''); else parts[parts.length - 1] += ch;
    }
    return parts.map(item => item.trim()).sort().join(',');
  };
  if (rule === 'set') return items(card) === items(out);
  return card.replace(/[“”]/g, '') === out;
}

/** The right answer a step's key stands for, as the client would send it. */
export function rightAnswer(keys: Keys, step: string, outputs: Record<string, Recording>): string {
  const key = keys.answers[step]!;
  return typeof key === 'string' ? key : outputs[key.program]!.out;
}

export function stepLessonProblems(lesson: PyStepsLesson, programs: Record<string, Program>, outputs: Record<string, Recording | string>, keys: Keys): string[] {
  const problems: string[] = []; const rec = outputs as Record<string, Recording>;
  const stepIds = new Set(lesson.steps.map(step => step.id));
  for (const id of Object.keys(keys.answers)) if (!stepIds.has(id)) problems.push(`key for a missing step: ${id}`);
  for (const id of Object.keys(keys.code ?? {})) if (lesson.steps.find(step => step.id === id)?.ask.kind !== 'code') problems.push(`code key for a step that is not a code step: ${id}`);
  if ('code' in programs) problems.push('no program may be called code (outputs.json keeps the code runs there)');
  if (!stepIds.has(keys.gate) || lesson.steps.find(step => step.id === keys.gate)?.phase !== 'challenge') problems.push('the gate must be the challenge step');
  for (const [name, program] of Object.entries(programs)) {
    if (program.show) continue;
    if (!rec[name]) problems.push(`not recorded: ${name}`);
    else if (rec[name]!.hash !== recordingHash(program)) problems.push(`stale recording: ${name}`);
  }
  const runners = new Set(lesson.steps.flatMap(step => (step.runner ? [step.runner] : [])));
  for (const step of lesson.steps) {
    // A code step's keys are its cases (check_code_cases): codeStepProblems checks them.
    if (step.ask.kind === 'code') {
      if (!keys.code?.[step.id]) problems.push(`no code key: ${step.id}`);
      if (keys.answers[step.id] !== undefined) problems.push(`${step.id}: a code step has no answers key`);
      continue;
    }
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

/** Every problem with the lesson's code steps (pycode-build.ts codeLessonProblems): `code` are the reference's runs,
 * `run` re-runs the starter and the model program, `bundled` is the text of every bundled file of the lesson. */
export function codeStepProblems(lesson: PyStepsLesson, keys: Keys, code: CodeOutputs, run: Runner, bundled: string): string[] {
  return lesson.steps.flatMap(step => (step.ask.kind === 'code' && keys.code?.[step.id]
    ? codeLessonProblems(step.ask, keys.code[step.id]!, code[step.id] ?? {}, run, bundled).map(problem => `${step.id}: ${problem}`) : []));
}

const sql =(text: string) => `'${text.replace(/'/g, "''")}'`;
const textArray = (items: readonly string[]) => (items.length ? `array[${items.map(sql).join(',')}]` : `'{}'::text[]`);

/** The lesson's lesson_step_keys rows (upsert by lesson and step); a code step's case and how rows follow in their own insert. */
export function keyRows(lesson: PyStepsLesson, outputs: Record<string, Recording>, keys: Keys, code: CodeOutputs = {}): string {
  const coded = lesson.steps.filter(step => step.ask.kind === 'code').map(step => codeKeyRows(keys.lessonUuid, step.id, keys.code![step.id]!, code[step.id]!));
  const rows = lesson.steps.filter(step => step.ask.kind !== 'code').map(step => {
    const runs = Object.fromEntries(Object.entries(keys.runs?.[step.id] ?? {}).map(([id, program]) => [id, { out: outputs[program]!.out, error: outputs[program]!.error }]));
    // Server-only rescue data (clarity list §4): a choice step's right ids, a console step's right output by line.
    const right = normalize(rightAnswer(keys, step.id, outputs));
    const typed = step.ask.kind === 'console';
    return `(${sql(keys.lessonUuid)}::uuid,${sql(step.id)},${sql(answerHash(right))},${step.points},${step.id === keys.gate},${sql(JSON.stringify(runs))}::jsonb,`
      + `${textArray(typed ? [] : right.split(','))},${textArray(typed ? right.split('\n') : [])})`;
  });
  // A step that is gone (renamed or removed) loses its key, so a stale gate can never block the lesson (Relief 07:57 #5);
  // its learners' answers go with it (lesson_step_answers references the key on delete cascade).
  const keep = [...lesson.steps.filter(step => step.ask.kind !== 'code').map(step => step.id), ...coded.flatMap(each => each.ids)].map(sql).join(',');
  const codeRows = coded.flatMap(each => each.rows);
  return `-- removed steps lose their keys; their answers cascade\ndelete from public.lesson_step_keys where lesson_id=${sql(keys.lessonUuid)}::uuid and step not in (${keep});\n`
    + `insert into public.lesson_step_keys(lesson_id,step,answer_hash,points,gate,runs,right_ids,right_lines) values\n${rows.join(',\n')}\non conflict(lesson_id,step) do update set answer_hash=excluded.answer_hash,points=excluded.points,gate=excluded.gate,runs=excluded.runs,right_ids=excluded.right_ids,right_lines=excluded.right_lines;`
    + (codeRows.length ? `\ninsert into public.lesson_step_keys(lesson_id,step,answer_hash,points,gate,runs,right_ids,right_lines,input,visible) values\n${codeRows.join(',\n')}\n`
      + 'on conflict(lesson_id,step) do update set answer_hash=excluded.answer_hash,points=excluded.points,gate=excluded.gate,runs=excluded.runs,right_ids=excluded.right_ids,right_lines=excluded.right_lines,input=excluded.input,visible=excluded.visible;' : '');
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
  // Each code step's reference, run on every case with CPython (a block lesson: the block runner Check uses), timed for
  // the check and saved without timings.
  const run: Runner = lesson.language === 'python' ? cpython : blockRunner(lesson.language);
  const code: CodeOutputs = Object.fromEntries(Object.entries((keys as Keys).code ?? {}).map(([step, each]) => [step, Object.fromEntries(each.cases.map(one => [one.id, run(each.reference, one.input)]))]));
  const runner = `${JSON.stringify(runnerTraces(lesson, outputs))}\n`;
  const bundled = [readFileSync(new URL(`src/pysteps/${id}.ts`, root), 'utf8'), readFileSync(new URL(`src/pysteps/${id}.programs.json`, root), 'utf8'), runner].join('\n');
  const problems = [...stepLessonProblems(lesson, programs, outputs, keys), ...codeStepProblems(lesson, keys, code, run, bundled)];
  if (problems.length) { console.error(problems.join('\n')); process.exit(1); }
  writeFileSync(new URL(`src/pysteps/${id}.runner.json`, root), runner);
  const saved = Object.fromEntries(Object.entries(code).map(([step, cases]) => [step, Object.fromEntries(Object.entries(cases).map(([one, { out, error }]) => [one, { out, error }]))]));
  if (Object.keys(saved).length || outputs.code) writeFileSync(new URL(`pysteps-keys/${id}.outputs.json`, root), `${JSON.stringify({ ...outputs, code: Object.keys(saved).length ? saved : undefined }, null, 1)}\n`);
  const seedUrl = new URL('../../supabase/seed/20_learning.sql', root);
  const seed = readFileSync(seedUrl, 'utf8'); const eol = seed.includes('\r\n') ? '\r\n' : '\n';
  const begin = `-- py-step keys ${id} (generated by courses/posn/scripts/py-steps-build.ts; do not edit)`, end = `-- end py-step keys ${id}`;
  const block = [begin, ...keyRows(lesson, outputs, keys, code).split('\n'), end].join(eol);
  const at = seed.indexOf(begin);
  // A new block goes before the rewards catalog (bootstrap-content.test pins that section to the end of the file).
  const rewards = seed.indexOf('-- Initial cosmetic catalog');
  const next = at >= 0 ? seed.slice(0, at) + block + seed.slice(seed.indexOf(end, at) + end.length) : `${seed.slice(0, rewards)}${block}${eol}${eol}${seed.slice(rewards)}`;
  writeFileSync(seedUrl, next);
  console.log(`${id}: ${lesson.steps.length} step keys (${Object.keys(code).length} code steps), ${Object.keys(runnerTraces(lesson, outputs)).length} runner traces, CPython ${outputs.python}`);
}
