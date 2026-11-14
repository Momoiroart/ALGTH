import test from 'node:test';
import assert from 'node:assert/strict';
import { batchUrl, columnNumber, createColumnReader, rowsFromBatch } from './column-reader.mjs';
import { readDriveVersion } from './drive-version.mjs';

const FILE = 'SYNTHETIC_FILE_ID_0000000001';
const SOURCE = { sourceId: 'synthetic-real', fileId: FILE, tab: "Syn'Tab", headerRow: 1, keyField: 'classCode', mappingVersion: 1, maxRows: 3,
  columns: [{ column: 'B', header: 'Synthetic Code', field: 'classCode' }, { column: 'D', header: 'Synthetic Room', field: 'roomCode' }] };
const HEADER = { range: "'Syn''Tab'!A1:E1", majorDimension: 'COLUMNS', values: [['Other'], ['Synthetic Code'], [], ['Synthetic Room ']] };
const column = values => ({ range: 'x', majorDimension: 'COLUMNS', values: [values] });
const batch = (codes, rooms, header = HEADER) => ({ valueRanges: [header, column(codes), column(rooms)] });
const code = (expected, row = null, col = null) => error => error.code === expected && error.message === expected
  && error.row === row && error.column === col;

test('column letters and the batch URL: the header row plus each approved column, one row past the limit', () => {
  assert.deepEqual(['A', 'Z', 'AA', 'ZZZ', 'a', 'AAAA', ''].map(columnNumber), [1, 26, 27, 18278, null, null, null]);
  const url = new URL(batchUrl(SOURCE));
  assert.equal(url.origin + url.pathname, `https://sheets.googleapis.com/v4/spreadsheets/${FILE}/values:batchGet`);
  assert.equal(url.searchParams.get('majorDimension'), 'COLUMNS');
  assert.equal(url.searchParams.get('valueRenderOption'), 'FORMATTED_VALUE');
  assert.deepEqual(url.searchParams.getAll('ranges'), ["'Syn''Tab'!1:1", "'Syn''Tab'!B2:B5", "'Syn''Tab'!D2:D5"]);
});

test('rows keep only the approved fields, in sheet order; blank rows are skipped and counted; missing cells are empty', () => {
  const result = rowsFromBatch(batch(['SYN-2', '', ' SYN-1 '], ['R2', '', '']), SOURCE);
  // rowNumbers are sheet rows (O51a): the blank sheet row 3 is skipped, so the second row is row 4, not 3.
  assert.deepEqual(result, { rows: [{ classCode: 'SYN-2', roomCode: 'R2' }, { classCode: 'SYN-1', roomCode: '' }], rowNumbers: [2, 4], counts: { rows: 2, blank: 1 } });
  assert.deepEqual(rowsFromBatch({ valueRanges: [HEADER, { range: 'x' }, { range: 'x' }] }, SOURCE), { rows: [], rowNumbers: [], counts: { rows: 0, blank: 0 } });
});

test('a moved, renamed or repeated header stops the read at the header cell', () => {
  const moved = { ...HEADER, values: [['Synthetic Code'], ['Other'], [], ['Synthetic Room']] };
  assert.throws(() => rowsFromBatch(batch([], [], moved), SOURCE), code('SOURCE_HEADERS', 1, 2));
  const repeated = { ...HEADER, values: [...HEADER.values, ['Synthetic Room']] };
  assert.throws(() => rowsFromBatch(batch([], [], repeated), SOURCE), code('SOURCE_HEADERS', 1, 4));
  assert.throws(() => rowsFromBatch(batch([], [], { ...HEADER, values: [] }), SOURCE), code('SOURCE_HEADERS', 1, 2));
});

test('bad keys, long or non-text cells and too many rows name the sheet row and column', () => {
  assert.throws(() => rowsFromBatch(batch(['SYN-1', 'SYN-1'], []), SOURCE), code('SOURCE_ROWS', 3, 2));
  assert.throws(() => rowsFromBatch(batch(['', 'SYN-1'], ['R1']), SOURCE), code('SOURCE_ROWS', 2, 2));
  assert.throws(() => rowsFromBatch(batch(['bad key'], []), SOURCE), code('SOURCE_ROWS', 2, 2));
  assert.throws(() => rowsFromBatch(batch(['SYN-1'], ['x'.repeat(501)]), SOURCE), code('SOURCE_ROWS', 2, 4));
  assert.throws(() => rowsFromBatch(batch(['SYN-1'], [7]), SOURCE), code('SOURCE_ROWS', 2, 4));
  assert.throws(() => rowsFromBatch(batch(['A1', 'A2', 'A3', 'A4'], []), SOURCE), code('SOURCE_ROWS', 5));
  // Trailing rows of spaces past the limit are blank, not too many rows.
  assert.deepEqual(rowsFromBatch(batch(['A1', ' ', '', '  '], ['', ' ', ' ', '']), SOURCE).counts, { rows: 1, blank: 2 });
  // A row whose stored text would pass the mirror's 32 KiB cell limit stops at that row.
  const columnLetters = n => (n > 26 ? String.fromCharCode(64 + Math.floor((n - 1) / 26)) : '') + String.fromCharCode(65 + (n - 1) % 26);
  const big = 'ก'.repeat(500); // 3 bytes each: 40 x 1500 bytes is over 32 KiB
  const many = Array.from({ length: 40 }, (_, i) => ({ column: columnLetters(i + 1), header: `H${i}`, field: i ? `f${i}` : 'classCode' }));
  const head = { range: 'h', majorDimension: 'COLUMNS', values: many.map(c => [c.header]) };
  const cols = many.map((_, i) => column([i ? big : 'SYN-1']));
  assert.throws(() => rowsFromBatch({ valueRanges: [head, ...cols] }, { ...SOURCE, columns: many }), code('SOURCE_ROWS', 2));
  const fits = many.map((_, i) => column([i ? 'ก'.repeat(200) : 'SYN-1']));
  assert.equal(rowsFromBatch({ valueRanges: [head, ...fits] }, { ...SOURCE, columns: many }).counts.rows, 1);
  assert.throws(() => rowsFromBatch({ valueRanges: [HEADER] }, SOURCE), code('SOURCE_RANGE'));
  assert.throws(() => rowsFromBatch({ valueRanges: [HEADER, { range: 'x', majorDimension: 'ROWS', values: [['A']] }, column([])] }, SOURCE), code('SOURCE_RANGE'));
});

/** A fake Google: Drive versions in order, then the values answer, with every request recorded. */
function google({ versions = ['41', '41'], values = batch(['SYN-1'], ['R1']), drive = {} } = {}) {
  const seen = [];
  const transport = async request => {
    seen.push(request);
    if (request.url.startsWith('https://www.googleapis.com/drive/v3/files/')) {
      return { status: 200, body: JSON.stringify({ mimeType: 'application/vnd.google-apps.spreadsheet', trashed: false, version: versions.shift(), ...drive }) };
    }
    return { status: 200, body: JSON.stringify(values) };
  };
  return { seen, transport };
}
const auth = { getToken: async () => 'synthetic-token', invalidate() { this.dropped = true; } };

test('one read: Drive version, values, Drive version again; the version is the revision', async () => {
  const { seen, transport } = google();
  const result = await createColumnReader({ sources: [SOURCE], auth, transport }).readSource('synthetic-real');
  assert.deepEqual(result, { requestedSourceId: 'synthetic-real', fileId: FILE, revision: 41, complete: true,
    rows: [{ classCode: 'SYN-1', roomCode: 'R1' }], rowNumbers: [2], counts: { rows: 1, blank: 0 } });
  assert.equal(seen.length, 3);
  assert.equal(new URL(seen[0].url).searchParams.get('fields'), 'version,mimeType,trashed');
  assert.ok(seen.every(r => r.method === 'GET' && r.redirect === 'error' && r.headers.Authorization === 'Bearer synthetic-token'));
  assert.deepEqual(seen.map(r => r.maxBytes), [4096, 8 * 1024 * 1024, 4096]);
});

test('an edit during the read, a non-sheet, a trashed file or a bad version fails before any row is returned', async () => {
  const read = options => createColumnReader({ sources: [SOURCE], auth, transport: google(options).transport }).readSource('synthetic-real');
  await assert.rejects(read({ versions: ['41', '42'] }), code('SOURCE_CHANGED'));
  await assert.rejects(read({ drive: { mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' } }), code('SOURCE_NOT_SHEET'));
  await assert.rejects(read({ drive: { trashed: true } }), code('SOURCE_TRASHED'));
  for (const version of ['0', '-1', '1.5', '9999999999999999', 12]) await assert.rejects(read({ versions: [version] }), code('SOURCE_REVISION'));
});

test('HTTP answers map to codes; 401 drops the token; transport text never leaks', async () => {
  const answer = status => async () => ({ status, body: 'secret body' });
  const own = { getToken: async () => 'synthetic-token', invalidate() { this.dropped = true; } };
  const args = transport => ({ transport, auth: own, token: 't', fileId: FILE });
  await assert.rejects(readDriveVersion(args(answer(401))), code('ACCESS_REVOKED'));
  assert.equal(own.dropped, true);
  for (const [status, expected] of [[400, 'SOURCE_RANGE'], [403, 'ACCESS_REVOKED'], [404, 'SOURCE_MISSING'], [429, 'QUOTA'], [500, 'SOURCE_UNAVAILABLE']])
    await assert.rejects(readDriveVersion(args(answer(status))), code(expected));
  await assert.rejects(readDriveVersion(args(answer(400))), error => error.transient === false); // a bad range is not retried
  await assert.rejects(readDriveVersion(args(async () => ({ status: 200, body: '{' }))), code('SOURCE_JSON'));
  const reader = createColumnReader({ sources: [SOURCE], auth, transport: async () => { throw new Error('secret transport text'); } });
  await assert.rejects(reader.readSource('synthetic-real'), code('SOURCE_UNAVAILABLE'));
  await assert.rejects(reader.readSource('synthetic-other'), code('SOURCE_UNKNOWN'));
  assert.throws(() => createColumnReader({ sources: [{ ...SOURCE, fileId: 'short' }], auth, transport: async () => {} }), code('READER_CONFIG'));
});

test('an aborted read stops with READ_ABORTED', async () => {
  const controller = new AbortController();
  controller.abort();
  const reader = createColumnReader({ sources: [SOURCE], auth, transport: google().transport });
  await assert.rejects(reader.readSource('synthetic-real', { signal: controller.signal }), code('READ_ABORTED'));
});
