import test from 'node:test';
import assert from 'node:assert/strict';
import { failureLine, main } from './rehearse-real-sheet.mjs';

const FILE = 'SYNTHETIC_FILE_ID_0000000001';
const SOURCE = { sourceId: 'synthetic-real', fileId: FILE, tab: 'Synthetic', headerRow: 1, keyField: 'classCode', mappingVersion: 1, maxRows: 10,
  columns: [{ column: 'A', header: 'Synthetic Code', field: 'classCode' }] };
const SETTINGS = { keyFile: 'D:\\synthetic-secrets\\key.json', sources: [SOURCE] };
const code = expected => error => error.code === expected;
/** Fakes for every outside part; `lines` is what the command printed. */
function harness({ ingest = { state: 'published', code: null, changed: true }, values = ['Synthetic Code', 'SYN-1'] } = {}) {
  const lines = [], db = { calls: [] };
  Object.assign(db, {
    guard: async () => { db.calls.push('guard'); return { containers: 9, schools: 1 }; },
    status: async () => [{ source: 'synthetic-real', enabled: true, last_code: null, high_water: 41, live_rows: 1, held: 0, runs: 2 }],
    stop: async () => { db.calls.push('stop'); },
    setup: async sources => { db.calls.push('setup'); return sources.length; },
    rollback: async () => { db.calls.push('rollback'); return 3; },
    // Like the mirror: a read that failed is recorded as failed with its code.
    rpc: async (name, args) => { db.calls.push(name); db.args = args;
      return { data: { run_id: 'r', snapshot_id: 's', row: null, column: null, ...(args.p_code ? { state: 'failed', code: args.p_code, changed: false } : ingest) } }; },
  });
  const transport = async request => request.url.includes('/drive/v3/files/')
    ? { status: 200, body: JSON.stringify({ version: '41', mimeType: 'application/vnd.google-apps.spreadsheet', trashed: false }) }
    : { status: 200, body: JSON.stringify({ valueRanges: [{ range: 'h', majorDimension: 'COLUMNS', values: [[values[0]]] }, { range: 'a', majorDimension: 'COLUMNS', values: [values.slice(1)] }] }) };
  const io = { log: line => lines.push(line), db, transport, loadSettings: () => SETTINGS, loadKey: () => ({ client_email: 'x', private_key: 'y' }),
    auth: () => ({ getToken: async () => 'synthetic-token', invalidate() {} }), now: () => new Date('2026-10-26T09:00:00Z') };
  return { lines, db, io };
}

test('wrong usage and a missing --real-data stop before the guard', async () => {
  for (const argv of [[], ['nope'], ['status', '--settings', 'x'], ['stop', 'extra'], ['check'], ['rollback', '--settings', 'x', '--real-data'],
    ['run', '--settings', 'x', '--source', 'synthetic-real', '--real-data'], ['run', '--settings', 'x', '--unknown']]) {
    const { db, io } = harness();
    await assert.rejects(main(argv, io), code('USAGE'), argv.join(' '));
    assert.deepEqual(db.calls, []);
  }
  for (const command of ['setup', 'run']) {
    const { db, io } = harness();
    await assert.rejects(main([command, '--settings', 'x'], io), code('REAL_DATA_FLAG'));
    assert.deepEqual(db.calls, []);
  }
});

test('status and stop need no settings file; the guard always runs first', async () => {
  const status = harness();
  status.io.loadSettings = () => { throw new Error('must not read'); };
  await main(['status'], status.io);
  assert.deepEqual(status.lines.slice(0, 3), ['guard.containers 9', 'guard.schools 1', 'guard.ok 1']);
  assert.ok(status.lines.includes('status.synthetic-real.high_water 41'));
  assert.ok(status.lines.includes('status.synthetic-real.last_code -'));
  const stop = harness();
  stop.io.loadSettings = status.io.loadSettings;
  await main(['stop'], stop.io);
  assert.deepEqual(stop.db.calls, ['guard', 'stop']);
  assert.equal(stop.lines.at(-1), 'stop.ok 1');
});

test('check reads only the Drive versions; setup and rollback print counts', async () => {
  const check = harness();
  check.io.transport = async request => {
    assert.ok(request.url.includes('/drive/v3/files/'), 'check never reads values');
    return { status: 200, body: JSON.stringify({ version: '41', mimeType: 'application/vnd.google-apps.spreadsheet', trashed: false }) };
  };
  await main(['check', '--settings', 'x'], check.io);
  assert.deepEqual(check.lines.slice(3), ['settings.sources 1', 'check.token 1', 'check.synthetic-real.version 1']);

  const setup = harness();
  await main(['setup', '--settings', 'x', '--real-data'], setup.io);
  assert.equal(setup.lines.at(-1), 'setup.sources 1');

  const rollback = harness();
  await main(['rollback', '--settings', 'x', '--source', 'synthetic-real', '--real-data'], rollback.io);
  assert.deepEqual(rollback.lines.slice(-2), ['rollback.synthetic-real.removed 3', 'rollback.synthetic-real.enabled 0']);
  await assert.rejects(main(['rollback', '--settings', 'x', '--source', 'synthetic-other', '--real-data'], harness().io), code('USAGE'));
});

test('run reads, records and prints counts and codes only, never a cell, header or file id', async () => {
  const { lines, db, io } = harness();
  await main(['run', '--settings', 'x', '--real-data'], io);
  assert.deepEqual(lines.slice(4), ['run.synthetic-real.rows 1', 'run.synthetic-real.blank 0', 'run.synthetic-real.version 41',
    'run.synthetic-real.state published', 'run.synthetic-real.code -', 'run.synthetic-real.changed 1']);
  assert.deepEqual(db.args.p_rows, [{ classCode: 'SYN-1' }]);
  assert.equal(db.args.p_kind, 'manual');
  const printed = lines.join('\n');
  for (const secret of ['SYN-1', 'Synthetic Code', FILE, 'synthetic-token']) assert.ok(!printed.includes(secret), secret);
});

test('a held copy or a failed read ends the run with RUN_NOT_PUBLISHED', async () => {
  const held = harness({ ingest: { state: 'held', code: 'MASS_CHANGE', changed: false } });
  await assert.rejects(main(['run', '--settings', 'x', '--real-data'], held.io), code('RUN_NOT_PUBLISHED'));
  assert.ok(held.lines.includes('run.synthetic-real.state held'));
  assert.ok(held.lines.includes('run.synthetic-real.code MASS_CHANGE'));
  const renamed = harness({ values: ['Renamed', 'SYN-1'] });
  await assert.rejects(main(['run', '--settings', 'x', '--real-data'], renamed.io), code('RUN_NOT_PUBLISHED'));
  assert.ok(renamed.lines.includes('run.synthetic-real.state failed'));
  assert.ok(renamed.lines.includes('run.synthetic-real.code SOURCE_HEADERS'));
  assert.equal(renamed.db.args.p_row, 1);
  assert.ok(!renamed.lines.join('\n').includes('Renamed'));
  assert.ok(!renamed.lines.some(line => line.startsWith('run.synthetic-real.rows')));
});

test('the failure line keeps codes and a settings place only', () => {
  assert.equal(failureLine(Object.assign(new Error('x'), { code: 'SETTINGS_INVALID', at: 'sources[0].fileId' })), 'failed SETTINGS_INVALID at sources[0].fileId');
  assert.equal(failureLine(Object.assign(new Error('x'), { code: 'SETTINGS_INVALID', at: 'a b <secret>' })), 'failed SETTINGS_INVALID');
  assert.equal(failureLine({ code: 'P0002' }), 'failed DB_P0002');
  assert.equal(failureLine(new Error('secret text')), 'failed UNEXPECTED');
  assert.equal(failureLine({ code: 'lower case secret' }), 'failed UNEXPECTED');
});
