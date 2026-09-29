/** Pure field parsers for the R4 projection (MIGRATION_PLAN 7.7). No filesystem, clock, randomness or logging; dates are never guessed. */
import { holdsAddress } from './screen.ts';
import type { CourseLevel, SessionKind } from '../../packages/pay/src/index.ts';

/** A Bangkok calendar date, 'YYYY-MM-DD'. */
export type IsoDate = string;

const DAY_MS = 86_400_000;
const BANGKOK = 7 * 60;
const EARLIEST = 6 * 60, LATEST = 22 * 60;
const MONTHS = ['january', 'february', 'march', 'april', 'may', 'june', 'july', 'august', 'september', 'october', 'november', 'december'];
const pad = (value: number) => String(value).padStart(2, '0');
const unique = <T>(values: T[]) => [...new Set(values)];

/** UTC midnight of a real calendar date in milliseconds, else null: 31 Feb never rolls over. */
function utcDay(year: number, month: number, day: number): number | null {
  const ms = Date.UTC(year, month - 1, day);
  const date = new Date(ms);
  return date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day ? ms : null;
}
const dateMs = (date: string) => {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date);
  return match ? utcDay(Number(match[1]), Number(match[2]), Number(match[3])) : null;
};
/** The UTC calendar date of an instant, or '' outside the years 1000-9999. */
function dateOf(ms: number): IsoDate {
  const date = new Date(ms), year = date.getUTCFullYear();
  return year >= 1000 && year <= 9999 ? `${year}-${pad(date.getUTCMonth() + 1)}-${pad(date.getUTCDate())}` : '';
}
/** Minutes after midnight on a 24-hour clock, else null. */
const clock = (hour: string, minute: string) => Number(hour) <= 23 && Number(minute) <= 59 ? Number(hour) * 60 + Number(minute) : null;

/** '24Sep26', '5Oct2026', '24 Sep 26', '24-Sep-26', '24Sept26' or '24 September 2026' as an IsoDate; Buddhist years (2400+) lose 543. */
export function parseDdMonyy(value: string): IsoDate | null {
  const match = /^(\d{1,2})\s*-?\s*([a-z]{3,9})\s*-?\s*(\d{4}|\d{2})$/i.exec(value.trim());
  if (!match) return null;
  const month = MONTHS.findIndex(name => name.startsWith(match[2].toLowerCase())) + 1;
  const written = Number(match[3]);
  const year = match[3].length === 2 ? 2000 + written : written >= 2400 ? written - 543 : written;
  const ms = month > 0 && year >= 2000 && year <= 2099 ? utcDay(year, month, Number(match[1])) : null;
  return ms === null ? null : dateOf(ms);
}

/** 1 = Monday ... 7 = Sunday; 0 when the date is not a real 'YYYY-MM-DD'. */
export function isoWeekday(date: IsoDate): number {
  const ms = dateMs(date);
  return ms === null ? 0 : new Date(ms).getUTCDay() || 7;
}

/** Plain UTC calendar arithmetic; '' when the date is not real or days is not an integer. */
export function addDays(date: IsoDate, days: number): IsoDate {
  const ms = dateMs(date);
  return ms === null || !Number.isSafeInteger(days) ? '' : dateOf(ms + days * DAY_MS);
}

const INSTANT = /^(\d{4})-(\d{2})-(\d{2})[T ](\d{2}):(\d{2})(?::(\d{2})(?:\.\d+)?)?(?:Z|([+-])(\d{2}):?(\d{2}))$/i;

/** An instant with Z or an explicit offset (as history.ts writes them) as a Bangkok (UTC+7) date, minutes after midnight and ISO weekday. */
export function bangkokParts(iso: string): { date: IsoDate; minutes: number; weekday: number } | null {
  const match = INSTANT.exec(iso.trim());
  const day = match ? utcDay(Number(match[1]), Number(match[2]), Number(match[3])) : null;
  if (!match || day === null) return null;
  const [hour, minute, second, offsetHour, offsetMinute] = [4, 5, 6, 8, 9].map(group => Number(match[group] || 0));
  if (hour > 23 || minute > 59 || second > 59 || offsetHour > 23 || offsetMinute > 59) return null;
  const offset = (match[7] === '-' ? -1 : 1) * (offsetHour * 60 + offsetMinute);
  const local = new Date(day + ((hour * 60 + minute - offset + BANGKOK) * 60 + second) * 1000);
  const date = dateOf(local.getTime());
  return date ? { date, minutes: local.getUTCHours() * 60 + local.getUTCMinutes(), weekday: local.getUTCDay() || 7 } : null;
}

const WEEKDAY_WORDS: ReadonlyMap<string, number> = new Map([
  ['mon', 1], ['monday', 1], ['tue', 2], ['tues', 2], ['tuesday', 2], ['wed', 3], ['weds', 3], ['wednesday', 3],
  ['thu', 4], ['thur', 4], ['thurs', 4], ['thursday', 4], ['fri', 5], ['friday', 5], ['sat', 6], ['saturday', 6], ['sun', 7], ['sunday', 7],
]);
const THAI_DAYS = ['จันทร์', 'อังคาร', 'พุธ', 'พฤหัส', 'ศุกร์', 'เสาร์', 'อาทิตย์'];
// A planet, the sun or the moon (ดาว, ดวง or พระ before the name) and 'อาทิตย์ละ' ("per week") are not weekdays.
const THAI_DAY = /(?<!ดาว|ดวง|พระ)(?:จันทร์|อังคาร|พุธ|พฤหัส|ศุกร์|เสาร์|อาทิตย์(?!ละ))/g;

/** Sorted unique ISO weekdays named by whole English words (full names also plural) or Thai names; ranges are not expanded ('Mon-Fri' is [1, 5]). */
export function parseWeekdays(value: string): number[] {
  const text = value.normalize('NFC');
  const english = (text.match(/[a-z]+/gi) ?? []).map(word => WEEKDAY_WORDS.get(word.toLowerCase().replace(/days$/, 'day')));
  const thai = (text.match(THAI_DAY) ?? []).map(name => THAI_DAYS.indexOf(name) + 1);
  return unique([...english, ...thai].filter((day): day is number => day !== undefined)).sort((a, b) => a - b);
}

/**
 * 'hh.mm-hh.mm' at the start of the cell (also ':', 'น.', '–' or '~', spaces, trailing text) within 06:00-22:00. A tail
 * with am/pm or a second time means the cell says more than one range can hold, so it is null (pattern_missing).
 */
export function parseTimeRange(value: string): { start: number; minutes: number } | null {
  const text = value.trim();
  const match = /^(\d{1,2})[.:](\d{2})\s*(?:น\.?)?\s*[-–~]\s*(\d{1,2})[.:](\d{2})(?!\d)/.exec(text);
  if (match && /[ap]\.?\s*m\b|\d[.:]\d\d/i.test(text.slice(match[0].length))) return null;
  const start = match && clock(match[1], match[2]), end = match && clock(match[3], match[4]);
  return start !== null && end !== null && start >= EARLIEST && end <= LATEST && end > start ? { start, minutes: end - start } : null;
}

/** A start time written '17h', '1030h', '9h', '0930h', '17.30', '17:30' or '17:30น.' as minutes after midnight within 06:00-22:00. */
export function parseStartTime(value: string): number | null {
  const text = value.trim();
  const match = /^(\d{1,2})(\d{2})?\s*h$/i.exec(text) || /^(\d{1,2})[.:](\d{2})\s*(?:น\.?)?$/.exec(text);
  const minutes = match && clock(match[1], match[2] || '0');
  return minutes !== null && minutes >= EARLIEST && minutes <= LATEST ? minutes : null;
}

/** Minutes after midnight as 'HH:MM'; '' outside whole minutes 0-1439. */
export function formatHm(minutes: number): string {
  return Number.isSafeInteger(minutes) && minutes >= 0 && minutes < 1440 ? `${pad(Math.floor(minutes / 60))}:${pad(minutes % 60)}` : '';
}

/** A Thai mobile number as '0' + 9 digits: drops the text apostrophe and punctuation, turns 66 into 0 and restores a lost leading 0. */
export function normalizePhone(value: string): string | null {
  const digits = value.trim().replace(/^'/, '').replace(/\D/g, '');
  const phone = /^66\d{9}$/.test(digits) ? `0${digits.slice(2)}` : /^[689]\d{8}$/.test(digits) ? `0${digits}` : digits;
  return /^0\d{9}$/.test(phone) ? phone : null;
}

/** Class codes compare in NFC, trimmed and lower case. */
export function normalizeCode(value: string): string {
  return value.normalize('NFC').trim().toLowerCase();
}

/** The observed code shapes 'aa99' and 'a999' (1-2 letters, 2-3 digits), for a normalizeCode result. */
export function isCodeShape(code: string): boolean {
  return /^[a-z]{1,2}\d{2,3}$/.test(code);
}

/** Lower-case letter and digit runs of a free-text label, unique and in order, to find a class code inside it. */
export function codeTokens(label: string): string[] {
  return unique(label.toLowerCase().split(/[^a-z0-9]+/).filter(Boolean));
}

// Zero-width characters that Thai text often carries; they must not split one label into two keys.
const ZERO_WIDTH = /[\u200B-\u200D\u2060\uFEFF]/g;

/**
 * Rooms compare in NFC upper case without whitespace, zero-width characters or dots, except a dot between two digits:
 * 'Room 3' and 'ROOM3' agree, 'R.101' is 'R101', but 'Room 3.1' and 'Room 31' stay two rooms.
 */
export function roomKey(value: string): string {
  return value.normalize('NFC').replace(ZERO_WIDTH, '').toUpperCase().replace(/(?<!\d)\.|\.(?!\d)/g, '').replace(/\s+/g, '');
}

/** Labels compare in NFC, trimmed, lower case, with single spaces and no zero-width characters. */
export function labelKey(value: string): string {
  return value.normalize('NFC').replace(ZERO_WIDTH, '').trim().replace(/\s+/g, ' ').toLowerCase();
}

/** Pupil IDs listed in one cell, split on whitespace , ; | / or +, unique and in order. */
export function pidTokens(value: string): string[] {
  return unique(value.split(/[\s,;|/+]+/).map(token => token.trim()).filter(Boolean));
}

const CLOSED_WORDS = new Set(['close', 'closed', 'end', 'ended', 'finish', 'finished', 'cancel', 'cancelled', 'canceled', 'stop', 'stopped', 'drop', 'dropped']);
const OPEN_WORDS = new Set(['active', 'open', 'running', 'ongoing']);

/** 'closed' or 'open' from whole English words or Thai words ('ปิด' inside 'เปิด' does not count); both, neither or a negation give 'unknown'. */
export function statusHint(value: string): 'closed' | 'open' | 'unknown' {
  const text = value.normalize('NFC');
  const words = (text.match(/[a-z]+/gi) ?? []).map(word => word.toLowerCase());
  const closed = words.some(word => CLOSED_WORDS.has(word)) || /จบ|(?<!เ)ปิด|ยกเลิก|หยุด|พัก/.test(text);
  const open = words.some(word => OPEN_WORDS.has(word)) || /เปิด|กำลังเรียน|เรียนอยู่/.test(text);
  // 'not open' or 'ยังไม่จบ' ("not finished yet") must not become a hint either way.
  const negated = words.includes('not') || /n['’]t\b|ไม่/i.test(text);
  return negated || closed === open ? 'unknown' : closed ? 'closed' : 'open';
}

// A Thai title must be followed by the start of a syllable, so the nickname 'นายน์' keeps its 'นาย'.
const TITLE_TH = /^(?:เด็กชาย|เด็กหญิง|ด\.?[ชญ]\.?|น\.ส\.|นางสาว|นาง|นาย|น้อง)(?![ะ-ฺๅ-๎]|[ก-ฮ]์)\s*/;
// An English title needs a dot, a space or the end after it: 'Missy' is a name.
const TITLE_EN = /^(?:mrs|mr|ms|miss|master)(?:\.\s*|\s+|$)/i;
const BRACKETS = /\(([^()[\]]*)\)|\[([^()[\]]*)\]/g;

/** Leading titles removed repeatedly; `english` records an English one, whose single following word may be a surname. */
function stripTitles(value: string): { rest: string; english: boolean } {
  let rest = value.trim(), english = false;
  for (let before = ''; before !== rest;) {
    before = rest;
    const thai = rest.replace(TITLE_TH, '').trim();
    rest = thai.replace(TITLE_EN, '').trim();
    english ||= rest !== thai;
  }
  return { rest, english };
}

/** A name written as one token that may join a given name and a surname: 'first.last', 'first_last', or a run of more
 * than 10 Thai letters. Such a name is reviewed (displayName), flagged (teacher labels) and counted (privacy). */
export function isJoinedName(token: string): boolean {
  return /[._-]/.test(token) || (/^[\u0E00-\u0E7F]+$/u.test(token) && [...token].length > 10);
}

/** One name cell's first token (the first non-empty bracket wins), or null when the cell holds no name text. */
function firstToken(raw: string): { name: string | null; review: boolean } | null {
  const text = raw.normalize('NFC').replaceAll('（', '(').replaceAll('）', ')');
  const bracket = [...text.matchAll(BRACKETS)].map(match => stripTitles(match[1] ?? match[2])).find(part => part.rest);
  const part = bracket ?? stripTitles(text.replace(BRACKETS, ' '));
  // Zero-width and other format characters (\p{Cf}) separate words too, so 'first<ZWSP>last' is two words.
  const tokens = part.rest.split(/[\s\p{Cf}]+/u).filter(Boolean);
  if (!tokens.length) return null;
  const name = tokens[0];
  const odd = isJoinedName(name);
  // ',' also refuses 'Smith, John', whose first word is the surname; brackets mean the cell did not parse. Any number
  // character (superscripts too) or an address or Meet code ('t.me', 'abc-defg-hij') is never shown (Claude 02:18 P3
  // #5); a nickname that is also a meeting word ('Pass', 'ซูม') is shown (04:22 P2).
  return [...name].length <= 40 && /\p{L}/u.test(name) && !/[\p{N}\p{Cc}@/:,()[\]]/u.test(name) && !holdsAddress(name)
    ? { name, review: tokens.length > 1 || part.english || odd } : { name: null, review: true };
}

/** A pupil's display name: the bracketed nickname, else a one-word name, else the first given name (reviewed); never a surname. */
export function displayName(childName: string, englishName: string): { name: string | null; review: boolean } {
  const child = firstToken(childName);
  if (child?.name) return child;
  // Only when the child's name cell gives no usable name; an English name is always reviewed.
  return { name: firstToken(englishName)?.name ?? null, review: true };
}

const PAY_LEVELS: ReadonlyArray<readonly [RegExp, CourseLevel]> = [
  [/coding\s*knight/i, 'coding-knight'], [/mars/i, 'mars-academy'], [/unity/i, 'unity-game-design'], [/game\s*design|roblox/i, 'game-design'],
  [/python\s*start/i, 'python-start'], [/python\s*pro/i, 'python-pro'], [/front\s*-?\s*end/i, 'front-end'],
];

/** The pay level a course label suggests (first match wins), or null for 'no rate yet'. */
export function suggestPayLevel(courseLabel: string): CourseLevel | null {
  return PAY_LEVELS.find(([pattern]) => pattern.test(courseLabel))?.[1] ?? null;
}

/** D4 (Owner, 29 Sep): the four branches by their canonical names (K3: classes.branch and rooms.branch). */
export const BRANCH_NAMES = ['Samyan', 'Pinklao', 'Ekkamai', 'Online'] as const;
export type BranchName = (typeof BRANCH_NAMES)[number];
// The words that point at each branch in a source label: its short code (SY, PK, EK, ONL), its name (with the
// spellings in use) or its Thai name.
const BRANCH_WORDS: Record<BranchName, RegExp> = {
  Samyan: /(?:^|[^a-z])(?:sy|sam[- ]?yan)(?![a-z])|สามย่าน/u,
  Pinklao: /(?:^|[^a-z])(?:pk|pin[- ]?klao)(?![a-z])|ปิ่นเกล้า/u,
  Ekkamai: /(?:^|[^a-z])(?:ek|ea?kk?amai)(?![a-z])|เอกมัย/u,
  Online: /(?:^|[^a-z])(?:onl|on[-–— ]?line)(?![a-z])|ออน ?ไลน์/u,
};
/** The canonical branch a source label points at when exactly one matches; otherwise null (the admin names it). */
export function suggestBranch(label: string): BranchName | null {
  const text = label.normalize('NFC').toLowerCase();
  const hits = BRANCH_NAMES.filter(name => BRANCH_WORDS[name].test(text));
  return hits.length === 1 ? hits[0] : null;
}

/** 'CUD' for catch-up, else 'IL' for intro or trial, else 'regular'. */
export function suggestKind(label: string): SessionKind {
  // Make-up classes (ชดเชย) stay 'regular': CUD is the catch-up rate only.
  if (/catch\s*-?\s*up|\bCUD\b/i.test(label)) return 'CUD';
  return /intro|ทดลอง|trial|\bIL\b/i.test(label) ? 'IL' : 'regular';
}
