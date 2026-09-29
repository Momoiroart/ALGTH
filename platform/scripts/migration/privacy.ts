import { displayName } from './parse.ts';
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
const words = (value: string) => fold(value).split(/[\s()（）[\],.·]+/u).filter(Boolean);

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
    teacher_full_names: input.teacherLabels.filter(label => words(label.replace(/^\s*(ครู|kru|teacher|t\.)\s*/iu, '')).length >= 2).length,
    rooms_with_links: input.roomNames.filter(holdsContact).length,
    names_with_contact: input.names.filter(holdsContact).length,
  };
}
