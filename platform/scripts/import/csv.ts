import { parseHistoryFields } from './history.ts';
import type { HistoryFields } from './history.ts';

/** CSV syntax errors expose position only, never cell contents. */
export class CsvError extends Error {
  readonly record: number;
  readonly column: number;
  constructor(record: number, column: number, code: string) {
    super(`${code} at record ${record}, column ${column}`);
    this.record = record;
    this.column = column;
  }
}

/** Comma-separated RFC-style records, including escaped quotes and multiline fields. */
export function parseCsv(input: string): string[][] {
  const text = input.replace(/^\uFEFF/, '');
  const rows: string[][] = [];
  let row: string[] = [], field = '', state: 'plain' | 'quoted' | 'closed' = 'plain';
  const fail = (code: string): never => { throw new CsvError(rows.length + 1, row.length + 1, code); };
  const cell = () => { row.push(field); field = ''; state = 'plain'; };
  for (let i = 0; i < text.length; i++) {
    const char = text[i];
    if (state === 'quoted') {
      if (char === '"') {
        if (text[i + 1] === '"') { field += '"'; i++; }
        else state = 'closed';
      } else field += char;
      continue;
    }
    if (char === ',' || char === '\n' || char === '\r') {
      cell();
      if (char !== ',') {
        rows.push(row); row = [];
        if (char === '\r' && text[i + 1] === '\n') i++;
      }
    } else if (char === '"' && state === 'plain' && field === '') state = 'quoted';
    else if (state === 'closed' || char === '"') fail('csv_unexpected_character');
    else field += char;
  }
  if (state === 'quoted') fail('csv_unclosed_quote');
  if (row.length || field.length || state === 'closed') { cell(); rows.push(row); }
  return rows;
}

export type ColumnMapping = { [K in keyof HistoryFields]: string | number };
/** Names must resolve uniquely; zero-based indexes explicitly disambiguate repeated headers. */
export function stageHistoryCsv(input: string, mapping: ColumnMapping) {
  const rows = parseCsv(input);
  const headers = rows.shift();
  if (!headers) throw new CsvError(1, 1, 'csv_missing_header');
  const fields: (keyof HistoryFields)[] = ['timestamp', 'sessionTime', 'duration', 'attendance', 'lessons'];
  const indexes = fields.map(key => {
    const source = mapping[key];
    if (typeof source === 'number') {
      if (!Number.isSafeInteger(source) || source < 0 || source >= headers.length) throw new CsvError(1, 1, 'csv_invalid_column_index');
      return source;
    }
    const matches = headers.flatMap((header, index) => header === source ? [index] : []);
    if (matches.length > 1) throw new CsvError(1, 1, 'csv_ambiguous_mapped_header');
    return matches[0] ?? -1;
  });
  if (indexes.some(index => index < 0)) throw new CsvError(1, 1, 'csv_missing_mapped_header');
  if (new Set(indexes).size !== fields.length) throw new CsvError(1, 1, 'csv_reused_mapping');
  return rows.map((row, index) => {
    if (row.length !== headers.length) {
      return { record: index + 2, value: null, problems: ['csv_column_count'] };
    }
    const raw = Object.fromEntries(fields.map((key, fieldIndex) => [key, row[indexes[fieldIndex]]])) as HistoryFields;
    const value = parseHistoryFields(raw);
    return { record: index + 2, value, problems: value.problems };
  });
}
