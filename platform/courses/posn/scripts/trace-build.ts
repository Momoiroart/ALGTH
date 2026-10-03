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
// Misprints (E18): a paper whose code does not compile as printed declares each misprint in exams/<id>.misprint; the
// trace carries them, and the player says how the program reads them (checkPaper).
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { COMPOUND, INCREMENT, MAX_TRACE_BYTES, MAX_TRACE_STEPS } from '../src/trace-core.ts';

/** 'hidden' is never built: it is the player's masked view of a boxed variable (E21, src/box.ts maskBoxes). */
export type CValue = { t: 'unset' } | { t: 'int'; v: number } | { t: 'char'; v: number } | { t: 'hidden' };
export type StepKind = 'decl' | 'init' | 'cond' | 'update' | 'assign' | 'out' | 'wait';
export interface TraceStep { line: number; hl: [number, number]; kind: StepKind; set?: Record<string, CValue>; cond?: boolean; out?: string }
/** E18: on printed line `line` the paper prints `printed` where the program has `intended` (2561 Q5's "= =" for ==). */
export interface Misprint { line: number; printed: string; intended: string }
export interface CompiledTrace {
  id: string; compiler: string; flags: string;
  sha256: { display: string; clean: string; trace: string };
  /** The printed number of the first display line, when it is not 1 (E5). */
  firstLine?: number;
  stdout: string; vars: string[]; steps: TraceStep[];
  /** E18: the paper's declared misprints (exams/<id>.misprint), when it has any. */
  misprints?: Misprint[];
}
export interface TraceEvidence {
  id: string; display: string; clean: string; twin: string; cleanOut: string; twinOut: string; events: string;
  compiler: string; cleanLog: string; twinLog: string; paperLog: string;
  /** exams/<id>.first-line: the printed number of the first display line (default 1). */
  firstLine?: string;
  /**
   * E18: exams/<id>.misprint (one "line|printed|intended" a row), exams/<id>.paper-fixed.txt (the printed code with
   * those misprints fixed) and its compile log, exams/<id>.paper-fixed.log.
   */
  misprint?: string; paperFixed?: string; paperFixedLog?: string;
}

/**
 * E18: the paper's code as printed must compile (old Turbo C style: conio.h/getch give C4996 warnings only), unless it
 * has declared misprints. Then every compile error of the printed code is on a misprint's line, every misprint's line
 * has one (only a misprint that breaks the code may be read differently), each printed text is on its line exactly
 * once, fixing them gives exactly paper-fixed.txt, and that copy compiles.
 */
function checkPaper(e: TraceEvidence, display: string[], first: number): Misprint[] {
  if (e.misprint === undefined) {
    if (/\berror\b/i.test(e.paperLog)) fail(e.id, `the code as printed does not compile: ${e.paperLog.trim()}`);
    return [];
  }
  const misprints = lf(e.misprint).split('\n').filter(Boolean).map(row => {
    const [line, printed, intended, ...rest] = row.split('|');
    if (rest.length || !printed || intended === undefined || !/^\d+$/.test(line)) fail(e.id, `${e.id}.misprint: "${row}" is not line|printed|intended`);
    return { line: Number(line), printed, intended };
  });
  if (!misprints.length) fail(e.id, `${e.id}.misprint declares no misprint`);
  if (e.paperFixed === undefined || e.paperFixedLog === undefined) fail(e.id, `a misprint needs ${e.id}.paper-fixed.txt and its compile log`);
  const errors = [...lf(e.paperLog).matchAll(/\((\d+)\)\s*:\s*(?:fatal )?error\b/gi)].map(match => Number(match[1]) - 1 + first);
  const stray = errors.filter(line => !misprints.some(misprint => misprint.line === line));
  if (stray.length) fail(e.id, `the code as printed has errors on lines with no declared misprint: ${[...new Set(stray)].join(', ')}`);
  const fixed = [...display];
  for (const misprint of misprints) {
    if (!errors.includes(misprint.line)) fail(e.id, `line ${misprint.line} compiles as printed, so "${misprint.printed}" may not be read as a misprint`);
    const text = fixed[misprint.line - first];
    if (text === undefined || text.split(misprint.printed).length !== 2) fail(e.id, `misprint "${misprint.printed}" is not on printed line ${misprint.line} exactly once`);
    fixed[misprint.line - first] = text.replace(misprint.printed, misprint.intended);
  }
  if (fixed.join('\n') !== lf(e.paperFixed!).replace(/\n$/, '')) fail(e.id, `${e.id}.paper-fixed.txt is not the printed code with exactly its declared misprints fixed`);
  if (/\berror\b/i.test(e.paperFixedLog!)) fail(e.id, `the printed code with its misprints fixed does not compile: ${e.paperFixedLog!.trim()}`);
  return misprints;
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
  // The code as printed must at least compile, or fail only where it has a declared misprint (E18, checkPaper).
  const misprints = checkPaper(e, display, first);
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
    ...(misprints.length ? { misprints } : {}),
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
  const optional = (file: string) => (existsSync(new URL(`exams/${file}`, root)) ? read(file) : undefined);
  const firstLine = optional(`${id}.first-line`);
  const misprint = optional(`${id}.misprint`); const paperFixed = optional(`${id}.paper-fixed.txt`); const paperFixedLog = optional(`${id}.paper-fixed.log`);
  return {
    id, display: read(`${id}.display.txt`), clean: read(`${id}.c`), twin: read(`${id}.trace.c`),
    cleanOut: read(`${id}.out`), twinOut: read(`${id}.trace.out`), events: read(`${id}.events`),
    compiler: read('compiler-version.txt'), cleanLog: read(`${id}.log`), twinLog: read(`${id}.trace.log`), paperLog: read(`${id}.paper.log`),
    ...(firstLine === undefined ? {} : { firstLine }),
    ...(misprint === undefined ? {} : { misprint }),
    ...(paperFixed === undefined ? {} : { paperFixed }),
    ...(paperFixedLog === undefined ? {} : { paperFixedLog }),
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
