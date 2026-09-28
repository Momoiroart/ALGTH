// The learner's display name in Thai text written to a child (Owner decision, 28 September 2026).
// Where direct address matters, a Thai template holds a {learner} slot that takes profiles.display_name.
// Everywhere else Thai drops the pronoun: never คุณ, เธอ or นักเรียน as the address word, and never the
// login username or email. English stays with "you" and has no slot.
// The name is user data: a host renders the name piece as plain text in a translate="no" element, never
// as HTML. Without a name the sentence is written without it. Same rules as courses/posn Prose.tsx
// (cleanName, withoutLearner and the spacing around the name); learner.test.ts keeps the two identical.
// One difference until POSN takes the same change in a follow-up: this cleanName cuts a long name between
// user-perceived characters and trims the cut, where Prose.cleanName cuts at 40 UTF-16 code units.

export const LEARNER_SLOT = '{learner}';

/** The longest name a sentence shows, in user-perceived characters. A heading may pass a larger limit. */
export const NAME_MAX = 40;

// User-perceived characters: a Thai consonant keeps its vowel and tone marks, an emoji keeps both halves of its
// surrogate pair and its modifiers. Intl.Segmenter where the browser has it (Firefox before 125 does not); else
// code points, with combining marks, sara am, skin tones and zero-width joins kept on the character before.
const graphemes = (text: string): string[] => {
  if (typeof Intl.Segmenter === 'function') return Array.from(new Intl.Segmenter(undefined, { granularity: 'grapheme' }).segment(text), part => part.segment);
  return Array.from(text).reduce<string[]>((out, char) => {
    const last = out.length - 1;
    if (last >= 0 && (/[\p{M}\u0e33\u200d\u{1f3fb}-\u{1f3ff}]/u.test(char) || out[last].endsWith('\u200d'))) out[last] += char; else out.push(char);
    return out;
  }, []);
};

/**
 * The learner's display name as it may appear in a sentence: one line, trimmed, at most `max` characters.
 * A longer name is cut between characters (never inside one) and the cut is trimmed, so no space is left
 * before the punctuation that follows. `max = Infinity` keeps the whole name.
 */
export const cleanName = (name: string | null | undefined, max = NAME_MAX) => {
  const line = (name ?? '').replace(/\s+/g, ' ').trim();
  return line.length <= max ? line : graphemes(line).slice(0, max).join('').trimEnd();
};

/** A {learner} template without a name: the slot and the space it leaves are removed. */
export const withoutLearner = (text: string) => text.split(LEARNER_SLOT).join('').replace(/ {2,}/g, ' ').replace(/ +([!?.,:;)])/g, '$1').trim();

export type LearnerPiece = { text: string; name: boolean };

/**
 * Splits a template into text pieces and name pieces. The name (cleaned here) gets a space on each side,
 * unless the text beside it already has one or punctuation follows. Without a name, or without a slot,
 * the result is one text piece.
 */
export function learnerPieces(template: string, name?: string | null, max = NAME_MAX): LearnerPiece[] {
  if (!template.includes(LEARNER_SLOT)) return [{ text: template, name: false }];
  const learner = cleanName(name, max);
  if (!learner) return [{ text: withoutLearner(template), name: false }];
  const parts = template.split(LEARNER_SLOT);
  const pieces: LearnerPiece[] = [];
  parts.forEach((part, i) => {
    if (i > 0) {
      const before = parts[i - 1] && !/\s$/.test(parts[i - 1]) ? ' ' : '';
      const after = part && !/^[\s!?.,:;)]/.test(part) ? ' ' : '';
      if (before) pieces.push({ text: before, name: false });
      pieces.push({ text: learner, name: true });
      part = after + part;
    }
    if (part) pieces.push({ text: part, name: false });
  });
  // Neighbouring text pieces become one, so a host renders one text node between names.
  return pieces.reduce<LearnerPiece[]>((out, piece) => {
    const last = out[out.length - 1];
    if (last && !last.name && !piece.name) last.text += piece.text; else out.push({ ...piece });
    return out;
  }, []);
}

/** The template as one plain string, for places that cannot hold markup (placeholder, aria-label, window.confirm). */
export const fillLearner = (template: string, name?: string | null, max = NAME_MAX) => learnerPieces(template, name, max).map(piece => piece.text).join('');
