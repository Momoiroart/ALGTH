/**
 * DATA_RULES rule 12 and MIGRATION_PLAN section 10: a name the platform or the workbook shows (a room, branch, course
 * or teacher label, or a canonical name the admin typed) never holds a meeting link, meeting ID, passcode or contact.
 * One screen serves the workbook validators, the projection and the privacy counts, so they cannot drift apart.
 */
// Meeting services and the words that introduce an ID, a passcode or a LINE contact (English and Thai).
const WORDS = /zoom|meet\.google|google\s*meet|\bteams\b|webex|\bpass(?:code|word|wd)?\b|\bpwd\b|\bpin\b|\bline\b|\bid\b|รหัส|ไอดี|ไลน์|ลิงก์|ลิ้งค์/iu;
// An address: '@', a scheme, 'www.', or a host with a common top-level domain even without a scheme (zoom.us/j/...).
const LINK = /@|https?:|www\.|:\/\/|\b[a-z0-9-]+\.(?:com|net|org|us|io|me|co|th|gl|ly|app|link|info|biz)\b/iu;
// A Google Meet code: abc-defg-hij.
const MEET_CODE = /\b[a-z]{3}-[a-z]{4}-[a-z]{3}\b/iu;
// Digits joined by spaces, dots, dashes, underscores, slashes or colons count as one number (812 3456 7890, 08-1234-5678).
const joinDigits = (text: string) => text.replace(/(?<=\p{Nd})[\s._/:-]+(?=\p{Nd})/gu, '');
const LONG_NUMBER = /\p{Nd}{5,}/u;

/** True when the text may hold a meeting link, meeting ID, passcode or contact (then it is refused or withheld). */
export function holdsContact(text: string): boolean {
  const value = text.normalize('NFC');
  return WORDS.test(value) || LINK.test(value) || MEET_CODE.test(value) || LONG_NUMBER.test(joinDigits(value));
}
