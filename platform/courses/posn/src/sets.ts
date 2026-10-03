// E16: answers that are sets of printed characters (2566m Q4: "A = the letters line 6 prints; find A ∩ B"). Pure: no
// React, no DOM. Every set comes from the compiled run (the 'out' steps of a printed line), never typed by hand.
// The answer box's marks for every answer kind live here too (answerChecks, answerFacts); E17's number answers are
// read in box.ts.
import { boxesRule, numberAnswer, numberFacts, readBoxNumber, readChar, readConstant, readNumber } from './box.ts';
import { gridValue, matrixCells, printedGrid, productOf, readCell } from './grid.ts';
import { lines, outputChecks, type OutputCheck } from './trace-core.ts';
import type { BoxesAnswer, CompiledTrace, SetsAnswer, TraceLesson } from './types.ts';

/** A set of characters, kept sorted by character code so two equal sets read the same. */
export type CharSet = readonly string[];
const make = (chars: Iterable<string>): CharSet => [...new Set(chars)].sort((a, b) => a.codePointAt(0)! - b.codePointAt(0)!);

/** Every character the printed line prints in the run (each printf's text), spaces and new lines left out. */
export function printedSet(trace: CompiledTrace, line: number): CharSet {
  return make(trace.steps.filter(step => step.kind === 'out' && step.line === line).flatMap(step => [...(step.out ?? '')].filter(char => !/\s/.test(char))));
}

type Expr = { name: string } | { op: '∩' | '∪' | '−'; left: Expr; right: Expr };
/**
 * A set expression as printed: names (A, B), ∩, ∪ and − (also - or –), and brackets. ∩ binds before ∪ and −, which
 * read left to right: A ∪ B − C is (A ∪ B) − C. Throws on anything else, so a lesson's typo fails its test.
 */
export function parseSetExpr(text: string): Expr {
  const tokens = text.replace(/[-–]/g, '−').match(/[A-Za-z_]\w*|[∩∪−()]|\S/g) ?? [];
  let at = 0;
  const fail = (): never => { throw new Error(`set expression "${text}": unexpected ${tokens[at] ?? 'end'}`); };
  const atom = (): Expr => {
    const token = tokens[at++];
    if (token === '(') { const inner = union(); if (tokens[at++] !== ')') fail(); return inner; }
    if (token && /^[A-Za-z_]\w*$/.test(token)) return { name: token };
    at--; return fail();
  };
  const meet = (): Expr => { let left = atom(); while (tokens[at] === '∩') { at++; left = { op: '∩', left, right: atom() }; } return left; };
  function union(): Expr {
    let left = meet();
    while (tokens[at] === '∪' || tokens[at] === '−') { const op = tokens[at++] as '∪' | '−'; left = { op, left, right: meet() }; }
    return left;
  }
  const expr = union();
  if (at !== tokens.length) fail();
  return expr;
}
export function evalSet(expr: Expr, sets: Readonly<Record<string, CharSet>>): CharSet {
  if ('name' in expr) {
    const set = sets[expr.name];
    if (!set) throw new Error(`no set named ${expr.name}`);
    return set;
  }
  const left = evalSet(expr.left, sets); const right = new Set(evalSet(expr.right, sets));
  if (expr.op === '∩') return make(left.filter(char => right.has(char)));
  if (expr.op === '−') return make(left.filter(char => !right.has(char)));
  return make([...left, ...right]);
}

/** The lesson's named sets, from the run. */
export function namedSets(answer: SetsAnswer, trace: CompiledTrace): Record<string, CharSet> {
  return Object.fromEntries(answer.sets.map(set => [set.name, printedSet(trace, set.line)]));
}
/** The right set for each part, from the run. */
export const expectedSets = (answer: SetsAnswer, trace: CompiledTrace): CharSet[] => {
  const sets = namedSets(answer, trace);
  return answer.parts.map(part => evalSet(parseSetExpr(part.expr), sets));
};

/**
 * The marks that only frame a set ({ }, commas, quotes, spaces, ∅): what is left is its characters. Curly quotes too, as
 * a phone's smart punctuation types them (Relief's 01:40 P3).
 */
const FRAME = /[\s{},'"\u2018\u2019\u201C\u201D∅]/g;
/**
 * How the checker reads a written set: every character apart from the frame ({ }, commas, quotes, spaces, ∅), each
 * once, in any order, so "{G, L, V}", "G L V" and "GLV" read the same. {} or ∅ is the empty set; a blank box is no
 * answer (null), never the empty set.
 */
export function readSet(text: string | undefined): CharSet | null {
  const written = (text ?? '').trim();
  if (!written) return null;
  return make(written.replace(FRAME, ''));
}
export const sameSet = (a: CharSet, b: CharSet) => a.length === b.length && a.every((char, i) => char === b[i]);
/** A set as it is written in the answers: {G, L, V}, or {} when it is empty. */
export const setText = (set: CharSet) => `{${set.join(', ')}}`;

/** The handed-in answer of a sets lesson: one line per part (the answer box writes them so). */
export const answerParts = (answer: string, count: number) => {
  const parts = answer.replace(/\r\n?/g, '\n').split('\n');
  return Array.from({ length: count }, (_, k) => parts[k] ?? '');
};
/** A part as the learner reads it: "4.1 A ∩ B", or just "A ∩ B" when the paper gives no number. */
export const partName = (part: SetsAnswer['parts'][number]) => (part.label ? `${part.label} ${part.expr}` : part.expr);

/**
 * The marks of a lesson's answer box. A printed answer: one check per printed line, then "no missing or extra lines"
 * (outputChecks). A sets answer (E16): one check per part, `${id}:k`, true when the part's box reads as exactly its
 * set. A number answer (E17, the box's value or a printed sum): one check, `${id}:0`, true when the box reads as that
 * number (readNumber). A grid answer (E19): one check per part, `${id}:k`, true when the part's box reads as its value of
 * the printed grid. A product answer (E20): one check per row of the product, `${id}:r`, true when every box in that
 * row reads as its number. The ids are the seed's check_ids every way.
 */
export function answerChecks(lesson: Pick<TraceLesson, 'id' | 'spacing' | 'answer' | 'blank' | 'boxes'>, trace: CompiledTrace): OutputCheck[] {
  const answer = lesson.answer;
  if (!answer) return outputChecks(lesson.id, trace.stdout, lesson.spacing);
  // E21: two rules on the boxes, read from the run (box.ts boxesRule): the first box makes the first letter, and two
  // boxes' difference makes the step. Each box is one line of the answer, in the order of lesson.boxes.
  if (answer.kind === 'boxes') {
    const rule = boxesRule(answer, trace); const names = (lesson.boxes ?? []).map(box => box.var);
    const part = (text: string, name: string) => answerParts(text, names.length)[names.indexOf(name)];
    return [
      { id: `${lesson.id}:0`, line: null, part: names.indexOf(answer.first), test: (text: string) => readChar(part(text, answer.first)) === rule.first.charCodeAt(0) },
      { id: `${lesson.id}:1`, line: null, test: (text: string) => boxesDifference(lesson, answer, text) === rule.step },
    ];
  }
  if (answer.kind === 'product') {
    const want = productOf(answer, trace); const columns = want[0]?.length ?? 0;
    return want.map((row, r) => ({
      id: `${lesson.id}:${r}`, line: null, part: r,
      test: (text: string) => matrixCells(text, want.length, columns)[r].every((cell, c) => readNumber(cell) === row[c]),
    }));
  }
  // E19: one check per part, each a number (read with readNumber) or, for a centre that is not a number, the cell itself.
  if (answer.kind === 'grid') {
    const grid = printedGrid(trace);
    return answer.parts.map((part, k) => {
      const want = gridValue(part.ask, grid); const numeric = /^-?\d+$/.test(want);
      return {
        id: `${lesson.id}:${k}`, line: null, part: k,
        test: (text: string) => { const mine = answerParts(text, answer.parts.length)[k]; return numeric ? readNumber(mine) === Number(want) : readCell(mine) === want; },
      };
    });
  }
  if (answer.kind !== 'sets') {
    const want = numberAnswer(lesson, trace);
    return [{ id: `${lesson.id}:0`, line: null, test: (text: string) => want !== null && readNumber(text) === want }];
  }
  const want = expectedSets(answer, trace);
  return answer.parts.map((_, k) => ({
    id: `${lesson.id}:${k}`, line: null, part: k,
    test: (text: string) => { const mine = readSet(answerParts(text, answer.parts.length)[k]); return !!mine && sameSet(mine, want[k]); },
  }));
}

/** E21: what the learner's boxes of answer.step make, a − b; null when either box is not a whole number. */
export function boxesDifference(lesson: Pick<TraceLesson, 'boxes'>, answer: BoxesAnswer, text: string): number | null {
  const names = (lesson.boxes ?? []).map(box => box.var); const parts = answerParts(text, names.length);
  const [a, b] = answer.step.map(name => readBoxNumber(parts[names.indexOf(name)]));
  return a === null || b === null ? null : a - b;
}
/**
 * E21: a difference that is not the step but wraps around to it at 256, as a char does with MSVC (j − m = 257 prints
 * the same triangle): its value, for the card's note; null otherwise. It is not right all the same (the Owner, 3 Oct).
 */
export function boxesWrap(lesson: Pick<TraceLesson, 'answer' | 'boxes'>, trace: CompiledTrace, text: string): number | null {
  const answer = lesson.answer;
  if (answer?.kind !== 'boxes') return null;
  const step = boxesRule(answer, trace).step; const value = boxesDifference(lesson, answer, text);
  return value !== null && value !== step && (((value - step) % 256) + 256) % 256 === 0 ? value : null;
}

/**
 * E21: the first box's code when it is not the first letter's but wraps around to it at 256 (322 or −190 for B), for
 * the card's note; null otherwise (Relief's 09:05 P3).
 */
export function boxesFirstWrap(lesson: Pick<TraceLesson, 'answer' | 'boxes'>, trace: CompiledTrace, text: string): number | null {
  const answer = lesson.answer;
  if (answer?.kind !== 'boxes') return null;
  const want = boxesRule(answer, trace).first.charCodeAt(0); const names = (lesson.boxes ?? []).map(box => box.var);
  const value = readChar(answerParts(text, names.length)[names.indexOf(answer.first)]);
  return value !== null && value !== want && (((value - want) % 256) + 256) % 256 === 0 ? value : null;
}

/**
 * E21: the first box written as a number with a leading 0 that C reads otherwise than as written: in base 8, so 066 is
 * 54 and 010 is 8, and 08 or 09 is no number at all (octal null). For the card's note (Relief's 10:04 P3); null when no
 * box is like that (00 and 07 read the same either way). Only a box whose own check fails, and that no wrap note
 * explains (Relief's 12:12 P2): 0102 is a right ch (66), and 010 and 011 make the right step; 0502 only wraps to B.
 * `wraps`: written without its 0, the box would only wrap around too ('B' / 0 / 0257), so the note does not advise it.
 */
export function boxesOctal(lesson: Pick<TraceLesson, 'answer' | 'boxes'>, trace: CompiledTrace, text: string): { var: string; value: string; octal: number | null; decimal: number; wraps: boolean } | null {
  const answer = lesson.answer;
  if (answer?.kind !== 'boxes') return null;
  const names = (lesson.boxes ?? []).map(box => box.var); const parts = answerParts(text, names.length); const rule = boxesRule(answer, trace);
  const firstWrong = readChar(parts[names.indexOf(answer.first)]) !== rule.first.charCodeAt(0) && boxesFirstWrap(lesson, trace, text) === null;
  const stepWrong = boxesDifference(lesson, answer, text) !== rule.step && boxesWrap(lesson, trace, text) === null;
  for (const [k, part] of parts.entries()) {
    if (!(names[k] === answer.first ? firstWrong : answer.step.includes(names[k]) && stepWrong)) continue;
    const value = part.trim().replace(/\s*;$/, ''); const digits = /^[+\-−–]?0(\d+)$/.exec(value);
    if (!digits) continue;
    const decimal = (/^[-−–]/.test(value) ? -1 : 1) * Number(digits[1]); const octal = readConstant(value);
    if (octal === decimal) continue;
    // Written without its 0, would the box only wrap around ('B' / 0 / 0257: 257)? Then the note gives no advice to write
    // it so (Relief's 13:20 P3).
    const without = parts.map((other, j) => (j === k ? String(decimal) : other)).join('\n');
    const wraps = (names[k] === answer.first ? boxesFirstWrap(lesson, trace, without) : boxesWrap(lesson, trace, without)) !== null;
    return { var: names[k], value, octal, decimal, wraps };
  }
  return null;
}

/**
 * Worked-answer and recap values: for a sets lesson {setA}, {setB} … (each named set) and {part1}, {part2} … (each
 * part's set), written as {G, L, V}; with a box or a number answer (E17) {box}, {numbers} and {numberSum} (numberFacts);
 * for a grid answer (E19) {part1}, {part2} … (each part's value); for a product answer (E20) {row1}, {row2} … (each row
 * of the product, its numbers one space apart). Empty for a printed answer.
 */
export function answerFacts(lesson: Pick<TraceLesson, 'answer' | 'blank' | 'boxes'> & Partial<Pick<TraceLesson, 'spacing'>>, trace: CompiledTrace): Record<string, string> {
  const answer = lesson.answer;
  // E21: {letter} (the first letter; {first} stays the loop's first value from traceFacts, Relief's 11:42 P3), {code}
  // (its code), {step}, and {box1}, {box2} … (the run's own box values, as the code writes them, without the semicolon
  // the box covers).
  if (answer?.kind === 'boxes') {
    const rule = boxesRule(answer, trace);
    return {
      letter: rule.first, code: String(rule.first.charCodeAt(0)), step: String(rule.step),
      ...Object.fromEntries((lesson.boxes ?? []).map((box, k) => [`box${k + 1}`, box.text.replace(/\s*;$/, '')])),
    };
  }
  if (answer?.kind === 'product') return Object.fromEntries(productOf(answer, trace).map((row, r) => [`row${r + 1}`, row.join(' ')]));
  if (answer?.kind === 'grid') {
    const grid = printedGrid(trace);
    return Object.fromEntries(answer.parts.map((part, k) => [`part${k + 1}`, gridValue(part.ask, grid)]));
  }
  // An exact-spacing output (2563 Q3) as the worked answer shows it, {screen}: each row with a · for every space, leading
  // ones too, rows apart by " / ". Prose would drop the leading spaces and a proportional font hides how many there are
  // (Relief's 12:12 P2).
  if (answer?.kind !== 'sets') return { ...numberFacts(lesson, trace), ...(lesson.spacing === 'exact' ? { screen: lines(trace.stdout, 'exact').map(line => line.replace(/ /g, '·')).join(' / ') } : {}) };
  const sets = namedSets(answer, trace);
  return {
    ...Object.fromEntries(Object.entries(sets).map(([name, set]) => [`set${name}`, setText(set)])),
    ...Object.fromEntries(expectedSets(answer, trace).map((set, k) => [`part${k + 1}`, setText(set)])),
  };
}
