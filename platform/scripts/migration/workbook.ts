import { readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { toCSV } from '../../apps/web/src/features/operations/csv.ts';
import { parseCsv } from '../import/csv.ts';
import type { Code } from './codes.ts';
import { MigrationError } from './errors.ts';
import { safeName } from './files.ts';
import { BRANCH_NAMES, suggestBranch, type BranchName } from './parse.ts';
import { contactReason, holdsAddress, holdsContact, oneWordReason } from './screen.ts';

/** A cell the tools write: text, a number, or null for an empty cell. */
export type Cell = string | number | null;
/** A review tab: its file name, its columns (row_id first) and the decision columns the admin fills, which come last. */
export type TabSpec = { name: string; columns: readonly string[]; decisions: readonly string[] };
export type Tab = TabSpec & { rows: readonly Record<string, Cell>[] };
/** The canonical value of an admin's decision, or null when it is invalid. */
export type Validator = (value: string) => string | null;

const COLUMN = /^[a-z][a-z0-9_]{0,39}$/;
const ROW_ID = /^[a-z]+:\S{1,120}$/u;

const isSafeName = (name: string) => { try { return safeName(name) === name; } catch { return false; } };
/** Refuses a tab whose file name, columns or decision columns break the workbook contract (MIGRATION_PLAN 7.7). */
function checkSpec({ name, columns, decisions }: TabSpec) {
  const first = columns.length - decisions.length;
  if (typeof name !== 'string' || !isSafeName(`${name}.csv`) || columns[0] !== 'row_id' || new Set(columns).size !== columns.length
    || !columns.every(column => COLUMN.test(column)) || first < 1 || decisions.some((decision, i) => decision !== columns[first + i]))
    throw new MigrationError('workbook_invalid_tab');
}

const isCell = (value: unknown) => value == null || typeof value === 'string' || (typeof value === 'number' && Number.isFinite(value));

/**
 * The tab as CSV (DATA_RULES rule 22): BOM, CRLF, every cell through the formula guard of toCSV. A row needs a unique
 * row_id and only the tab's columns; missing ones print empty. Refusals carry the 1-based record (the header is 1).
 */
export function tabText(tab: Tab): string {
  checkSpec(tab);
  const ids = new Set<string>();
  const records = tab.rows.map((values, index) => {
    const row = index + 2, id = Object.hasOwn(values, 'row_id') ? values.row_id : null;
    if (typeof id !== 'string' || !ROW_ID.test(id) || ids.has(id)) throw new MigrationError('workbook_invalid_tab', { row, column: 1 });
    ids.add(id);
    if (Object.keys(values).some(key => !tab.columns.includes(key))) throw new MigrationError('workbook_invalid_tab', { row });
    return tab.columns.map((column, i) => {
      const cell = Object.hasOwn(values, column) ? values[column] : null;
      if (!isCell(cell)) throw new MigrationError('workbook_invalid_tab', { row, column: i + 1 });
      return cell;
    });
  });
  return toCSV([[...tab.columns], ...records]);
}

/** Writes <folder>/<name>.csv and returns its path. Never overwrites: an existing file is file_exists. */
export async function writeTab(folder: string, tab: Tab): Promise<string> {
  const text = tabText(tab), path = join(folder, `${tab.name}.csv`);
  await writeFile(path, text, { flag: 'wx' }).catch((error: NodeJS.ErrnoException) => {
    throw error.code === 'EEXIST' ? new MigrationError('file_exists') : error;
  });
  return path;
}

/**
 * Strict UTF-8 with the BOM that Excel's "CSV UTF-8" always writes (rule 22). A file without it is refused even when
 * its bytes happen to be valid UTF-8, since a short Thai run saved as Windows-874 can be; UTF-16 is refused too.
 */
const decode = (bytes: Uint8Array) => {
  if (bytes[0] !== 0xef || bytes[1] !== 0xbb || bytes[2] !== 0xbf) throw new MigrationError('workbook_not_utf8', { row: 1 });
  try { return new TextDecoder('utf-8', { fatal: true }).decode(bytes); } catch { throw new MigrationError('workbook_not_utf8', { row: 1 }); }
};
/** A validator's verdict. A throw or a non-string counts as invalid, so no error can carry the value. */
const verdict = (validator: Validator, value: string) => {
  try { const result = validator(value); return typeof result === 'string' ? result : null; } catch { return null; }
};

/**
 * Reads back only the decision columns, by row ID (rule 22); other cells are never read, since Excel may have changed
 * them. The header must match the tab; blank rows are skipped. Every value returned is a validated canonical decision,
 * and a row without decisions maps to {}. Positions are 1-based CSV records and columns.
 */
export async function readDecisions(file: string, spec: TabSpec, validators: Readonly<Record<string, Validator>>): Promise<Map<string, Record<string, string>>> {
  checkSpec(spec);
  const checks = spec.decisions.map(decision => {
    const validator = Object.hasOwn(validators, decision) ? validators[decision] : undefined;
    if (typeof validator !== 'function') throw new MigrationError('workbook_invalid_tab');
    return { decision, index: spec.columns.indexOf(decision), validator };
  });
  const records = parseCsv(decode(await readFile(file)));
  const header = (records[0] ?? []).map(cell => cell.trim());
  for (let i = 0; i < Math.max(header.length, spec.columns.length); i++)
    if (header[i] !== spec.columns[i]) throw new MigrationError('workbook_layout_changed', { row: 1, column: i + 1 });
  const decisions = new Map<string, Record<string, string>>();
  for (let index = 1; index < records.length; index++) {
    const cells = records[index], row = index + 1;
    if (cells.every(cell => cell.trim() === '')) continue;
    if (cells.length !== header.length) throw new MigrationError('workbook_row_width', { row });
    const id = cells[0].trim();
    if (!ROW_ID.test(id) || decisions.has(id)) throw new MigrationError('workbook_row_id', { row, column: 1 });
    const values: Record<string, string> = {};
    for (const { decision, index: column, validator } of checks) {
      const value = cells[column].trim();
      if (value === '') continue;
      const canonical = verdict(validator, value);
      if (canonical === null) throw new MigrationError(refusal(validator, value), { row, column: column + 1 });
      values[decision] = canonical;
    }
    decisions.set(id, values);
  }
  return decisions;
}

const fold = (value: string) => value.trim().normalize('NFC').toLowerCase();
/** One of the options, matched case-insensitively after trimming; returns the option as given. */
function choice(...options: string[]): Validator {
  const folded = options.map(fold);
  if (!options.length || options.some(option => option === '' || option !== option.trim()) || new Set(folded).size !== options.length)
    throw new MigrationError('workbook_invalid_tab');
  return value => { const index = folded.indexOf(fold(value)); return index < 0 ? null : options[index]; };
}

const NICKNAME = /^[\p{L}\p{M}]+(?:['.-][\p{L}\p{M}]+)*$/u;
/** The one admin-typed value: a single word of letters and marks (inner ' . - allowed), 1-40 code points, NFC, and
 * no address or Meet code ('t.me', 'lin.ee', 'abc-defg-hij'; Claude 02:18 P3 #5). A nickname that is a meeting word
 * ('Pass', 'ซูม', 'พาสต้า') is fine (04:22 P2). */
const nickname: Validator = value => {
  const text = value.trim().normalize('NFC');
  return [...text].length <= 40 && NICKNAME.test(text) && /\p{L}/u.test(text) && !holdsAddress(text) ? text : null;
};

/** A class code: one or two letters and two or three digits, lower-cased. */
const code: Validator = value => { const text = value.trim().toLowerCase(); return /^[a-z]{1,2}\d{2,3}$/.test(text) ? text : null; };

const pad = (n: number) => String(n).padStart(2, '0');
const clock = (hour: number, minute: number) => {
  const total = hour * 60 + minute;
  return minute < 60 && total >= 360 && total <= 1320 ? `${pad(hour)}:${pad(minute)}` : null;
};
/** A class time as typed or as Excel saves it (17:30, 9:05, 17:30:00, 5:30 PM, 17.30, 17h, 1730h), as HH:MM in 06:00-22:00. */
const time: Validator = value => {
  const text = value.trim();
  const plain = /^(\d{1,2}):(\d{2})(?::00)?$/.exec(text) ?? /^(\d{1,2})\.(\d{2})$/.exec(text) ?? /^(\d{1,2})(\d{2})?h$/i.exec(text);
  if (plain) return clock(Number(plain[1]), Number(plain[2] ?? 0));
  const twelve = /^(\d{1,2}):(\d{2})(?::00)?\s*([ap])m$/i.exec(text), hour = twelve ? Number(twelve[1]) : 0;
  return twelve && hour >= 1 && hour <= 12 ? clock(hour % 12 + (twelve[3].toLowerCase() === 'p' ? 12 : 0), Number(twelve[2])) : null;
};

const ENGLISH = [['mon', 'monday'], ['tue', 'tues', 'tuesday'], ['wed', 'wednesday'], ['thu', 'thur', 'thurs', 'thursday'], ['fri', 'friday'], ['sat', 'saturday'], ['sun', 'sunday']];
const THAI = [['จันทร์'], ['อังคาร'], ['พุธ'], ['พฤหัส', 'พฤหัสบดี'], ['ศุกร์'], ['เสาร์'], ['อาทิตย์']];
const DAYS = new Map(ENGLISH.flatMap((names, i) =>
  [String(i + 1), ...names, ...THAI[i].flatMap(name => [name, `วัน${name}`])].map(name => [name, i + 1] as const)));
/** Weekdays (English or Thai names, or 1-7 with Monday 1) as sorted unique ISO numbers joined by '+', e.g. 2+4. */
const days: Validator = value => {
  const found = new Set<number>();
  for (const token of fold(value).split(/[\s+,\/;]+/u)) {
    if (token === '') continue;
    const day = DAYS.get(token);
    if (day === undefined) return null;
    found.add(day);
  }
  return found.size ? [...found].sort((a, b) => a - b).join('+') : null;
};

/** A duration of 15-480 whole minutes; Excel's 90.0 and 90.00 read as 90. */
const minutes: Validator = value => {
  const match = /^(\d{1,3})(?:\.0{1,2})?$/.exec(value.trim()), count = match ? Number(match[1]) : 0;
  return count >= 15 && count <= 480 ? String(count) : null;
};

const HIDDEN = /[\p{Cc}\p{Cf}\p{Co}\p{Cs}]/u;
const EXCEL_ERROR = /^#(?:[a-z]+[!?]|div\/0!|n\/a|getting_data)$/i;
/**
 * A room, branch or course name the admin picked: NFC, whitespace collapsed, 1-60 code points, nothing hidden. Rule 12:
 * names never hold meeting links, meeting IDs, passcodes or contacts, so the shared screen (screen.ts: meeting words,
 * addresses with or without a scheme, Meet codes, 5+ digits once separators are removed) refuses them, as it refuses
 * Excel error values such as #NAME?.
 */
const canonicalName: Validator = value => {
  const text = value.normalize('NFC').replace(/\s+/gu, ' ').trim(), length = [...text].length;
  return length >= 1 && length <= 60 && !HIDDEN.test(text) && !EXCEL_ERROR.test(text) && !holdsContact(text) ? text : null;
};

/**
 * D4: one of the four branches, by name or by its code (SY, PK, EK, ONL), in any case, or any spelling that points at
 * exactly one of them ('สามย่าน', 'On-line'; Claude 05:17 P3 #5) with no digit and no contact ('Samyan 2' may be a
 * room, 'Online Zoom' holds a meeting word); returns the canonical name.
 */
const BRANCH_ALIASES: Record<string, BranchName> = { sy: 'Samyan', pk: 'Pinklao', ek: 'Ekkamai', onl: 'Online' };
const branch: Validator = value => {
  const text = value.normalize('NFC').replace(/\s+/gu, ' ').trim().toLowerCase();
  return BRANCH_ALIASES[text] ?? BRANCH_NAMES.find(name => name.toLowerCase() === text)
    ?? (/\p{Nd}/u.test(text) || holdsContact(text) ? null : suggestBranch(text));
};

/** The code for a refused decision: a name the contact screen refused says which rule did (Claude 04:22 P3 #6). */
const refusal = (validator: Validator, value: string): Code => {
  // A nickname gets the one-word screen, so its reason is only an address or a long number (Claude 06:21 R4 P3 #3).
  const reason = validator === canonicalName ? contactReason(value) : validator === nickname ? oneWordReason(value) : null;
  return reason ? `decision_${reason}` : 'decision_invalid';
};

/** Decision validators for readDecisions. Each returns the canonical value or null. */
export const decide = {
  choice, nickname, code, time, days, minutes, canonicalName, branch,
  payLevel: choice('coding-knight', 'mars-academy', 'game-design', 'unity-game-design', 'python-start', 'python-pro', 'front-end', 'none'),
  kind: choice('regular', 'IL', 'CUD'),
};
