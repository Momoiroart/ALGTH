import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createPullWorker } from './pull-worker.mjs';
import { readBundledFixture } from './synthetic-sync.mjs';

const fixture = await readBundledFixture();
const sources = [
  { sourceId: 'synthetic-source-001', orgId: 'SYN-ORG-A' },
  { sourceId: 'synthetic-source-002', orgId: 'SYN-ORG-B' },
];
const envelope = (revision = 1) => ({ ...structuredClone(fixture), revision });
function enable(worker) {
  for (const source of sources) worker.setSourceEnabled(source.sourceId, true);
  worker.setEnabled(true);
}

test('global and each source start OFF; configuration is bounded and copied', async () => {
  let reads = 0;
  const config = structuredClone(sources);
  const worker = createPullWorker({ sources: config, readSource: () => { reads++; return envelope(); } });
  config[0].orgId = 'SYN-ORG-MUTATED';
  assert.deepEqual(await worker.tick(), []);
  worker.setEnabled(true);
  assert.equal((await worker.refresh(sources[0].sourceId)).code, 'SYNC_DISABLED');
  worker.setSourceEnabled(sources[0].sourceId, true);
  assert.equal((await worker.refresh(sources[0].sourceId)).code, 'SYNCED');
  assert.equal(reads, 1);
  const returned = worker.getSource(sources[0].sourceId);
  assert.equal(returned.orgId, 'SYN-ORG-A');
  returned.orgId = 'SYN-ORG-MUTATED';
  assert.equal(worker.getSource(sources[0].sourceId).orgId, 'SYN-ORG-A');
  assert.throws(() => createPullWorker({ sources: [...sources, ...sources], readSource: () => {} }), /WORKER_CONFIG/);
  assert.throws(() => createPullWorker({ sources: Array(6).fill(sources[0]), readSource: () => {} }), /WORKER_CONFIG/);
});

test('timer and refresh share one-minute success rate and isolated five-minute failure fallback', async () => {
  let time = 0;
  const calls = [];
  let failFirst = true;
  const worker = createPullWorker({ sources, now: () => time, readSource: (sourceId) => {
    calls.push(sourceId);
    if (sourceId === sources[0].sourceId && failFirst) throw Object.assign(new Error('SYNTHETIC_CANARY'), { code: 'QUOTA' });
    return envelope();
  } });
  enable(worker);
  const first = await worker.tick();
  assert.deepEqual(first.map((result) => result.code), ['SOURCE_QUOTA', 'SYNCED']);
  assert.equal(first[0].nextDueAt, 300000);
  assert.equal(first[1].nextDueAt, 60000);
  time = 60000;
  assert.equal((await worker.refresh(sources[0].sourceId)).code, 'RATE_LIMITED');
  assert.deepEqual((await worker.tick()).map((result) => result.sourceId), [sources[1].sourceId]);
  failFirst = false;
  time = 300000;
  assert.equal((await worker.refresh(sources[0].sourceId)).code, 'SYNCED');
  assert.equal((await worker.refresh(sources[0].sourceId)).code, 'RATE_LIMITED');
  assert.equal(calls.filter((id) => id === sources[0].sourceId).length, 2);
});

test('source kill cancels in-flight reads; late result cannot replace last-good or affect another source', async () => {
  let time = 0;
  let release;
  let readSignal;
  let hang = false;
  const worker = createPullWorker({ sources, now: () => time, readSource: (sourceId, { signal }) => {
    if (hang && sourceId === sources[0].sourceId) {
      readSignal = signal;
      return new Promise((resolve) => { release = resolve; });
    }
    return envelope();
  } });
  enable(worker);
  await worker.tick();
  time = 60000;
  hang = true;
  const pending = worker.refresh(sources[0].sourceId);
  await Promise.resolve();
  worker.setEnabled(true); // Idempotent enable must not cancel an existing read.
  worker.setSourceEnabled(sources[0].sourceId, true);
  assert.equal((await worker.refresh(sources[0].sourceId)).code, 'POLL_BUSY');
  worker.setSourceEnabled(sources[0].sourceId, false);
  assert.equal((await pending).code, 'SYNC_DISABLED');
  assert.equal(readSignal.aborted, true);
  release(envelope(2));
  await Promise.resolve();
  assert.equal(worker.getSync(sources[0].sourceId).status().revision, 1);
  assert.equal((await worker.refresh(sources[1].sourceId)).code, 'SYNCED');
});

test('global kill stops a pending serial tick before the next source starts', async () => {
  let release;
  const calls = [];
  const worker = createPullWorker({ sources, readSource: (sourceId) => {
    calls.push(sourceId);
    return new Promise((resolve) => { release = resolve; });
  } });
  enable(worker);
  const pending = worker.tick();
  await Promise.resolve();
  assert.deepEqual(await worker.tick(), [{ code: 'TICK_BUSY' }]);
  worker.setEnabled(false);
  await pending;
  release(envelope());
  await Promise.resolve();
  assert.deepEqual(calls, [sources[0].sourceId]);
  assert.equal(worker.getSync(sources[0].sourceId).snapshot().length, 0);
});

test('bounded read timeout allows another source to run and redacts thrown errors', async () => {
  const worker = createPullWorker({ sources, readTimeoutMs: 10, readSource: (sourceId) => {
    if (sourceId === sources[0].sourceId) return new Promise(() => {});
    throw new Error('SYNTHETIC_CANARY_PRIVATE');
  } });
  enable(worker);
  const result = await worker.tick();
  assert.deepEqual(result.map((entry) => entry.code), ['SOURCE_TIMEOUT', 'SOURCE_READ_FAILED']);
  assert.doesNotMatch(JSON.stringify(result), /SYNTHETIC_CANARY/);
});

test('sources have independent recovery history; rollback remains paused through scheduled ticks', async () => {
  let time = 0;
  let revision = 1;
  const worker = createPullWorker({ sources, now: () => time, readSource: () => envelope(revision) });
  enable(worker);
  await worker.tick();
  const first = worker.getSync(sources[0].sourceId);
  const target = first.status().publishedId;
  revision = 2;
  time = 60000;
  await worker.tick();
  first.rollback(target);
  time = 120000;
  const result = await worker.tick();
  assert.deepEqual(result.map((entry) => entry.sourceId), [sources[1].sourceId]);
  assert.equal(first.status().revision, 1);
  assert.equal(first.status().highWaterRevision, 2);
  assert.equal(worker.getSync(sources[1].sourceId).status().revision, 2);
});
