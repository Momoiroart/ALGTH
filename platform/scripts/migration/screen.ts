/**
 * DATA_RULES rule 12 and MIGRATION_PLAN section 10: a name the platform or the workbook shows (a room, branch, course
 * or teacher label, a class code on the codes tab, a pupil's display name, or a canonical name the admin typed) never
 * holds a meeting link, meeting ID, passcode or contact. One screen serves the workbook validators, the projection and
 * the privacy counts, so they cannot drift apart. The text is folded first (NFKC, format and other default-ignorable
 * characters removed, the ideographic full stops read as '.', whitespace collapsed, lower case), so full-width letters,
 * a zero-width space or a variation selector inside a word, or a run of spaces, hide nothing. Every repeat is bounded
 * or anchored, so a 50,000-character cell is screened in milliseconds (Claude 02:18 P3 #3).
 */
const plain = (text: string) => text.normalize('NFKC').replace(/[\p{Cf}\p{Default_Ignorable_Code_Point}]/gu, '')
  .replace(/[。｡]/gu, '.').replace(/\s+/gu, ' ').trim();
const fold = (text: string) => plain(text).toLowerCase();
// Meeting services, and the words that introduce a passcode or a LINE contact (English and Thai). A passcode word
// counts with digits glued to it too (Passcode4821, pw4821). 'line' and 'ไลน์' inside 'on-line', 'On–line', 'on line',
// 'ออนไลน์', 'ออน ไลน์' or 'ออฟไลน์' are the Online branch, not LINE (Claude 04:22 P3 #1, 05:17 P3 #4). But 'line' before
// an ID or ':', '=', '@' or '#' (not '#' and a short number, as in 'On-line #2'; 06:53 P3 #1), 'on line' after a contact
// verb ('Contact on LINE: …', 'Find us on LINE …'; 05:17 P2), and 'on line' before an ID-shaped token (06:53 P2) are a
// LINE contact again, and so is 'on LINE' in capitals, the app's own name (contactReason).
const WORDS = new RegExp([
  String.raw`zoom|meet\.google|google\s?meet|\bmeet\b|jitsi|\bteams\b|webex|gather\.town`,
  String.raw`\b(?:pass(?:code|word|wd)?|pwd|pw)(?![a-z])|\bp\/w\b`,
  String.raw`(?<!\bon[-–— ]?)\bline\b|\bline ?(?:id\b|[:=@]|#(?! ?[0-9๐-๙]{1,2}(?![0-9๐-๙])))`,
  // 'on line' followed by an ID-shaped token: a letter, and a digit or an inner . or _ (Claude 06:53 P2 (A)), after up
  // to 6 marks ('on line --> kru_a') and a '#N' ('Online #1 kru_a'; 07:37 P2 and P3 #2). A grade, level, room or day
  // token from a fixed prefix list is not an ID ('Online P.4', 'Online Gr.2', 'Online Sat10:00'; 07:37 P3 #1), but any
  // other short letters and digits are ('Online kru99', 'on line ann99'; Claude 08:56 P2 #1, his tested list). Bounded,
  // so a 100k cell takes milliseconds.
  String.raw`(?:\bon[-–— ]?line\b|ออน ?ไลน์)[^\p{L}\p{Nd}]{0,6}(?:#[ ]?[0-9๐-๙]{1,2}[^\p{L}\p{Nd}]{1,3})?(?!(?:p|m|k|g|y|t|v|r|q|gr|gd|lv|lvl|yr|jr|no|rm|ep|ch|wk|pt|gp|grp|sec|sem|gen|vol|ver|pri|lab|age|sat|sun|mon|tue|wed|thu|fri|sa|su)\.?\d{1,2}(?:-\d{1,2})?(?![a-z0-9._-]))(?=[a-z0-9._-]{0,40}[a-z])(?=[a-z0-9._-]{0,40}(?:\d|[._][a-z0-9]))[a-z0-9._-]{3,}`,
  String.raw`(?:\b(?:add|contact|chat|message|msg|find|dm|text|call)|ติดต่อ|แอด|ทัก)(?: ?(?:us|me|kru|teacher|ครู))? ?on[-–— ]?line\b`,
  String.raw`รหัส|ไอดี|(?<!ออน ?|ออฟ ?)ไลน์|ลิงก์|ลิ้งค์|ลิงค์|ลิ้ง|ซูม|พาส|มีท|ทีมส์`,
].join('|'), 'u');
// 'id' or 'pin' before a digit (Thai digits too), and 'code' before a token with a digit ('Room ID A', 'Room Pin',
// 'Code Combat' pass). 'id' and up to 3 marks before an ID-shaped token ('ID - kru_a', 'ID# kru_a', 'ID (kru_a)',
// 'ID → kru_a'; Claude 08:56 P2 #2), or after ':' or '=' before any word of three letters or more, is a LINE ID too
// ('ID: kru_a', 'Teacher ID: somchai', '(ID kru.a)'; Claude 07:37 P2, his tested fixes). Only glued, contrived words
// and 'Student ID - P.4' are newly refused ('Python IDLE3', 'Idea2Code'); 'Idea Lab' and 'Identity 101' pass.
const LABELLED = new RegExp([
  String.raw`\b(?:id|pin) ?[:#=.-]? ?\p{Nd}|\bcode ?[:#=.-]? ?(?=[a-z0-9\p{Nd}-]{0,40}\p{Nd})[a-z0-9\p{Nd}-]{3,}`,
  String.raw`\bid[^\p{L}\p{Nd}]{0,3}(?=[a-z0-9._-]{0,40}[a-z])(?=[a-z0-9._-]{0,40}(?:\d|[._][a-z0-9]))[a-z0-9._-]{3,}|\bid ?[:=] ?[a-z][a-z0-9._-]{2,}`,
].join('|'), 'u');
// An address: '@', a scheme, 'www.', a host with a common top-level domain even without a scheme (zoom.us, t.me,
// bit.ly), or any host followed by a path (lin.ee/..., meet.jit.si/..., forms.gle/..., rb.gy/...). The last one
// starts only where a host can start.
const LINK = /@|https?:|www\.|:\/\/|\b[a-z0-9-]{1,63}\.(?:com|net|org|us|io|me|co|th|gl|ly|app|link|info|biz|gg|at|town|si|ee|to|cc)\b|(?<![a-z0-9.-])[a-z0-9-]{1,63}(?:\.[a-z0-9-]{1,63})*\.[a-z]{2,63}\//u;
// A Google Meet code: abc-defg-hij with any dash (\p{Pd} and the minus sign), a dot or an underscore between the parts,
// with no letter on either side ('meet_abc-defg-hij', 'abc-defg-hij1', '1abc-defg-hij'; Claude 05:17 P3 #2). With spaces only when the whole label is the code in lower
// case (trailing punctuation allowed), so 'Art Club Two', written as a course would be, passes (Claude 04:22 P3 #5).
const MEET_CODE = /(?<![a-z])[a-z]{3}[\p{Pd}−._][a-z]{4}[\p{Pd}−._][a-z]{3}(?![a-z])/u;
const SPACED_MEET_CODE = /^[a-z]{3} [a-z]{4} [a-z]{3}[.,;:!?]?$/u;
// Shapes that hold digits but are not a contact: a year or term range, a school term, a room range (Claude P3 #9).
// None may be the start of a longer number: two digits up to 3 other characters after it make it one ('Room 812-345 -
// 6789'), while a single digit does not ('Room 101-102, 2F', 'Game Design 2025-2026 (2)'). The year range starts with
// digits, so a digit up to 3 characters before it also makes it part of a number ('08-2512-2034', '8 - 2512-2034');
// the word-led shapes check only what follows ('Floor 2 Room 201-202'; Claude 02:18 P2, 04:22 P3 #2). A room range
// is room-shaped: one or two digits, or three, on both sides, with no leading zero ('Room 0812-3456', 'Room
// 812-3456' are numbers; Claude 04:22 P3 #3). Room and term words in Thai and English, Thai digits in room ranges,
// and two-digit second years ('2025-26', '2568/69') are ordinary too (P3 #6). So are lab and studio rooms, merged
// rooms ('Room 101/102', 'Room 101 & 102') and a single year, as in 'Python 2025 #2' (Claude 05:17 P3 #6).
const AFTER = String.raw`(?![^\p{L}\p{Nd}]{0,3}\p{Nd}{2})`, BEFORE = String.raw`(?<!\p{Nd}[^\p{L}\p{Nd}]{0,3})`;
const D = '[0-9๐-๙]', D1 = '[1-9๑-๙]';
const BENIGN = new RegExp([
  String.raw`${BEFORE}\b(?:19|20|25)\d{2} ?[-–—/] ?(?:(?:19|20|25)\d{2}|\d{2})\b${AFTER}`,
  String.raw`(?:ภาคเรียนที่|ภาคเรียน|เทอม|ภาค|\bsemester|\bsem|\bterm) ?${D} ?\/ ?(?:19|20|25)\d{2}${AFTER}`,
  String.raw`(?:\bclass ?rooms?|\brooms?|\brm|\blab|\bstudio|ห้องเรียน|ห้องแล็บ|ห้องคอม|ห้อง) ?(?:${D1}${D}? ?[-–—/&+,] ?${D1}${D}?|${D1}${D}{2} ?[-–—/&+,] ?${D1}${D}{2})(?!${D})${AFTER}`,
  String.raw`${BEFORE}\b(?:19|20|25)\d{2}\b${AFTER}`,
].join('|'), 'gu');
// Digits joined by any short run of other characters (spaces, dots, dashes of any kind, commas, middle dots, emoji)
// count as one number: 812 3456 7890, 081–234–5678, 81·234·567.
const joinDigits = (text: string) => text.replace(BENIGN, ' ').replace(/(?<=\p{Nd})[^\p{L}\p{Nd}]{1,3}(?=\p{Nd})/gu, '');
const LONG_NUMBER = /\p{Nd}{5,}/u;

/**
 * The screen for one word (a pupil's display name or the nickname the admin types; Claude 04:22 P2): only what
 * letters and ' . - can carry, an address or a Meet code. A word that is a meeting word ('Pass', 'Zoom', 'ไลน์') is an
 * ordinary nickname; the callers refuse any number character on their own.
 */
export function holdsAddress(text: string): boolean {
  const value = fold(text);
  return LINK.test(value) || MEET_CODE.test(value) || SPACED_MEET_CODE.test(plain(text));
}

/**
 * Which rule finds a contact in the text, as a fixed word the CLI may print (Claude 04:22 P3 #6): an address or Meet
 * code, a meeting word or labelled ID, or a long number; null when none does.
 */
// 'on LINE' with LINE in capitals is the app, whatever follows (Claude 06:53 P2 (B)); read on the case-kept text.
const ON_LINE_APP = /\b[Oo]n[-–— ]?LINE\b/u;
export function contactReason(text: string): 'address' | 'meeting_word' | 'long_number' | null {
  const value = fold(text);
  if (LINK.test(value) || MEET_CODE.test(value) || SPACED_MEET_CODE.test(plain(text))) return 'address';
  if (WORDS.test(value) || LABELLED.test(value) || ON_LINE_APP.test(plain(text))) return 'meeting_word';
  return LONG_NUMBER.test(joinDigits(value)) ? 'long_number' : null;
}

/** A Meet code anywhere in the text, with any dash, or spaced when it is the whole text (Claude 06:21 R4 P3 #1). */
export function holdsMeetCode(text: string): boolean {
  return MEET_CODE.test(fold(text)) || SPACED_MEET_CODE.test(plain(text));
}

/**
 * The reason a one-word value (a nickname) is refused, as a fixed word: an address or Meet code, or a long number. A
 * meeting word is never its reason, since the one-word screen allows meeting words (Claude 06:21 R4 P3 #3).
 */
export function oneWordReason(text: string): 'address' | 'long_number' | null {
  if (holdsAddress(text)) return 'address';
  return LONG_NUMBER.test(joinDigits(fold(text))) ? 'long_number' : null;
}

/** True when the text may hold a meeting link, meeting ID, passcode or contact (then it is refused or withheld). */
export function holdsContact(text: string): boolean {
  return contactReason(text) !== null;
}
