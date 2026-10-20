import { createSyntheticSync, POLL_MS, BACKOFF_MS } from './synthetic-sync.mjs';

/** Offline registry and scheduler model. A real scheduler/lease/storage adapter is deliberately absent. */
export function createPullWorker({ sources, readSource, now = Date.now, readTimeoutMs = 10_000 } = {}) {
  if (!Array.isArray(sources) || sources.length < 1 || sources.length > 5 || typeof readSource !== 'function') {
    throw new Error('WORKER_CONFIG');
  }
  const registry = new Map();
  for (const source of sources) {
    if (!source || Object.keys(source).sort().join(',') !== 'orgId,sourceId'
      || typeof source.sourceId !== 'string' || !/^synthetic-[a-z0-9-]{1,40}$/.test(source.sourceId)
      || typeof source.orgId !== 'string' || !/^SYN-ORG-[A-Z0-9-]{1,32}$/.test(source.orgId)
      || registry.has(source.sourceId)) throw new Error('WORKER_CONFIG');
    const config = Object.freeze({ sourceId: source.sourceId, orgId: source.orgId });
    registry.set(config.sourceId, {
      config, enabled: false, busy: false, dueAt: 0,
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
  async function run(entry) {
    if (!enabled || !entry.enabled || !entry.sync.status().enabled) return sourceStatus(entry, 'SYNC_DISABLED');
    if (entry.busy) return sourceStatus(entry, 'POLL_BUSY');
    if (now() < entry.dueAt) return sourceStatus(entry, 'RATE_LIMITED');
    entry.busy = true;
    // Reserve before awaiting so timer/manual calls cannot start a second read.
    entry.dueAt = now() + POLL_MS;
    try {
      const status = await entry.sync.poll((signal) => readSource(entry.config.sourceId, { signal }));
      entry.dueAt = now() + (status.errorCode ? BACKOFF_MS : POLL_MS);
      return sourceStatus(entry, status.errorCode ?? 'SYNCED');
    } catch {
      entry.dueAt = now() + BACKOFF_MS;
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
      if (entry.enabled === value) return;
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
      return entry ? run(entry) : { code: 'SOURCE_UNKNOWN' };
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
