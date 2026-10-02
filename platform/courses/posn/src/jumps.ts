// Replay jumps inside a round (E7): "Finish this loop" plays the rest of the innermost inner loop that is running.
// Pure: no React, no DOM. The replay still moves through seek() (seekTarget), so a jump never passes the gate's
// limit and stops ON an unanswered quiz stop.
import { roleOf } from './conditions.ts';
import { deriveRounds } from './trace-core.ts';
import type { CompiledTrace, TraceLesson } from './types.ts';

interface Loops {
  /** running[at]: the latest TRUE check of the innermost loop still running after `at` steps, else -1. */
  running: Int32Array;
  /** latest[at]: the latest loop check (true or false) in the first `at` steps, else the first one in the trace (-1: none). */
  latest: Int32Array;
  /** end[i], for a loop check i: its loop's next FALSE check (i itself when i is false), else -1. */
  end: Int32Array;
  /** The trace has at least one loop the button can finish (else the lesson shows no button). */
  any: boolean;
}
const cache = new WeakMap<CompiledTrace, WeakMap<TraceLesson, Loops>>();

/**
 * Loop checks here are the checks that read as 'loop' (roleOf), except a loop around the table's own rows (the for
 * around event rows, table.rowsWhen, or a loop of table.then whose passes are rows): finishing that would skip whole
 * rows, which Next row and End already do (2566m Q7). A loop runs from a TRUE check until a FALSE check of the same check (display line + checked text); of
 * the loops running at once, the one whose latest TRUE check came last is the innermost. Two inner loops can be open
 * at once: in 2563 Q3 the for on line 11 runs inside the for on line 9, inside the table's for on line 7, so the
 * button finishes line 11 first, then line 9 (jumps.test). Cached per trace and lesson, like loopRounds.
 */
function loops(lesson: TraceLesson, trace: CompiledTrace, code: string[]): Loops {
  let byLesson = cache.get(trace);
  if (!byLesson) cache.set(trace, (byLesson = new WeakMap()));
  const known = byLesson.get(lesson);
  if (known) return known;
  const steps = trace.steps; const n = steps.length;
  const key = (i: number) => `${steps[i].line}:${steps[i].hl[0]}:${steps[i].hl[1]}`;
  const isLoop = steps.map(step => step.kind === 'cond' && roleOf(lesson, code, step).role === 'loop');
  // A loop with a table row starting inside one of its runs (TRUE check ... its next FALSE check) is around the rows;
  // with sequential loops (E15, table.then) a row starts at the TRUE check itself.
  const rowStarts = deriveRounds(trace, lesson.table, code).rows.map(row => row.start); const around = new Set<string>();
  const falseAt = new Map<string, number>();
  for (let i = n - 1; i >= 0; i--) {
    if (!isLoop[i]) continue;
    if (!steps[i].cond) { falseAt.set(key(i), i); continue; }
    const stop = falseAt.get(key(i)) ?? n;
    if (rowStarts.some(start => start >= i && start < stop)) around.add(key(i));
  }
  // A loop that never runs (no TRUE check: an E15 loop with 0 passes) cannot be finished, so it gets no button.
  const ran = new Set(steps.flatMap((step, i) => (isLoop[i] && step.cond ? [key(i)] : [])));
  for (let i = 0; i < n; i++) if (isLoop[i] && (around.has(key(i)) || !ran.has(key(i)))) isLoop[i] = false;
  const running = new Int32Array(n + 1).fill(-1); const latest = new Int32Array(n + 1).fill(-1); const end = new Int32Array(n).fill(-1);
  const open = new Map<string, number>(); let top = -1; let last = isLoop.indexOf(true);
  latest[0] = last;
  for (let i = 0; i < n; i++) {
    if (isLoop[i]) {
      if (steps[i].cond) open.set(key(i), i); else open.delete(key(i));
      top = open.size ? Math.max(...open.values()) : -1; last = i;
    }
    running[i + 1] = top; latest[i + 1] = last;
  }
  const next = new Map<string, number>();
  for (let i = n - 1; i >= 0; i--) {
    if (!isLoop[i]) continue;
    if (!steps[i].cond) next.set(key(i), i);
    end[i] = next.get(key(i)) ?? -1;
  }
  const result = { running, latest, end, any: isLoop.includes(true) };
  byLesson.set(lesson, result);
  return result;
}

const clamp = (at: number, n: number) => Math.max(0, Math.min(at, n));

/**
 * Where "Finish this loop" lands after `at` steps: the step just after the next FALSE check of the innermost loop
 * that is running, so "… is false: this loop ends" has played and the lamp shows it. null when no such loop is
 * running: at the table's own loop level, before the first check, after the end.
 */
export function loopEnd(lesson: TraceLesson, trace: CompiledTrace, code: string[], at: number): number | null {
  const { running, end } = loops(lesson, trace, code);
  const check = running[clamp(at, trace.steps.length)];
  return check >= 0 && end[check] >= 0 ? end[check] + 1 : null;
}

/**
 * The replay's "Finish this loop (line N)" button after `at` steps, or null when the lesson has no loop the button
 * can finish (then there is no button at all, so the layout never changes while stepping). `to` = loopEnd (null: the button
 * is shown but disabled); `line` = the running loop's line, else the loop checked last, else the first loop checked.
 */
export function loopJump(lesson: TraceLesson, trace: CompiledTrace, code: string[], at: number): { line: number; to: number | null } | null {
  if (!lesson.conditions?.some(entry => entry.role === 'loop')) return null;
  const { running, latest, any } = loops(lesson, trace, code); const now = clamp(at, trace.steps.length);
  if (!any) return null;
  const check = running[now] >= 0 ? running[now] : latest[now];
  const line = check >= 0 ? trace.steps[check].line : lesson.conditions.find(entry => entry.role === 'loop')!.line;
  return { line, to: loopEnd(lesson, trace, code, at) };
}

export type ReplayActions = Record<'next' | 'back' | 'nextRound' | 'previousRound' | 'finishLoop' | 'start' | 'end', () => void>;
/**
 * The replay dialog's keys (the dialog ignores them while focus is in the quiz box or the slider). Shift+ArrowRight
 * is "Finish this loop" when the lesson has that button (`loop`), also while it is disabled; otherwise it is
 * ArrowRight (next step), as before.
 */
export function replayKey(key: string, loop: boolean, actions: ReplayActions): (() => void) | undefined {
  if (loop && key === 'ArrowRight') return actions.finishLoop;
  const keys: Record<string, () => void> = { ArrowRight: actions.next, ArrowLeft: actions.back, PageDown: actions.nextRound, PageUp: actions.previousRound, Home: actions.start, End: actions.end };
  return keys[key];
}
