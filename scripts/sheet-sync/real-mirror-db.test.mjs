import test from 'node:test';
import assert from 'node:assert/strict';
import { recordRead } from './mirror-bridge.mjs';
import { createRealMirrorDb, jsonLiteral } from './real-mirror-db.mjs';

const ORG = '00000000-0000-4000-8000-000000000001';
const LOOPBACK = JSON.stringify({ '5432/tcp': [{ HostIp: '127.0.0.1', HostPort: '55432' }], '9000/tcp': null });
/** A fake Docker: answers by command and SQL, records every call. `sql` maps a SQL fragment to { code, stdout, stderr }. */
function fakeExec({ names = 'supabase_db_algth-realdata\nsupabase_kong_algth-realdata\nsupabase_db_algorithmics-thailand',
  ports = LOOPBACK, marker = 'real-data', orgs = ORG, mirror = 't', sql = [] } = {}) {
  const calls = [];
  const exec = async (file, args, { input } = {}) => {
    calls.push({ file, args, input });
    if (args[0] === 'ps') return { code: 0, stdout: names, stderr: '' };
    if (args[0] === 'inspect') return { code: 0, stdout: args.slice(1, -2).map(() => ports).join('\n'), stderr: '' };
    if (input.includes('real_data_marker')) return { code: 0, stdout: marker, stderr: '' };
    if (input.includes('from public.orgs')) return { code: 0, stdout: orgs, stderr: '' };
    if (input.includes('to_regclass')) return { code: 0, stdout: mirror, stderr: '' };
    for (const [fragment, answer] of sql) if (input.includes(fragment)) return { stderr: '', ...answer };
    return { code: 0, stdout: '', stderr: '' };
  };
  return { calls, exec };
}
const code = expected => error => error.code === expected && error.message === expected;

test('the guard proves the real-data stack and touches nothing of the demo stack', async () => {
  const { calls, exec } = fakeExec();
  assert.deepEqual(await createRealMirrorDb({ exec }).guard(), { containers: 2, schools: 1 });
  const inspect = calls.find(c => c.args[0] === 'inspect');
  assert.deepEqual(inspect.args.slice(1, -2), ['supabase_db_algth-realdata', 'supabase_kong_algth-realdata']);
  for (const c of calls.filter(c => c.args[0] === 'exec'))
    assert.deepEqual(c.args.slice(0, 5), ['exec', '-i', 'supabase_db_algth-realdata', 'psql', '-U']);
});

test('each failed proof stops with its own code', async () => {
  const cases = [
    [{ names: 'supabase_db_algorithmics-thailand' }, 'REAL_STACK_DOWN'],
    [{ ports: JSON.stringify({ '5432/tcp': [{ HostIp: '0.0.0.0', HostPort: '55432' }] }) }, 'REAL_STACK_EXPOSED'],
    [{ ports: 'not json' }, 'REAL_STACK_EXPOSED'],
    [{ marker: 'none' }, 'REAL_STACK_MARKER'],
    [{ marker: 'real-data,real-data' }, 'REAL_STACK_MARKER'],
    [{ orgs: `${ORG}\n00000000-0000-4000-8000-000000000002` }, 'REAL_STACK_SCHOOLS'],
    [{ orgs: '' }, 'REAL_STACK_SCHOOLS'],
    [{ mirror: 'f' }, 'MIRROR_MISSING'],
  ];
  for (const [options, expected] of cases) await assert.rejects(createRealMirrorDb(fakeExec(options)).guard(), code(expected), expected);
  const down = async () => ({ code: 1, stdout: '', stderr: 'secret' });
  await assert.rejects(createRealMirrorDb({ exec: down }).guard(), code('DOCKER_UNAVAILABLE'));
});

test('nothing runs before the guard', async () => {
  const db = createRealMirrorDb(fakeExec());
  for (const call of [() => db.rpc('ingest_sheet_snapshot', {}), () => db.setup([]), () => db.stop(), () => db.rollback('x'), () => db.status()])
    await assert.rejects(call(), code('GUARD_FIRST'));
});

test('the ingest call carries the rows on stdin only, and a refusal comes back as its code through the bridge', async () => {
  const answer = { run_id: 'r', state: 'published', snapshot_id: 's', code: null, row: null, column: null, changed: true };
  const { calls, exec } = fakeExec({ sql: [['ingest_sheet_snapshot', { code: 0, stdout: JSON.stringify(answer) }]] });
  const db = createRealMirrorDb({ exec });
  await db.guard();
  await assert.rejects(db.rpc('admin_rollback_sheet', {}), code('RPC_UNKNOWN'));
  const rows = [{ classCode: "SYN-1'$$", roomCode: 'R1' }];
  const readSource = async id => ({ requestedSourceId: id, revision: 41, complete: true, rows, counts: { rows: 1, blank: 0 } });
  const result = await recordRead({ rpc: db.rpc, readSource, sourceId: 'synthetic-real', kind: 'manual', mappingVersion: 1, now: () => new Date('2026-10-26T09:00:00Z') });
  assert.equal(result.ok, true);
  assert.equal(result.state, 'published');
  const call = calls.at(-1);
  assert.ok(call.input.includes(JSON.stringify(rows)));
  assert.ok(!call.args.some(arg => arg.includes('SYN-1')));
  assert.ok(call.input.includes("jsonb_typeof(a->'p_row_numbers')='array'"), 'the sheet rows go as an integer list, or null (O51a)');

  const refused = fakeExec({ sql: [['ingest_sheet_snapshot', { code: 3, stdout: '', stderr: 'ERROR:  55000\n' }]] });
  const off = createRealMirrorDb({ exec: refused.exec });
  await off.guard();
  assert.deepEqual(await off.rpc('ingest_sheet_snapshot', {}), { error: { code: '55000' } });
  const broken = fakeExec({ sql: [['ingest_sheet_snapshot', { code: 2, stdout: '', stderr: 'could not connect' }]] });
  const gone = createRealMirrorDb({ exec: broken.exec });
  await gone.guard();
  assert.deepEqual(await gone.rpc('ingest_sheet_snapshot', {}), { error: { code: 'DB_UNAVAILABLE' } });
});

test('a JSON literal cannot be closed early by its own text', () => {
  const sql = jsonLiteral({ a: '$j$ end', b: "it's" });
  const tag = /^(\$j[0-9a-f]{16}\$)/.exec(sql)[1];
  assert.ok(sql.endsWith(`${tag}::jsonb`));
  assert.equal(sql.split(tag).length, 3);
});

test('setup, stop, rollback and status run in this school only, as single transactions', async () => {
  const { calls, exec } = fakeExec({ sql: [['removed_count', { code: 0, stdout: '7' }], ['jsonb_agg', { code: 0, stdout: '[{"source":"synthetic-real","enabled":false}]' }]] });
  const db = createRealMirrorDb({ exec });
  await db.guard();
  const source = { sourceId: 'synthetic-real', keyField: 'classCode', mappingVersion: 2, maxRows: 100,
    columns: [{ column: 'B', header: 'Synthetic Code', field: 'classCode' }, { column: 'D', header: 'Synthetic Room', field: 'roomCode' }] };
  assert.equal(await db.setup([source]), 1);
  const setup = calls.at(-1);
  assert.equal(setup.args.slice(-3).join(' '), '-1 -f -'); // one transaction needs -f
  assert.ok(setup.input.includes("array['classCode','roomCode']::text[]"));
  assert.ok(setup.input.includes(`where sheet_private.sources.org_id=excluded.org_id`));
  assert.ok(!setup.input.includes('Synthetic Code'), 'headers stay in the private settings file');

  await db.stop();
  assert.equal(calls.at(-1).args.slice(-3).join(' '), '-1 -f -'); // one transaction needs -f
  assert.ok(calls.at(-1).input.includes(`set enabled=false, updated_at=now() where org_id='${ORG}'`));

  assert.equal(await db.rollback("synthetic-real'x"), 7);
  const rollback = calls.at(-1);
  assert.equal(rollback.args.slice(-3).join(' '), '-1 -f -'); // one transaction needs -f
  assert.ok(rollback.input.includes("t.id='synthetic-real''x'"));
  assert.ok(rollback.input.includes("'sheet.rolled_back'"));
  assert.ok(rollback.input.includes('r.to_snapshot=v_src.published_id'), 'the target comes from the run history, not creation time');
  assert.ok(!rollback.input.includes('created_at'));

  assert.deepEqual(await db.status(), [{ source: 'synthetic-real', enabled: false }]);
  assert.ok(calls.at(-1).input.includes(`where s.org_id='${ORG}'`));
});

test('a database error comes back as its SQLSTATE only', async () => {
  const { exec } = fakeExec({ sql: [['do $$', { code: 3, stdout: '', stderr: 'psql:<stdin>:2: ERROR:  P0002\n' }]] }); // the -f form names the line
  const db = createRealMirrorDb({ exec });
  await db.guard();
  await assert.rejects(db.rollback('synthetic-real'), code('P0002'));
});
