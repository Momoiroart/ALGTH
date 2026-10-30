import { open } from 'node:fs/promises';
import { writeSync, realpathSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { newShapes, addShape, shapeReport } from './value-shapes.mjs';
import { CELL_CHARS, columnNumber, KEY } from './column-reader.mjs';

export const LIMITS = Object.freeze({
  bytes: 16 * 1024 * 1024, rows: 250_000, columns: 256, cellCharacters: 1024 * 1024,
});
// Exact generic labels only: never infer that arbitrary source headers are safe.
const SAFE_HEADERS = new Set([
  'id', 'class_code', 'course', 'branch', 'room', 'weekday', 'start_time',
  'end_time', 'start_date', 'end_date', 'status', 'teacher', 'student_id',
  'timestamp', 'duration', 'attendance', 'lesson', 'email', 'name',
]);
const CODES = new Set([
  'ARGUMENTS', 'INPUT_READ', 'INPUT_TYPE', 'INPUT_LIMIT', 'ENCODING',
  'EMPTY_INPUT', 'CSV_QUOTE', 'CSV_WIDTH', 'ROW_LIMIT', 'COLUMN_LIMIT',
  'CELL_LIMIT', 'INTERNAL',
]);
class ProfileError extends Error {
  constructor(code, row = 0, column = 0) {
    super(code);
    this.code = code;
    this.row = row;
    this.column = column;
  }
}

export function safeError(error) {
  // Do not stringify, inspect or copy properties from unknown thrown objects.
  if (error instanceof ProfileError && CODES.has(error.code)) {
    return { code: error.code, row: error.row, column: error.column };
  }
  return { code: 'INTERNAL', row: 0, column: 0 };
}

/** keyColumn (a letter) adds keyCheck: duplicates and KEY shape over its filled cells, as the R6 reader checks them.
 * longCells adds over500 per column: a cell longer than the reader's limit stops the read. Both are 0/>0 or yes/no only. */
export function profileCsv(text, { shapes = false, keyColumn = null, longCells = false } = {}) {
  const keyIndex = keyColumn === null ? 0 : columnNumber(keyColumn);
  if (keyIndex === null) throw new ProfileError('ARGUMENTS');
  if (typeof text !== 'string') throw new ProfileError('INPUT_TYPE');
  if (Buffer.byteLength(text, 'utf8') > LIMITS.bytes) throw new ProfileError('INPUT_LIMIT');
  if (text.startsWith('\uFEFF')) text = text.slice(1);
  if (!text.length) throw new ProfileError('EMPTY_INPUT');
  let row = 1;
  let column = 1;
  let state = 'start';
  let length = 0;
  let header = '';
  let cell = '';
  let filled = false;
  let pending = false;
  let width = 0;
  const columns = [];
  const shapeStates = [];
  const long = [];
  const keys = new Set();
  let keyDuplicates = false;
  let keyShaped = true;
  const fail = (code) => { throw new ProfileError(code, row, column); };
  const add = (character) => {
    if (++length > LIMITS.cellCharacters) fail('CELL_LIMIT');
    if (row === 1) header += character;
    else cell += character;
    if (character.trim()) filled = true;
  };
  const endCell = () => {
    if (column > LIMITS.columns) fail('COLUMN_LIMIT');
    if (row === 1) {
      if (shapes) shapeStates.push(newShapes());
      columns.push({
        index: column,
        header: SAFE_HEADERS.has(header) ? header : `column_${column}`,
        filled: 0,
        types: { numericLike: 0, booleanLike: 0, text: 0 },
      });
    } else {
      if (column > width) fail('CSV_WIDTH');
      if (cell.length > CELL_CHARS) long[column - 1] = true;
      if (filled) {
        const entry = columns[column - 1];
        entry.filled++;
        const value = cell.trim();
        if (column === keyIndex) {
          if (!KEY.test(value)) keyShaped = false;
          if (keys.has(value)) keyDuplicates = true;
          keys.add(value);
        }
        if (shapes) addShape(shapeStates[column - 1], value);
        // These are lexical shapes only, not inferred IDs, dates or numeric values.
        const type = /^(true|false)$/i.test(value) ? 'booleanLike'
          : /^[+-]?\d+(?:\.\d+)?$/.test(value) ? 'numericLike' : 'text';
        entry.types[type]++;
      }
    }
    header = '';
    cell = '';
    filled = false;
    length = 0;
    state = 'start';
  };
  const endRow = () => {
    endCell();
    if (row === 1) width = column;
    else if (column !== width) fail('CSV_WIDTH');
    if (row - 1 > LIMITS.rows) fail('ROW_LIMIT');
    row++;
    column = 1;
    pending = false;
  };
  for (let i = 0; i < text.length; i++) {
    const character = text[i];
    pending = true;
    if (state === 'quoted') {
      if (character === '"') state = 'closed';
      else add(character);
    } else if (character === '"' && state === 'closed') {
      add('"');
      state = 'quoted';
    } else if (character === ',') {
      endCell();
      if (++column > LIMITS.columns) fail('COLUMN_LIMIT');
    } else if (character === '\r' || character === '\n') {
      endRow();
      if (character === '\r' && text[i + 1] === '\n') i++;
    } else if (character === '"' && state === 'start') {
      state = 'quoted';
    } else {
      if (character === '"' || state === 'closed') fail('CSV_QUOTE');
      state = 'plain';
      add(character);
    }
  }
  if (state === 'quoted') fail('CSV_QUOTE');
  if (pending) endRow();
  const rows = row - 2;
  if (keyIndex > width) throw new ProfileError('ARGUMENTS');
  // No empty counts or fill percentages: they could undo fill-count suppression.
  // Suppress the entire type partition if any nonzero bin is small, preventing
  // reconstruction of a hidden type count from filled minus the other bins.
  return {
    rows,
    columnCount: width,
    ...(keyIndex ? { keyCheck: { index: keyIndex, duplicates: keyDuplicates ? '>0' : '0', keyShaped: keyShaped ? 'yes' : 'no' } } : {}),
    columns: columns.map((entry) => {
      const empty = rows - entry.filled;
      const hideFilled = entry.filled < 5 || (empty > 0 && empty < 5);
      const typeCounts = Object.values(entry.types);
      const baseCounts = [0, rows, entry.filled, ...typeCounts];
      const hideTypes = hideFilled || baseCounts.some((a, index) =>
        baseCounts.slice(index + 1).some(b => Math.abs(a - b) > 0 && Math.abs(a - b) < 5));
      return {
        ...entry,
        filled: hideFilled ? (entry.filled < 5 ? '<5' : 'suppressed') : entry.filled,
        types: hideTypes ? 'suppressed' : entry.types,
        // Not suppressed: 0/>0 says only whether the reader would stop on this column.
        ...(longCells ? { over500: long[entry.index - 1] ? '>0' : '0' } : {}),
        ...(shapes ? {
          shapes: hideFilled ? 'suppressed'
            : shapeReport(shapeStates[entry.index - 1], entry.filled, hideTypes ? [] : typeCounts, rows),
        } : {}),
      };
    }),
  };
}

async function readInput(path) {
  let handle;
  try {
    handle = await open(path, 'r');
    const stat = await handle.stat();
    if (!stat.isFile()) throw new ProfileError('INPUT_TYPE');
    if (stat.size > LIMITS.bytes) throw new ProfileError('INPUT_LIMIT');
    // A single bounded allocation also limits a file that grows after stat().
    const buffer = Buffer.alloc(LIMITS.bytes + 1);
    let bytes = 0;
    while (bytes < buffer.length) {
      const result = await handle.read(buffer, bytes, buffer.length - bytes, null);
      if (!result.bytesRead) break;
      bytes += result.bytesRead;
    }
    if (bytes > LIMITS.bytes) throw new ProfileError('INPUT_LIMIT');
    try {
      return new TextDecoder('utf-8', { fatal: true }).decode(buffer.subarray(0, bytes));
    } catch {
      throw new ProfileError('ENCODING');
    }
  } catch (error) {
    if (error instanceof ProfileError) throw error;
    throw new ProfileError('INPUT_READ');
  } finally {
    if (handle) await handle.close().catch(() => {});
  }
}

// Node resolves module URLs through junctions; argv keeps the launch spelling.
const canonicalPath = (path) => { try { return realpathSync(path); } catch { return null; } };
const entryPath = process.argv[1] ? canonicalPath(resolve(process.argv[1])) : null;
const modulePath = canonicalPath(fileURLToPath(import.meta.url));
if (entryPath !== null && entryPath === modulePath) {
  let failed = false;
  const report = (error) => {
    process.exitCode = 1;
    if (failed) return;
    failed = true;
    try { writeSync(2, `${JSON.stringify({ error: safeError(error) })}\n`); } catch {}
  };
  process.on('uncaughtException', report);
  process.on('unhandledRejection', report);
  try {
    const [flag, input, ...rest] = process.argv.slice(2);
    if (flag !== '--input' || !input || input.startsWith('--')) throw new ProfileError('ARGUMENTS');
    const options = {};
    while (rest.length) {
      const option = rest.shift();
      if (option === '--shapes' && !options.shapes) options.shapes = true;
      else if (option === '--long-cells' && !options.longCells) options.longCells = true;
      else if (option === '--key-column' && !options.keyColumn && columnNumber(rest[0]) !== null) options.keyColumn = rest.shift();
      else throw new ProfileError('ARGUMENTS');
    }
    const result = profileCsv(await readInput(input), options);
    if (!failed) writeSync(1, `${JSON.stringify(result)}\n`);
  } catch (error) {
    report(error);
  }
}
