import test from 'node:test';
import assert from 'node:assert/strict';
import { createHmac, generateKeyPairSync } from 'node:crypto';
import { createGoogleAuth, TOKEN_ENDPOINT } from './google-auth.mjs';
import { createSheetsReader } from './sheets-reader.mjs';
import { createPullWorker } from './pull-worker.mjs';
import { createAdminRefresh } from './admin-refresh.mjs';

const { privateKey } = generateKeyPairSync('rsa', { modulusLength: 2048 });
const headers = ['classCode', 'courseCode', 'roomCode', 'day', 'time'];
const sources = [
  { sourceId: 'synthetic-local-only', fileId: 'SYNTHETIC_FIXTURE', orgId: 'SYN-ORG-A' },
  { sourceId: 'synthetic-second', fileId: 'SYNTHETIC_SECOND', orgId: 'SYN-ORG-B' },
];
const secret = 'synthetic-refresh-relay-key-not-production';
const row = (id) => [`SYN-CLASS-${String(id).padStart(3, '0')}`, 'SYN-COURSE-001', 'SYN-ROOM-001', 'Mon', '09:00'];
const response = (values) => ({ status: 200, body: JSON.stringify({ majorDimension: 'ROWS', range: "'SyntheticMirror'!A1:E1000", values }) });
function setup() {
  const state = {
    time: 1_800_000_000_000, tokenCalls: 0, sheetCalls: [], nonce: 0, sheetHook: null,
    actor: { id: 'SYN-ADMIN-A', orgId: 'SYN-ORG-A', role: 'admin', active: true },
    values: new Map([[sources[0].fileId, [headers, row(1), row(2), row(3)]],
      [sources[1].fileId, [headers, row(9), row(10), row(11)]]]),
  };
  const now = () => state.time;
  const auth = createGoogleAuth({ privateKey, now, transport: async (url, request) => {
    state.tokenCalls++;
    assert.equal(url, TOKEN_ENDPOINT);
    assert.equal(request.method, 'POST');
    assert.ok(new URLSearchParams(request.body).get('assertion'));
    return { status: 200, body: JSON.stringify({
      access_token: 'synthetic-integration-token', token_type: 'Bearer', expires_in: 3600,
    }) };
  } });
  const reader = createSheetsReader({
    sources: sources.map(({ sourceId, fileId }) => ({ sourceId, fileId, headers })),
    auth, transport: async (request) => {
      state.sheetCalls.push(request);
      assert.equal(request.headers.Authorization, 'Bearer synthetic-integration-token');
      const url = new URL(request.url);
      assert.equal(url.hostname, 'sheets.googleapis.com');
      assert.equal(request.method, 'GET');
      const fileId = url.pathname.split('/')[3];
      assert.ok(state.values.has(fileId));
      if (state.sheetHook) return state.sheetHook(request, fileId);
      return response(state.values.get(fileId));
    },
  });
  const worker = createPullWorker({ sources: sources.map(({ sourceId, orgId, fileId }) => ({ sourceId, orgId, fileId })),
    readSource: reader.readSource, now, random: () => 0 });
  const refresh = createAdminRefresh({ worker, authenticate: async () => state.actor, secret, now });
  const enable = () => {
    worker.setEnabled(true);
    for (const { sourceId } of sources) worker.setSourceEnabled(sourceId, true);
  };
  const signed = (sourceId = sources[0].sourceId) => {
    const body = JSON.stringify({ action: 'refresh', sourceId });
    const timestamp = String(state.time);
    const nonce = `00000000-0000-4000-8000-${String(++state.nonce).padStart(12, '0')}`;
    return { body, headers: {
      'X-Sync-Timestamp': timestamp, 'X-Sync-Nonce': nonce,
      'X-Sync-Signature': createHmac('sha256', secret).update(`${timestamp}\n${nonce}\n${body}`).digest('hex'),
    } };
  };
  return { state, auth, worker, refresh, enable, signed };
}

test('complete auth/reader/worker chain remains off until enabled and isolates two source snapshots', async () => {
  const h = setup();
  assert.deepEqual(await h.worker.tick(), []);
  assert.equal(h.state.tokenCalls, 0);
  h.enable();
  assert.deepEqual((await h.worker.tick()).map((result) => result.code), ['SYNCED', 'SYNCED']);
  assert.equal(h.state.tokenCalls, 1);
  assert.equal(h.state.sheetCalls.length, 4);
  assert.equal(h.worker.getSync(sources[0].sourceId).snapshot()[0].classCode, 'SYN-CLASS-001');
  assert.equal(h.worker.getSync(sources[1].sourceId).snapshot()[0].classCode, 'SYN-CLASS-009');
  const firstSuccess = h.worker.getSync(sources[0].sourceId).status().lastSuccess;
  h.state.time += 59_999;
  assert.deepEqual(await h.worker.tick(), []);
  h.state.time++;
  assert.deepEqual((await h.worker.tick()).map((result) => result.code), ['SYNCED', 'SYNCED']);
  assert.equal(h.worker.getSync(sources[0].sourceId).status().revision, 1);
  assert.equal(h.worker.getSync(sources[0].sourceId).status().lastSuccess, firstSuccess + 60_000);
});

test('quota fallback preserves last-good and delays only the failing source for five minutes', async () => {
  const h = setup();
  h.enable();
  await h.worker.tick();
  h.state.time += 60_000;
  h.state.sheetHook = (_, fileId) => fileId === sources[0].fileId
    ? { status: 429, body: 'SYNTHETIC_PRIVATE_ERROR_CANARY' } : response(h.state.values.get(fileId));
  const failed = await h.worker.tick();
  assert.equal(failed[0].code, 'SOURCE_QUOTA');
  assert.equal(failed[0].nextDueAt, h.state.time + 300_000);
  assert.equal(failed[1].code, 'SYNCED');
  assert.equal(h.worker.getSync(sources[0].sourceId).status().activeCount, 3);
  assert.ok(!JSON.stringify(failed).includes('CANARY'));
  h.state.sheetHook = null;
  h.state.time += 60_000;
  assert.deepEqual((await h.worker.tick()).map((result) => result.sourceId), [sources[1].sourceId]);
  h.state.time += 240_000;
  assert.equal((await h.worker.tick())[0].code, 'SYNCED');
});

test('signed admin refresh enforces org and role before token exchange or source reads', async () => {
  const h = setup();
  h.enable();
  for (const role of ['teacher', 'parent', 'student']) {
    h.state.actor = { ...h.state.actor, role };
    assert.equal((await h.refresh.handle(h.signed())).status, 403);
  }
  h.state.actor = { ...h.state.actor, role: 'admin', active: false };
  assert.equal((await h.refresh.handle(h.signed())).status, 403);
  h.state.actor = { ...h.state.actor, active: true };
  assert.equal((await h.refresh.handle(h.signed(sources[1].sourceId))).status, 403);
  assert.equal(h.state.tokenCalls, 0);
  assert.equal(h.state.sheetCalls.length, 0);
  const request = h.signed();
  assert.equal((await h.refresh.handle(request)).code, 'SYNCED');
  assert.equal((await h.refresh.handle(request)).code, 'REPLAY_REJECTED');
  assert.equal((await h.refresh.handle(h.signed())).code, 'RATE_LIMITED');
  assert.equal(h.state.tokenCalls, 1);
  assert.equal(h.state.sheetCalls.length, 2);
  assert.equal(h.worker.getSync(sources[1].sourceId).status().lastSuccess, null);
});

test('admin refresh with empty source returns held, retains last-good, and leaves the other org untouched', async () => {
  const h = setup();
  h.enable();
  await h.worker.tick();
  h.state.time += 60_000;
  h.state.values.set(sources[0].fileId, [headers]);
  const result = await h.refresh.handle(h.signed());
  assert.equal(result.status, 202);
  assert.equal(result.code, 'EMPTY_REQUIRES_CONFIRMATION');
  assert.equal(h.worker.getSync(sources[0].sourceId).status().activeCount, 3);
  assert.equal(h.worker.getSync(sources[0].sourceId).quarantine().length, 1);
  assert.equal(h.worker.getSync(sources[1].sourceId).quarantine().length, 0);
});

test('reader cell diagnosis reaches admin and corrected source retries before scheduled backoff', async () => {
  const h = setup();
  h.enable();
  await h.worker.tick();
  h.state.time += 60_000;
  const invalid = row(1);
  invalid[4] = 'SYNTHETIC_PRIVATE_CANARY';
  h.state.values.set(sources[0].fileId, [headers, invalid]);
  const failed = await h.refresh.handle(h.signed());
  assert.equal(failed.code, 'SOURCE_ROWS');
  assert.equal(failed.result.status.errorRow, 2);
  assert.equal(failed.result.status.errorColumn, 5);
  assert.doesNotMatch(JSON.stringify(failed), /CANARY/);
  h.state.values.set(sources[0].fileId, [headers, row(1), row(2), row(3)]);
  assert.equal((await h.refresh.handle(h.signed())).code, 'RATE_LIMITED');
  h.state.time += 60_000;
  assert.ok(h.state.time < failed.result.nextDueAt);
  assert.equal((await h.refresh.handle(h.signed())).code, 'SYNCED');
});

test('server kill aborts a hung Sheets read and its late result cannot publish or consume a new revision', async () => {
  const h = setup();
  h.enable();
  await h.worker.tick();
  h.state.time += 60_000;
  let release;
  let started;
  let requestSignal;
  const reachedTransport = new Promise((resolve) => { started = resolve; });
  h.state.sheetHook = (request) => {
    requestSignal = request.signal;
    started();
    return new Promise((resolve) => { release = resolve; });
  };
  const pending = h.worker.refresh(sources[0].sourceId);
  await reachedTransport;
  h.worker.setEnabled(false);
  assert.equal((await pending).code, 'SYNC_DISABLED');
  assert.equal(requestSignal.aborted, true);
  release(response([headers, row(99)]));
  h.state.sheetHook = null;
  h.state.time += 300_000;
  h.worker.setEnabled(true);
  assert.equal((await h.worker.refresh(sources[0].sourceId)).code, 'SYNCED');
  assert.equal(h.worker.getSync(sources[0].sourceId).status().revision, 1);
  assert.equal(h.worker.getSync(sources[0].sourceId).snapshot()[0].classCode, 'SYN-CLASS-001');
});
