import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { createSyntheticSync, readBundledFixture, POLL_MS, BACKOFF_MS, RETENTION_MS, DELETION_WINDOW_MS } from './synthetic-sync.mjs';

const enabledSync = (options) => { const sync = createSyntheticSync(options); sync.setEnabled(true); return sync; };
const fixture = await readBundledFixture();
const source = (revision = 1, rows = fixture.rows) => ({ ...structuredClone(fixture), revision, rows: structuredClone(rows) });

test('unchanged and reordered rows refresh lastSuccess without changing content time', async () => {
  let time = 100;
  const sync = enabledSync({ now: () => time });
  await sync.poll(() => source());
  time += POLL_MS;
  const result = await sync.poll(() => source(2, [...fixture.rows].reverse()));
  assert.equal(result.lastSuccess, time);
  assert.equal(result.lastAttempt, time);
  assert.equal(result.lastContentChange, 100);
  assert.equal(result.contentChanged, false);
  assert.equal(result.freshness, 'fresh');
  const copy = sync.snapshot();
  copy[0].time = '12:00';
  assert.equal(sync.snapshot()[0].time, '10:00');
  time += 2 * POLL_MS;
  assert.equal(sync.status().freshness, 'stale');
});

test('every invalid source preserves the whole last-good snapshot', async () => {
  const cases = [
    ['ROW_DUPLICATE', (s) => s.rows.push(s.rows[0])],
    ['ROW_FIELDS', (s) => { s.rows[2].comment = 'SYNTHETIC_CANARY'; }],
    ['ROW_CODE', (s) => { s.rows[2].classCode = 'SYNTHETIC_CANARY'; }],
    ['ROW_SCHEDULE', (s) => { s.rows[2].time = '24:00'; }],
    ['ROW_SCHEDULE', (s) => { s.rows[2].day = 'Holiday'; }],
    ['SOURCE_VERSION', (s) => { s.schemaVersion = 2; }],
    ['SOURCE_VERSION', (s) => { s.sourceId = 'other'; }],
    ['SOURCE_VERSION', (s) => { s.revision = 1.5; }],
    ['SOURCE_SHAPE', (s) => { s.extra = true; }],
    ['SOURCE_INCOMPLETE', (s) => { s.complete = false; }],
    ['SOURCE_ROLLBACK', (s) => { s.revision = 1; }],
    ['SOURCE_VERSION_COLLISION', (s) => { s.revision = 2; s.rows.pop(); }],
  ];
  for (const [code, change] of cases) {
    let time = 100;
    const sync = enabledSync({ now: () => time });
    await sync.poll(() => source(2));
    const before = sync.snapshot();
    const candidate = source(3);
    change(candidate);
    time = 200;
    const result = await sync.poll(() => candidate);
    assert.equal(result.errorCode, code);
    assert.equal(result.lastAttempt, 200);
    assert.equal(result.lastSuccess, 100);
    assert.equal(result.freshness, 'stale');
    assert.deepEqual(sync.snapshot(), before);
    assert.deepEqual(sync.retained(), []);
    assert.doesNotMatch(JSON.stringify(result), /SYNTHETIC_CANARY/);
  }
});

test('read failure is redacted; next valid poll recovers', async () => {
  const sync = enabledSync();
  assert.equal(sync.status().freshness, 'never');
  await sync.poll(() => source());
  const result = await sync.poll(() => { throw new Error('SYNTHETIC_CANARY'); });
  assert.equal(result.errorCode, 'SOURCE_READ_FAILED');
  assert.doesNotMatch(JSON.stringify(result), /SYNTHETIC_CANARY/);
  assert.equal((await sync.poll(() => source())).freshness, 'fresh');
});

test('removal retains a copy and returning stable keys restore before expiry', async () => {
  let time = 100;
  const sync = enabledSync({ now: () => time });
  await sync.poll(() => source());
  time = 200;
  await sync.poll(() => source(2, fixture.rows.slice(1)));
  const backup = sync.retained()[0];
  assert.equal(backup.restorationHandle, 'SYN-CLASS-001@2');
  assert.equal(backup.expiresAt, 200 + RETENTION_MS);
  backup.row.time = '12:00';
  assert.equal(sync.retained()[0].row.time, '10:00');
  time = 300;
  const result = await sync.poll(() => source(3));
  assert.equal(result.restoredCount, 1);
  assert.equal(result.activeCount, 3);
  assert.equal(result.retainedCount, 0);
});

test('expiry is exact and not extended by repeated absence; empty replacement requires confirmation', async () => {
  let time = 0;
  const sync = enabledSync({ now: () => time, retentionMs: 1000 });
  await sync.poll(() => source());
  time = 10;
  assert.equal((await sync.poll(() => source(2, []))).errorCode, 'EMPTY_REQUIRES_CONFIRMATION');
  assert.equal(sync.status().activeCount, 3);
  assert.equal(sync.status().lastSuccess, 0);
  sync.acceptHeld(sync.quarantine().at(-1).id);
  time = 1009;
  await sync.poll(() => source(2, []));
  assert.equal(sync.status().retainedCount, 3);
  time = 1010;
  assert.equal(sync.status().retainedCount, 0);
  assert.deepEqual(sync.retained(), []);
  const result = await sync.poll(() => source(3));
  assert.equal(result.restoredCount, 0);
  assert.equal(result.activeCount, 3);
  assert.throws(() => createSyntheticSync({ retentionMs: 0 }), /RETENTION_CONFIG/);
  const empty = enabledSync();
  assert.equal((await empty.poll(() => source(1, []))).activeCount, 0);
  assert.equal(empty.status().errorCode, null);
});

test('overlapping polls reject the second reader without replacing the first result', async () => {
  const sync = enabledSync();
  let release;
  const pending = sync.poll(() => new Promise((resolve) => { release = resolve; }));
  let calls = 0;
  const second = await sync.poll(() => { calls++; return source(2); });
  assert.equal(second.errorCode, 'POLL_BUSY');
  assert.equal(calls, 0);
  await Promise.resolve();
  release(source());
  assert.equal((await pending).revision, 1);
});

test('hung reads time out and late responses cannot replace the next successful snapshot', async () => {
  let time = 100;
  const sync = enabledSync({ now: () => time, readTimeoutMs: 10 });
  await sync.poll(() => source());
  let release;
  let signal;
  time = 200;
  const failed = await sync.poll((readSignal) => {
    signal = readSignal;
    return new Promise((resolve) => { release = resolve; });
  });
  assert.equal(failed.errorCode, 'SOURCE_TIMEOUT');
  assert.equal(failed.lastSuccess, 100);
  assert.equal(failed.busy, false);
  assert.equal(signal.aborted, true);
  time = 300;
  await sync.poll(() => source(3, fixture.rows.slice(1)));
  release(source(2));
  await Promise.resolve();
  assert.equal(sync.status().revision, 3);
  assert.equal(sync.status().activeCount, 2);
  assert.equal(sync.status().lastSuccess, 300);
  assert.throws(() => createSyntheticSync({ readTimeoutMs: 0 }), /TIMEOUT_CONFIG/);
});

test('CLI accepts only bundled fixture and prints counts/status, never rows', () => {
  const script = fileURLToPath(new URL('./synthetic-sync.mjs', import.meta.url));
  const result = spawnSync(process.execPath, [script, '--enable-synthetic', '--once'], { encoding: 'utf8' });
  assert.equal(result.status, 0);
  assert.equal(JSON.parse(result.stdout).activeCount, 3);
  assert.doesNotMatch(result.stdout, /SYN-CLASS|SYN-ROOM|SYN-COURSE/);
  for (const args of [[], ['--once'], ['--once', 'SYNTHETIC_CANARY'], ['--input', 'SYNTHETIC_CANARY']]) {
    const rejected = spawnSync(process.execPath, [script, ...args], { encoding: 'utf8' });
    assert.equal(rejected.status, 1);
    assert.equal(rejected.stderr.trim(), 'CLI_ARGUMENTS');
    assert.equal(rejected.stdout, '');
  }
});

test('default off prevents reads and kill switch cancels an in-flight publication', async () => {
  const sync = createSyntheticSync();
  let calls = 0;
  assert.equal((await sync.poll(() => { calls++; return source(); })).errorCode, 'SYNC_DISABLED');
  assert.equal(calls, 0);
  assert.equal(sync.status().freshness, 'paused');
  sync.setEnabled(true);
  await sync.poll(() => source());
  let release;
  const pending = sync.poll(() => new Promise((resolve) => { release = resolve; }));
  await Promise.resolve();
  sync.setEnabled(false);
  sync.setEnabled(true);
  assert.equal((await pending).errorCode, 'SYNC_DISABLED');
  release(source(2, []));
  await Promise.resolve();
  assert.equal(sync.status().revision, 1);
  assert.equal(sync.status().activeCount, 3);
  assert.equal(sync.quarantine().at(-1).code, 'SYNC_DISABLED');
  assert.equal(sync.status().busy, false);
});

test('rollback uses retained pointer, stops sync, and preserves source high-water', async () => {
  let time = 0;
  const sync = enabledSync({ now: () => time, retentionMs: 1000 });
  await sync.poll(() => source());
  const original = sync.status().publishedId;
  const changed = source(2);
  changed.rows[0].time = '11:00';
  time = 10;
  await sync.poll(() => changed);
  const newer = sync.status().publishedId;
  time = 20;
  sync.rollback(original);
  assert.equal(sync.snapshot()[0].time, '10:00');
  assert.equal(sync.status().revision, 1);
  assert.equal(sync.status().highWaterRevision, 2);
  assert.equal(sync.status().lastSuccess, 10);
  assert.equal(sync.status().enabled, false);
  sync.setEnabled(true);
  assert.equal((await sync.poll(() => source())).errorCode, 'SOURCE_ROLLBACK');
  assert.equal((await sync.poll(() => source(2))).errorCode, 'SOURCE_VERSION_COLLISION');
  assert.equal(sync.snapshot()[0].time, '10:00');
  sync.rollback(newer);
  assert.equal(sync.snapshot()[0].time, '11:00');
  time = 1000;
  assert.throws(() => sync.rollback(original), /SNAPSHOT_UNAVAILABLE/);
  assert.equal(sync.history().length, 1);
  time = 1010;
  assert.equal(sync.history().length, 0);
  assert.throws(() => sync.rollback(newer), /SNAPSHOT_UNAVAILABLE/);
});

test('large deletion holds a specific snapshot; acceptance does not reread the source', async () => {
  let time = 0;
  const sync = enabledSync({ now: () => time });
  await sync.poll(() => source());
  time = 10;
  const held = await sync.poll(() => source(2, fixture.rows.slice(0, 1)));
  assert.equal(held.errorCode, 'LARGE_DELETION_REQUIRES_CONFIRMATION');
  assert.equal(held.activeCount, 3);
  assert.equal(held.lastSuccess, 0);
  const id = sync.quarantine().at(-1).id;
  assert.equal(sync.quarantine().at(-1).removedCount, 2);
  assert.equal(sync.inspectQuarantine(id).length, 1);
  sync.setEnabled(false);
  assert.throws(() => sync.acceptHeld(id), /SYNC_DISABLED/);
  sync.setEnabled(true);
  sync.acceptHeld(id);
  assert.equal(sync.status().activeCount, 1);
  assert.equal(sync.status().retainedCount, 2);
  assert.equal(sync.quarantine().at(-1).accepted, true);
  assert.throws(() => sync.acceptHeld(id), /HOLD_UNAVAILABLE/);
});

test('a superseded held run cannot lower the source high-water', async () => {
  const sync = enabledSync();
  await sync.poll(() => source());
  await sync.poll(() => source(2, []));
  const id = sync.quarantine().at(-1).id;
  await sync.poll(() => source(3));
  assert.throws(() => sync.acceptHeld(id), /SOURCE_ROLLBACK/);
  assert.equal(sync.status().revision, 3);
  assert.equal(sync.runs().at(-1).code, 'SOURCE_ROLLBACK');
});

test('quarantine diagnostics contain positions and counts but never arbitrary source values', async () => {
  let time = 100;
  const sync = enabledSync({ now: () => time });
  const canary = 'SYNTHETIC_CANARY_NEVER_DIAGNOSTICS';
  const bad = source();
  bad.rows[1].time = canary;
  await sync.poll(() => { time = 200; return bad; });
  const record = sync.runs()[0];
  assert.deepEqual(record, {
    id: 1, kind: 'poll', startedAt: 100, endedAt: 200, source: 'synthetic-local-only',
    mappingVersion: 1, inputCount: 3, validCount: 1, publishedCount: 0, removedCount: 0,
    baselineCount: 0, baselineMissingCount: 0, fromSnapshotId: null, toSnapshotId: null, quarantineId: 1,
    code: 'ROW_SCHEDULE', row: 2, column: 5,
  });
  assert.equal(sync.inspectQuarantine(1).length, 1);
  for (const view of [sync.runs(), sync.quarantine(), sync.status(), sync.inspectQuarantine(1)]) {
    assert.doesNotMatch(JSON.stringify(view), new RegExp(canary));
  }
  record.code = canary;
  assert.equal(sync.runs()[0].code, 'ROW_SCHEDULE');
  await sync.poll(() => { throw Object.assign(new Error(canary), { code: canary }); });
  assert.equal(sync.quarantine().at(-1).code, 'SOURCE_READ_FAILED');
  assert.doesNotMatch(JSON.stringify(sync.runs()), new RegExp(canary));
});

test('quota and transient errors back off to five minutes; success resets to one minute', async () => {
  const sync = enabledSync();
  await sync.poll(() => source());
  for (const code of ['QUOTA', 'TRANSIENT']) {
    const result = await sync.poll(() => { throw Object.assign(new Error('SYNTHETIC_CANARY'), { code }); });
    assert.equal(result.retryDelayMs, BACKOFF_MS);
    assert.equal(result.freshness, 'stale');
    assert.equal(result.activeCount, 3);
  }
  assert.equal((await sync.poll(() => source())).retryDelayMs, POLL_MS);
  const revoked = await sync.poll(() => { throw Object.assign(new Error('SYNTHETIC_CANARY'), { code: 'ACCESS_REVOKED' }); });
  assert.equal(revoked.errorCode, 'SOURCE_ACCESS_REVOKED');
  assert.equal(revoked.activeCount, 3);
  assert.equal(revoked.retryDelayMs, POLL_MS);
});

test('hostile error accessors and proxies cannot escape mapped diagnostics', async () => {
  const sync = enabledSync();
  const canary = 'SYNTHETIC_CANARY_HOSTILE';
  const getter = Object.defineProperty({}, 'code', { get() { throw new Error(canary); } });
  const proxy = new Proxy({}, { getPrototypeOf() { throw new Error(canary); } });
  for (const failure of [getter, proxy]) {
    const result = await sync.poll(() => { throw failure; });
    assert.equal(result.errorCode, 'SOURCE_READ_FAILED');
    assert.equal(result.busy, false);
    assert.doesNotMatch(JSON.stringify(sync.runs()), new RegExp(canary));
  }
  let exposed;
  try { sync.rollback(-1); } catch (error) { exposed = error; }
  exposed.message = canary;
  exposed.row = canary;
  exposed.column = canary;
  assert.equal((await sync.poll(() => { throw exposed; })).errorCode, 'SNAPSHOT_UNAVAILABLE');
  assert.doesNotMatch(JSON.stringify(sync.runs()), new RegExp(canary));
});

test('a fresh unchanged read recreates an expired rollback target without changing content time', async () => {
  let time = 0;
  const sync = enabledSync({ now: () => time, retentionMs: 1000 });
  await sync.poll(() => source());
  const oldId = sync.status().publishedId;
  time = 1000;
  await sync.poll(() => source());
  const newId = sync.status().publishedId;
  assert.notEqual(oldId, newId);
  assert.equal(sync.status().lastContentChange, 0);
  assert.equal(sync.status().lastSuccess, 1000);
  assert.equal(sync.history().length, 1);
  assert.throws(() => sync.rollback(oldId), /SNAPSHOT_UNAVAILABLE/);
  assert.equal(sync.rollback(newId).enabled, false);
});

test('rollback cancels an active read and late completion cannot overwrite its pointer', async () => {
  const sync = enabledSync();
  await sync.poll(() => source());
  const target = sync.status().publishedId;
  const changed = source(2);
  changed.rows[0].time = '11:00';
  await sync.poll(() => changed);
  let release;
  const pending = sync.poll(() => new Promise((resolve) => { release = resolve; }));
  await Promise.resolve();
  sync.rollback(target);
  await pending;
  release(source(3));
  await Promise.resolve();
  assert.equal(sync.status().publishedId, target);
  assert.equal(sync.status().highWaterRevision, 2);
  assert.equal(sync.status().enabled, false);
  assert.equal(sync.snapshot()[0].time, '10:00');
  assert.equal(sync.runs().find((run) => run.kind === 'rollback').code, null);
  assert.equal(sync.quarantine().at(-1).code, 'SYNC_DISABLED');
});

test('source accessors are never invoked or allowed into published rows', async () => {
  const sync = enabledSync();
  let reads = 0;
  const changing = source();
  Object.defineProperty(changing.rows[0], 'time', { enumerable: true, get() {
    reads++;
    return reads < 3 ? '10:00' : 'SYNTHETIC_CANARY_GETTER';
  } });
  assert.equal((await sync.poll(() => changing)).errorCode, 'SOURCE_NOT_DATA');
  assert.equal(reads, 0);
  assert.equal(sync.snapshot().length, 0);
});

test('rollback reconciles removed rows and records both pointer endpoints', async () => {
  const sync = enabledSync();
  await sync.poll(() => source());
  const first = sync.status().publishedId;
  await sync.poll(() => source(2, fixture.rows.slice(1)));
  const second = sync.status().publishedId;
  assert.equal(sync.retained().length, 1);
  sync.rollback(first);
  assert.equal(sync.retained().length, 0);
  assert.equal(sync.status().restoredCount, 1);
  assert.equal(sync.runs().at(-1).fromSnapshotId, second);
  assert.equal(sync.runs().at(-1).toSnapshotId, first);
  sync.rollback(second);
  assert.equal(sync.retained().length, 1);
  assert.equal(sync.runs().at(-1).removedCount, 1);
});

test('identical held snapshots share quarantine but keep separate run records', async () => {
  const sync = enabledSync();
  await sync.poll(() => source());
  await sync.poll(() => source(2, []));
  const heldId = sync.quarantine()[0].id;
  await sync.poll(() => source(2, []));
  assert.equal(sync.quarantine().length, 1);
  assert.equal(sync.runs().length, 3);
  assert.equal(sync.runs().at(-1).quarantineId, heldId);
  assert.equal(sync.quarantine()[0].occurrences, 2);
  sync.acceptHeld(heldId);
  assert.equal(sync.status().activeCount, 0);
});

test('gradual deletion is compared against the recent baseline, not only the last poll', async () => {
  const sync = enabledSync();
  const rows = Array.from({ length: 8 }, (_, index) => ({
    ...fixture.rows[0], classCode: `SYN-CLASS-${String(index + 1).padStart(3, '0')}`,
  }));
  await sync.poll(() => source(1, rows));
  assert.equal((await sync.poll(() => source(2, rows.slice(1)))).errorCode, null);
  assert.equal((await sync.poll(() => source(3, rows.slice(2)))).errorCode, null);
  assert.equal((await sync.poll(() => source(4, rows.slice(3)))).errorCode, null);
  assert.equal((await sync.poll(() => source(5, rows.slice(4)))).errorCode, 'LARGE_DELETION_REQUIRES_CONFIRMATION');
  assert.equal(sync.status().activeCount, 5);
  const held = sync.quarantine().at(-1);
  assert.equal(held.baselineCount, 8);
  assert.equal(held.baselineMissingCount, 4);
  sync.acceptHeld(held.id);
  assert.equal((await sync.poll(() => source(6, rows.slice(5)))).errorCode, null);
});

test('baseline window expires old missing keys but per-poll deletion guard remains', async () => {
  let time = 0;
  const sync = enabledSync({ now: () => time });
  const rows = Array.from({ length: 8 }, (_, index) => ({
    ...fixture.rows[0], classCode: `SYN-CLASS-${String(index + 1).padStart(3, '0')}`,
  }));
  await sync.poll(() => source(1, rows));
  time = 1;
  await sync.poll(() => source(2, rows.slice(3)));
  time = DELETION_WINDOW_MS;
  const next = await sync.poll(() => source(3, rows.slice(4)));
  assert.equal(next.errorCode, null);
  assert.equal(sync.runs().at(-1).baselineCount, 5);
  assert.equal((await sync.poll(() => source(4, rows.slice(6)))).errorCode, 'LARGE_DELETION_REQUIRES_CONFIRMATION');
});

test('source proxies and unusual object shapes are refused without invoking row traps', async () => {
  const sync = enabledSync();
  let traps = 0;
  const proxied = source();
  proxied.rows[0] = new Proxy(proxied.rows[0], { ownKeys() { traps++; return []; } });
  assert.equal((await sync.poll(() => proxied)).errorCode, 'SOURCE_NOT_DATA');
  assert.equal(traps, 0);
  const sparse = source();
  delete sparse.rows[1];
  assert.equal((await sync.poll(() => sparse)).errorCode, 'SOURCE_NOT_DATA');
  const changed = source();
  const before = structuredClone(changed);
  await sync.poll(() => changed);
  changed.rows[0].time = 'SYNTHETIC_CANARY_AFTER';
  assert.deepEqual(sync.snapshot(), before.rows);
});

test('reader validation diagnostics keep safe one-based coordinates without leaking source text', async () => {
  const sync = enabledSync();
  for (const code of ['SOURCE_HEADERS', 'SOURCE_ROWS', 'SOURCE_CHANGED', 'SOURCE_SIZE', 'SOURCE_JSON', 'SOURCE_RANGE', 'SOURCE_REVISION']) {
    const status = await sync.poll(() => { throw Object.assign(new Error('PRIVATE_CANARY'), { code, row: 2, column: 5 }); });
    assert.equal(status.errorCode, code);
    assert.equal(status.errorRow, 2);
    assert.equal(status.errorColumn, 5);
    assert.equal(status.retryDelayMs, POLL_MS);
    assert.equal(sync.runs().at(-1).row, 2);
  }
  await sync.poll(() => { throw Object.assign(new Error('PRIVATE_CANARY'), { code: 'SOURCE_ROWS', row: 0, column: 9999 }); });
  assert.equal(sync.status().errorRow, null);
  assert.equal(sync.status().errorColumn, null);
  assert.doesNotMatch(JSON.stringify([sync.status(), sync.runs(), sync.quarantine()]), /PRIVATE_CANARY/);
});

test('diagnostic run and quarantine records have explicit bounds and visible eviction counts', async () => {
  const sync = enabledSync({ maxRuns: 3, maxQuarantine: 2 });
  for (let index = 0; index < 5; index++) await sync.poll(() => { throw { code: 'SOURCE_JSON' }; });
  assert.equal(sync.runs().length, 3);
  assert.equal(sync.quarantine().length, 2);
  assert.equal(sync.status().droppedRuns, 2);
  assert.equal(sync.status().droppedQuarantine, 3);
  assert.deepEqual(sync.runs().map((run) => run.id), [3, 4, 5]);
  assert.deepEqual(sync.quarantine().map((run) => run.id), [4, 5]);
  assert.throws(() => createSyntheticSync({ maxQuarantine: 0 }), /RECORD_LIMIT_CONFIG/);
});

test('the quarantine cap never evicts a held candidate that awaits admin review', async () => {
  const sync = enabledSync({ maxQuarantine: 2 });
  await sync.poll(() => source());
  await sync.poll(() => source(2, fixture.rows.slice(0, 1)));
  const heldId = sync.quarantine().at(-1).id;
  for (let index = 0; index < 4; index++) await sync.poll(() => { throw { code: 'SOURCE_JSON' }; });
  assert.deepEqual(sync.quarantine().map((run) => run.id), [heldId, 6]);
  assert.equal(sync.status().droppedQuarantine, 3);
  sync.acceptHeld(heldId);
  assert.equal(sync.status().activeCount, 1);
  // The accepted hold and older diagnostics go first; a new diagnostic is dropped before any hold.
  await sync.poll(() => source(3, []));
  await sync.poll(() => source(4, []));
  await sync.poll(() => { throw { code: 'SOURCE_JSON' }; });
  assert.deepEqual(sync.quarantine().map((run) => [run.id, run.code, run.accepted]),
    [[8, 'EMPTY_REQUIRES_CONFIRMATION', false], [9, 'EMPTY_REQUIRES_CONFIRMATION', false]]);
  assert.equal(sync.status().droppedQuarantine, 6);
  // Holds alone may exceed the cap: they are kept, and quarantineCount shows it.
  await sync.poll(() => source(5, []));
  assert.equal(sync.status().quarantineCount, 3);
});


test('auth rejection survives as a nontransient actionable code', async () => {
  const sync = enabledSync();
  const status = await sync.poll(() => { throw { code: 'AUTH_REJECTED', message: 'PRIVATE_CANARY' }; });
  assert.equal(status.errorCode, 'AUTH_REJECTED');
  assert.equal(status.retryDelayMs, POLL_MS);
  assert.doesNotMatch(JSON.stringify(status), /PRIVATE_CANARY/);
});
