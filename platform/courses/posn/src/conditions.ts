// Condition roles: what each checked condition in the trace means (the table's loop, another loop, an if or
// an else-if), read from lesson.conditions and the compiled trace. Pure: no React, no DOM, no copy.
import { hlText, isCheckOf, loopChain } from './trace-core.ts';
import type { CheckRef, CompiledTrace, Condition, LineSpan, TraceLesson, TraceStep } from './types.ts';

export type CheckRole =
  | { role: 'table' }                                  // the table's own loop: "round N runs" / "the loop ends"
  | { role: 'loop' }                                   // another loop (or the loop around event rows): "this loop runs pass n" / "this loop ends"
  | { role: 'if'; then: LineSpan; else?: LineSpan }    // if and else-if read the same
  | { role: 'check' };                                 // not declared: read neutrally ("… is true.")

/** The lesson's entry for a cond step: same display line and, when the entry gives one, the same checked text. */
export const conditionFor = (lesson: TraceLesson, code: string[], step: TraceStep): Condition | undefined =>
  lesson.conditions?.find(entry => entry.line === step.line && (entry.hl === undefined || entry.hl === hlText(code, step)));

export function roleOf(lesson: TraceLesson, code: string[], step: TraceStep): CheckRole {
  const entry = conditionFor(lesson, code, step);
  if (entry && entry.role !== 'loop') return entry.else === undefined ? { role: 'if', then: entry.then } : { role: 'if', then: entry.then, else: entry.else };
  const table = lesson.table;
  // With event rows (table.rowsWhen) the rows are not the loop's rounds, so its checks count passes like another loop;
  // with sequential loops (E15, table.then) so do the checks of every loop that takes a turn.
  if (loopChain(table).some(loop => step.line === loop.line && hlText(code, step) === loop.hl)) return table.rowsWhen || table.then ? { role: 'loop' } : { role: 'table' };
  return entry ? { role: 'loop' } : { role: 'check' };
}

/** [first, last] of a span. */
export const spanLines = (span: LineSpan): [number, number] => (typeof span === 'number' ? [span, span] : [span[0], span[1]]);
const within = (line: number, span: LineSpan) => { const [first, last] = spanLines(span); return line >= first && line <= last; };

const runs = new WeakMap<CompiledTrace, number[]>();
/**
 * For each cond step: which round of its own loop a TRUE check starts (1, 2, …), counted per check (display line +
 * checked text); 0 for a false check and for every other step. A count restarts after a false check of the same
 * check, and when a for-init on the same line ran right before it (the loop is entered again). Cached per trace.
 */
export function loopRounds(trace: CompiledTrace): number[] {
  const known = runs.get(trace);
  if (known) return known;
  const count = new Map<string, number>();
  const result = trace.steps.map((step, i) => {
    if (step.kind !== 'cond') return 0;
    const key = `${step.line}:${step.hl[0]}:${step.hl[1]}`;
    const previous = trace.steps[i - 1];
    const entered = previous?.kind === 'init' && previous.line === step.line;
    const n = step.cond ? (entered ? 0 : count.get(key) ?? 0) + 1 : 0;
    count.set(key, n);
    return n;
  });
  runs.set(trace, result);
  return result;
}

/**
 * Lesson-data problems with the checks, measured against the compiled trace (empty = fine):
 * a check with no role, an entry that matches no check, a span outside the printed code, or an if whose `then` /
 * `else` disagrees with what the compiled program ran next (checked only when that span holds a traced step at all).
 * For event rows (table.rowsWhen): each row check must be listed as an 'if' / 'else-if', be TRUE at least once, and
 * be checked only inside a round of the table's loop (after its TRUE check, before its next check).
 * E13: an at: 'exit' column's loop (line + code) and table.outer must be listed as a 'loop', and the table's loop must
 * be checked only inside a pass of table.outer, so every row belongs to a band.
 * E15 (table.then): not with table.outer; each loop is checked in the trace, its last check is FALSE (a loop left by
 * break would never end), and it is first checked after the loop before it has ended (one after another, never
 * nested); row checks lie inside a pass of one of them; a column's `loops` name loops of the chain, and only there.
 */
export function conditionProblems(lesson: TraceLesson, trace: CompiledTrace, code: string[]): string[] {
  const problems: string[] = [];
  const traced = (span: LineSpan) => trace.steps.some(step => within(step.line, span));
  const top = lesson.firstLine ?? 1;
  const listedLoop = (check: CheckRef) => lesson.conditions?.some(item => item.role === 'loop' && item.line === check.line && (item.hl === undefined || item.hl === check.hl));
  const { round, outer, then } = lesson.table; const chain = loopChain(lesson.table);
  const isChain = (step: TraceStep) => chain.some(loop => isCheckOf(code, step, loop));
  for (const column of lesson.table.columns.filter(item => item.at === 'exit')) {
    const name = `exit column "${column.id}" (line ${column.line} "${column.code}")`;
    if (chain.some(loop => column.line === loop.line && column.code === loop.hl)) problems.push(`${name}: this is the table's own loop; name an inner loop`);
    else if (!listedLoop({ line: column.line, hl: column.code })) problems.push(`${name}: list this inner loop in lesson.conditions as a 'loop'`);
  }
  if (then) {
    if (outer) problems.push('table.then (sequential loops) cannot be combined with table.outer');
    let ended = -1;
    chain.forEach((loop, k) => {
      const name = `loop line ${loop.line} "${loop.hl}"`;
      const checks = trace.steps.flatMap((step, i) => (isCheckOf(code, step, loop) ? [i] : []));
      if (!checks.length) { problems.push(`${name}: no check in the trace matches this loop`); return; }
      if (k > 0 && checks[0] < ended) problems.push(`${name}: step ${checks[0]} checks it before the loop on line ${chain[k - 1].line} has ended; the loops of table.then run one after another`);
      if (trace.steps[checks.at(-1)!].cond) problems.push(`${name}: its last check is true, so the loop never ends (a loop left by break is not supported)`);
      ended = checks.at(-1)!;
    });
  }
  for (const column of lesson.table.columns.filter(item => item.loops)) {
    const name = `column "${column.id}"`;
    if (!then) problems.push(`${name}: loops is only for sequential loops (table.then)`);
    else if (!column.loops!.length || column.loops!.some(k => !Number.isInteger(k) || k < 0 || k >= chain.length)) problems.push(`${name}: loops must name loops 0 to ${chain.length - 1} of table.round and table.then`);
  }
  if (outer) {
    const name = `outer loop line ${outer.line} "${outer.hl}"`;
    if (!listedLoop(outer)) problems.push(`${name}: list it in lesson.conditions as a 'loop'`);
    let inOuter = false;
    trace.steps.forEach((step, i) => {
      if (isCheckOf(code, step, outer)) inOuter = !!step.cond;
      else if (isCheckOf(code, step, round) && !inOuter) problems.push(`${name}: step ${i} checks the table's loop outside a pass of the outer loop`);
    });
  }
  for (const check of lesson.table.rowsWhen ?? []) {
    const name = `row check line ${check.line} "${check.hl}"`;
    const entry = lesson.conditions?.find(item => item.line === check.line && (item.hl === undefined || item.hl === check.hl));
    if (!entry || entry.role === 'loop') problems.push(`${name}: list it in lesson.conditions as an 'if' or 'else-if'`);
    if (!trace.steps.some(step => step.cond && isCheckOf(code, step, check))) problems.push(`${name}: never TRUE in the trace, so it makes no row`);
    let inLoop = false;
    const where = then ? `a pass of the loops on lines ${chain.map(loop => loop.line).join(', ')}` : `a round of the loop on line ${round.line}`;
    trace.steps.forEach((step, i) => {
      if (isChain(step)) inLoop = !!step.cond;
      else if (isCheckOf(code, step, check) && !inLoop) problems.push(`${name}: step ${i} is checked outside ${where}`);
    });
  }
  for (const entry of lesson.conditions ?? []) {
    const name = `line ${entry.line}${entry.hl === undefined ? '' : ` "${entry.hl}"`}`;
    if (!trace.steps.some(step => step.kind === 'cond' && conditionFor({ ...lesson, conditions: [entry] }, code, step)))
      problems.push(`${name}: no check in the trace matches this entry`);
    if (entry.role === 'loop') continue;
    for (const span of entry.else === undefined ? [entry.then] : [entry.then, entry.else]) {
      const [first, last] = spanLines(span);
      if (!(first >= top && last <= code.length && first <= last)) problems.push(`${name}: lines ${first}-${last} are not in the code`);
    }
  }
  trace.steps.forEach((step, i) => {
    if (step.kind !== 'cond') return;
    const role = roleOf(lesson, code, step); const name = `step ${i}, line ${step.line} "${hlText(code, step)}"`;
    if (role.role === 'check') { problems.push(`${name}: this check has no role (add it to lesson.conditions)`); return; }
    const next = trace.steps[i + 1];
    if (role.role !== 'if' || !next) return;
    if (step.cond && traced(role.then) && !within(next.line, role.then)) problems.push(`${name}: true, but line ${next.line} runs next, not the then-lines`);
    if (!step.cond && within(next.line, role.then)) problems.push(`${name}: false, but a then-line (${next.line}) runs next`);
    if (!step.cond && role.else !== undefined && traced(role.else) && !within(next.line, role.else)) problems.push(`${name}: false, but line ${next.line} runs next, not the else-lines`);
  });
  return problems;
}
