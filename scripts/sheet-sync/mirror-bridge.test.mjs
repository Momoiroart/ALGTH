import test from 'node:test';
import assert from 'node:assert/strict';
import { recordRead } from './mirror-bridge.mjs';
import { createSheetsReader } from './sheets-reader.mjs';

const SOURCE = 'synthetic-local-only';
const now = () => new Date('2026-10-24T06:00:00.000Z');
const row = { classCode: 'SYN-CLASS-001', courseCode: 'SYN-COURSE-001', roomCode: 'SYN-ROOM-001', day: 'Mon', time: '09:00' };
function rpcSpy(reply = { data: { run_id: 'r', state: 'published', snapshot_id: 's', code: null, row: null, column: null, changed: true }, error: null }) {
  const calls = [];
  return { calls, rpc: async (name, args) => { calls.push([name, args]); if (reply instanceof Error) throw reply; return reply; } };
}
const record = (readSource, rpc, extra = {}) => recordRead({ rpc, readSource, sourceId: SOURCE, kind: 'poll', mappingVersion: 1, now, ...extra });

test('a good read becomes one ingest call with its revision and rows', async () => {
  const { calls, rpc } = rpcSpy();
  const result = await record(async () => ({ requestedSourceId: SOURCE, fileId: 'SYNTHETIC_FIXTURE', revision: 3, complete: true, rows: [row] }), rpc);
  assert.deepEqual(result, { ok: true, state: 'published', code: null, changed: true });
  assert.deepEqual(calls, [['ingest_sheet_snapshot', { p_source: SOURCE, p_kind: 'poll', p_started_at: '2026-10-24T06:00:00.000Z', p_mapping_version: 1,
    p_revision: 3, p_input_count: 1, p_rows: [row], p_code: null, p_row: null, p_column: null, p_row_numbers: null }]]);
  // O51a: the reader's sheet rows go with the rows, so the database names sheet rows too.
  await record(async () => ({ requestedSourceId: SOURCE, revision: 4, complete: true, rows: [row, row], rowNumbers: [2, 5] }), rpc);
  assert.deepEqual(calls[1][1].p_row_numbers, [2, 5]);
});

test('a failed read is recorded with its code and position only, never its message', async () => {
  const { calls, rpc } = rpcSpy({ data: { state: 'failed', code: 'SOURCE_ROWS', changed: false }, error: null });
  const failed = Object.assign(new Error('secret cell text'), { code: 'SOURCE_ROWS', row: 4, column: 2 });
  assert.deepEqual(await record(async () => { throw failed; }, rpc, { kind: 'manual' }), { ok: true, state: 'failed', code: 'SOURCE_ROWS', changed: false });
  assert.deepEqual(calls[0][1], { p_source: SOURCE, p_kind: 'manual', p_started_at: '2026-10-24T06:00:00.000Z', p_mapping_version: 1,
    p_revision: null, p_input_count: 0, p_rows: [], p_code: 'SOURCE_ROWS', p_row: 4, p_column: 2, p_row_numbers: null });
  for (const thrown of [new Error('secret'), Object.assign(new Error('x'), { code: 'lower case secret', row: 2 }), null,
    Object.assign(new Error('x'), { code: 'SOURCE_HEADERS', row: 0, column: 3 }), Object.assign(new Error('x'), { code: 'QUOTA', column: 3 })]) {
    await record(async () => { throw thrown; }, rpc);
  }
  assert.deepEqual(calls.slice(1).map(([, args]) => [args.p_code, args.p_row, args.p_column]),
    [['SOURCE_UNAVAILABLE', null, null], ['SOURCE_UNAVAILABLE', 2, null], ['SOURCE_UNAVAILABLE', null, null], ['SOURCE_HEADERS', null, null], ['QUOTA', null, null]]);
  assert.ok(!JSON.stringify(calls).includes('secret'));
});

test('a result for another source, or an incomplete one, is SOURCE_PAIRING', async () => {
  const { calls, rpc } = rpcSpy();
  for (const result of [{ requestedSourceId: 'synthetic-other', revision: 1, complete: true, rows: [] }, { requestedSourceId: SOURCE, revision: 1, complete: false, rows: [] },
    { requestedSourceId: SOURCE, revision: 1.5, complete: true, rows: [] }, { requestedSourceId: SOURCE, revision: 1, complete: true, rows: {} }, null,
    // Sheet rows that do not pair one to one with the rows, or do not go up.
    ...[[2], [3, 3], [0, 2], [2, 2 ** 31], 'x', null].map(rowNumbers => ({ requestedSourceId: SOURCE, revision: 1, complete: true, rows: [row, row], rowNumbers }))]) {
    await record(async () => result, rpc);
  }
  assert.deepEqual(calls.map(([, args]) => [args.p_code, args.p_rows, args.p_row_numbers]), Array(11).fill(['SOURCE_PAIRING', [], null]));
});

test('database refusals come back as codes without their messages', async () => {
  const cases = [[{ data: null, error: { code: '55000', message: 'Sheet sync is off' } }, 'SYNC_DISABLED'], [{ data: null, error: { code: 'P0002', message: 'x' } }, 'SOURCE_UNKNOWN'],
    [{ data: null, error: { code: '22023', message: 'x' } }, 'MIRROR_REFUSED'], [{ data: null, error: { code: '42501', message: 'x' } }, 'MIRROR_UNAVAILABLE'],
    [new Error('network secret'), 'MIRROR_UNAVAILABLE'], [{ data: { state: 'weird' }, error: null }, 'MIRROR_UNAVAILABLE']];
  for (const [reply, expected] of cases) {
    assert.deepEqual(await record(async () => ({ requestedSourceId: SOURCE, revision: 1, complete: true, rows: [] }), rpcSpy(reply).rpc), { ok: false, code: expected });
  }
});

test('refuses a bad configuration before reading', async () => {
  let reads = 0;
  const readSource = async () => { reads++; };
  for (const extra of [{ kind: 'timer' }, { mappingVersion: 0 }, { mappingVersion: '1' }, { rpc: null }, { sourceId: 7 }]) {
    await assert.rejects(record(readSource, rpcSpy().rpc, extra), { message: 'BRIDGE_CONFIG' });
  }
  assert.equal(reads, 0);
});

test('works end to end with the synthetic reader', async () => {
  const headers = Object.keys(row);
  const reader = createSheetsReader({ sources: [{ sourceId: SOURCE, fileId: 'SYNTHETIC_FIXTURE', headers }], auth: { getToken: async () => 'synthetic-access-token' },
    transport: async () => ({ status: 200, body: JSON.stringify({ range: "'SyntheticMirror'!A1:E1001", majorDimension: 'ROWS', values: [headers, Object.values(row)] }) }) });
  const { calls, rpc } = rpcSpy();
  await record(reader.readSource, rpc);
  assert.deepEqual([calls[0][1].p_revision, calls[0][1].p_rows], [1, [row]]);
});
