export type CursorColumn = { column: string; kind: 'uuid' | 'text' | 'timestamp' | 'number' };
type Page<T> = { data: T[] | null; error: unknown };
type PageQuery<T> = PromiseLike<Page<T>> & {
  order(column: string, options: { ascending: boolean }): PageQuery<T>;
  or(filter: string): PageQuery<T>;
  limit(count: number): PageQuery<T>;
};
type CursorValue = string | number | bigint;

export const uuidKeys = (...columns: string[]): CursorColumn[] => columns.map(column => ({ column, kind: 'uuid' }));
const fail = (): never => { throw new Error('load'); };

// Postgres timestamps retain microseconds; Date.parse alone would collapse distinct cursor keys.
function timestamp(value: string): bigint {
  const match = /^(\d{4})-(\d{2})-(\d{2})[T ](\d{2}):(\d{2}):(\d{2})(?:\.(\d{1,6}))?(Z|[+-]\d{2}:\d{2})$/.exec(value);
  if (!match) return fail();
  const [, year, month, day, hour, minute, second, fraction = '', zone] = match;
  const y = +year, m = +month, d = +day;
  const days = [31, y % 4 === 0 && (y % 100 !== 0 || y % 400 === 0) ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  if (m < 1 || m > 12 || d < 1 || d > days[m - 1] || +hour > 23 || +minute > 59 || +second > 59
    || (zone !== 'Z' && (+zone.slice(1, 3) > 23 || +zone.slice(4) > 59))) return fail();
  const milliseconds = Date.parse(`${year}-${month}-${day}T${hour}:${minute}:${second}${zone}`);
  if (!Number.isFinite(milliseconds)) return fail();
  return BigInt(milliseconds) * 1000n + BigInt(fraction.padEnd(6, '0'));
}

function cursorValue(value: unknown, kind: CursorColumn['kind']): CursorValue {
  if (kind === 'number') return typeof value === 'number' && Number.isSafeInteger(value) ? value : fail();
  if (typeof value !== 'string' || value.includes('\0')) return fail();
  if (kind === 'uuid') return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value) ? value.toLowerCase() : fail();
  return kind === 'timestamp' ? timestamp(value) : value;
}

function compare(left: CursorValue[], right: CursorValue[], keys: readonly CursorColumn[]): number | null {
  for (let i = 0; i < keys.length; i++) {
    if (left[i] === right[i]) continue;
    // Arbitrary text follows the database's collation, which JS cannot reproduce reliably.
    if (keys[i].kind === 'text') return null;
    return left[i] < right[i] ? -1 : 1;
  }
  return 0;
}

// PostgREST quoted values escape quotes/backslashes; the SDK subsequently URL-encodes the filter.
// https://postgrest.org/en/v12/references/api/url_grammar.html#reserved-characters
function quote(value: unknown): string {
  return `"${String(value).replace(/\\/g, '\\\\').replace(/"/g, '\\"')}"`;
}

function after(row: Record<string, unknown>, keys: readonly CursorColumn[]): string {
  return keys.map((key, i) => {
    const clauses = keys.slice(0, i).map(previous => `${previous.column}.eq.${quote(row[previous.column])}`);
    clauses.push(`${key.column}.gt.${quote(row[key.column])}`);
    return clauses.length === 1 ? clauses[0] : `and(${clauses.join(',')})`;
  }).join(',');
}

/**
 * Ascending keyset reads require the complete unique key tuple, with non-null key columns selected.
 * This avoids offset drift, not concurrent snapshots: inserts behind the cursor and mutable sort-key moves
 * are not guaranteed. Differing text keys use server ordering; all duplicate tuples still fail closed.
 */
export async function readAllRows<T extends Record<string, unknown>>(
  makeQuery: () => PageQuery<T>, keys: readonly CursorColumn[], size = 500,
): Promise<T[]> {
  if (!Number.isSafeInteger(size) || size < 1 || !keys.length
    || keys.some(key => !/^[a-z_][a-z0-9_]*$/.test(key.column) || !['uuid', 'text', 'timestamp', 'number'].includes(key.kind))
    || new Set(keys.map(key => key.column)).size !== keys.length) return fail();
  const rows: T[] = [], seen = new Set<string>();
  let last: T | undefined, previous: CursorValue[] | undefined;
  for (;;) {
    let query = makeQuery();
    for (const key of keys) query = query.order(key.column, { ascending: true });
    if (last) query = query.or(after(last, keys));
    const result = await query.limit(size);
    if (result.error) {
      const code = (result.error as { code?: unknown }).code;
      // Optional tables may be absent on an older backend. Retain only the recognized code, never server details,
      // and only before any rows: a missing later page must still fail instead of discarding a partial read.
      if (!rows.length && (code === '42P01' || code === 'PGRST205')) throw new Error('load', { cause: { code } });
      return fail();
    }
    if (!Array.isArray(result.data) || result.data.length > size) return fail();
    const page = result.data;
    // A configured API cap may be smaller than size; only an empty page proves exhaustion.
    if (!page.length) return rows;
    for (const row of page) {
      if (!row || typeof row !== 'object' || Array.isArray(row)) return fail();
      const values = keys.map(key => cursorValue(row[key.column], key.kind));
      const fingerprint = JSON.stringify(values.map(String));
      if (seen.has(fingerprint) || (previous && (compare(previous, values, keys) ?? -1) >= 0)) return fail();
      seen.add(fingerprint);
      previous = values;
      rows.push(row);
    }
    last = page[page.length - 1];
  }
}
