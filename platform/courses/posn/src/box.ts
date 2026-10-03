// E17: a box the paper prints in the code (2567m Q3's `m < □`, 2566m Q3's `y = □;`). Pure: no React, no DOM.
// lesson.code (= the evidence's display text) holds the compiled program's own value there; the player shows the box
// instead, through one step at its top (boxed), and never plays the step that would give the box's value away before
// the answer is right (boxStop: the last TRUE check that covers the box, or, for a box in an inner loop's bound, where
// hint 2's row opens). Number answers (TraceLesson.answer 'blank' and 'printed-sum') are read here too.
// E21: several boxes that set variables (lesson.boxes, 2562 Q3): the replay hides their values until the answer is
// right or shown (maskBoxes), and their answer is read as C reads constants (readConstant, readChar).
import { deriveRounds, hlText, lessonLines, opens, states } from './trace-core.ts';
import type { BoxesAnswer, CodeBlank, CompiledTrace, CValue, TraceLesson, TraceStep } from './types.ts';

/** The box as it is written in the code the player shows; components draw it as a box (Boxed in Prose.tsx). */
export const BOX = '□';

export interface BoxSpan { line: number; start: number; end: number }
/**
 * Where the box is: its printed line and [start, end) of its text on that line (lessonLines). null without a box.
 * Throws when the text is not on that line exactly once: then "the box" would be ambiguous.
 */
export function boxSpan(lesson: Pick<TraceLesson, 'code' | 'firstLine' | 'blank'>): BoxSpan | null {
  return lesson.blank ? spanOf(lesson, lesson.blank) : null;
}
/** Where one box (lesson.blank, or one of lesson.boxes) is; throws when its text is not on its line exactly once. */
function spanOf(lesson: Pick<TraceLesson, 'code' | 'firstLine'>, blank: CodeBlank): BoxSpan {
  const text = lessonLines(lesson)[blank.line - 1] ?? '';
  const start = blank.text ? text.indexOf(blank.text) : -1;
  if (start < 0 || text.indexOf(blank.text, start + 1) >= 0) throw new Error(`box "${blank.text}": not on line ${blank.line} exactly once`);
  return { line: blank.line, start, end: start + blank.text.length };
}
/** Every box the lesson's code has: lesson.blank (E17), or lesson.boxes (E21, one per line). */
const allBoxes = (lesson: Pick<TraceLesson, 'blank' | 'boxes'>): CodeBlank[] => [...(lesson.blank ? [lesson.blank] : []), ...(lesson.boxes ?? [])];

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
 * E21: several boxes (lesson.boxes), one per line, each boxed in turn.
 */
export function boxed<L extends TraceLesson>(lesson: L, trace: CompiledTrace): { lesson: L; trace: CompiledTrace } {
  return allBoxes(lesson).reduce((shown, blank) => boxOne(shown.lesson, shown.trace, spanOf(shown.lesson, blank)), { lesson, trace });
}
function boxOne<L extends TraceLesson>(lesson: L, trace: CompiledTrace, span: BoxSpan): { lesson: L; trace: CompiledTrace } {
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
 * those rows. -1 when that row does not open before the inner loop's first FALSE check, or when a state before it holds
 * the box's value in the loop's variable (that row the band's last: y = □; Relief's 08:28 P3).
 */
export function boxStop(lesson: Pick<TraceLesson, 'code' | 'firstLine' | 'blank' | 'answer' | 'table'>, trace: CompiledTrace): number {
  const span = lesson.answer?.kind === 'blank' ? boxSpan(lesson) : null;
  if (!span) return -1;
  const checks = trace.steps.flatMap((step, i) => (step.kind === 'cond' && covers(step, span) ? [i] : []));
  const first = checks.findIndex(i => trace.steps[i].cond === false);
  if (first < 0) return -1;
  if (innerBound(lesson, span)) {
    const reach = innerReach(lesson, trace);
    return reach.at >= 0 && reach.at < checks[first] && !reach.holds ? reach.at : -1;
  }
  // Every check before the first FALSE one is TRUE; a loop that never runs stops at its only check.
  return checks[Math.max(first - 1, 0)];
}
/**
 * Hint 2's reach for a box in an inner loop's bound: where the third row after the examples opens (-1: no such row), and
 * whether a state before it holds the box's value in the loop's variable.
 */
function innerReach(lesson: Pick<TraceLesson, 'code' | 'firstLine' | 'blank' | 'table'>, trace: CompiledTrace): { at: number; holds: boolean } {
  const row = deriveRounds(trace, lesson.table, lessonLines(lesson)).rows[lesson.table.example + 2];
  if (!row) return { at: -1, holds: false };
  const at = opens(row); const value = readNumber(lesson.blank?.text); const name = lesson.table.round.var;
  const holds = states(trace).slice(0, at).some(state => { const held = state[name]; return (held?.t === 'int' || held?.t === 'char') && held.v === value; });
  return { at, holds };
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
 * E21: the trace as the replay shows it before the answer is right: every value a boxed variable (lesson.boxes) holds
 * is hidden ({ t: 'hidden' }, drawn as the box), from the step that declares it. What the program prints stays, since
 * the question shows it. The Owner's choice for 2562 Q3 (3 Oct): "Hide the box values".
 */
export function maskBoxes(lesson: Pick<TraceLesson, 'boxes'>, trace: CompiledTrace): CompiledTrace {
  const names = new Set((lesson.boxes ?? []).map(box => box.var));
  if (!names.size) return trace;
  // A value that is set; a declaration with none (int x,y,m,j;) stays "no value yet", as for any variable (Relief's 09:05 P3).
  const hides = (name: string, value: CValue) => names.has(name) && value.t !== 'unset';
  const hide = (set: Record<string, CValue>) => Object.fromEntries(Object.entries(set).map(([name, value]) => [name, hides(name, value) ? { t: 'hidden' as const } : value]));
  return { ...trace, steps: trace.steps.map(step => (step.set && Object.entries(step.set).some(([name, value]) => hides(name, value)) ? { ...step, set: hide(step.set) } : step)) };
}
/** E21: the player shows the masked trace (maskBoxes) for a lesson with boxes, until the answer is right or shown. */
export const hidesBoxes = (lesson: Pick<TraceLesson, 'boxes'>, state: { passed: boolean; revealed: boolean }) => !!lesson.boxes?.length && !state.passed && !state.revealed;
/**
 * E21: the two rules of a boxes answer, read from the run: the first letter line `answer.line` prints, and the one step
 * between the codes of consecutive letters. Throws when the prints are not single letters, or do not step evenly: then
 * no rule on two boxes could make them.
 */
export function boxesRule(answer: Pick<BoxesAnswer, 'line'>, trace: CompiledTrace): { first: string; step: number } {
  const letters = trace.steps.filter(step => step.kind === 'out' && step.line === answer.line).map(step => (step.out ?? '').trim());
  if (letters.length < 2 || letters.some(letter => !/^[A-Za-z]$/.test(letter))) throw new Error(`line ${answer.line} does not print one letter at a time`);
  const steps = new Set(letters.slice(1).map((letter, k) => letter.charCodeAt(0) - letters[k].charCodeAt(0)));
  if (steps.size !== 1) throw new Error(`the letters line ${answer.line} prints do not step evenly`);
  return { first: letters[0], step: [...steps][0] };
}
/** E21: a box's text as the learner may write it: a semicolon after it does not count (the box covers it on the paper). */
const boxText = (text: string | undefined) => (text ?? '').trim().replace(/\s*;$/, '');
/**
 * E21: a C constant as a box may hold it, as C reads it (Relief's 09:05 P3): decimal (66), octal after a leading 0 (0102
 * is 66, 010 is 8), hex (0x42), or a character in single quotes, straight or curly ('B' is 66), with a sign in front. A
 * semicolon after it and a typographic minus are forgiven. null: no C integer constant (08, "B", a bare letter; 1.0 is
 * a floating constant), and the C forms a box does not read: '"' in quotes, escapes ('\x42', '\102', '\n') and suffixes
 * (66u, 66L) (Relief's 10:04 P3).
 */
export function readConstant(text: string | undefined): number | null {
  const written = boxText(text).replace(/^\+(?=[\d'\u2018])/, '').replace(/^[\u2212\u2013](?=[\d'\u2018])/, '-');
  const sign = written.startsWith('-') ? -1 : 1; const body = written.replace(/^-/, '');
  const quoted = /^['\u2018\u2019]([^'\u2018\u2019"\\])['\u2018\u2019]$/.exec(body);
  if (quoted) return sign * quoted[1].charCodeAt(0);
  if (/^0[xX][\dA-Fa-f]+$/.test(body)) return sign * parseInt(body.slice(2), 16);
  if (/^0[0-7]*$/.test(body)) return sign * parseInt(body, 8);
  return /^[1-9]\d*$/.test(body) ? sign * Number(body) : null;
}
/**
 * E21: how the checker reads a char's box: a C constant (readConstant: 'B', 66, 0x42), or a letter on its own, as the
 * paper's answer lines write it (B); a stray quote around it does not count. null: neither ("B" is a string, not a char).
 */
export function readChar(text: string | undefined): number | null {
  const written = boxText(text);
  const letter = /^['\u2018\u2019]?([^\d\s'\u2018\u2019"\\-])['\u2018\u2019]?$/.exec(written);
  return letter ? letter[1].charCodeAt(0) : readConstant(written);
}
/** E21: how the checker reads an int's box: a C constant (readConstant), so m = '0' is 48 and m = 010 is 8. */
export const readBoxNumber = (text: string | undefined) => readConstant(text);

/**
 * Lesson-data problems with a box or a number answer, against the compiled trace (empty = fine): the box's text must be
 * on its line exactly once, and no step may start or end inside it. A 'blank' answer needs a box whose text is a whole
 * number, checked only by loop checks (a step that writes it would show it), and a FALSE one of them. The replay's stop
 * (boxStop) may cut the table's last row, never start before it; for a box in an inner loop's bound, hint 2's row must
 * open after the example rows, before the loop's first FALSE check and before any state holds the box's value. A
 * 'printed-sum' line must print at least one number.
 * E21: each of lesson.boxes is on its line once, cut by no step, and set by the step that covers it; no working-space
 * column, loop, quiz or other variable shows a boxed variable's value (the mask covers only the boxed variables), and no
 * check reads one (its rows would count it); a 'boxes' answer names boxed variables, its line prints letters that step
 * evenly, and the run's own values keep both rules.
 */
export function boxProblems(lesson: TraceLesson, trace: CompiledTrace): string[] {
  const problems: string[] = [];
  let span: BoxSpan | null = null;
  try { span = boxSpan(lesson); } catch (error) { return [(error as Error).message]; }
  const answer = lesson.answer;
  for (const box of lesson.boxes ?? []) {
    let at: BoxSpan;
    try { at = spanOf(lesson, box); } catch (error) { problems.push((error as Error).message); continue; }
    trace.steps.forEach((step, i) => { if (step.line === at.line && [step.hl[0], step.hl[1]].some(offset => offset > at.start && offset < at.end)) problems.push(`step ${i} starts or ends inside box "${box.text}"`); });
    if (!trace.steps.some(step => covers(step, at) && step.set?.[box.var])) problems.push(`no step on line ${box.line} sets ${box.var} and covers its box`);
  }
  if (lesson.boxes?.length) try { boxed(lesson, trace); } catch (error) { problems.push((error as Error).message); }
  // E21: the masked replay hides only the memory boxes and the narration, so nothing else may show a boxed variable: no
  // working-space column, loop variable (the table's band and row headers show it) or quiz.
  const boxedNames = new Set((lesson.boxes ?? []).map(box => box.var));
  const table = lesson.table;
  for (const column of table.columns) if (boxedNames.has(column.var)) problems.push(`column ${column.id} shows ${column.var}, which has a box`);
  for (const loop of [table.round, table.outer, ...(table.then ?? [])]) if (loop && boxedNames.has(loop.var)) problems.push(`the loop on line ${loop.line} counts ${loop.var}, which has a box`);
  for (const stop of lesson.quiz) if (boxedNames.has(stop.var)) problems.push(`the quiz at step ${stop.at} asks for ${stop.var}, which has a box`);
  // Nor a variable set from a boxed one (x = m; would show m's value in x's memory box): the mask covers only the boxed
  // variables themselves (Relief's 09:05 P3).
  if (boxedNames.size) {
    const code = lessonLines(lesson);
    trace.steps.forEach((step, i) => {
      const others = Object.keys(step.set ?? {}).filter(name => !boxedNames.has(name));
      const source = hlText(code, step).split(/(?<![<>=!])=(?!=)/).slice(1).join('=');
      const from = [...boxedNames].find(name => new RegExp(`(?<![\\w])${name}(?![\\w])`).test(source));
      if (others.length && from) problems.push(`step ${i} sets ${others.join(', ')} from ${from}, which has a box`);
    });
    // Nor a check that reads one: for(y=0;y<=m;…) would give m away by the number of rows it lets run (Relief's 10:04
    // P3). Once per line: a loop's check runs again in every pass.
    const lines = new Set<number>();
    for (const step of trace.steps) {
      if (step.kind !== 'cond' || lines.has(step.line)) continue;
      const check = hlText(code, step); const read = [...boxedNames].find(name => new RegExp(`(?<![\\w])${name}(?![\\w])`).test(check));
      if (read) { lines.add(step.line); problems.push(`the check ${check} on line ${step.line} reads ${read}, which has a box`); }
    }
  }
  if (answer?.kind === 'boxes') {
    const names = (lesson.boxes ?? []).map(box => box.var);
    for (const name of [answer.first, ...answer.step]) if (!names.includes(name)) problems.push(`${name} has no box`);
    try {
      const rule = boxesRule(answer, trace);
      // The value the run first gives each boxed variable (its box's), past a bare declaration.
      const code = (name: string) => {
        const value = trace.steps.find(step => step.set?.[name] && step.set[name].t !== 'unset')?.set?.[name];
        return value && (value.t === 'char' || value.t === 'int') ? value.v : null;
      };
      if (code(answer.first) !== rule.first.charCodeAt(0)) problems.push(`the run's ${answer.first} does not start at ${rule.first}`);
      const [a, b] = answer.step.map(code);
      if (a === null || b === null || a - b !== rule.step) problems.push(`the run's ${answer.step.join(' − ')} is not ${rule.step}`);
    } catch (error) { problems.push((error as Error).message); }
  }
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
    else if (inner && stop < 0) {
      const where = `row ${lesson.table.example + 3}, where the replay stops for a box in an inner loop's bound,`;
      const firstFalse = trace.steps.findIndex(step => step.kind === 'cond' && step.cond === false && covers(step, box));
      const reach = innerReach(lesson, trace);
      problems.push(reach.at >= 0 && reach.at < firstFalse && reach.holds ? `${where} opens after a state that holds the box's value in ${lesson.table.round.var}` : `${where} does not open before the loop's first FALSE check`);
    }
    else if (inner) { if (example && stop <= example.end) problems.push(`the box's stop (step ${stop}) comes before the example rows end (step ${example.end})`); }
    // Otherwise the replay stops at the box's last TRUE check: it may cut the last row (2567m Q4, a row per pass), never more.
    else if (last && stop < last.start) problems.push(`the box's stop (step ${stop}) comes before the table's last row starts (step ${last.start})`);
  }
  if (answer?.kind === 'printed-sum' && !printedNumbers(trace, answer.line).length) problems.push(`line ${answer.line} prints no number`);
  return problems;
}
