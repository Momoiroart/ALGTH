// Prose with code tokens marked up. Code (variable names, C statements, the compiler name) is never
// translated: it is wrapped in <code translate="no" lang="en" dir="ltr">.
//  - Thai: every run of Latin characters is code (except a few brand words and plain numbers), so the
//    Thai UI never shows an English-only word outside code.
//  - English: the lesson's own code snippets (lines, highlighted parts, columns, variables) are code.
// A {learner} slot takes the learner's display name (user data: plain text, never translated); without a
// name the sentence is written without it (Thai reads naturally without a pronoun).
import { createContext, Fragment, useContext, type ReactNode } from 'react';
import { COMPOUND, hlText } from '../trace-core.ts';
import type { CompiledTrace, Locale, TraceLesson } from '../types.ts';

export const ProseContext = createContext<{ locale: Locale; words: RegExp | null; learner: string }>({ locale: 'en', words: null, learner: '' });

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
const LATIN_RUN = /[!-~](?:[ -~]*[!-~])?/g;
const SEPARATOR = /([:,] +)/;
const PROSE_WORDS = /^(?:MSVC|Microsoft|XP)$/;
const hasLetter = (text: string) => /[A-Za-z]/.test(text);

/** A Latin run inside Thai: the part from the first to the last token with a letter is code. */
function latinPart(part: string): Piece[] {
  const tokens = part.split(/( +)/);
  const first = tokens.findIndex(hasLetter);
  if (first < 0) return [{ text: part, code: false }];
  let last = tokens.length - 1; while (!hasLetter(tokens[last])) last--;
  let before = tokens.slice(0, first).join(''); let core = tokens.slice(first, last + 1).join(''); let after = tokens.slice(last + 1).join('');
  if (core.startsWith('(') && !core.includes(')')) { before += '('; core = core.slice(1); }
  const end = /[?!]+$|\.$|\)$/.exec(core);
  if (end && !(end[0] === ')' && core.includes('('))) { after = end[0] + after; core = core.slice(0, -end[0].length); }
  return [{ text: before, code: false }, { text: core, code: !PROSE_WORDS.test(core) }, { text: after, code: false }].filter(piece => piece.text);
}

/** Splits Thai text into prose and code pieces. */
export function thaiPieces(text: string): Piece[] {
  const out: Piece[] = []; let at = 0;
  for (const match of text.matchAll(LATIN_RUN)) {
    const start = match.index ?? 0;
    if (start > at) out.push({ text: text.slice(at, start), code: false });
    for (const part of match[0].split(SEPARATOR)) if (part) out.push(...latinPart(part));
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

export function Prose({ text }: { text: string }): ReactNode {
  const { locale, words, learner } = useContext(ProseContext);
  const marked = (part: string) => (locale === 'th' ? thaiPieces(part) : englishPieces(part, words))
    .map((piece, i) => (piece.code ? <code key={i} translate="no" lang="en" dir="ltr">{piece.text}</code> : piece.text));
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
