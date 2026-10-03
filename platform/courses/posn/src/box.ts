// E17: a box the paper prints in the code (2567m Q3's `m < □`, 2566m Q3's `y = □;`). Pure: no React, no DOM.
// lesson.code (= the evidence's display text) holds the compiled program's own value there; the player shows the box
// instead, through one step at its top (boxed), and never plays the step that would give the box's value away before
// the answer is right (boxStop). Number answers (TraceLesson.answer 'blank' and 'printed-sum') are read here too.
import { deriveRounds, lessonLines, opens } from './trace-core.ts';
import type { CompiledTrace, TraceLesson, TraceStep } from './types.ts';

/** The box as it is written in the code the player shows; components draw it as a box (Boxed in Prose.tsx). */
export const BOX = '□';

export interface BoxSpan { line: number; start: number; end: number }
/**
 * Where the box is: its printed line and [start, end) of its text on that line (lessonLines). null without a box.
 * Throws when the text is not on that line exactly once: then "the box" would be ambiguous.
 */
export function boxSpan(lesson: Pick<TraceLesson, 'code' | 'firstLine' | 'blank'>): BoxSpan | null {
  const blank = lesson.blank;
  if (!blank) return null;
  const text = lessonLines(lesson)[blank.line - 1] ?? '';
  const start = blank.text ? text.indexOf(blank.text) : -1;
  if (start < 0 || text.indexOf(blank.text, start + 1) >= 0) throw new Error(`box "${blank.text}": not on line ${blank.line} exactly once`);
  return { line: blank.line, start, end: start + blank.text.length };
}

/** The step's highlighted part covers the whole box. */
const covers = (step: TraceStep, span: BoxSpan) => step.line === span.line && step.hl[0] <= span.start && step.hl[1] >= span.end;
/** The step's highlighted part shares at least one character with the box. */
const touches = (step: TraceStep, span: BoxSpan) => step.line === span.line && step.hl[0] < span.end && step.hl[1] > span.start;

/**
 * The lesson and trace as the player shows them: on the box's line the code has □ in place of the box's text, every
 * step there points at the boxed line, and every loop check, row check, condition and column code that quotes the box
 * quotes □ instead. Whatever compares a step's text with the lesson's (isCheckOf, roleOf, columnLine, jumps) still
 * matches, so the rounds are the compiled program's; the narration, the check lamp, the working space and the code
 * then show the box and never its value. lesson.blank is kept: the answer box is marked against it, and the worked
 * answer fills it in. Without a box: the lesson and trace as they are. Throws on lesson data that cuts the box.
 */
export function boxed<L extends TraceLesson>(lesson: L, trace: CompiledTrace): { lesson: L; trace: CompiledTrace } {
  const span = boxSpan(lesson);
  if (!span) return { lesson, trace };
  const code = lessonLines(lesson); const text = code[span.line - 1];
  const shift = span.end - span.start - BOX.length;
  const at = (offset: number) => {
    if (offset > span.start && offset < span.end) throw new Error(`a step on line ${span.line} starts or ends inside the box`);
    return offset >= span.end ? offset - shift : offset;
  };
  // A snippet quoted from the box's line: boxed where it covers the box, else as it is.
  const mask = (line: number, snippet: string) => {
    if (line !== span.line) return snippet;
    for (let from = text.indexOf(snippet); from >= 0; from = text.indexOf(snippet, from + 1)) {
      if (from >= span.end || from + snippet.length <= span.start) continue;
      if (from > span.start || from + snippet.length < span.end) throw new Error(`"${snippet}" on line ${span.line} cuts the box`);
      return snippet.slice(0, span.start - from) + BOX + snippet.slice(span.end - from);
    }
    return snippet;
  };
  const ref = <R extends { line: number; hl: string }>(item: R): R => ({ ...item, hl: mask(item.line, item.hl) });
  const first = lesson.firstLine ?? 1;
  const shown = lesson.code.replace(/\r\n?/g, '\n').split('\n').map((line, i) => (i + first === span.line ? text.slice(0, span.start) + BOX + text.slice(span.end) : line));
  const table = lesson.table;
  return {
    lesson: {
      ...lesson,
      code: shown.join('\n'),
      table: {
        ...table,
        round: ref(table.round),
        ...(table.then ? { then: table.then.map(ref) } : {}),
        ...(table.outer ? { outer: ref(table.outer) } : {}),
        ...(table.rowsWhen ? { rowsWhen: table.rowsWhen.map(ref) } : {}),
        columns: table.columns.map(column => (column.line === span.line ? { ...column, code: mask(column.line, column.code) } : column)),
      },
      ...(lesson.conditions ? { conditions: lesson.conditions.map(entry => (entry.hl === undefined ? entry : { ...entry, hl: mask(entry.line, entry.hl) })) } : {}),
    },
    trace: { ...trace, steps: trace.steps.map(step => (step.line === span.line ? { ...step, hl: [at(step.hl[0]), at(step.hl[1])] } : step)) },
  };
}

/**
 * A box whose value is the answer (answer kind 'blank'): where the paper replay stops (paperLimit), so that it plays
 * on only once the answer is right or shown. The first FALSE check that covers the box gives the value away (m < □ is
 * false once m is 48, so □ is 48), and so does the pass just before it, which shows the last m that runs and the next
 * one; so the replay stops before the last TRUE check that covers the box (Relief's 22:29 P2). -1 when nothing covers
 * the box with a FALSE check, and for every other lesson. Step numbers are the same in the boxed trace.
 * A box in an inner loop's bound (innerBound: 2567m Q8's y <= □, banded by the outer loop) ends every inner loop, and its
 * last TRUE check already runs with y = □; any stop that depends on the box tells it (Relief's 01:03 P2). There the
 * replay stops at hint 2's reach, where the third row after the examples opens: the same step for every bound that makes
 * those rows. -1 when that row does not open before the inner loop's first FALSE check.
 */
export function boxStop(lesson: Pick<TraceLesson, 'code' | 'firstLine' | 'blank' | 'answer' | 'table'>, trace: CompiledTrace): number {
  const span = lesson.answer?.kind === 'blank' ? boxSpan(lesson) : null;
  if (!span) return -1;
  const checks = trace.steps.flatMap((step, i) => (step.kind === 'cond' && covers(step, span) ? [i] : []));
  const first = checks.findIndex(i => trace.steps[i].cond === false);
  if (first < 0) return -1;
  if (innerBound(lesson, span)) {
    const row = deriveRounds(trace, lesson.table, lessonLines(lesson)).rows[lesson.table.example + 2];
    return row && opens(row) < checks[first] ? opens(row) : -1;
  }
  // Every check before the first FALSE one is TRUE; a loop that never runs stops at its only check.
  return checks[Math.max(first - 1, 0)];
}
/** The box is in the bound of the table's own loop, an inner loop banded by an outer one (2567m Q8). */
const innerBound = (lesson: Pick<TraceLesson, 'table'>, span: BoxSpan) => !!lesson.table.outer && lesson.table.round.line === span.line;

/**
 * How the checker reads a number answer: spaces at the ends and a leading + do not count, and a typographic minus (−,
 * U+2212) or an en dash (–) that some keyboards and pasted text give reads as -; anything else is no number (null).
 */
export function readNumber(text: string | undefined): number | null {
  const written = (text ?? '').trim().replace(/^\+(?=\d)/, '').replace(/^[\u2212\u2013](?=\d)/, '-');
  return /^-?\d+$/.test(written) ? Number(written) : null;
}
/**
 * Every whole number a printed line prints in the run, in order, from each printf's own text: " y = 4" gives 4. A minus
 * counts as the sign only when no letter or digit is right before it ("3-4" gives 3 and 4); digits inside a word ("x1")
 * are not a number.
 */
export function printedNumbers(trace: CompiledTrace, line: number): number[] {
  return trace.steps.filter(step => step.kind === 'out' && step.line === line).flatMap(step => [...(step.out ?? '').matchAll(/(?<!\w)-?\d+(?!\w)/g)].map(match => Number(match[0])));
}
/** A number answer's value: the box's text (kind 'blank') or the sum of what the line prints (kind 'printed-sum'). */
export function numberAnswer(lesson: Pick<TraceLesson, 'answer' | 'blank'>, trace: CompiledTrace): number | null {
  const answer = lesson.answer;
  if (answer?.kind === 'blank') return lesson.blank ? readNumber(lesson.blank.text) : null;
  if (answer?.kind === 'printed-sum') return printedNumbers(trace, answer.line).reduce((sum, value) => sum + value, 0);
  return null;
}
/** A number in a worked-answer sum: a negative one is bracketed ("4 + (-6)"). */
const term = (value: number) => (value < 0 ? `(${value})` : String(value));

/**
 * Worked-answer and recap values of a number answer: {box} (the box's text, for any lesson with a box) and, for a
 * printed sum, {numbers} ("4 + 7 + 10") and {numberSum}. Empty for other lessons.
 */
export function numberFacts(lesson: Pick<TraceLesson, 'answer' | 'blank'>, trace: CompiledTrace): Record<string, string> {
  const answer = lesson.answer;
  return {
    ...(lesson.blank ? { box: lesson.blank.text } : {}),
    ...(answer?.kind === 'printed-sum' ? { numbers: printedNumbers(trace, answer.line).map(term).join(' + '), numberSum: String(numberAnswer(lesson, trace)) } : {}),
  };
}

/**
 * Lesson-data problems with a box or a number answer, against the compiled trace (empty = fine): the box's text must be
 * on its line exactly once, and no step may start or end inside it. A 'blank' answer needs a box whose text is a whole
 * number, checked only by loop checks (a step that writes it would show it), and a FALSE one of them that comes after
 * every row of the table (where the paper replay stops). A 'printed-sum' line must print at least one number.
 */
export function boxProblems(lesson: TraceLesson, trace: CompiledTrace): string[] {
  const problems: string[] = [];
  let span: BoxSpan | null = null;
  try { span = boxSpan(lesson); } catch (error) { return [(error as Error).message]; }
  const answer = lesson.answer;
  if (span) {
    const box = span;
    for (const [i, step] of trace.steps.entries()) {
      if (step.line === box.line && [step.hl[0], step.hl[1]].some(offset => offset > box.start && offset < box.end)) problems.push(`step ${i} starts or ends inside the box`);
    }
    try { boxed(lesson, trace); } catch (error) { problems.push((error as Error).message); }
  }
  if (answer?.kind === 'blank') {
    if (!span) return [...problems, "a 'blank' answer needs lesson.blank"];
    const box = span;
    if (readNumber(lesson.blank!.text) === null) problems.push(`box "${lesson.blank!.text}": a 'blank' answer is a whole number`);
    trace.steps.forEach((step, i) => { if (touches(step, box) && step.kind !== 'cond') problems.push(`step ${i} (${step.kind}) shows the box's value: only checks may hold it`); });
    const stop = boxStop(lesson, trace);
    const rounds = deriveRounds(trace, lesson.table, lessonLines(lesson)); const last = rounds.rows.at(-1);
    // A box in an inner loop's bound (rows = that loop's passes, banded by the outer loop) stops the replay at hint 2's
    // reach (boxStop), in the first band (2567m Q8): that row must open before any check could fail, after the examples.
    const inner = innerBound(lesson, box);
    const example = rounds.rows[lesson.table.example - 1];
    const covered = trace.steps.some(step => step.kind === 'cond' && step.cond === false && covers(step, box));
    if (!covered) problems.push('no FALSE check covers the box: nothing would give its value away, so nothing finds it either');
    else if (inner && stop < 0) problems.push(`row ${lesson.table.example + 3}, where the replay stops for a box in an inner loop's bound, does not open before the loop's first FALSE check`);
    else if (inner) { if (example && stop <= example.end) problems.push(`the box's stop (step ${stop}) comes before the example rows end (step ${example.end})`); }
    // Otherwise the replay stops at the box's last TRUE check: it may cut the last row (2567m Q4, a row per pass), never more.
    else if (last && stop < last.start) problems.push(`the box's stop (step ${stop}) comes before the table's last row starts (step ${last.start})`);
  }
  if (answer?.kind === 'printed-sum' && !printedNumbers(trace, answer.line).length) problems.push(`line ${answer.line} prints no number`);
  return problems;
}
