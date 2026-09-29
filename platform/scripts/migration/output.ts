import { isCode } from './codes.ts';
import { MigrationError, type Failure } from './errors.ts';

const DATE = /^\d{4}-(?:0[1-9]|1[0-2])-(?:0[1-9]|[12]\d|3[01])$/;
// Numbers are 0-9999999 with no leading zero (P3, Claude 22:28): a phone or an ID used as a count cannot print.
const NUMBER = '(?:0|[1-9]\\d{0,6})';
const COUNT_LINE = new RegExp(`^([a-z][a-z0-9_]*(?:\\.[a-z][a-z0-9_]*)*(?:\\.\\d{4}-\\d{2}-\\d{2})?) (${NUMBER}|<5)$`);
const ERROR_LINE = new RegExp(`^error ([a-z][a-z0-9_]*)(?: sqlstate [0-9A-Z]{5})?(?: row ${NUMBER})?(?: column ${NUMBER})?$`);
/** The largest count or position that may print. */
export const MAX_NUMBER = 9_999_999;

/** A report key: registered codes joined by dots, optionally ending in a date for a by-date breakdown. */
function keyParts(key: string) {
  const parts = key.split('.');
  const dated = parts.length > 1 && DATE.test(parts.at(-1)!);
  const codes = dated ? parts.slice(0, -1) : parts;
  return codes.length > 0 && codes.every(isCode) ? { dated } : null;
}

/**
 * The only lines the tools print (DATA_RULES rules 23 and 25): "<key> <count>" with a registered key, "ok",
 * and "error <code> [sqlstate X] [row n] [column n]". A count below 5 in a by-date breakdown prints as "<5".
 */
export function isSafeLine(line: string): boolean {
  if (line === 'ok') return true;
  const error = ERROR_LINE.exec(line);
  if (error) return isCode(error[1]);
  const count = COUNT_LINE.exec(line);
  return count !== null && keyParts(count[1]) !== null;
}

export function failureLine(failure: Failure): string {
  let line = `error ${failure.code}`;
  if (failure.sqlstate !== undefined) line += ` sqlstate ${failure.sqlstate}`;
  if (failure.row !== undefined) line += ` row ${failure.row}`;
  if (failure.column !== undefined) line += ` column ${failure.column}`;
  if (!isSafeLine(line)) return 'error internal_error';
  return line;
}

/** Counts to print. Keys are checked when counted, so a bad key fails the run before anything is printed. */
export class Counts {
  readonly #values = new Map<string, number>();
  add(key: string, by = 1) {
    if (keyParts(key)?.dated !== false || !Number.isSafeInteger(by) || by < 0 || (this.#values.get(key) ?? 0) + by > MAX_NUMBER) throw new MigrationError('unsafe_output');
    this.#values.set(key, (this.#values.get(key) ?? 0) + by);
  }
  /** One count in a by-date breakdown (a Bangkok date, YYYY-MM-DD); 1-4 print as "<5". */
  addByDate(key: string, date: string, by = 1) {
    const dated = `${key}.${date}`;
    if (keyParts(dated)?.dated !== true || !Number.isSafeInteger(by) || by < 0 || (this.#values.get(dated) ?? 0) + by > MAX_NUMBER) throw new MigrationError('unsafe_output');
    this.#values.set(dated, (this.#values.get(dated) ?? 0) + by);
  }
  lines(): string[] {
    return [...this.#values].sort(([a], [b]) => a < b ? -1 : a > b ? 1 : 0).map(([key, value]) =>
      `${key} ${keyParts(key)!.dated && value > 0 && value < 5 ? '<5' : value}`);
  }
}
