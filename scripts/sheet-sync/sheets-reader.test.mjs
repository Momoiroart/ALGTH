import test from 'node:test';
import assert from 'node:assert/strict';
import { createSheetsReader } from './sheets-reader.mjs';

const headers = ['classCode', 'courseCode', 'roomCode', 'day', 'time'];
const row = id => [`SYN-CLASS-${id}`, 'SYN-COURSE-001', 'SYN-ROOM-001', 'Mon', '09:00'];
const source = { sourceId: 'synthetic-local-only', fileId: 'SYNTHETIC_FIXTURE', headers };
function setup() {
  const state = { calls: [], tokens: 0, values: [headers, row('001'), row('002')], response: null, hook: null };
  const reader = createSheetsReader({
    sources: [source, { ...source, sourceId: 'synthetic-second', fileId: 'SYNTHETIC_SECOND' }],
    auth: { getToken: async () => { state.tokens++; return 'synthetic-access-token'; } },
    transport: async request => {
      state.calls.push(request);
      state.hook?.();
      return state.response ?? { status: 200, body: JSON.stringify({ range: "'SyntheticMirror'!A1:E1001", majorDimension: 'ROWS', values: state.values }) };
    },
  });
  return { state, reader };
}
test('reads only configured columns through injected transport and preserves no-change revision', async () => {
  const { state, reader } = setup();
  const first = await reader.readSource(source.sourceId);
  assert.equal(first.revision, 1);
  assert.equal(first.requestedSourceId, source.sourceId);
  assert.equal(first.fileId, source.fileId);
  assert.equal(state.calls.length, 2);
  const url = new URL(state.calls[0].url);
  assert.equal(url.hostname, 'sheets.googleapis.com');
  assert.ok(decodeURIComponent(url.pathname).endsWith("'SyntheticMirror'!A:E"));
  assert.equal(url.searchParams.get('valueRenderOption'), 'FORMATTED_VALUE');
  assert.equal(state.calls[0].redirect, 'error');
  state.values = [headers, row('002'), row('001')];
  assert.equal((await reader.readSource(source.sourceId)).revision, 1);
  state.values[1][4] = '10:00';
  assert.equal((await reader.readSource(source.sourceId)).revision, 2);
  assert.equal((await reader.readSource('synthetic-second')).revision, 1);
});
test('unknown source never requests a token or reads', async () => {
  const { state, reader } = setup();
  await assert.rejects(reader.readSource('real-source'), { message: 'SOURCE_UNKNOWN' });
  assert.equal(state.tokens, 0);
  assert.equal(state.calls.length, 0);
});
test('changed reread rejects without allocating a revision', async () => {
  const { state, reader } = setup();
  state.hook = () => { if (state.calls.length === 2) state.values[1][4] = '11:00'; };
  await assert.rejects(reader.readSource(source.sourceId), { message: 'SOURCE_CHANGED' });
  state.hook = null;
  assert.equal((await reader.readSource(source.sourceId)).revision, 1);
});
test('rejects header drift, partial rows, formulas, duplicates and oversized body', async () => {
  for (const values of [
    [['private-name', ...headers.slice(1)], row('001')],
    [headers, row('001').slice(0, 4)],
    [headers, ['=FORMULA()', ...row('001').slice(1)]],
    [headers, row('001'), row('001')],
    [headers, ...Array.from({ length: 1001 }, () => row('001'))],
  ]) {
    const { state, reader } = setup();
    state.values = values;
    await assert.rejects(reader.readSource(source.sourceId), error => ['SOURCE_HEADERS', 'SOURCE_ROWS'].includes(error.message));
  }
  const { state, reader } = setup();
  state.response = { status: 200, body: 'x'.repeat(1024 * 1024 + 1) };
  await assert.rejects(reader.readSource(source.sourceId), { message: 'SOURCE_SIZE' });
});
test('empty header-only snapshot is complete and left for recovery deletion hold', async () => {
  const { state, reader } = setup();
  state.values = [headers];
  const result = await reader.readSource(source.sourceId);
  assert.deepEqual(result.rows, []);
  assert.equal(result.complete, true);
});
test('access, quota and malformed responses have static diagnostics', async () => {
  for (const [status, body, code] of [[401, 'PRIVATE_CANARY', 'ACCESS_REVOKED'], [429, 'PRIVATE_CANARY', 'QUOTA'],
    [500, 'PRIVATE_CANARY', 'SOURCE_UNAVAILABLE'], [200, 'PRIVATE_CANARY', 'SOURCE_JSON']]) {
    const { state, reader } = setup();
    state.response = { status, body };
    await assert.rejects(reader.readSource(source.sourceId), { message: code });
  }
  const { state, reader } = setup();
  state.response = { status: 403, body: 'PRIVATE_CANARY' };
  await assert.rejects(reader.readSource(source.sourceId), { message: 'ACCESS_REVOKED', code: 'ACCESS_REVOKED' });
  for (const [authCode, expected] of [['AUTH_REVOKED', 'ACCESS_REVOKED'], ['AUTH_QUOTA', 'QUOTA']]) {
    const authReader = createSheetsReader({ sources: [source], auth: { getToken: async () => {
      throw Object.assign(new Error('PRIVATE_CANARY'), { code: authCode });
    } }, transport() {} });
    await assert.rejects(authReader.readSource(source.sourceId), { code: expected });
  }
});
test('kill during a read prevents result and releases source lock', async () => {
  const { state, reader } = setup();
  const controller = new AbortController();
  state.hook = () => controller.abort();
  await assert.rejects(reader.readSource(source.sourceId, { signal: controller.signal }), { message: 'READ_ABORTED' });
  state.hook = null;
  assert.equal((await reader.readSource(source.sourceId)).revision, 1);
});
test('untrusted exceptions are redacted and source configuration is synthetic only', async () => {
  const reader = createSheetsReader({ sources: [source], auth: { getToken: async () => {
    throw new Error('PRIVATE_CANARY');
  } }, transport: async () => { throw new Error('UNREACHABLE'); } });
  await assert.rejects(reader.readSource(source.sourceId), { message: 'SOURCE_UNAVAILABLE' });
  assert.throws(() => createSheetsReader({ sources: [{ ...source, fileId: 'real-file' }],
    auth: { getToken() {} }, transport() {} }), { message: 'READER_CONFIG' });
  let reads = 0;
  const hostile = createSheetsReader({ sources: [source], auth: { getToken: async () => {
    throw Object.defineProperty({}, 'code', { get: () => ++reads === 1 ? 'QUOTA' : 'PRIVATE_CANARY' });
  } }, transport() {} });
  await assert.rejects(hostile.readSource(source.sourceId), { message: 'QUOTA' });
  assert.equal(reads, 1);
});
test('an aborted hung transport releases the lock and its late response cannot allocate a revision', async () => {
  let release;
  let started;
  const waiting = new Promise(resolve => { started = resolve; });
  let hang = true;
  const response = { status: 200, body: JSON.stringify({ range: "'SyntheticMirror'!A1:E1001", majorDimension: 'ROWS', values: [headers, row('001')] }) };
  const reader = createSheetsReader({ sources: [source], auth: { getToken: async () => 'synthetic-token' },
    transport: async () => {
      if (!hang) return response;
      started();
      return new Promise(resolve => { release = resolve; });
    } });
  const controller = new AbortController();
  const run = reader.readSource(source.sourceId, { signal: controller.signal });
  await waiting;
  controller.abort();
  await assert.rejects(run, { message: 'READ_ABORTED' });
  hang = false;
  assert.equal((await reader.readSource(source.sourceId)).revision, 1);
  release({ status: 200, body: 'PRIVATE_CANARY' });
  assert.equal((await reader.readSource(source.sourceId)).revision, 1);
});
test('validation diagnostics use one-based coordinates without cell values', async () => {
  for (const [values, code, rowNumber, column] of [
    [[['PRIVATE_CANARY', ...headers.slice(1)]], 'SOURCE_HEADERS', 1, 1],
    [[headers, row('001').slice(0, 4)], 'SOURCE_ROWS', 2, 5],
    [[headers, row('001'), row('001')], 'SOURCE_ROWS', 3, 1],
  ]) {
    const { state, reader } = setup(); state.values = values;
    await assert.rejects(reader.readSource(source.sourceId), error => {
      assert.equal(error.code, code); assert.equal(error.message, code);
      assert.equal(error.transient, false); assert.equal(error.row, rowNumber); assert.equal(error.column, column);
      assert.ok(!JSON.stringify(error).includes('PRIVATE_CANARY')); return true;
    });
  }
});
test('rejects missing, foreign, unbounded and contradictory response ranges', async () => {
  for (const range of [undefined, 'Other!A1:E3', "'SyntheticMirror'!A:E", "'SyntheticMirror'!A1:F3", "'SyntheticMirror'!A1:E1002", "'SyntheticMirror'!A1:E1"]) {
    const { state, reader } = setup();
    state.response = {status: 200, body: JSON.stringify({ range, majorDimension:'ROWS', values:state.values })};
    await assert.rejects(reader.readSource(source.sourceId), error => {
      assert.equal(error.transient, false); return ['SOURCE_RANGE','SOURCE_ROWS'].includes(error.code);
    });
  }
});
test('401 invalidates cached auth, while 403 does not retry authentication', async () => {
  let invalidations = 0;
  let status = 401;
  const reader = createSheetsReader({sources:[source], auth:{getToken:async()=> 'synthetic-token', invalidate:()=>invalidations++},
    transport:async()=>({status,body:'PRIVATE_CANARY'})});
  await assert.rejects(reader.readSource(source.sourceId), {code:'ACCESS_REVOKED',message:'ACCESS_REVOKED'});
  assert.equal(invalidations,1); status = 403;
  await assert.rejects(reader.readSource(source.sourceId), {code:'ACCESS_REVOKED'});
  assert.equal(invalidations,1);
});
test('one synthetic file cannot silently serve two registered sources', () => {
  assert.throws(()=>createSheetsReader({sources:[source,{...source,sourceId:'synthetic-other'}],auth:{getToken(){}},transport(){}}),{code:'READER_CONFIG'});
});
test('stream is capped before joining, closed on overflow and supports split UTF-8 bytes', async () => {
  let closed = 0;
  let oversized = true;
  let chunksRead = 0;
  const reader = createSheetsReader({sources:[source],auth:{getToken:async()=> 'synthetic-token'},transport:async()=>({status:200, body:(async function*(){
    try {
      if (oversized) { for(let i=0;i<3;i++){chunksRead++; yield Buffer.alloc(600000,120);} }
      else { const bytes=Buffer.from(JSON.stringify({range:'SyntheticMirror!A1:E3',majorDimension:'ROWS',values:[headers,row('001')]})); yield bytes.subarray(0,51); yield bytes.subarray(51); }
    } finally {closed++;}
  })()})});
  await assert.rejects(reader.readSource(source.sourceId),{code:'SOURCE_SIZE',transient:false});
  assert.equal(chunksRead,2); assert.equal(closed,1);
  oversized=false; assert.equal((await reader.readSource(source.sourceId)).rows.length,1);
  assert.equal(closed,3);
});
test('aborting a hung body stream closes it and releases the read lock', async () => {
  const controller = new AbortController();
  let started;
  const ready = new Promise(resolve => {started = resolve;});
  let returned = 0;
  const reader = createSheetsReader({sources:[source],auth:{getToken:async()=> 'synthetic-token'},transport:async()=>({status:200,body:{
    [Symbol.asyncIterator](){return this;},
    next(){started(); return new Promise(()=>{});},
    return(){returned++; return Promise.resolve({done:true});},
  }})});
  const pending = reader.readSource(source.sourceId,{signal:controller.signal});
  await ready; controller.abort();
  await assert.rejects(pending,{code:'READ_ABORTED'});
  assert.equal(returned,1);
});

test('auth rejection is nontransient and empty chunks need no buffered allocation', async () => {
  const denied = createSheetsReader({sources:[source],auth:{getToken:async()=>{throw {code:'AUTH_REJECTED'};}},transport(){}});
  await assert.rejects(denied.readSource(source.sourceId),{code:'AUTH_REJECTED',transient:false});
  const reader = createSheetsReader({sources:[source],auth:{getToken:async()=> 'synthetic-token'},transport:async()=>({status:200,body:(async function*(){
    for(let i=0;i<10000;i++) yield '';
    yield JSON.stringify({range:'SyntheticMirror!A1:E1',majorDimension:'ROWS',values:[headers]});
  })()})});
  assert.deepEqual((await reader.readSource(source.sourceId)).rows,[]);
});
