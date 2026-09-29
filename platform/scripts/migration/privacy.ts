import { displayName, isCodeShape, isJoinedName } from './parse.ts';
import { holdsContact } from './screen.ts';

/**
 * Section 10 privacy checks, run on this PC with the originals (counts only). Tokens are compared in NFC lower case;
 * a pupil's name token counts only from 3 characters, so short words cannot match by chance.
 */
export type PrivacyInput = {
  /** Names the platform will show: class names and the canonical room, branch and course names. */
  names: readonly string[];
  /** Display names of the pupils being loaded. */
  displayNames: readonly string[];
  /** Teacher labels being loaded. */
  teacherLabels: readonly string[];
  /** Canonical room names. */
  roomNames: readonly string[];
  /** Registration child-name and English-name cells (read in memory only). */
  registrations: readonly { childName: string; englishName: string }[];
};

const fold = (value: string) => value.normalize('NFC').toLowerCase();
// Words split on spaces, brackets, commas, middle dots and format characters (a zero-width joiner splits words, as
// in displayName), so the verify count agrees with the projection.
const words = (value: string) => fold(value).split(/[\s\p{Cf}()（）[\],.·]+/u).filter(Boolean);
const TEACHER_PREFIX = /^\s*(ครู|kru|teacher|t\.)\s*/iu;
/** A teacher label that may be a full name: two or more words after the prefix, or one joined name. */
export const teacherFullName = (label: string) => {
  const rest = label.normalize('NFC').replace(TEACHER_PREFIX, '');
  const tokens = rest.split(/[\s\p{Cf}]+/u).filter(Boolean);
  return tokens.length >= 2 || tokens.some(isJoinedName);
};

export function privacyCounts(input: PrivacyInput) {
  const given = new Set<string>(), surnames = new Set<string>();
  for (const { childName, englishName } of input.registrations) {
    for (const cell of [childName, englishName]) {
      const tokens = words(cell).filter(token => [...token].length >= 3);
      tokens.forEach((token, index) => (index === 0 ? given : surnames).add(token));
    }
    const shown = displayName(childName, englishName).name;
    if (shown) given.add(fold(shown));
  }
  const pupilTokens = new Set([...given, ...surnames]);
  return {
    names_with_pupil_name: input.names.filter(name => words(name).some(token => pupilTokens.has(token))).length,
    display_names_with_surname: input.displayNames.filter(name => surnames.has(fold(name)) && !given.has(fold(name))).length,
    teacher_full_names: input.teacherLabels.filter(teacherFullName).length,
    rooms_with_links: input.roomNames.filter(holdsContact).length,
    // Each part of a class name is screened on its own; its code part, when code-shaped, cannot hold a contact.
    names_with_contact: input.names.filter(name => name.split(' · ').some(part => !isCodeShape(part.trim().toLowerCase()) && holdsContact(part))).length,
  };
}
