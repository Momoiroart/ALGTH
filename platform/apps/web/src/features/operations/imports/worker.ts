import { CsvError, parseCsv } from '../../../../../../scripts/import/csv';
import { createTeachingFeedbackNormalizer } from '../../../../../../scripts/import/normalize';
import type { HistoryRange, TeachingFeedbackMapping } from '../../../../../../scripts/import/normalize';
import { MAX_IMPORT_COLUMNS, MAX_ROW_PAGE_BYTES, MAX_SOURCE_BYTES, jsonbTextBytes, rowUploadPages } from './clientModel';
import type { WireImportRow } from './clientModel';

const limits = { maxRecords: 100_001, maxColumns: MAX_IMPORT_COLUMNS };
let sourceRows: string[][] = [];
let nextRecord = 0;
let normalizer: ReturnType<typeof createTeachingFeedbackNormalizer> | null = null;

// Large files are parsed away from the interaction thread. No source is logged,
// persisted in browser storage or included in an error message.
self.onmessage = (event: MessageEvent<{ kind?: 'prepare' | 'next'; bytes?: ArrayBuffer; mapping?: TeachingFeedbackMapping; historyRange?: HistoryRange }>) => {
  try {
    if (event.data.kind === 'next') {
      if (!normalizer) throw new Error('invalid_file');
      // Only a bounded page crosses the worker boundary. The next page is not
      // constructed until the caller has persisted/discarded the previous one.
      const page: WireImportRow[] = [];
      let size = 2;
      while (nextRecord < sourceRows.length && page.length < 100) {
        const item = rowUploadPages([normalizer.normalize(sourceRows[nextRecord], nextRecord + 2)])[0][0];
        const itemSize = jsonbTextBytes(item) + 2;
        if (page.length && size + itemSize > MAX_ROW_PAGE_BYTES) break;
        page.push(item); size += itemSize;
        sourceRows[nextRecord] = []; // Release acknowledged-to-worker originals.
        nextRecord++;
      }
      self.postMessage({ ok: true, result: { rows: page, done: nextRecord === sourceRows.length } });
      return;
    }
    const bytes = event.data.bytes;
    if (!bytes?.byteLength || bytes.byteLength > MAX_SOURCE_BYTES) throw new Error('file_limits');
    const text = new TextDecoder('utf-8', { fatal: true, ignoreBOM: true }).decode(bytes);
    if (text.includes('\0')) throw new Error('unsupported_text');
    const records = parseCsv(text, limits);
    const headers = records.shift();
    if (!headers || !records.length) throw new Error('empty_file');
    if (jsonbTextBytes(headers) > 63 * 1024) throw new Error('file_limits');
    if (event.data.mapping && event.data.historyRange) {
      if (event.data.historyRange.from < '1970-01-01' || event.data.historyRange.to > '2100-12-31') throw new Error('history_range_invalid');
      // A mapping the headers cannot resolve is a settings problem, not CSV syntax: no source position.
      try { normalizer = createTeachingFeedbackNormalizer(headers, event.data.mapping, { historyRange: event.data.historyRange }); }
      catch (error) { throw error instanceof CsvError ? new Error('invalid_request') : error; }
      // Validate each proposal's size before any upload, without retaining a
      // full normalized copy. Original cells stay here for paged normalization.
      records.forEach((cells, index) => rowUploadPages([normalizer!.normalize(cells, index + 2)]));
      sourceRows = records; nextRecord = 0;
      self.postMessage({ ok: true, result: { headers, resolvedMapping: normalizer.resolvedMapping, rowCount: records.length } });
    } else {
      self.postMessage({ ok: true, result: { headers, rowCount: records.length } });
    }
  } catch (error) {
    const message = error instanceof Error ? error.message : '';
    const code = error instanceof CsvError ? ['csv_record_limit', 'csv_column_limit'].includes(error.code) ? 'file_limits' : 'invalid_csv'
      : ['empty_file', 'file_limits', 'history_range_invalid', 'invalid_request', 'row_too_large'].includes(message) ? message : 'invalid_file';
    self.postMessage({ ok: false, code, ...(error instanceof CsvError ? { record: error.record, column: error.column } : {}) });
  }
};
