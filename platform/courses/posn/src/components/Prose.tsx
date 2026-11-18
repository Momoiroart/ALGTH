// Prose with code tokens marked up. Code (variable names, C statements, the compiler name) is never
// translated: it is wrapped in <code translate="no" lang="en" dir="ltr">.
//  - Thai: every run of Latin characters is code (except a few brand words and plain numbers), so the
//    Thai UI never shows an English-only word outside code.
//  - English: the lesson's own code snippets (lines, highlighted parts, columns, variables) are code.
// A {learner} slot takes the learner's display name (user data: plain text, never translated); without a
// name the sentence is written without it (Thai reads naturally without a pronoun).
// E17: the box the paper prints in the code (□, box.ts) is drawn as a box wherever it appears (Boxed), with its name
// for a screen reader.
import { createContext, Fragment, useContext, type ReactNode } from 'react';
import { BOX } from '../box.ts';
import { traceCopy } from '../copy.ts';
import { COMPOUND, hlText } from '../trace-core.ts';
import type { CompiledTrace, Locale, TraceLesson } from '../types.ts';

// `exam` (a restricted full test, D3 of Relief's 18 Nov 11:27 review): the paper's text is a sentence, never code, so it
// shows in the reading font, and an English line and its Thai line each get a line of their own (examLines).
export const ProseContext = createContext<{ locale: Locale; words: RegExp | null; learner: string; exam?: boolean }>({ locale: 'en', words: null, learner: '' });

export type ExamLine = { text: string; lang: Locale };
const THAI = /[฀-๿]/;
const LATIN = /[A-Za-z]/;
const ENDS_SENTENCE = /[.?!:]["”')\]]*$/;
const bare = (token: string) => token.toLowerCase().replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, '');
type Run = { kind: 'th' | 'en'; tokens: string[] };
/**
 * An exam line that holds an English sentence and its Thai one, split into one line per language (rule 18: a Thai line
 * beside each English line). Only a whole English sentence at the start or the end of a line becomes its own line: an
 * English word or code inside a Thai sentence stays in it, and English words after the English sentence's last full stop
 * or question mark open the Thai line. A word repeated where the two sentences meet is shown once.
 */
export function examLines(text: string): ExamLine[] {
  const out: ExamLine[] = [];
  for (const line of text.split('\n')) {
    const tokens = line.split(/\s+/).filter(Boolean);
    if (!tokens.length) continue;
    // Runs of one script; a token with neither (a number, a sign) joins the run after it, or the last run at the end.
    const runs: Run[] = []; let pending: string[] = [];
    for (const token of tokens) {
      const kind = THAI.test(token) ? 'th' : LATIN.test(token) ? 'en' : null;
      if (!kind) { pending.push(token); continue; }
      const last = runs.at(-1);
      if (last?.kind === kind) last.tokens.push(...pending, token);
      else runs.push({ kind, tokens: [...pending, token] });
      pending = [];
    }
    if (pending.length) { if (runs.length) runs.at(-1)!.tokens.push(...pending); else runs.push({ kind: 'en', tokens: pending }); }
    const firstThai = runs.findIndex(run => run.kind === 'th');
    if (firstThai < 0) { out.push({ text: tokens.join(' '), lang: 'en' }); continue; }
    const lastThai = runs.length - 1 - [...runs].reverse().findIndex(run => run.kind === 'th');
    const sentence = (run: Run) => run.tokens.filter(token => LATIN.test(token)).length >= 3 && run.tokens.some(token => ENDS_SENTENCE.test(token));
    const lead = firstThai === 1 && sentence(runs[0]) ? runs[0].tokens : [];
    const tail = lastThai === runs.length - 2 && sentence(runs[runs.length - 1]) ? runs[runs.length - 1].tokens : [];
    let thai = runs.slice(lead.length ? 1 : 0, tail.length ? -1 : undefined).flatMap(run => run.tokens);
    let english = lead;
    if (english.length) {
      // The English sentence ends at its last full stop; what follows belongs to the Thai sentence.
      let end = english.length - 1; while (end >= 0 && !ENDS_SENTENCE.test(english[end])) end--;
      thai = [...english.slice(end + 1), ...thai]; english = english.slice(0, end + 1);
      const repeats = (word: string | undefined) => !!word && LATIN.test(thai[0]) && bare(word) === bare(thai[0]);
      if (thai.length > 1 && (repeats(thai[1]) || repeats(english.at(-1)))) thai = thai.slice(1);
      out.push({ text: english.join(' '), lang: 'en' });
    }
    out.push({ text: thai.join(' '), lang: 'th' });
    if (tail.length) out.push({ text: tail.join(' '), lang: 'en' });
  }
  return out;
}

/**
 * Text with each □ (E17) drawn as the paper's box: an empty bordered box on screen, its name ("the box") for a screen
 * reader, in the reader's language inside Latin code. Text without □ is returned as it is.
 */
export function Boxed({ text, locale }: { text: string; locale: Locale }): ReactNode {
  if (!text.includes(BOX)) return text;
  return text.split(BOX).map((part, i) => (
    <Fragment key={i}>{i > 0 && <span className="trace-box"><span className="trace-sr" lang={locale}>{traceCopy[locale].box}</span></span>}{part}</Fragment>
  ));
}

const escape = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
/** One regex that finds the lesson's code in English prose: comparisons on its variables (x<=4), then its snippets, longest first. */
export function codeWords(snippets: string[], vars: string[] = []): RegExp | null {
  const unique = [...new Set(snippets.map(snippet => snippet.trim()).filter(snippet => /[A-Za-z]/.test(snippet)))].sort((a, b) => b.length - a.length);
  if (!unique.length) return null;
  const compare = vars.length ? `(?:${vars.map(escape).join('|')})(?:<=|>=|==|!=|<|>)-?\\d+|` : '';
  return new RegExp(`(?<![A-Za-z0-9_])(?:${compare}${unique.map(escape).join('|')})(?![A-Za-z0-9_])`, 'g');
}

/**
 * The lesson's code for English prose (codeWords): its lines, every part that runs, the columns, each checked
 * condition and its parts, the variables and functions, and what each op= means. `code` is by printed line number.
 */
export function lessonWords(lesson: TraceLesson, trace: CompiledTrace, code: string[]): RegExp | null {
  const table = lesson.table;
  const functions = code.flatMap(line => [...line.matchAll(/([A-Za-z_]\w*)\s*\(/g)].map(match => match[1])).filter(name => name !== 'for');
  // Every checked condition also gives its parts ((x%3)==0, x%3 …), so prose that quotes one marks it as code whole.
  const checks = [table.round.hl, ...(lesson.conditions ?? []).flatMap(entry => (entry.hl ? [entry.hl] : [])),
    ...trace.steps.filter(step => step.kind === 'cond').map(step => hlText(code, step))];
  // E8: "sum += x means sum = sum + x" marks the meaning as code whole, like the line itself.
  const meanings = trace.steps.flatMap(step => {
    const parts = COMPOUND.exec(hlText(code, step)); if (!parts) return [];
    const [, lhs, op, rhs] = parts; return [`${lhs} = ${lhs} ${op} ${rhs}`, `${lhs} = ${lhs} ${op} (${rhs})`];
  });
  return codeWords([
    ...code, ...trace.steps.map(step => hlText(code, step)), ...trace.steps.map(step => hlText(code, step).replace(/;$/, '')),
    ...table.columns.flatMap(column => [column.code, column.code.replace(/;$/, ''), column.guide]), table.round.hl,
    ...checks.flatMap(conditionParts), ...trace.vars, ...functions, ...functions.map(name => `${name}()`), ...meanings,
  ], trace.vars);
}

/** True when the parentheses in `text` are balanced. */
const balanced = (text: string) => {
  let depth = 0;
  for (const char of text) { if (char === '(') depth++; else if (char === ')' && --depth < 0) return false; }
  return depth === 0;
};
/** True when one pair of parentheses wraps the whole of `text`: "(x%3)" yes, "(x%3)==(0)" no. */
const wrapped = (text: string) => {
  if (!text.startsWith('(') || !text.endsWith(')')) return false;
  let depth = 0;
  for (let i = 0; i < text.length - 1; i++) { if (text[i] === '(') depth++; else if (text[i] === ')' && --depth === 0) return false; }
  return true;
};
/**
 * The pieces of a checked condition that prose may quote, so each is marked as code whole (not "(" [x] "%3)==0"):
 * each side of && and ||, each with its outer parentheses and without, and each side of a comparison.
 * '((x%3)==0)&&((x%5)==0)' -> '((x%3)==0)', '(x%3)==0', 'x%3', '((x%5)==0)', '(x%5)==0', 'x%5'.
 */
export function conditionParts(condition: string): string[] {
  const out: string[] = [];
  const add = (text: string) => {
    let part = text.trim();
    while (part && balanced(part)) { out.push(part); if (!wrapped(part)) break; part = part.slice(1, -1).trim(); }
  };
  for (const side of condition.split(/&&|\|\|/)) {
    add(side);
    let inner = side.trim(); while (wrapped(inner)) inner = inner.slice(1, -1).trim();
    for (const operand of inner.split(/==|!=|<=|>=|<|>/)) if (operand.trim() !== inner) add(operand);
  }
  return [...new Set(out)].filter(part => /[A-Za-z]/.test(part));
}

export type Piece = { text: string; code: boolean };
// The box (□, E17) is part of the code it sits in: "m < □" is one Latin run and one operand. The math steps' operators
// (× ÷ − – ∩ ∪ →) join a run too, so an equation is one chip: "'Z' − 'A' = 90 − 65 = 25", not "'Z'" and "'A' = 90"
// (Relief's 11:42 P3). An ellipsis stands for the terms it leaves out: "2 × (0 + 1 + … + 10)" is one operand. A · is a
// printed space ("·A··B"), so a row written that way stays one chip, in the code font (Relief's 12:12 P2).
const MATH = '×÷−–∩∪→';
const LATIN_RUN = new RegExp(`[!-~□${MATH}…·](?:[ -~□${MATH}…·]*[!-~□${MATH}…·])?`, 'g');
const SEPARATOR = /([:,] +)/;
/** A set's commas belong to it: "{H, K, N}" is one operand, not three chips with the braces glued on. */
const SET = /\{[^{}]*\}/g;
// The compiler's name is a word, not code: "Microsoft C 19.51". A lone C is the language only after ภาษา or โปรแกรม
// (thaiPieces); anywhere else ("str[3] เป็น C", "A, B, C") it is a letter, so it stays code.
const PROSE_WORDS = /^(?:MSVC|Microsoft|Microsoft C|XP|HKICO|HKICO Python)$/;
const LANGUAGE_BEFORE = /(?:ภาษา|โปรแกรม)\s*$/;
const hasLetter = (text: string) => /[A-Za-z]/.test(text);
/** An operator standing alone between spaces ('=' in 'Sum = 1050'), or glued to the operand after it ('-1' in 'sum -1'). */
const OPERATOR = new RegExp(`^(?:[-+*/%${MATH}]|==|!=|<=|>=|<|>|=|&&|\\|\\|)$`);
const GLUED = new RegExp(`^(?:[-+*/%${MATH}]|==|!=|<=|>=|<|>|=)[-−\\w'(□{]`);
/** Starts a value: a name, number, quoted letter, set, the box or "…"; an opening bracket only with one of those after it,
 * perhaps signed: "(-1)" in "sum = 0 + (-1) = -1" (Relief's 13:20 P3). */
const OPERAND = /^[-+−]?\(*[-+−]?[\w'□{…]/;
/** Ends a value: a name, number, quoted letter, set, the box or "…", perhaps with closing brackets ('y)' yes, ')' no). */
const ENDS_OPERAND = /[\w'□}…][)\]]*$/;
const count = (text: string, char: string) => text.split(char).length - 1;

/**
 * A Latin run inside Thai: the part from the first to the last token with a letter is code, together with the
 * operators and operands joined to it by spaces, so an expression stays whole: 'Sum = 1050', 'x <= 20', 'y > -1',
 * 'y+(x-1)*5 - 1)%26)'. A number on its own ('3 รอบ') stays prose.
 */
function latinPart(part: string): Piece[] {
  // A space inside a string literal (printf(" "), "%c ") belongs to it: hide it while splitting, restore it after.
  const tokens = part.replace(/"[^"]*"/g, text => text.replace(/ /g, '\u0001')).split(/( +)/).map(token => token.replace(/\u0001/g, ' '));
  let first = tokens.findIndex(hasLetter);
  if (first < 0) return [{ text: part, code: false }];
  let last = tokens.length - 1; while (!hasLetter(tokens[last])) last--;
  // Tokens sit at even indices, the spaces between them at odd ones.
  for (;;) {
    if (last + 2 < tokens.length && GLUED.test(tokens[last + 2])) last += 2;
    else if (last + 4 < tokens.length && OPERATOR.test(tokens[last + 2]) && OPERAND.test(tokens[last + 4])) last += 4;
    else break;
  }
  const back = () => { while (first >= 4 && OPERATOR.test(tokens[first - 2]) && ENDS_OPERAND.test(tokens[first - 4])) first -= 4; };
  back();
  // Python's and/or join the comparison before it, so '3 > 2 and 2 == True' is one chip, not '3 > 2' + 'and 2 == True'.
  while (first >= 2 && /^(?:and|or)$/.test(tokens[first]) && ENDS_OPERAND.test(tokens[first - 2])) { first -= 2; back(); }
  let before = tokens.slice(0, first).join(''); let core = tokens.slice(first, last + 1).join(''); let after = tokens.slice(last + 1).join('');
  if (core.startsWith('(') && !core.includes(')')) { before += '('; core = core.slice(1); }
  // Punctuation after the expression is prose, and so is a closing bracket it never opened ('x = 1):'); ';' ends a statement.
  for (;;) {
    const mark = /[:,.?!]$/.test(core) || (core.endsWith(')') && count(core, '(') < count(core, ')'));
    if (!mark) break;
    after = core.slice(-1) + after; core = core.slice(0, -1);
  }
  return [{ text: before, code: false }, { text: core, code: !PROSE_WORDS.test(core) }, { text: after, code: false }].filter(piece => piece.text);
}

// An HKICO paper's English question, kept as printed in a Thai prompt, is a sentence, not code (Relief 20 Oct P2): it reads as
// one block of body text, and only the code it quotes (group 1 to 4) stays a chip.
const EXAM_QUESTION = /What is the (?:5th )?expected output(?: of the code)?\?|What is the [Oo]utput(?: of the (?:following )?(?:code|program))?\?|Which of the following (?:is the (?:possible )?output of the program below|will be printed after the execution of the (?:following )?script)\?|Which of the following is the value of variable ‘(.+?)’ in the program below\?|What does expression (.+?) evaluate to\?|What is the value of +(.+?) *\?|What is the output of the (?:following )?(?:nested loop|function call|variable assignment|(\w+\(\)) function call)/g;

/** Splits Thai text into prose and code pieces. */
export function thaiPieces(text: string): Piece[] {
  const out: Piece[] = []; let at = 0;
  for (const match of text.matchAll(EXAM_QUESTION)) {
    const start = match.index ?? 0; const code = match[1] ?? match[2] ?? match[3] ?? match[4];
    if (start > at) out.push(...thaiRuns(text.slice(at, start)));
    if (code) { const cut = match[0].indexOf(code); out.push({ text: match[0].slice(0, cut), code: false }, { text: code, code: true }, { text: match[0].slice(cut + code.length), code: false }); }
    else out.push({ text: match[0], code: false });
    at = start + match[0].length;
  }
  if (at < text.length) out.push(...thaiRuns(text.slice(at)));
  return out;
}

function thaiRuns(text: string): Piece[] {
  const out: Piece[] = []; let at = 0;
  for (const match of text.matchAll(LATIN_RUN)) {
    const start = match.index ?? 0;
    if (start > at) out.push({ text: text.slice(at, start), code: false });
    const before = text.slice(0, start);
    const run = match[0].replace(SET, set => set.replace(/,/g, '\u0002'));
    for (const piece of run.split(SEPARATOR)) {
      const part = piece.replace(/\u0002/g, ',');
      if (part) out.push(...(part.trim() === 'C' && LANGUAGE_BEFORE.test(before) ? [{ text: part, code: false }] : latinPart(part)));
    }
    at = start + match[0].length;
  }
  if (at < text.length) out.push({ text: text.slice(at), code: false });
  return out;
}

/** Splits English text into prose and the lesson's code snippets. */
export function englishPieces(text: string, words: RegExp | null): Piece[] {
  if (!words) return [{ text, code: false }];
  const out: Piece[] = []; let at = 0;
  for (const match of text.matchAll(words)) {
    const start = match.index ?? 0;
    if (start > at) out.push({ text: text.slice(at, start), code: false });
    out.push({ text: match[0], code: true });
    at = start + match[0].length;
  }
  if (at < text.length) out.push({ text: text.slice(at), code: false });
  return out;
}

/** The learner's display name as it may appear in a sentence: one line, trimmed, at most 40 characters. */
export const cleanName = (name: string | null | undefined) => (name ?? '').replace(/\s+/g, ' ').trim().slice(0, 40);
/** A {learner} template without a name: the slot and the space it leaves are removed. */
export const withoutLearner = (text: string) => text.split('{learner}').join('').replace(/ {2,}/g, ' ').replace(/ +([!?.,:;)])/g, '$1').trim();

// Hint readability (the Owner, 9 Oct): an equation in prose ("3 × (0 + 3 + … + 18) = 3 × 63 = 189") never breaks
// inside a side; a line may break only before an "=".
const NUMBER = '[-−]?\\(*(?:\\d(?:[\\d,.]*\\d)?|…)\\)*';
const EQUATION = new RegExp(`${NUMBER}(?:\\s*(?:[-+−×÷*/%=]|==|<=|>=|<|>)\\s*${NUMBER})+`, 'g');
/** Prose text with each equation kept whole (`whole` on Prose); the rest as Boxed. */
export function Equations({ text, locale }: { text: string; locale: Locale }): ReactNode {
  const out: ReactNode[] = []; let at = 0;
  for (const match of text.matchAll(EQUATION)) {
    const start = match.index ?? 0;
    if (start > at) out.push(<Boxed key={`t${start}`} text={text.slice(at, start)} locale={locale}/>);
    const sides = match[0].split(/ (?==)/);
    out.push(<Fragment key={`e${start}`}>{sides.map((side, k) => <Fragment key={k}>{k > 0 && ' '}<span className="trace-eq">{side}</span></Fragment>)}</Fragment>);
    at = start + match[0].length;
  }
  if (at < text.length) out.push(<Boxed key={`t${at}`} text={text.slice(at)} locale={locale}/>);
  return out;
}

const OPERATOR_ONLY = /^ *(?:==|!=|<=|>=|[-+*/%×÷−=<>]) *$/;
const OPERATOR_NUMBER = new RegExp(`^ *(?:==|!=|<=|>=|[-+*/%×÷−=<>]) *${NUMBER}`);
/**
 * English marks only the lesson's code, so "x + y" is two chips and a "+", and "y = 0" a chip and " = 0": with `whole`,
 * a chip, an operator and the chip or number after it stay on one line, as Thai's one chip does.
 */
export function joinOperands(pieces: Piece[]): Piece[][] {
  const out: Piece[][] = [];
  for (let i = 0; i < pieces.length; i++) {
    const piece = pieces[i];
    const last = out.at(-1);
    const joined = last?.at(-1)?.code;
    if (!piece.code && joined && OPERATOR_ONLY.test(piece.text) && pieces[i + 1]?.code) { last!.push(piece, pieces[i + 1]); i++; continue; }
    if (!piece.code && joined) {
      const head = OPERATOR_NUMBER.exec(piece.text)?.[0];
      if (head) { last!.push({ text: head, code: false }); if (piece.text.length > head.length) out.push([{ text: piece.text.slice(head.length), code: false }]); continue; }
    }
    out.push([piece]);
  }
  return out;
}

export function Prose({ text, whole = false }: { text: string; whole?: boolean }): ReactNode {
  const { locale, words, learner, exam } = useContext(ProseContext);
  if (exam) {
    const lines = examLines(withoutLearner(text));
    if (lines.length < 2) return <Boxed text={text.includes('{learner}') ? withoutLearner(text) : text} locale={locale}/>;
    return lines.map((line, i) => <span key={i} className="prose-exam-line" lang={line.lang}><Boxed text={line.text} locale={locale}/></span>);
  }
  const one =(piece: Piece, i: number) => (piece.code ? <code key={i} translate="no" lang="en" dir="ltr"><Boxed text={piece.text} locale={locale}/></code>
    : whole ? <Equations key={i} text={piece.text} locale={locale}/> : <Boxed key={i} text={piece.text} locale={locale}/>);
  const marked = (part: string) => {
    const pieces = locale === 'th' ? thaiPieces(part) : englishPieces(part, words);
    if (!whole) return pieces.map(one);
    return joinOperands(pieces).map((group, i) => (group.length === 1 ? one(group[0], i)
      : <span key={i} className="trace-eq">{group.map((piece, k) => (piece.code ? one(piece, k) : <Boxed key={k} text={piece.text} locale={locale}/>))}</span>));
  };
  if (!text.includes('{learner}')) return marked(text);
  if (!learner) return marked(withoutLearner(text));
  const parts = text.split('{learner}');
  return parts.map((part, i) => (
    <Fragment key={i}>
      {i > 0 && <>{parts[i - 1] && !/\s$/.test(parts[i - 1]) ? ' ' : ''}<span className="trace-name" translate="no">{learner}</span>{part && !/^[\s!?.,:;)]/.test(part) ? ' ' : ''}</>}
      {marked(part)}
    </Fragment>
  ));
}
