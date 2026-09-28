// One plain sentence per replayed step, in English or Thai, built only from compiled trace values.
import { narrationCopy } from './copy.ts';
import { before, codeLines, fill, hlText, show, states, substitute, type Rounds, type State } from './trace-core.ts';
import type { CompiledTrace, Locale, TraceLesson } from './types.ts';

/** Which round (0-based) a step belongs to, or -1 before the first round / after the loop. */
export function roundOf(rounds: Rounds, i: number) {
  return rounds.rows.findIndex(round => i >= round.start && i <= round.end);
}

export function narrate(lesson: TraceLesson, trace: CompiledTrace, rounds: Rounds, i: number, locale: Locale, all: State[] = states(trace)): string {
  const t = narrationCopy[locale]; const code = codeLines(lesson.code); const step = trace.steps[i];
  const hl = hlText(code, step).replace(/;\s*$/, ''); const old = before(all, i); const now = all[i];
  const changed = Object.keys(step.set ?? {})[0] ?? '';
  const base = { line: step.line, hl, var: changed, old: show(old[changed]), new: show(now[changed]) };
  let sentence: string;
  switch (step.kind) {
    case 'decl': sentence = lesson.narration.decl?.[locale] ?? fill(t.decl, base); break;
    case 'init': sentence = fill(t.init, base); break;
    case 'cond': sentence = fill(step.cond ? t.condTrue : t.condFalse, { ...base, filled: substitute(hl, old), round: roundOf(rounds, i) + 1 }); break;
    case 'update': sentence = fill(t.update, base); break;
    case 'assign': {
      const [lhs, rhs] = hl.split(/(?<![<>=!])=(?!=)/).map(part => part.trim());
      sentence = fill(t.assign, { ...base, lhs, filled: substitute(rhs, old) });
      break;
    }
    case 'out': sentence = fill(t.out, { ...base, text: (step.out ?? '').replace(/\n/g, '↵') }); break;
    case 'wait': sentence = fill(t.wait, base); break;
  }
  const note = lesson.lineNotes[step.line]?.[locale];
  return note ? `${sentence} ${note}` : sentence;
}
