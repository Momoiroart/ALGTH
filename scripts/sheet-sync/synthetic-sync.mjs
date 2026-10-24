import { readFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { setTimeout as delay } from 'node:timers/promises';
import { types } from 'node:util';

export const POLL_MS = 60_000;
export const BACKOFF_MS = 5 * POLL_MS;
export const RETENTION_MS = 30 * 24 * 60 * 60 * 1000;
export const DELETION_WINDOW_MS = 24 * 60 * 60 * 1000;
const fields = ['classCode', 'courseCode', 'roomCode', 'day', 'time'];
const envelopeFields = ['schemaVersion', 'sourceId', 'revision', 'complete', 'rows'];
const errorDetails = new WeakMap();
class SyncError extends Error {
  constructor(code, row = null, column = null) {
    super(code);
    this.row = row;
    this.column = column;
    errorDetails.set(this, { code, row, column });
  }
}
const reject = (code, row, column) => { throw new SyncError(code, row, column); };
const exactKeys = (value, allowed) => value !== null && typeof value === 'object'
  && !Array.isArray(value) && Object.keys(value).length === allowed.length
  && allowed.every((key) => Object.hasOwn(value, key));
const validationCodes = new Set(['SOURCE_HEADERS', 'SOURCE_ROWS', 'SOURCE_CHANGED', 'SOURCE_SIZE', 'SOURCE_JSON', 'SOURCE_RANGE', 'SOURCE_REVISION', 'SOURCE_PAIRING']);
const transient = new Set(['SOURCE_READ_FAILED', 'SOURCE_TIMEOUT', 'SOURCE_QUOTA', 'SOURCE_TRANSIENT']);
function mappedError(error) {
  try {
    const detail = errorDetails.get(error);
    if (detail) return new SyncError(detail.code, detail.row, detail.column);
    const codes = { QUOTA: 'SOURCE_QUOTA', TRANSIENT: 'SOURCE_TRANSIENT', ACCESS_REVOKED: 'SOURCE_ACCESS_REVOKED', AUTH_REJECTED: 'AUTH_REJECTED' };
    const code = error?.code;
    if (validationCodes.has(code)) {
      const coordinate = (key, max) => {
        const value = Object.getOwnPropertyDescriptor(error, key)?.value;
        return Number.isSafeInteger(value) && value >= 1 && value <= max ? value : null;
      };
      return new SyncError(code, coordinate('row', 1001), coordinate('column', 5));
    }
    return new SyncError(typeof code === 'string' && Object.hasOwn(codes, code) ? codes[code] : 'SOURCE_READ_FAILED');
  } catch {
    return new SyncError('SOURCE_READ_FAILED');
  }
}
// Copy descriptors rather than evaluating getters; validation only touches this owned data.
function copySource(value, depth = 0) {
  if (value === null || ['string', 'boolean', 'number'].includes(typeof value)) return value;
  if (typeof value !== 'object' || types.isProxy(value) || depth > 3) reject('SOURCE_NOT_DATA');
  const array = Array.isArray(value);
  const prototype = Object.getPrototypeOf(value);
  if (prototype !== null && prototype !== (array ? Array.prototype : Object.prototype)) reject('SOURCE_NOT_DATA');
  const descriptors = Object.getOwnPropertyDescriptors(value);
  const keys = Reflect.ownKeys(descriptors);
  if (keys.length > 1001) reject('SOURCE_NOT_DATA');
  const copy = array ? [] : Object.create(null);
  for (const key of keys) {
    if (array && key === 'length') continue;
    const descriptor = descriptors[key];
    if (typeof key !== 'string' || !Object.hasOwn(descriptor, 'value') || !descriptor.enumerable) reject('SOURCE_NOT_DATA');
    if (array && !/^(0|[1-9][0-9]*)$/.test(key)) reject('SOURCE_NOT_DATA');
    Object.defineProperty(copy, key, { value: copySource(descriptor.value, depth + 1), enumerable: true, writable: true, configurable: true });
  }
  if (array && (copy.length !== descriptors.length.value || keys.length - 1 !== copy.length)) reject('SOURCE_NOT_DATA');
  return copy;
}
function validate(source, progress) {
  if (!exactKeys(source, envelopeFields)) reject('SOURCE_SHAPE');
  if (source.schemaVersion !== 1 || source.sourceId !== 'synthetic-local-only'
      || !Number.isSafeInteger(source.revision) || source.revision < 1) reject('SOURCE_VERSION');
  if (source.complete !== true || !Array.isArray(source.rows) || source.rows.length > 1000) reject('SOURCE_INCOMPLETE');
  progress.inputCount = source.rows.length;
  const rows = new Map();
  for (const [index, row] of source.rows.entries()) {
    const position = index + 1;
    if (!exactKeys(row, fields)) reject('ROW_FIELDS', position,
      row && typeof row === 'object' ? Object.keys(row).findIndex((key) => !fields.includes(key)) + 1 || null : null);
    for (const [field, prefix] of [['classCode', 'CLASS'], ['courseCode', 'COURSE'], ['roomCode', 'ROOM']]) {
      if (typeof row[field] !== 'string' || !new RegExp(`^SYN-${prefix}-[0-9]{3}$`).test(row[field])) reject('ROW_CODE', position, fields.indexOf(field) + 1);
    }
    if (!['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].includes(row.day)) reject('ROW_SCHEDULE', position, 4);
    if (typeof row.time !== 'string' || !/^([01][0-9]|2[0-3]):[0-5][0-9]$/.test(row.time)) reject('ROW_SCHEDULE', position, 5);
    if (rows.has(row.classCode)) reject('ROW_DUPLICATE', position, 1);
    const clean = Object.fromEntries(fields.map((field) => [field, row[field]]));
    rows.set(row.classCode, clean);
    progress.safeRows.push(clean);
  }
  return new Map([...rows].sort(([a], [b]) => a.localeCompare(b)));
}

/** Offline memory-only demonstration: no authentication, network, database or durable backup. */
export function createSyntheticSync({ retentionMs = RETENTION_MS, readTimeoutMs = 10_000, now = Date.now, maxRuns = 1000, maxQuarantine = 100 } = {}) {
  if (!Number.isSafeInteger(retentionMs) || retentionMs <= 0) reject('RETENTION_CONFIG');
  if (!Number.isSafeInteger(readTimeoutMs) || readTimeoutMs <= 0 || readTimeoutMs > 2_147_483_647) reject('TIMEOUT_CONFIG');
  if (![maxRuns, maxQuarantine].every((n) => Number.isSafeInteger(n) && n > 0 && n <= 10000)) reject('RECORD_LIMIT_CONFIG');
  let droppedRuns = 0;
  let droppedQuarantine = 0;
  let active = new Map();
  let removed = new Map();
  const history = new Map();
  const quarantined = new Map();
  const runs = [];
  const deletionBaseline = new Map();
  let enabled = false;
  let generation = 0;
  let abortRead;
  let revision = null;
  let highWaterRevision = null;
  let highWaterContent = null;
  let publishedId = null;
  let busy = false;
  let lastAttempt = null;
  let lastSuccess = null;
  let lastContentChange = null;
  let contentChanged = false;
  let errorCode = null;
  let errorRow = null;
  let errorColumn = null;
  let restoredCount = 0;
  let sequence = 0;
  let retryDelayMs = POLL_MS;
  function expire(at) {
    for (const [key, entry] of removed) if (entry.expiresAt <= at) removed.delete(key);
    for (const [key, entry] of history) if (entry.expiresAt <= at) history.delete(key);
    // Diagnostic records have explicit count limits; eviction is reported in status.
  }
  function status() {
    const current = now();
    expire(current);
    return {
      mode: 'synthetic-only', enabled, revision, highWaterRevision, publishedId,
      lastAttempt, lastSuccess, lastContentChange, contentChanged, errorCode, errorRow, errorColumn, busy,
      activeCount: active.size, retainedCount: removed.size, historyCount: history.size,
      quarantineCount: quarantined.size, droppedRuns, droppedQuarantine, restoredCount, retryDelayMs,
      freshness: !enabled ? 'paused' : lastSuccess === null ? 'never'
        : errorCode || current - lastSuccess >= 2 * POLL_MS ? 'stale' : 'fresh',
    };
  }
  function setEnabled(value) {
    if (typeof value !== 'boolean') reject('SWITCH_CONFIG');
    enabled = value;
    generation++;
    if (!value) abortRead?.();
    return status();
  }
  function beginRun(kind) {
    return { id: ++sequence, kind, startedAt: now(), endedAt: null, source: 'synthetic-local-only',
      mappingVersion: 1, inputCount: 0, validCount: 0, publishedCount: active.size,
      removedCount: 0, baselineCount: 0, baselineMissingCount: 0,
      fromSnapshotId: publishedId, toSnapshotId: publishedId, quarantineId: null,
      code: null, row: null, column: null };
  }
  function finish(run, code = null, row = null, column = null) {
    Object.assign(run, { endedAt: now(), publishedCount: active.size, code, row, column });
    runs.push(run);
    if (runs.length > maxRuns) { runs.shift(); droppedRuns++; }
  }
  function checkVersion(nextRevision, encoded) {
    if (highWaterRevision !== null && nextRevision < highWaterRevision) reject('SOURCE_ROLLBACK');
    if (nextRevision === highWaterRevision && encoded !== highWaterContent) reject('SOURCE_VERSION_COLLISION');
  }
  function reconcileRemoved(next, nextRevision, at) {
    const retained = new Map(removed);
    let restored = 0;
    for (const key of next.keys()) if (retained.delete(key)) restored++;
    for (const [key, row] of active) {
      if (!next.has(key) && !retained.has(key)) retained.set(key, {
        row, removedAt: at, expiresAt: at + retentionMs, restorationHandle: `${key}@${nextRevision}`,
      });
    }
    removed = retained;
    restoredCount = restored;
  }
  function updateBaseline(next, at, reset = false) {
    if (reset) deletionBaseline.clear();
    for (const [key, seenAt] of deletionBaseline) {
      if (seenAt <= at - DELETION_WINDOW_MS) deletionBaseline.delete(key);
    }
    for (const key of next.keys()) deletionBaseline.set(key, at);
  }
  function publish(next, nextRevision, encoded, run) {
    checkVersion(nextRevision, encoded);
    const at = now();
    expire(at);
    reconcileRemoved(next, nextRevision, at);
    contentChanged = JSON.stringify([...active.values()]) !== encoded;
    if (contentChanged || publishedId === null) lastContentChange = at;
    if (revision !== nextRevision || contentChanged || !history.has(publishedId)) {
      publishedId = run.id;
      history.set(publishedId, { id: publishedId, revision: nextRevision, createdAt: at,
        expiresAt: at + retentionMs, rows: structuredClone([...next.values()]) });
    }
    active = next;
    updateBaseline(next, at, run.kind === 'accept-held');
    revision = nextRevision;
    highWaterRevision = nextRevision;
    highWaterContent = encoded;
    run.toSnapshotId = publishedId;
    lastSuccess = at;
    errorCode = null;
    errorRow = null;
    errorColumn = null;
    retryDelayMs = POLL_MS;
  }
  async function poll(readSource) {
    if (!enabled) return { ...status(), errorCode: 'SYNC_DISABLED' };
    if (busy) return { ...status(), errorCode: 'POLL_BUSY' };
    busy = true;
    lastAttempt = now();
    const run = beginRun('poll');
    const progress = { inputCount: 0, safeRows: [] };
    const epoch = generation;
    const abort = new AbortController();
    let timeout;
    let candidate = null;
    try {
      const received = await Promise.race([
        Promise.resolve().then(() => {
          if (!enabled || epoch !== generation) reject('SYNC_DISABLED');
          return readSource(abort.signal);
        }),
        new Promise((_, stop) => {
          abortRead = () => { stop(new SyncError('SYNC_DISABLED')); abort.abort(); };
          timeout = setTimeout(() => { stop(new SyncError('SOURCE_TIMEOUT')); abort.abort(); }, readTimeoutMs);
        }),
      ]);
      if (!enabled || epoch !== generation) reject('SYNC_DISABLED');
      const source = copySource(received);
      const next = validate(source, progress);
      const encoded = JSON.stringify([...next.values()]);
      Object.assign(run, { inputCount: progress.inputCount, validCount: next.size });
      checkVersion(source.revision, encoded);
      const deletedCount = [...active.keys()].filter((key) => !next.has(key)).length;
      run.removedCount = deletedCount;
      candidate = { rows: next, revision: source.revision, encoded };
      if (active.size > 0 && next.size === 0) reject('EMPTY_REQUIRES_CONFIRMATION');
      // Synthetic policy: >=50% of keys observed in the last 24h, not just the last poll.
      const baseline = [...deletionBaseline].filter(([, at]) => at > now() - DELETION_WINDOW_MS).map(([key]) => key);
      run.baselineCount = baseline.length;
      run.baselineMissingCount = baseline.filter((key) => !next.has(key)).length;
      if ((active.size > 0 && deletedCount / active.size >= 0.5)
        || (baseline.length > 0 && run.baselineMissingCount / baseline.length >= 0.5)) reject('LARGE_DELETION_REQUIRES_CONFIRMATION');
      publish(next, source.revision, encoded, run);
      finish(run);
    } catch (error) {
      const mapped = mappedError(error);
      errorCode = mapped.message;
      errorRow = mapped.row;
      errorColumn = mapped.column;
      retryDelayMs = transient.has(errorCode) ? BACKOFF_MS : POLL_MS;
      Object.assign(run, { inputCount: progress.inputCount, validCount: progress.safeRows.length });
      const heldCandidate = ['EMPTY_REQUIRES_CONFIRMATION', 'LARGE_DELETION_REQUIRES_CONFIRMATION'].includes(errorCode) ? candidate : null;
      const repeated = heldCandidate && [...quarantined.values()].find((entry) => !entry.accepted
        && entry.run.code === errorCode && entry.run.fromSnapshotId === run.fromSnapshotId
        && entry.candidate?.revision === heldCandidate.revision && entry.candidate.encoded === heldCandidate.encoded);
      run.quarantineId = repeated ? repeated.run.id : run.id;
      finish(run, errorCode, mapped.row, mapped.column);
      // Only already validated synthetic rows survive; rejected fields/values are discarded.
      if (repeated) {
        repeated.occurrences++;
        repeated.lastRunId = run.id;
        repeated.lastSeenAt = run.endedAt;
      } else quarantined.set(run.id, { run: structuredClone(run), rows: structuredClone(progress.safeRows),
        candidate: heldCandidate, accepted: false, occurrences: 1, lastRunId: run.id, lastSeenAt: run.endedAt });
      // Rule 40i: a held candidate awaiting admin review is kept; only diagnostics are evicted.
      while (quarantined.size > maxQuarantine) {
        const oldest = [...quarantined].find(([, entry]) => !entry.candidate || entry.accepted)?.[0];
        if (oldest === undefined) break;
        quarantined.delete(oldest);
        droppedQuarantine++;
      }
    } finally {
      clearTimeout(timeout);
      abortRead = undefined;
      busy = false;
    }
    return status();
  }
  function acceptHeld(runId) {
    if (!enabled) reject('SYNC_DISABLED');
    if (busy) reject('POLL_BUSY');
    const held = quarantined.get(runId);
    if (!held?.candidate || held.accepted) reject('HOLD_UNAVAILABLE');
    const run = beginRun('accept-held');
    const { rows, revision: nextRevision, encoded } = held.candidate;
    Object.assign(run, { inputCount: rows.size, validCount: rows.size,
      removedCount: [...active.keys()].filter((key) => !rows.has(key)).length });
    // The acceptance names a specific held run, never an unreviewed replacement read.
    try { publish(rows, nextRevision, encoded, run); }
    catch (error) { const mapped = mappedError(error); finish(run, mapped.message); throw mapped; }
    held.accepted = true;
    finish(run);
    return status();
  }
  function rollback(snapshotId) {
    expire(now());
    const snapshot = history.get(snapshotId);
    if (!snapshot) reject('SNAPSHOT_UNAVAILABLE');
    setEnabled(false); // Prevent the next scheduled pull from immediately undoing recovery.
    const run = beginRun('rollback');
    const next = new Map(structuredClone(snapshot.rows).map((row) => [row.classCode, row]));
    run.removedCount = [...active.keys()].filter((key) => !next.has(key)).length;
    reconcileRemoved(next, snapshot.revision, now());
    active = next;
    updateBaseline(next, now());
    revision = snapshot.revision;
    publishedId = snapshot.id;
    run.toSnapshotId = publishedId;
    contentChanged = true;
    lastContentChange = now();
    errorCode = null;
    errorRow = null;
    errorColumn = null;
    // Source high-water and lastSuccess deliberately survive pointer rollback unchanged.
    finish(run);
    return status();
  }
  return {
    poll, status, setEnabled, acceptHeld, rollback,
    snapshot: () => structuredClone([...active.values()]),
    retained: () => { expire(now()); return structuredClone([...removed.values()]); },
    history: () => { expire(now()); return [...history.values()].map(({ rows, ...entry }) => ({ ...entry, rowCount: rows.length })); },
    runs: () => structuredClone(runs),
    quarantine: () => [...quarantined.values()].map(({ run, rows, accepted, occurrences, lastRunId, lastSeenAt }) => ({
      ...structuredClone(run), retainedRowCount: rows.length, accepted, occurrences, lastRunId, lastSeenAt,
    })),
    // Synthetic-only inspection API; this is NOT an admin authorization boundary.
    inspectQuarantine: (runId) => structuredClone(quarantined.get(runId)?.rows ?? []),
  };
}

export async function readBundledFixture(signal) {
  return JSON.parse(await readFile(new URL('./synthetic-sheet.json', import.meta.url), { encoding: 'utf8', signal }));
}
async function main() {
  const args = process.argv.slice(2);
  if (args.length !== 2 || args[0] !== '--enable-synthetic' || !['--once', '--watch'].includes(args[1])) reject('CLI_ARGUMENTS');
  const sync = createSyntheticSync();
  sync.setEnabled(true);
  const stop = new AbortController();
  const onStop = () => { sync.setEnabled(false); stop.abort(); };
  process.once('SIGINT', onStop);
  process.once('SIGTERM', onStop);
  try {
    do {
      const status = await sync.poll(readBundledFixture);
      process.stdout.write(`${JSON.stringify(status)}\n`);
      if (args[1] === '--once') { if (status.errorCode) process.exitCode = 1; break; }
      await delay(status.retryDelayMs, undefined, { signal: stop.signal }).catch((error) => {
        if (error.name !== 'AbortError') throw error;
      });
    } while (!stop.signal.aborted);
  } finally {
    process.removeListener('SIGINT', onStop);
    process.removeListener('SIGTERM', onStop);
  }
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const fail = (error) => {
    process.stderr.write(`${mappedError(error).message}\n`);
    process.exitCode = 1;
  };
  process.on('uncaughtException', fail);
  process.on('unhandledRejection', fail);
  main().catch(fail);
}
