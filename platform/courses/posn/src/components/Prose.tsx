// Prose with code tokens marked up. Code (variable names, C statements, the compiler name) is never
// translated: it is wrapped in <code translate="no" lang="en" dir="ltr">.
//  - Thai: every run of Latin characters is code (except a few brand words and plain numbers), so the
//    Thai UI never shows an English-only word outside code.
//  - English: the lesson's own code snippets (lines, highlighted parts, columns, variables) are code.
import { createContext, useContext, type ReactNode } from 'react';
import type { Locale } from '../types.ts';

export const ProseContext = createContext<{ locale: Locale; words: RegExp | null }>({ locale: 'en', words: null });

const escape = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
/** One regex that finds the lesson's code in English prose: comparisons on its variables (x<=4), then its snippets, longest first. */
export function codeWords(snippets: string[], vars: string[] = []): RegExp | null {
  const unique = [...new Set(snippets.map(snippet => snippet.trim()).filter(snippet => /[A-Za-z]/.test(snippet)))].sort((a, b) => b.length - a.length);
  if (!unique.length) return null;
  const compare = vars.length ? `(?:${vars.map(escape).join('|')})(?:<=|>=|==|!=|<|>)-?\\d+|` : '';
  return new RegExp(`(?<![A-Za-z0-9_])(?:${compare}${unique.map(escape).join('|')})(?![A-Za-z0-9_])`, 'g');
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

export function Prose({ text }: { text: string }): ReactNode {
  const { locale, words } = useContext(ProseContext);
  const pieces = locale === 'th' ? thaiPieces(text) : englishPieces(text, words);
  return pieces.map((piece, i) => (piece.code ? <code key={i} translate="no" lang="en" dir="ltr">{piece.text}</code> : piece.text));
}
