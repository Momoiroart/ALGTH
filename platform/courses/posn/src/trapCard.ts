// Lesson idea 6 (the Owner, 5 Oct 06:07): a POSN trap card, shown only after a pass (Explain) and collected into the
// learner's Trap deck. The creator's form (06:37 catalogue): the bug first, then the cause, then a short two-tile rule
// card. Every word comes from the lesson's own tested content, filled from the compiled run the way the player fills it:
// no C claim is written here, and no answer is typed by hand.
import { boxed } from './box.ts';
import { answerFacts } from './sets.ts';
import { deriveRounds, fill, lessonLines, show, states, traceFacts } from './trace-core.ts';
import type { CompiledTrace, Copy, TraceLesson } from './types.ts';

/**
 * One trap card: the printed line where the trap bites, its code as printed (□ for a box), the trap, and its rule; `habit`
 * is the index in lesson.habits the rule is (null for a line note), so Explain does not list it again under the card.
 */
export interface TrapCard { line: number; code: string; trap: Copy; rule: Copy; habit: number | null }

/**
 * The rule behind each lesson's trap: the index of the exam habit (lesson.habits) that states it, or 'note' for the trap
 * line's own note (lesson.lineNotes) when no habit states it (2560 Q1: "Whatever was in y before is replaced."). Picked
 * once per lesson by reading the quiz stop's "why" beside the habits; an automatic match (the habit that quotes the line
 * or its number) paired the wrong habit in several lessons (2565 Q1, 2565 Q2, 2567m Q7) and none in nine. A lesson
 * without a quiz stop has no entry (trap-card.test.ts checks both ways). 2564 Q7 takes line 8's note ("Line 7 has just
 * changed x, so ch adds the new x."): its habits state line 10's check, not line 8's add (Relief's P3, 5 Oct).
 */
export const TRAP_RULES: Readonly<Record<string, number | 'note'>> = {
  'posn-2560-q1': 'note', 'posn-2560-q2': 2, 'posn-2560-q3': 1, 'posn-2562-q2': 3, 'posn-2567m-q1': 1, 'posn-2560-q9': 3,
  'posn-2566m-q3': 1, 'posn-2566m-q7': 1, 'posn-2564-q6': 3, 'posn-2566e-q6': 1, 'posn-2566m-q6': 1, 'posn-2567m-q4': 1,
  'posn-2567m-q6': 1, 'posn-2564-q7': 'note', 'posn-2567m-q3': 1, 'posn-2564-q1': 4, 'posn-2565-q9': 4, 'posn-2561-q5': 0,
  'posn-2562-q8': 3, 'posn-2563-q2': 2, 'posn-2564-q4': 1, 'posn-2565-q1': 3, 'posn-2566m-q2': 1, 'posn-2566m-q5': 3,
  'posn-2567m-q5': 1, 'posn-2567m-q7': 2, 'posn-2567m-q9': 0, 'posn-2560-q4': 2, 'posn-2563-q3': 3, 'posn-2565-q2': 1,
  'posn-2565-q3': 2, 'posn-2567m-q8': 1, 'posn-2564-q2': 2,
  'posn-py2568-q33': 1,
};

/**
 * A lesson whose quiz stop asks about a line before the one the trap is on: the card points at this printed line, and
 * its trap text is that line's own note (lesson.lineNotes) instead of the stop's "why". 2561 Q5's stop asks for z on
 * line 9 (z = x+y), but its trap and rule are line 10's printed "= =" (Relief's P3, 5 Oct). Such a lesson's rule is a
 * habit, never the same note again (trap-card.test.ts checks the table).
 */
export const TRAP_LINES: Readonly<Record<string, number>> = { 'posn-2561-q5': 10 };

const both = (copy: Copy, values: Record<string, string | number>): Copy => ({ en: fill(copy.en, values), th: fill(copy.th, values) });

/**
 * The lesson's trap card, or null when it has none. The selection rule:
 *  - The trap is the lesson's quiz stop (lesson.quiz[0]): the moment the replay stops to ask, which the worksheet records
 *    as its `trap`. Its line is the printed line of the step the stop asks about (trace.steps[stop.at]), and its code is
 *    that line as the player prints it (box.ts boxed: □ for a box, never its value).
 *  - The trap text is the stop's "why", filled exactly as the replay fills it once the stop is answered: every variable
 *    as it is just before that step, and {before} the asked variable's value then.
 *  - TRAP_LINES moves a lesson's card to the line its trap is on: that line, its code, and its note as the trap text.
 *  - The rule is the habit (or the card line's note) TRAP_RULES names, filled with the run's facts as Explain fills the
 *    habits.
 *  - No quiz stop, no TRAP_RULES entry, a rule index the lesson does not have, or a TRAP_LINES line with no note or code:
 *    no card.
 * Takes the lesson and trace as shipped (not boxed): it boxes them itself, as the player does.
 */
export function trapCard(lesson: TraceLesson, trace: CompiledTrace): TrapCard | null {
  const stop = lesson.quiz[0];
  const pick = Object.hasOwn(TRAP_RULES, lesson.id) ? TRAP_RULES[lesson.id] : undefined;
  const moved = Object.hasOwn(TRAP_LINES, lesson.id) ? TRAP_LINES[lesson.id] : undefined;
  if (!stop || pick === undefined) return null;
  const shown = boxed(lesson, trace);
  const step = shown.trace.steps[stop.at];
  if (!step) return null;
  const line = moved ?? step.line;
  const note = moved === undefined ? null : lesson.lineNotes[moved];
  const rule = pick === 'note' ? lesson.lineNotes[line] : lesson.habits[pick];
  const code = lessonLines(shown.lesson);
  const text = (code[line - 1] ?? '').trim();
  if (!rule || note === undefined || !text) return null;
  const memory = states(shown.trace);
  const before = memory[stop.at - 1] ?? {};
  const values = { ...Object.fromEntries(shown.trace.vars.map(name => [name, show(before[name])])), before: show(before[stop.var]) };
  const rounds = deriveRounds(shown.trace, shown.lesson.table, code);
  const facts = { ...traceFacts(shown.trace, rounds, shown.lesson.table), ...answerFacts(shown.lesson, shown.trace) };
  return { line, code: text, trap: note ? both(note, facts) : both(stop.why, values), rule: both(rule, facts), habit: pick === 'note' ? null : pick };
}
