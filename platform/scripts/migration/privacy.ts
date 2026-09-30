import { displayName, isCodeShape, isJoinedName } from './parse.ts';
import { holdsAddress, holdsContact, holdsMeetCode } from './screen.ts';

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
// The words and honorifics written before a teacher's name, one or more, in any case (Claude 04:22 P3 #7).
const TEACHER_PREFIX = /^\s*(?:(?:ครู|kru|teacher|t\.|อาจารย์|อ\.|khun|คุณ|miss|mrs?\.?|ms\.?|พี่)\s*)+/iu;
// One note after the name, at the end: a bracketed word that is not itself a joined name ('(Samyan)', not '(Ann.Smith)'),
// or a bracketed Online or grade token even with '.' or '-' ('(ON-LINE)', '(P.4)', '(ป.4-6)'; Claude 07:37 P3 #5). Online
// may hold one space ('(On line)', '(ออน ไลน์)'): TRAILING_NOTE captures it, and a spaced or Thai-only token is never a
// joined name, so it is a note without NOTE_TOKEN. NOTE_TOKEN is read only for a joined name, so it has no space forms
// (they were dead code; Claude 10:24 P3); the verdicts are the same. A grade or level token has a fixed prefix, so a
// dotted short ID in brackets ('(kru.1)') is no note and keeps name_review (Claude 08:56 P3 #2).
const TRAILING_NOTE = /\s*[(（[](on[-–— ]?line|ออน ?ไลน์|[^\s()（）[\]]*)[)）\]]\s*$/iu;
const NOTE_TOKEN = /^(?:on[-–—]?line|ออนไลน์|(?:p|m|k|g|y|gr|lv|lvl|yr|grade|level)\.?\p{Nd}{1,2}(?:-\p{Nd}{1,2})?|[ก-ฮ]\.\p{Nd}{1,2}(?:-\p{Nd}{1,2})?)$/iu;
// A number after the name, dropped first, so a note before it still counts as one ('ครูแอน (Samyan) 2').
const TRAILING_NUMBER = /\s+\p{Nd}+\s*$/u;
/**
 * A teacher label that may be a full name: two or more words after the prefix, or one joined name. A note after the
 * name is not a word of it (P3 #7): one bracketed word at the end ('(Samyan)') or a number (' 2'). Two bracketed words,
 * an earlier bracketed word or a bracketed joined name still count ('Ann (Smith) (Jones)', 'T.Ann (Ann.Smith)'; 06:21 #4).
 * Whitespace is collapsed first, so a long run of spaces, tabs or ideographic spaces takes linear time, not seconds
 * (Claude 08:56 P3 #1; the verdicts are the same).
 */
export const teacherFullName = (label: string) => {
  let rest = label.normalize('NFC').replace(/\s+/gu, ' ').replace(TEACHER_PREFIX, '').replace(TRAILING_NUMBER, '');
  const note = TRAILING_NOTE.exec(rest);
  if (note && (!isJoinedName(note[1]) || NOTE_TOKEN.test(note[1]))) rest = rest.slice(0, note.index);
  const tokens = rest.split(/[\s\p{Cf}()（）[\]]+/u).filter(token => token && !/^\p{Nd}+$/u.test(token));
  return tokens.length >= 2 || tokens.some(isJoinedName);
};
const ONE_WORD = /^[\p{L}\p{M}]+(?:['’.-][\p{L}\p{M}]+)*$/u;
/**
 * The contact screen for a teacher label (Claude 04:22 P3 #8). After the prefix, one word of letters gets the screen a
 * nickname gets (an address or a Meet code), so 'ครูพาส', 'T.Zoom' and 'T.To' are shown; anything else, the full one.
 * The whole label is also checked for a Meet code, and a one-word rest joined with . - or ' gets the full screen, so a
 * LINE ID glued to a word is withheld while 'T.Ann-Marie' and 'Ms Kim-Ly' still show (Claude 06:21 #1, #2).
 */
export const teacherLabelHoldsContact = (label: string) => {
  const rest = label.normalize('NFC').replace(TEACHER_PREFIX, '').trim();
  return ONE_WORD.test(rest) ? holdsAddress(rest) || holdsMeetCode(label) || (/['’.-]/u.test(rest) && holdsContact(rest)) : holdsContact(label);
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
