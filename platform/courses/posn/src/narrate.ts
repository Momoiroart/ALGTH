// One plain sentence per replayed step, in English or Thai, built only from compiled trace values.
import { roleOf, loopRounds, spanLines, type CheckRole } from './conditions.ts';
import { narrationCopy, playerCopy } from './copy.ts';
import { before, codeLines, fill, hlText, literal, states, substitute, type Rounds, type State } from './trace-core.ts';
import type { CompiledTrace, LineSpan, Locale, TraceLesson } from './types.ts';

/** Which round (0-based) a step belongs to, or -1 before the first round / after the loop. */
export function roundOf(rounds: Rounds, i: number) {
  return rounds.rows.findIndex(round => i >= round.start && i <= round.end);
}

/** A checked condition at step i: its role, and the values its sentence and lamp are filled with. */
function readCheck(lesson: TraceLesson, trace: CompiledTrace, rounds: Rounds, code: string[], i: number, all: State[]) {
  const step = trace.steps[i]; const role = roleOf(lesson, code, step);
  const hl = hlText(code, step).replace(/;\s*$/, '');
  const round = role.role === 'table' ? roundOf(rounds, i) + 1 : role.role === 'loop' ? loopRounds(trace)[i] : 0;
  return { role, cond: !!step.cond, values: { line: step.line, hl, filled: substitute(hl, before(all, i)), round } };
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

export function narrate(lesson: TraceLesson, trace: CompiledTrace, rounds: Rounds, i: number, locale: Locale, all: State[] = states(trace)): string {
  const t = narrationCopy[locale]; const code = codeLines(lesson.code); const step = trace.steps[i];
  const hl = hlText(code, step).replace(/;\s*$/, ''); const old = before(all, i); const now = all[i];
  const changed = Object.keys(step.set ?? {})[0] ?? '';
  // A char value is written like C writes it ('Z' to '['), so "from Z to [" never reads as broken code.
  const base = { line: step.line, hl, var: changed, old: literal(old[changed]), new: literal(now[changed]) };
  let sentence: string;
  switch (step.kind) {
    case 'decl': sentence = lesson.narration.decl?.[locale] ?? fill(t.decl, base); break;
    case 'init': sentence = fill(t.init, base); break;
    case 'cond': {
      const { role, cond, values } = readCheck(lesson, trace, rounds, code, i, all);
      if (role.role === 'table') sentence = fill(cond ? t.condTrue : t.condFalse, values);
      else if (role.role === 'loop') sentence = fill(cond ? t.loopTrue : t.loopFalse, values);
      else if (role.role === 'if') {
        const parts = branch(locale, role, cond);
        sentence = fill(t[ifKey(cond, parts, ['ifTrue', 'ifFalse', 'ifFalseElse'])], { ...values, ...parts });
      } else sentence = fill(cond ? t.checkTrue : t.checkFalse, values);
      break;
    }
    case 'update': sentence = fill(t.update, base); break;
    case 'assign': {
      const [lhs, rhs] = hl.split(/(?<![<>=!])=(?!=)/).map(part => part.trim());
      sentence = fill(t.assign, { ...base, lhs, filled: substitute(rhs, old) });
      break;
    }
    // A printed space is shown as · (like the answer box's "Show spaces"), so a lone space is never invisible; the
    // sentence then says what · means (the Screen box beside it shows real, invisible spaces).
    case 'out': {
      const out = step.out ?? '';
      sentence = fill(out.includes(' ') ? t.outSpaces : t.out, { ...base, text: out.replace(/ /g, '·').replace(/\n/g, '↵') });
      break;
    }
    case 'wait': sentence = fill(t.wait, base); break;
  }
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
  const t = playerCopy(locale, lesson); const code = codeLines(lesson.code);
  const { role, cond, values } = readCheck(lesson, trace, rounds, code, i, all);
  switch (role.role) {
    case 'table': return { step: i, state: cond, label: t.loopCheck, text: fill(cond ? t.lampTrue : t.lampFalse, values) };
    case 'loop': return { step: i, state: cond, label: fill(t.loopCheckAt, values), text: fill(cond ? t.lampLoopTrue : t.lampLoopFalse, values) };
    case 'if': {
      const parts = branch(locale, role, cond);
      return { step: i, state: cond, label: fill(t.checkAt, values), text: fill(t[ifKey(cond, parts, ['lampIfTrue', 'lampIfFalse', 'lampIfFalseElse'])], { ...values, ...parts }) };
    }
    case 'check': return { step: i, state: cond, label: fill(t.checkAt, values), text: fill(cond ? t.lampCheckTrue : t.lampCheckFalse, values) };
  }
}
