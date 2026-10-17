// One plain sentence per replayed step, in English or Thai, built only from compiled trace values. With a box in the
// code (E17) the player passes the boxed lesson and trace (box.ts boxed), so every {hl} and {filled} shows □. E21: a
// value the masked trace hides (box.ts maskBoxes) is never said: its step says the value is hidden.
import { BOX } from './box.ts';
import { roleOf, loopRounds, spanLines, type CheckRole } from './conditions.ts';
import { narrationCopy, playerCopy } from './copy.ts';
import { before, COMPOUND, fill, hlText, INCREMENT, isCheckOf, lessonLines, literal, states, substitute, type Rounds, type State } from './trace-core.ts';
import type { CompiledTrace, LineSpan, Locale, TraceLesson } from './types.ts';

/** Which round (0-based) a step belongs to, or -1 before the first round / after the loop. */
export function roundOf(rounds: Rounds, i: number) {
  return rounds.rows.findIndex(round => i >= round.start && i <= round.end);
}

/**
 * A checked condition at step i: its role, and the values its sentence and lamp are filled with. inner: with
 * table.outer (E13 bands), the table's loop is false here, which ends only this pass of it ({outerVar} = {outer}).
 */
function readCheck(lesson: TraceLesson, trace: CompiledTrace, rounds: Rounds, code: string[], i: number, all: State[]) {
  const step = trace.steps[i]; const role = roleOf(lesson, code, step); const outer = lesson.table.outer;
  const hl = hlText(code, step).replace(/;\s*$/, '');
  const round = role.role === 'table' ? roundOf(rounds, i) + 1 : role.role === 'loop' ? loopRounds(trace)[i] : 0;
  const inner = !!outer && !step.cond && isCheckOf(code, step, lesson.table.round);
  return {
    role, cond: !!step.cond, inner,
    values: { line: step.line, hl, filled: substitute(hl, before(all, i)), round, outerVar: outer?.var ?? '', outer: outer ? literal(all[i][outer.var]) : '' },
  };
}

/** "line 9 runs" / "lines 9–11 are skipped" (Thai: "ทำบรรทัด 9" / "ข้ามบรรทัด 9–11"). */
function lineSpan(locale: Locale, span: LineSpan, verb: 'runs' | 'skip') {
  const t = narrationCopy[locale]; const [from, to] = spanLines(span);
  return from === to ? fill(verb === 'runs' ? t.runsOne : t.skipOne, { n: from }) : fill(verb === 'runs' ? t.runsMany : t.skipMany, { from, to });
}
/** The {then} / {else} values of an if or else-if check. */
function branch(locale: Locale, role: Extract<CheckRole, { role: 'if' }>, cond: boolean): { then: string; else?: string } {
  if (cond) return { then: lineSpan(locale, role.then, 'runs') };
  return role.else === undefined ? { then: lineSpan(locale, role.then, 'skip') } : { then: lineSpan(locale, role.then, 'skip'), else: lineSpan(locale, role.else, 'runs') };
}
/** The template for an if check: true, false, or false with an else that runs. */
const ifKey = <K extends string>(cond: boolean, parts: { else?: string }, keys: [K, K, K]) => (cond ? keys[0] : parts.else === undefined ? keys[1] : keys[2]);

/** An operand that needs no brackets when it follows another operator: a name, a number, a[i] or 'c'. */
const simple = (expression: string) => /^(?:[A-Za-z_]\w*(?:\[[^\]]*\])?|\d+|'(?:\\.|[^'\\])')$/.test(expression.trim());
/**
 * lhs op= rhs (E8) read as what it means: "sum += x means sum = sum + x, so sum = 3 + 4 = 7". A rhs that is more than
 * one operand is bracketed (n -= x - 1 means n = n - (x - 1)), and so is a negative value (sum = 0 + (-1), never 0 + -1).
 * Exported for its unit test.
 */
export function compound(hl: string, old: State) {
  const [, lhs, op, rhs] = COMPOUND.exec(hl)!;
  const wrap = (text: string) => (simple(rhs) ? text : `(${text})`);
  const filled = substitute(rhs, old);
  return { lhs, op, rhs: wrap(rhs), filled: simple(rhs) && filled.trim().startsWith('-') ? `(${filled})` : wrap(filled) };
}
/**
 * E8: a step inside the table's loop body that changes the loop's own variable (a body x++), when the loop's own
 * update (the 'update' step on the loop's line) still runs before its next check: that update, else -1. Only for
 * table.round: no lesson changes a later E15 loop's variable in its body (a lesson that does brings its fixture).
 */
function ownUpdate(lesson: TraceLesson, trace: CompiledTrace, code: string[], i: number): number {
  const round = lesson.table.round; const step = trace.steps[i];
  if ((step.kind !== 'update' && step.kind !== 'assign') || step.line === round.line || !step.set?.[round.var]) return -1;
  for (let j = i + 1; j < trace.steps.length; j++) {
    const next = trace.steps[j];
    if (isCheckOf(code, next, round)) return -1;
    if (next.kind === 'update' && next.line === round.line && next.set?.[round.var]) return j;
  }
  return -1;
}

/** The printed line of the while/for that holds `line` in a Python program (the nearest header indented less). */
export function enclosingLoop(code: string[], line: number): number {
  const indent = (text: string) => text.length - text.trimStart().length;
  const own = indent(code[line - 1] ?? '');
  for (let at = line - 1, limit = own; at >= 1; at--) {
    const text = code[at - 1] ?? ''; if (!text.trim()) continue;
    const depth = indent(text); if (depth >= limit) continue;
    if (/^\s*(while|for)\b/.test(text)) return at;
    limit = depth;
  }
  return line;
}

export function narrate(lesson: TraceLesson, trace: CompiledTrace, rounds: Rounds, i: number, locale: Locale, all: State[] = states(trace)): string {
  const t = narrationCopy[locale]; const code = lessonLines(lesson); const step = trace.steps[i];
  const hl = hlText(code, step).replace(/;\s*$/, ''); const old = before(all, i); const now = all[i];
  const changed = Object.keys(step.set ?? {})[0] ?? '';
  // A char value is written like C writes it ('Z' to '['), so "from Z to [" never reads as broken code.
  const base = { line: step.line, hl, var: changed, old: literal(old[changed]), new: literal(now[changed]) };
  let sentence: string;
  switch (step.kind) {
    case 'decl': sentence = lesson.narration.decl?.[locale] ?? fill(t.decl, base); break;
    case 'init': sentence = fill(now[changed]?.t === 'hidden' ? t.hidden : t.init, base); break;
    case 'cond': {
      const { role, cond, inner, values } = readCheck(lesson, trace, rounds, code, i, all);
      if (inner) sentence = fill(t.condFalseInner, values);
      else if (role.role === 'table') sentence = fill(cond ? t.condTrue : t.condFalse, values);
      else if (role.role === 'loop') sentence = fill(cond ? t.loopTrue : t.loopFalse, values);
      else if (role.role === 'if') {
        const parts = branch(locale, role, cond);
        sentence = fill(t[ifKey(cond, parts, ['ifTrue', 'ifFalse', 'ifFalseElse'])], { ...values, ...parts });
      } else sentence = fill(cond ? t.checkTrue : t.checkFalse, values);
      break;
    }
    // x++ changes x; x += k reads as what it means (E8), whether it was recorded as an update or an assignment.
    case 'update': case 'assign': {
      if (now[changed]?.t === 'hidden') { sentence = fill(t.hidden, base); break; }
      if (COMPOUND.test(hl)) { sentence = fill(t.compound, { ...base, ...compound(hl, old) }); break; }
      if (step.kind === 'update' || INCREMENT.test(hl)) { sentence = fill(t.update, base); break; }
      const [lhs, rhs] = hl.split(/(?<![<>=!])=(?!=)/).map(part => part.trim());
      const filled = substitute(rhs, old);
      // A plain copy (m = x;) reads like a first value, "m = x puts 0 in m", never the doubled "m = 0 = 0"; so does a
      // box (E17: "y = □ puts 4 in y", never "y = □ = 4").
      sentence = filled === base.new || rhs.includes(BOX) ? fill(t.init, base) : fill(t.assign, { ...base, lhs, filled });
      break;
    }
    // A printed space is shown as · (like the answer box's "Show spaces"), so a lone space is never invisible; the
    // sentence then says what · means (the Screen box beside it shows real, invisible spaces).
    case 'out': {
      const out = step.out ?? '';
      const python = lesson.language === 'python';
      sentence = fill(out.includes(' ') ? (python ? t.outSpacesPy : t.outSpaces) : python ? t.outPy : t.out, { ...base, text: out.replace(/ /g, '·').replace(/\n/g, '↵') });
      break;
    }
    case 'wait': sentence = fill(t.wait, base); break;
    // Python's continue, break and pass: where the run goes next (the loop that holds the line, by its indentation).
    case 'jump': {
      const loop = enclosingLoop(code, step.line);
      sentence = fill(hl === 'continue' ? t.jumpContinue : hl === 'break' ? t.jumpBreak : t.jumpPass, { ...base, loop });
      break;
    }
  }
  // A body x++ is not the loop's own x++: say that the loop's own update still comes (E8).
  const own = ownUpdate(lesson, trace, code, i);
  if (own >= 0) sentence = `${sentence} ${fill(t.bodyUpdate, { own: hlText(code, trace.steps[own]).replace(/;\s*$/, ''), ownLine: trace.steps[own].line })}`;
  const note = lesson.lineNotes[step.line]?.[locale];
  return note ? `${sentence} ${note}` : sentence;
}

export interface Lamp { step: number; state: boolean; label: string; text: string }
/**
 * The replay's check lamp after `at` steps have run: the latest checked condition of any kind, labelled by its role
 * ("Loop check" for the table's loop, "Loop check, line 8" for another loop, "Check, line 9" for an if).
 * null before the first check.
 */
export function checkLamp(lesson: TraceLesson, trace: CompiledTrace, rounds: Rounds, at: number, locale: Locale, all: State[] = states(trace)): Lamp | null {
  let i = Math.min(at, trace.steps.length) - 1;
  while (i >= 0 && trace.steps[i].kind !== 'cond') i--;
  if (i < 0) return null;
  const t = playerCopy(locale, lesson); const code = lessonLines(lesson);
  const { role, cond, inner, values } = readCheck(lesson, trace, rounds, code, i, all);
  switch (role.role) {
    case 'table': return { step: i, state: cond, label: t.loopCheck, text: fill(inner ? t.lampFalseInner : cond ? t.lampTrue : t.lampFalse, values) };
    case 'loop': return { step: i, state: cond, label: fill(t.loopCheckAt, values), text: fill(inner ? t.lampFalseInner : cond ? t.lampLoopTrue : t.lampLoopFalse, values) };
    case 'if': {
      const parts = branch(locale, role, cond);
      return { step: i, state: cond, label: fill(t.checkAt, values), text: fill(t[ifKey(cond, parts, ['lampIfTrue', 'lampIfFalse', 'lampIfFalseElse'])], { ...values, ...parts }) };
    }
    case 'check': return { step: i, state: cond, label: fill(t.checkAt, values), text: fill(cond ? t.lampCheckTrue : t.lampCheckFalse, values) };
  }
}
