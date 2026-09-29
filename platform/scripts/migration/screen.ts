/**
 * DATA_RULES rule 12 and MIGRATION_PLAN section 10: a name the platform or the workbook shows (a room, branch, course
 * or teacher label, a class code on the codes tab, or a canonical name the admin typed) never holds a meeting link,
 * meeting ID, passcode or contact. One screen serves the workbook validators, the projection and the privacy counts,
 * so they cannot drift apart. The text is folded first (NFKC, format characters removed, lower case), so full-width
 * letters or a zero-width space inside a word hide nothing.
 */
const fold = (text: string) => text.normalize('NFKC').replace(/\p{Cf}/gu, '').toLowerCase();
// Meeting services, and the words that introduce a passcode or a LINE contact (English and Thai).
const WORDS = /zoom|meet\.google|google\s*meet|\bmeet\b|jitsi|\bteams\b|webex|gather\.town|\bpass(?:code|word|wd)?\b|\bpwd\b|\bpw\b|\bp\/w\b|\bline\b|รหัส|ไอดี|ไลน์|ลิงก์|ลิ้งค์|ลิงค์|ลิ้ง|ซูม|พาส|มีท|ทีมส์/u;
// 'id' or 'pin' before a digit, and 'code' before a token with a digit ('Room ID A', 'Room Pin', 'Code Combat' pass).
const LABELLED = /\b(?:id|pin)\s*[:#=.-]?\s*\d|\bcode\s*[:#=.-]?\s*(?=[a-z0-9-]*\d)[a-z0-9-]{3,}/u;
// An address: '@', a scheme, 'www.', a host with a common top-level domain even without a scheme (zoom.us), or any
// host followed by a path (lin.ee/..., meet.jit.si/..., forms.gle/..., rb.gy/...).
const LINK = /@|https?:|www\.|:\/\/|\b[a-z0-9-]+\.(?:com|net|org|us|io|me|co|th|gl|ly|app|link|info|biz|gg|at|town|si|ee|to|cc)\b|[a-z0-9-]+(?:\.[a-z0-9-]+)*\.[a-z]{2,}\//u;
// A Google Meet code: abc-defg-hij or abc.defg.hij.
const MEET_CODE = /\b[a-z]{3}[-.][a-z]{4}[-.][a-z]{3}\b/u;
// Shapes that hold digits but are not a contact: a year or term range, a school term, a room range (Claude P3 #9).
const BENIGN = /\b(?:19|20|25)\d{2}\s*[-–—/]\s*(?:19|20|25)\d{2}\b|(?:เทอม|ภาค|term)\s*\d\s*\/\s*(?:19|20|25)\d{2}|(?:room|rm|ห้อง)\s*\d{1,4}\s*[-–—]\s*\d{1,4}/gu;
// Digits joined by any short run of other characters (spaces, dots, dashes of any kind, commas, middle dots, emoji)
// count as one number: 812 3456 7890, 081–234–5678, 81·234·567.
const joinDigits = (text: string) => text.replace(BENIGN, ' ').replace(/(?<=\p{Nd})[^\p{L}\p{Nd}]{1,3}(?=\p{Nd})/gu, '');
const LONG_NUMBER = /\p{Nd}{5,}/u;

/** True when the text may hold a meeting link, meeting ID, passcode or contact (then it is refused or withheld). */
export function holdsContact(text: string): boolean {
  const value = fold(text);
  return WORDS.test(value) || LABELLED.test(value) || LINK.test(value) || MEET_CODE.test(value) || LONG_NUMBER.test(joinDigits(value));
}
