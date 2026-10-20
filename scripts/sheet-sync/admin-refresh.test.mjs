import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHmac } from 'node:crypto';
import { createPullWorker } from './pull-worker.mjs';
import { createAdminRefresh } from './admin-refresh.mjs';
import { readBundledFixture } from './synthetic-sync.mjs';

const fixture = await readBundledFixture();
const secret = 'SYNTHETIC_ADMIN_RELAY_ONLY_0123456789';
const sources = [{ sourceId: 'synthetic-source-001', orgId: 'SYN-ORG-A', fileId: 'SYNTHETIC_A' }, { sourceId: 'synthetic-source-002', orgId: 'SYN-ORG-B', fileId: 'SYNTHETIC_B' }];
function setup(options = {}) {
  const state = { time: 1000000, reads: [], actor: { active: true, role: 'admin', orgId: 'SYN-ORG-A', id: 'SYN-ADMIN-001' }, sequence: 0 };
  const worker = createPullWorker({ sources, random: () => 0, now: () => state.time, readSource: (sourceId) => {
    state.reads.push(sourceId);
    return { ...structuredClone(fixture), requestedSourceId: sourceId, fileId: sources.find(s => s.sourceId === sourceId).fileId };
  } });
  worker.setEnabled(true);
  for (const source of sources) worker.setSourceEnabled(source.sourceId, true);
  const service = createAdminRefresh({ worker, secret, now: () => state.time, authenticate: async () => state.actor, ...options });
  const request = (command = { action: 'refresh', sourceId: sources[0].sourceId }, at = state.time) => {
    const body = JSON.stringify(command);
    const timestamp = String(at);
    const nonce = `00000000-0000-4000-8000-${String(++state.sequence).padStart(12, '0')}`;
    const signature = createHmac('sha256', secret).update(`${timestamp}\n${nonce}\n${body}`).digest('hex');
    return { body, headers: { 'X-Sync-Timestamp': timestamp, 'X-Sync-Nonce': nonce, 'X-Sync-Signature': signature } };
  };
  return { state, worker, service, request };
}

test('a signed active same-org admin can refresh; duplicate and rapid new requests cannot reread', async () => {
  const { state, service, request } = setup();
  const first = request();
  assert.equal((await service.handle(first)).status, 200);
  assert.equal((await service.handle(first)).code, 'REPLAY_REJECTED');
  assert.equal((await service.handle(request())).code, 'RATE_LIMITED');
  assert.equal(state.reads.length, 1);
  state.time += 60000;
  assert.equal((await service.handle(request())).code, 'SYNCED');
  assert.equal(state.reads.length, 2);
});

test('students, parents, teachers, inactive and cross-org admins are denied before source reads', async () => {
  for (const actor of [
    { active: true, role: 'student', orgId: 'SYN-ORG-A', id: 'SYN-ACTOR' },
    { active: true, role: 'parent', orgId: 'SYN-ORG-A', id: 'SYN-ACTOR' },
    { active: true, role: 'teacher', orgId: 'SYN-ORG-A', id: 'SYN-ACTOR' },
    { active: false, role: 'admin', orgId: 'SYN-ORG-A', id: 'SYN-ACTOR' },
    { active: true, role: 'admin', orgId: 'SYN-ORG-B', id: 'SYN-ACTOR' },
    null,
  ]) {
    const h = setup();
    h.state.actor = actor;
    assert.equal((await h.service.handle(h.request())).status, 403);
    assert.equal(h.state.reads.length, 0);
  }
});

test('forged body role/org and unknown source are denied even with valid relay signatures', async () => {
  const h = setup();
  for (const command of [
    { action: 'refresh', sourceId: sources[0].sourceId, role: 'admin', orgId: 'SYN-ORG-A' },
    { action: 'refresh', sourceId: sources[1].sourceId },
    { action: 'refresh', sourceId: 'synthetic-unknown' },
  ]) assert.notEqual((await h.service.handle(h.request(command))).status, 200);
  assert.equal(h.state.reads.length, 0);
});

test('tampered exact body, stale/future timestamp and malformed signature fail before reads', async () => {
  const h = setup();
  const altered = h.request();
  altered.body += ' ';
  assert.equal((await h.service.handle(altered)).code, 'SIGNATURE_INVALID');
  assert.equal((await h.service.handle(h.request(undefined, h.state.time - 300001))).code, 'TIMESTAMP_INVALID');
  assert.equal((await h.service.handle(h.request(undefined, h.state.time + 300001))).code, 'TIMESTAMP_INVALID');
  const malformed = h.request();
  malformed.headers['X-Sync-Signature'] = 'not-hex';
  assert.equal((await h.service.handle(malformed)).code, 'SIGNATURE_INVALID');
  assert.equal(h.state.reads.length, 0);
});

test('case-duplicated signed headers are rejected rather than ambiguously authenticated', async () => {
  const h = setup();
  const request = h.request();
  request.headers['x-sync-nonce'] = request.headers['X-Sync-Nonce'];
  assert.equal((await h.service.handle(request)).code, 'REQUEST_INVALID');
  assert.equal(h.state.reads.length, 0);
});

test('replay capacity is bounded and expired reservations release capacity', async () => {
  const h = setup({ maxNonces: 1 });
  await h.service.handle(h.request());
  h.state.time += 60000;
  assert.equal((await h.service.handle(h.request())).code, 'REPLAY_CAPACITY');
  h.state.time += 240001;
  assert.equal((await h.service.handle(h.request())).status, 200);
});

test('one organization cannot exhaust another organization replay pool', async () => {
  const h = setup({ maxNonces: 1 });
  assert.equal((await h.service.handle(h.request())).status, 200);
  assert.equal((await h.service.handle(h.request())).code, 'REPLAY_CAPACITY');
  h.state.actor = { ...h.state.actor, orgId: 'SYN-ORG-B' };
  assert.equal((await h.service.handle(h.request({ action: 'refresh', sourceId: sources[1].sourceId }))).status, 200);
  assert.equal(h.state.reads.length, 2);
});

test('authentication failures and hostile request getters never leak diagnostic values', async () => {
  const h = setup({ authenticate: async () => { throw new Error('SYNTHETIC_CANARY_PRIVATE'); } });
  const result = await h.service.handle(h.request());
  assert.equal(result.code, 'REFRESH_FAILED');
  assert.doesNotMatch(JSON.stringify(result), /SYNTHETIC_CANARY/);
  const hostile = Object.defineProperty({}, 'body', { get() { throw new Error('SYNTHETIC_CANARY_PRIVATE'); } });
  assert.equal((await h.service.handle(hostile)).code, 'REFRESH_FAILED');
  assert.equal(h.state.reads.length, 0);
});

test('request is rechecked for age after slow authentication', async () => {
  const h = setup();
  const service = createAdminRefresh({ worker: h.worker, secret, now: () => h.state.time,
    authenticate: async () => { h.state.time += 300001; return h.state.actor; } });
  assert.equal((await service.handle(h.request())).code, 'TIMESTAMP_INVALID');
  assert.equal(h.state.reads.length, 0);
});

test('global/source OFF applies to authorized refresh without reading data', async () => {
  const h = setup();
  h.worker.setSourceEnabled(sources[0].sourceId, false);
  assert.equal((await h.service.handle(h.request())).code, 'SYNC_DISABLED');
  h.worker.setSourceEnabled(sources[0].sourceId, true);
  h.worker.setEnabled(false);
  assert.equal((await h.service.handle(h.request())).code, 'SYNC_DISABLED');
  assert.equal(h.state.reads.length, 0);
});

test('concurrent duplicate signed calls reserve one nonce and start only one read', async () => {
  const h = setup();
  let release;
  let reads = 0;
  const worker = createPullWorker({ sources, random: () => 0, now: () => h.state.time, readSource: () => {
    reads++;
    return new Promise((resolve) => { release = resolve; });
  } });
  worker.setSourceEnabled(sources[0].sourceId, true);
  worker.setEnabled(true);
  const service = createAdminRefresh({ worker, secret, now: () => h.state.time, authenticate: async () => h.state.actor });
  const request = h.request();
  const first = service.handle(request);
  const second = service.handle(request);
  assert.equal((await second).code, 'REPLAY_REJECTED');
  assert.equal(reads, 1);
  release({ ...structuredClone(fixture), requestedSourceId: sources[0].sourceId, fileId: sources[0].fileId });
  assert.equal((await first).status, 200);
});

test('invalid clocks cannot bypass timestamp checks before or after authentication', async () => {
  const h = setup({ now: () => NaN });
  assert.equal((await h.service.handle(h.request())).code, 'CLOCK_INVALID');
  assert.equal(h.state.reads.length, 0);
  const afterAuth = setup();
  const service = createAdminRefresh({
    worker: afterAuth.worker, secret, now: () => afterAuth.state.time,
    authenticate: async () => { afterAuth.state.time = NaN; return afterAuth.state.actor; },
  });
  assert.equal((await service.handle(afterAuth.request())).code, 'CLOCK_INVALID');
  assert.equal(afterAuth.state.reads.length, 0);
});
