import { asFailure, failure, FILE_ID, getJson, readDriveVersion } from './drive-version.mjs';

// R6: reads only the approved columns of a real sheet (rule 40d), checked against the approved headers, as rows the
// mirror's ingest_sheet_snapshot accepts. Codes and counts only leave here; no cell text, header, tab name or file id.
export const CELL_CHARS = 500;
export const KEY = /^[A-Za-z0-9][A-Za-z0-9_.-]{0,63}$/;
const BODY_BYTES = 8 * 1024 * 1024;
const ROW_BYTES = 32_768; // snapshot_rows.cells check in the mirror migration

/** Column letters to a one-based number: A = 1, Z = 26, AA = 27. */
export function columnNumber(letters) {
  if (!/^[A-Z]{1,3}$/.test(letters ?? '')) return null;
  return [...letters].reduce((total, letter) => total * 26 + letter.charCodeAt(0) - 64, 0);
}

/** The values:batchGet URL: the whole header row, then each approved column from the row under it, one row past maxRows
 * so a sheet that outgrew its limit is noticed. */
export function batchUrl({ fileId, tab, headerRow, columns, maxRows }) {
  const sheet = `'${tab.replaceAll("'", "''")}'`;
  const ranges = [`${sheet}!${headerRow}:${headerRow}`,
    ...columns.map(({ column }) => `${sheet}!${column}${headerRow + 1}:${column}${headerRow + maxRows + 1}`)];
  return `https://sheets.googleapis.com/v4/spreadsheets/${fileId}/values:batchGet?majorDimension=COLUMNS&valueRenderOption=FORMATTED_VALUE`
    + ranges.map(range => `&ranges=${encodeURIComponent(range)}`).join('');
}

/** Checks one batchGet answer and turns it into rows keyed by the approved field names, in sheet order. A blank row
 * (every approved cell empty) is skipped and counted. Positions are sheet rows and columns; rowNumbers gives the sheet
 * row of each returned row, so the mirror names the same rows (O51a). */
export function rowsFromBatch(data, { headerRow, columns, keyField, maxRows }) {
  const parts = data?.valueRanges;
  if (!Array.isArray(parts) || parts.length !== columns.length + 1) throw failure('SOURCE_RANGE');
  // shortcut: the echoed range text is not compared (Google may re-quote the tab name); the answer keeps request order.
  const column = index => {
    const part = parts[index];
    if (!part || typeof part.range !== 'string' || (part.values !== undefined && (part.majorDimension !== 'COLUMNS' || !Array.isArray(part.values))))
      throw failure('SOURCE_RANGE');
    return part.values ?? [];
  };
  const header = column(0).map(cells => (Array.isArray(cells) && typeof cells[0] === 'string' ? cells[0].trim() : ''));
  columns.forEach(({ column: letters, header: expected }) => {
    const at = columnNumber(letters);
    if (header[at - 1] !== expected.trim() || header.filter(name => name === expected.trim()).length !== 1)
      throw failure('SOURCE_HEADERS', headerRow, at);
  });
  const values = columns.map((_, index) => {
    const cells = column(index + 1);
    if (cells.length > 1 || (cells.length === 1 && !Array.isArray(cells[0]))) throw failure('SOURCE_RANGE');
    return cells[0] ?? [];
  });
  const all = Math.max(0, ...values.map(cells => cells.length));
  // Trailing rows of spaces only are blank, not data, so they never count against maxRows.
  let length = all;
  while (length && values.every(cells => typeof (cells[length - 1] ?? '') === 'string' && (cells[length - 1] ?? '').trim() === '')) length--;
  if (length > maxRows) throw failure('SOURCE_ROWS', headerRow + maxRows + 1);
  const rows = [], rowNumbers = [], keys = new Set();
  let blank = Math.min(all, maxRows) - length;
  for (let index = 0; index < length; index++) {
    const row = headerRow + 1 + index;
    const cells = values.map(cells => cells[index] ?? '');
    cells.forEach((cell, at) => {
      if (typeof cell !== 'string' || cell.length > CELL_CHARS) throw failure('SOURCE_ROWS', row, columnNumber(columns[at].column));
    });
    if (cells.every(cell => cell.trim() === '')) { blank++; continue; }
    const keyAt = columns.findIndex(({ field }) => field === keyField);
    const key = cells[keyAt].trim();
    if (!KEY.test(key) || keys.has(key)) throw failure('SOURCE_ROWS', row, columnNumber(columns[keyAt].column));
    keys.add(key);
    const record = Object.fromEntries(columns.map(({ field }, at) => [field, at === keyAt ? key : cells[at]]));
    // The mirror stores a row as jsonb text of at most ROW_BYTES; that text adds one space per ':' and per ','.
    if (Buffer.byteLength(JSON.stringify(record)) + 2 * columns.length > ROW_BYTES) throw failure('SOURCE_ROWS', row);
    rows.push(record);
    rowNumbers.push(row);
  }
  return { rows, rowNumbers, counts: { rows: rows.length, blank } };
}

/** readSource(sourceId) for recordRead (mirror-bridge.mjs): the Drive version before and after one values read, so an
 * edit during the read fails as SOURCE_CHANGED and the revision is the version the rows belong to. */
export function createColumnReader({ sources, auth, transport } = {}) {
  if (!Array.isArray(sources) || !sources.length || typeof auth?.getToken !== 'function' || typeof transport !== 'function')
    throw failure('READER_CONFIG');
  const registry = new Map(sources.map(source => [source.sourceId, { source, busy: false }]));
  if (registry.size !== sources.length || sources.some(source => !FILE_ID.test(source.fileId ?? ''))) throw failure('READER_CONFIG');
  async function readSource(sourceId, { signal } = {}) {
    const entry = registry.get(sourceId);
    if (!entry) throw failure('SOURCE_UNKNOWN');
    if (entry.busy) throw failure('READ_BUSY');
    entry.busy = true;
    try {
      const { source } = entry;
      const token = await auth.getToken({ signal });
      if (signal?.aborted) throw failure('READ_ABORTED');
      const before = await readDriveVersion({ transport, auth, token, fileId: source.fileId, signal });
      const data = await getJson({ transport, auth, token, url: batchUrl(source), maxBytes: BODY_BYTES, signal });
      const after = await readDriveVersion({ transport, auth, token, fileId: source.fileId, signal });
      if (before !== after) throw failure('SOURCE_CHANGED');
      const { rows, rowNumbers, counts } = rowsFromBatch(data, source);
      return { requestedSourceId: sourceId, fileId: source.fileId, revision: before, complete: true, rows, rowNumbers, counts };
    } catch (error) {
      throw asFailure(error);
    } finally { entry.busy = false; }
  }
  return { readSource };
}
