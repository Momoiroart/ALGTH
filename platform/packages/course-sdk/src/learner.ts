// The learner's display name in Thai text written to a child (Owner decision, 28 September 2026).
// Where direct address matters, a Thai template holds a {learner} slot that takes profiles.display_name.
// Everywhere else Thai drops the pronoun: never คุณ, เธอ or นักเรียน as the address word, and never the
// login username or email. English stays with "you" and has no slot.
// The name is user data: a host renders the name piece as plain text in a translate="no" element, never
// as HTML. Without a name the sentence is written without it. Same rules as courses/posn Prose.tsx
// (cleanName, withoutLearner and the spacing around the name); learner.test.ts keeps the two identical.

export const LEARNER_SLOT = '{learner}';

/** The learner's display name as it may appear in a sentence: one line, trimmed, at most 40 characters. */
export const cleanName = (name: string | null | undefined) => (name ?? '').replace(/\s+/g, ' ').trim().slice(0, 40);

/** A {learner} template without a name: the slot and the space it leaves are removed. */
export const withoutLearner = (text: string) => text.split(LEARNER_SLOT).join('').replace(/ {2,}/g, ' ').replace(/ +([!?.,:;)])/g, '$1').trim();

export type LearnerPiece = { text: string; name: boolean };

/**
 * Splits a template into text pieces and name pieces. The name (cleaned here) gets a space on each side,
 * unless the text beside it already has one or punctuation follows. Without a name, or without a slot,
 * the result is one text piece.
 */
export function learnerPieces(template: string, name?: string | null): LearnerPiece[] {
  if (!template.includes(LEARNER_SLOT)) return [{ text: template, name: false }];
  const learner = cleanName(name);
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
export const fillLearner = (template: string, name?: string | null) => learnerPieces(template, name).map(piece => piece.text).join('');
