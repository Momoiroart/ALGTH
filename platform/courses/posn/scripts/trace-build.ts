// Turns one MSVC-instrumented run (exams/<id>.*) into src/traces/<id>.trace.json.
// buildTrace() is pure so the CI test can re-derive the committed JSON from the committed evidence
// without a compiler. Run on a Windows dev machine after exams\build.bat:
//   node --experimental-strip-types scripts/trace-build.ts posn-2560-q1
// Line numbers: every record names a line AS PRINTED on the paper. A paper that numbers its code from line 7 or 8
// (lines above it cropped) says so in exams/<id>.first-line (one number, e.g. 8); the trace then carries
// firstLine and the lesson must set the same TraceLesson.firstLine. No file = the code starts at line 1.
// Recording rule (E8): a step that only changes a variable by ++, -- or op= (x++; ++x; x--; sum += x; n -= k)
// is an 'update' step on its own printed line, also inside a loop body (a body x++ is not the loop's own update,
// which is recorded on the for line). Recording one as 'assign' fails the build.
// Budget (E7): a trace over MAX_TRACE_STEPS steps or MAX_TRACE_BYTES bytes of JSON fails the build.
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { COMPOUND, INCREMENT, MAX_TRACE_BYTES, MAX_TRACE_STEPS } from '../src/trace-core.ts';

export type CValue = { t: 'unset' } | { t: 'int'; v: number } | { t: 'char'; v: number };
export type StepKind = 'decl' | 'init' | 'cond' | 'update' | 'assign' | 'out' | 'wait';
export interface TraceStep { line: number; hl: [number, number]; kind: StepKind; set?: Record<string, CValue>; cond?: boolean; out?: string }
export interface CompiledTrace {
  id: string; compiler: string; flags: string;
  sha256: { display: string; clean: string; trace: string };
  /** The printed number of the first display line, when it is not 1 (E5). */
  firstLine?: number;
  stdout: string; vars: string[]; steps: TraceStep[];
}
export interface TraceEvidence {
  id: string; display: string; clean: string; twin: string; cleanOut: string; twinOut: string; events: string;
  compiler: string; cleanLog: string; twinLog: string; paperLog: string;
  /** exams/<id>.first-line: the printed number of the first display line (default 1). */
  firstLine?: string;
}

const KINDS: readonly StepKind[] = ['decl', 'init', 'cond', 'update', 'assign', 'out', 'wait'];
/** CRLF -> LF, so hashes and comparisons do not depend on git's autocrlf or on MSVC's text-mode stdout. */
export const lf = (text: string) => text.replace(/\r\n?/g, '\n');
const sha = (text: string) => createHash('sha256').update(lf(text)).digest('hex').slice(0, 16);
const unhex = (hex: string) => (hex === '-' ? '' : Buffer.from(hex, 'hex').toString('latin1'));
const fail = (id: string, why: string): never => { throw new Error(`${id}: ${why}`); };

export function buildTrace(e: TraceEvidence): CompiledTrace {
  const display = lf(e.display).replace(/\n$/, '').split('\n');
  const first = e.firstLine === undefined ? 1 : Number(e.firstLine.trim());
  if (!Number.isInteger(first) || first < 1) fail(e.id, `${e.id}.first-line must hold one whole number >= 1, not "${e.firstLine}"`);
  const stdout = lf(e.cleanOut);
  if (lf(e.twinOut) !== stdout) fail(e.id, 'the instrumented twin printed something different from the clean program');
  // Clean builds must be warning-free: cl echoes only the source file name.
  if (lf(e.cleanLog).trim() !== `${e.id}.c`) fail(e.id, `clean compile is not warning-free: ${e.cleanLog.trim()}`);
  if (lf(e.twinLog).trim() !== `${e.id}.trace.c`) fail(e.id, `twin compile is not warning-free: ${e.twinLog.trim()}`);
  // The code as printed must at least compile (old Turbo C style: conio.h/getch give C4996 warnings only).
  if (/\berror\b/i.test(e.paperLog)) fail(e.id, `the code as printed does not compile: ${e.paperLog.trim()}`);
  const span = (line: number, hl: string): [number, number] => {
    const text = display[line - first] ?? fail(e.id, `no printed line ${line} (the code is printed as lines ${first}-${first + display.length - 1})`);
    const at = text.indexOf(hl);
    if (!hl || at < 0) fail(e.id, `"${hl}" is not on printed line ${line}: ${text}`);
    return [at, at + hl.length];
  };
  const vars: string[] = []; const steps: TraceStep[] = [];
  for (const raw of lf(e.events).split('\n').filter(Boolean)) {
    const [tag, line, ...rest] = raw.split(' ');
    if (tag === 'O') {
      const [hl, text] = rest;
      steps.push({ line: Number(line), hl: span(Number(line), unhex(hl)), kind: 'out', out: lf(unhex(text)) });
      continue;
    }
    if (tag !== 'S') fail(e.id, `unknown event line: ${raw}`);
    const [kind, hl, ...values] = rest as [StepKind, string, ...string[]];
    if (!KINDS.includes(kind) || kind === 'out') fail(e.id, `unknown step kind ${kind}`);
    const step: TraceStep = { line: Number(line), hl: span(Number(line), unhex(hl)), kind };
    if (kind === 'assign' && (INCREMENT.test(unhex(hl)) || COMPOUND.test(unhex(hl))))
      fail(e.id, `line ${line} "${unhex(hl)}" changes a variable by ++, -- or op=: record it as an 'update' step`);
    for (const token of values) {
      if (token.startsWith('cond=')) { step.cond = token === 'cond=1'; continue; }
      const [name, typed] = token.split('='); const [t, v] = typed.split(':');
      if (!vars.includes(name)) vars.push(name);
      (step.set ??= {})[name] = t === 'u' ? { t: 'unset' } : { t: t === 'c' ? 'char' : 'int', v: Number(v) };
    }
    steps.push(step);
  }
  const printed = steps.filter(step => step.kind === 'out').map(step => step.out).join('');
  if (printed !== stdout) fail(e.id, 'the out steps do not add up to stdout');
  if (steps.length > MAX_TRACE_STEPS) fail(e.id, `${steps.length} steps is over the replay budget (${MAX_TRACE_STEPS}); shorten the program or split the question`);
  const trace: CompiledTrace = {
    id: e.id, compiler: e.compiler.trim(), flags: '/TC /W3 /Od',
    sha256: { display: sha(e.display), clean: sha(e.clean), trace: sha(e.twin) },
    ...(first === 1 ? {} : { firstLine: first }),
    stdout, vars, steps,
  };
  const bytes = traceBytes(trace);
  if (bytes > MAX_TRACE_BYTES) fail(e.id, `${bytes} bytes of trace JSON is over the replay budget (${MAX_TRACE_BYTES}); shorten the program or split the question`);
  return trace;
}
/** The size of a trace as src/traces/<id>.trace.json holds it (UTF-8, without the final newline). */
export const traceBytes = (trace: CompiledTrace) => Buffer.byteLength(JSON.stringify(trace), 'utf8');

/** Reads exams/<id>.* relative to the package root. */
export function readEvidence(root: URL, id: string): TraceEvidence {
  const read = (file: string) => readFileSync(new URL(`exams/${file}`, root), 'latin1');
  const firstLine = existsSync(new URL(`exams/${id}.first-line`, root)) ? read(`${id}.first-line`) : undefined;
  return {
    id, display: read(`${id}.display.txt`), clean: read(`${id}.c`), twin: read(`${id}.trace.c`),
    cleanOut: read(`${id}.out`), twinOut: read(`${id}.trace.out`), events: read(`${id}.events`),
    compiler: read('compiler-version.txt'), cleanLog: read(`${id}.log`), twinLog: read(`${id}.trace.log`), paperLog: read(`${id}.paper.log`),
    ...(firstLine === undefined ? {} : { firstLine }),
  };
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const root = new URL('../', import.meta.url);
  for (const id of process.argv.slice(2)) {
    const trace = buildTrace(readEvidence(root, id));
    writeFileSync(new URL(`src/traces/${id}.trace.json`, root), `${JSON.stringify(trace)}\n`);
    console.log(`${id}: ${trace.steps.length} steps, vars ${trace.vars.join(',')}, stdout ${JSON.stringify(trace.stdout)}`);
  }
}
