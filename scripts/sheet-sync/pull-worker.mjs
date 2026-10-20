import { types } from 'node:util';
import { createSyntheticSync, POLL_MS, BACKOFF_MS } from './synthetic-sync.mjs';

/** Offline registry and scheduler model. A real scheduler/lease/storage adapter is deliberately absent. */
export function createPullWorker({ sources, readSource, now = Date.now, readTimeoutMs = 10_000, random = Math.random } = {}) {
  if (!Array.isArray(sources) || sources.length < 1 || sources.length > 5 || typeof readSource !== 'function' || typeof random !== 'function') {
    throw new Error('WORKER_CONFIG');
  }
  const registry = new Map();
  for (const source of sources) {
    if (!source || Object.keys(source).sort().join(',') !== 'fileId,orgId,sourceId'
      || typeof source.sourceId !== 'string' || !/^synthetic-[a-z0-9-]{1,40}$/.test(source.sourceId)
      || typeof source.orgId !== 'string' || !/^SYN-ORG-[A-Z0-9-]{1,32}$/.test(source.orgId)
      || typeof source.fileId !== 'string' || !/^SYNTHETIC_[A-Z0-9_]{1,100}$/.test(source.fileId)
      || [...registry.values()].some((entry) => entry.config.fileId === source.fileId)
      || registry.has(source.sourceId)) throw new Error('WORKER_CONFIG');
    const config = Object.freeze({ sourceId: source.sourceId, orgId: source.orgId, fileId: source.fileId });
    registry.set(config.sourceId, {
      config, enabled: false, busy: false, dueAt: 0, manualDueAt: 0, validationStopped: false,
      sync: createSyntheticSync({ now, readTimeoutMs }),
    });
  }
  let enabled = false;
  let ticking = false;
  function entryFor(sourceId) {
    const entry = registry.get(sourceId);
    if (!entry) throw new Error('SOURCE_UNKNOWN');
    return entry;
  }
  function sourceStatus(entry, code) {
    return { sourceId: entry.config.sourceId, code, nextDueAt: entry.dueAt, status: entry.sync.status() };
  }
  function scheduledDelay(base) {
    const sample = random();
    // Invalid injected entropy fails safe to the base delay, never a tight retry loop.
    return base + (Number.isFinite(sample) && sample >= 0 && sample < 1 ? Math.floor(base * 0.1 * sample) : 0);
  }
  async function run(entry, manual = false) {
    if (!enabled || !entry.enabled || !entry.sync.status().enabled) return sourceStatus(entry, 'SYNC_DISABLED');
    if (entry.busy) return sourceStatus(entry, 'POLL_BUSY');
    const retryAt = manual && entry.validationStopped ? entry.manualDueAt : entry.dueAt;
    if (now() < retryAt) return sourceStatus(entry, 'RATE_LIMITED');
    entry.busy = true;
    // Reserve before awaiting so timer/manual calls cannot start a second read.
    entry.manualDueAt = now() + POLL_MS;
    entry.dueAt = entry.manualDueAt;
    try {
      const status = await entry.sync.poll(async (signal) => {
        const result = await readSource(entry.config.sourceId, { signal });
        if (!result || typeof result !== 'object' || types.isProxy(result)) {
          throw Object.assign(new Error('SOURCE_PAIRING'), { code: 'SOURCE_PAIRING' });
        }
        const descriptors = Object.getOwnPropertyDescriptors(result);
        if (descriptors.requestedSourceId?.value !== entry.config.sourceId
          || descriptors.fileId?.value !== entry.config.fileId) {
          throw Object.assign(new Error('SOURCE_PAIRING'), { code: 'SOURCE_PAIRING' });
        }
        delete descriptors.requestedSourceId;
        delete descriptors.fileId;
        return Object.defineProperties({}, descriptors);
      });
      entry.validationStopped = Boolean(status.errorCode && status.retryDelayMs === POLL_MS);
      entry.dueAt = now() + scheduledDelay(status.errorCode ? BACKOFF_MS : POLL_MS);
      return sourceStatus(entry, status.errorCode ?? 'SYNCED');
    } catch {
      entry.validationStopped = false;
      entry.dueAt = now() + scheduledDelay(BACKOFF_MS);
      return sourceStatus(entry, 'WORKER_FAILED');
    } finally {
      entry.busy = false;
    }
  }
  return {
    setEnabled(value) {
      if (typeof value !== 'boolean') throw new Error('SWITCH_CONFIG');
      if (enabled === value) return;
      enabled = value;
      for (const entry of registry.values()) entry.sync.setEnabled(enabled && entry.enabled);
    },
    setSourceEnabled(sourceId, value) {
      if (typeof value !== 'boolean') throw new Error('SWITCH_CONFIG');
      const entry = entryFor(sourceId);
      if (entry.enabled === value && entry.sync.status().enabled === (enabled && value)) return;
      entry.enabled = value;
      entry.sync.setEnabled(enabled && value);
    },
    getSource: (sourceId) => {
      const entry = registry.get(sourceId);
      return entry ? { ...entry.config } : null;
    },
    // Internal recovery API, not an authorization boundary or public endpoint.
    getSync: (sourceId) => entryFor(sourceId).sync,
    async refresh(sourceId) {
      const entry = registry.get(sourceId);
      return entry ? run(entry, true) : { code: 'SOURCE_UNKNOWN' };
    },
    async tick() {
      if (ticking) return [{ code: 'TICK_BUSY' }];
      ticking = true;
      try {
        const results = [];
        // One worker reads at most five sources serially; no autonomous timers are installed.
        for (const entry of registry.values()) {
          if (enabled && entry.enabled && entry.sync.status().enabled && now() >= entry.dueAt) {
            results.push(await run(entry));
          }
        }
        return results;
      } finally {
        ticking = false;
      }
    },
  };
}
