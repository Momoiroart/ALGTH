// Turns one recorded CPython run (exams/<id>.events from scripts/py-trace.py) into src/traces/<id>.trace.json, the
// Python twin of trace-build.ts. buildPyTrace() is pure, so the CI test re-derives the committed JSON from the committed
// evidence without Python (as it does for C without a compiler). Record on a dev machine, then build:
//   python -I scripts/py-trace.py posn1-68-q33
//   node --experimental-strip-types scripts/py-trace-build.ts posn1-68-q33
// The program that ran is the paper's code as printed (exams/<id>.display.txt): there is no separate clean copy. Step
// kinds come from Python's parser in the recorder (decl, assign, update, cond, jump, out); values add Python's str,
// bool, float and list to C's int. Every record names a printed line, and the highlight is the statement's own text.
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { MAX_TRACE_BYTES, MAX_TRACE_STEPS } from '../src/trace-core.ts';
import type { CompiledTrace, CValue, StepKind, TraceStep } from '../src/types.ts';
import { lf, traceBytes } from './trace-build.ts';

export interface PyTraceEvidence { id: string; display: string; events: string; out: string; interpreter: string }

const KINDS: readonly StepKind[] = ['decl', 'cond', 'update', 'assign', 'jump'];
const sha = (text: string) => createHash('sha256').update(lf(text)).digest('hex').slice(0, 16);
const utf8 = (hex: string) => Buffer.from(hex, 'hex').toString('utf8');
const fail = (id: string, why: string): never => { throw new Error(`${id}: ${why}`); };

/** One recorded value: i:<int> f:<repr> b:<0|1> s:<hex> l:<hex JSON list of encoded items> u. */
export function pyValue(id: string, token: string): CValue {
  const at = token.indexOf(':'); const t = at < 0 ? token : token.slice(0, at); const v = at < 0 ? '' : token.slice(at + 1);
  if (t === 'u') return { t: 'unset' };
  if (t === 'i') { const n = Number(v); if (!Number.isSafeInteger(n)) fail(id, `int ${v} is outside the safe range`); return { t: 'int', v: n }; }
  if (t === 'f') return { t: 'float', v: Number(v) };
  if (t === 'b') return { t: 'bool', v: v === '1' };
  if (t === 's') return { t: 'str', v: utf8(v) };
  if (t === 'l') return { t: 'list', v: (JSON.parse(utf8(v)) as string[]).map(item => pyValue(id, item)) };
  return fail(id, `unknown value type in "${token}"`);
}

export function buildPyTrace(e: PyTraceEvidence): CompiledTrace {
  const display = lf(e.display).replace(/\n$/, '').split('\n');
  const stdout = lf(e.out);
  const span = (line: number, hl: string): [number, number] => {
    const text = display[line - 1] ?? fail(e.id, `no printed line ${line} (the code is printed as lines 1-${display.length})`);
    const at = text.indexOf(hl);
    if (!hl || at < 0) fail(e.id, `"${hl}" is not on printed line ${line}: ${text}`);
    return [at, at + hl.length];
  };
  const vars: string[] = []; const steps: TraceStep[] = [];
  for (const raw of lf(e.events).split('\n').filter(Boolean)) {
    const [tag, line, ...rest] = raw.split(' ');
    if (tag === 'O') {
      const [hl, text] = rest;
      steps.push({ line: Number(line), hl: span(Number(line), utf8(hl)), kind: 'out', out: utf8(text ?? '') });
      continue;
    }
    if (tag !== 'S') fail(e.id, `unknown event line: ${raw}`);
    const [kind, hl, ...values] = rest as [StepKind, string, ...string[]];
    if (!KINDS.includes(kind)) fail(e.id, `unknown step kind ${kind}`);
    const step: TraceStep = { line: Number(line), hl: span(Number(line), utf8(hl)), kind };
    for (const token of values) {
      if (token.startsWith('cond=')) { step.cond = token === 'cond=1'; continue; }
      const at = token.indexOf('='); const name = token.slice(0, at);
      if (!name) fail(e.id, `no variable name in "${token}"`);
      if (!vars.includes(name)) vars.push(name);
      (step.set ??= {})[name] = pyValue(e.id, token.slice(at + 1));
    }
    if (kind === 'cond' && step.cond === undefined) fail(e.id, `line ${line}: a check without cond=`);
    steps.push(step);
  }
  const printed = steps.filter(step => step.kind === 'out').map(step => step.out).join('');
  if (printed !== stdout) fail(e.id, 'the print steps do not add up to what the program printed');
  if (steps.length > MAX_TRACE_STEPS) fail(e.id, `${steps.length} steps is over the replay budget (${MAX_TRACE_STEPS}); shorten the program or split the question`);
  const trace: CompiledTrace = {
    id: e.id, compiler: e.interpreter.trim(), flags: 'python -I',
    sha256: { display: sha(e.display), clean: sha(e.display), trace: sha(e.events) },
    stdout, vars, steps,
  };
  const bytes = traceBytes(trace);
  if (bytes > MAX_TRACE_BYTES) fail(e.id, `${bytes} bytes of trace JSON is over the replay budget (${MAX_TRACE_BYTES})`);
  return trace;
}

/** Reads exams/<id>.display.txt, .events, .out and .pylog relative to the package root. */
export function readPyEvidence(root: URL, id: string): PyTraceEvidence {
  const read = (file: string) => readFileSync(new URL(`exams/${file}`, root), 'utf8');
  return { id, display: read(`${id}.display.txt`), events: read(`${id}.events`), out: read(`${id}.out`), interpreter: read(`${id}.pylog`) };
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const root = new URL('../', import.meta.url);
  for (const id of process.argv.slice(2)) {
    const trace = buildPyTrace(readPyEvidence(root, id));
    writeFileSync(new URL(`src/traces/${id}.trace.json`, root), `${JSON.stringify(trace)}\n`);
    console.log(`${id}: ${trace.steps.length} steps, vars ${trace.vars.join(',')}, stdout ${JSON.stringify(trace.stdout)}`);
  }
}
