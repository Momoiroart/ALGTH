import type { TeachingFeedbackRow } from '../../../../../../scripts/import/normalize';

export const MAX_SOURCE_BYTES = 32 * 1024 * 1024;
export const SOURCE_CHUNK_BYTES = 256 * 1024;
export const IMPORT_PARSER_VERSION = 'teaching-feedback-v1';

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
  const encoder = new TextEncoder();
  const pages: WireImportRow[][] = [];
  let page: WireImportRow[] = [], bytes = 2;
  for (const row of rows) {
    const item = { record_no: row.record, raw_cells: row.rawCells, proposal: row.value, problem_codes: row.problems };
    const size = encoder.encode(JSON.stringify(item)).byteLength + 1;
    // Below the server's 512 KiB cap even after argument wrapper overhead.
    if (size > 480 * 1024) throw new Error('row_too_large');
    if (page.length && (page.length === 100 || bytes + size > 480 * 1024)) {
      pages.push(page); page = []; bytes = 2;
    }
    page.push(item); bytes += size;
  }
  if (page.length) pages.push(page);
  return pages;
}
