import type { TeachingFeedbackRow } from '../../../../../../scripts/import/normalize';

export const MAX_SOURCE_BYTES = 32 * 1024 * 1024;
export const MAX_IMPORT_COLUMNS = 128;
export const SOURCE_CHUNK_BYTES = 256 * 1024;
export const IMPORT_PARSER_VERSION = 'teaching-feedback-v1';
export const MAX_ROW_PAGE_BYTES = 480 * 1024;

/** PostgreSQL measures jsonb::text: separators have spaces and numbers expand
 * exponent notation. Count that representation, including UTF-8 string bytes,
 * so retrying a compact-but-too-large JSON page cannot loop indefinitely. */
export function jsonbTextBytes(value: unknown): number {
  const json = JSON.stringify(value);
  let extra = 0;
  // Scan linearly instead of matching a whole quoted cell with a repeating
  // regex: a valid multi-megabyte cell can exhaust the regex engine's stack.
  // Punctuation and exponent-looking text inside strings remain source data.
  for (let index = 0; index < json.length; index++) {
    const char = json[index];
    if (char === '"') {
      for (index++; index < json.length; index++) {
        if (json[index] === '\\') index++;
        else if (json[index] === '"') break;
      }
    } else if (char === ',' || char === ':') extra++;
    else if (char === '-' || (char >= '0' && char <= '9')) {
      const start = index;
      while (index + 1 < json.length && /[0-9.eE+-]/.test(json[index + 1])) index++;
      const token = json.slice(start, index + 1);
      if (!/[eE]/.test(token)) continue;
      const [mantissa, exponent] = token.toLowerCase().split('e');
      const negative = mantissa.startsWith('-') ? 1 : 0;
      const digits = mantissa.replace(/[-.]/g, '').length;
      const point = 1 + Number(exponent);
      extra += negative + (point <= 0 ? 2 - point + digits : point >= digits ? point : digits + 1) - token.length;
    }
  }
  return new TextEncoder().encode(json).byteLength + extra;
}

/** Non-secret, deterministic upload identity makes a reload/reselected-file retry safe. */
export function uploadKeyForHash(hash: string): string {
  if (!/^[a-f0-9]{64}$/.test(hash)) throw new Error('invalid_file');
  return `${hash.slice(0, 8)}-${hash.slice(8, 12)}-4${hash.slice(13, 16)}-a${hash.slice(17, 20)}-${hash.slice(20, 32)}`;
}

export function sourceChunkBase64(bytes: Uint8Array): string {
  if (!bytes.length || bytes.length > SOURCE_CHUNK_BYTES) throw new Error('file_limits');
  let text = '';
  for (let offset = 0; offset < bytes.length; offset += 8192)
    text += String.fromCharCode(...bytes.subarray(offset, offset + 8192));
  return btoa(text);
}

export type WireImportRow = {
  record_no: number; raw_cells: string[]; proposal: TeachingFeedbackRow['value']; problem_codes: string[];
};
/** Size uses encoded bytes (Thai/emoji included), not JavaScript string length. */
export function rowUploadPages(rows: TeachingFeedbackRow[]): WireImportRow[][] {
  const pages: WireImportRow[][] = [];
  let page: WireImportRow[] = [], bytes = 2;
  for (const row of rows) {
    const item = { record_no: row.record, raw_cells: row.rawCells, proposal: row.value, problem_codes: row.problems };
    const size = jsonbTextBytes(item) + 2;
    // Leave headroom below the server's 512 KiB jsonb::text cap.
    if (size + 2 > MAX_ROW_PAGE_BYTES) throw new Error('row_too_large');
    if (page.length && (page.length === 100 || bytes + size > MAX_ROW_PAGE_BYTES)) {
      pages.push(page); page = []; bytes = 2;
    }
    page.push(item); bytes += size;
  }
  if (page.length) pages.push(page);
  return pages;
}
