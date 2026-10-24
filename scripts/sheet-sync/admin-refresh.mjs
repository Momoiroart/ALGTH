import { createHmac, timingSafeEqual } from 'node:crypto';

const reply = (status, code, result) => result ? { status, code, result } : { status, code };

/**
 * Synthetic server-side boundary, no HTTP listener. authenticate must be a trusted session adapter.
 * Browser claims never establish role/org; the HMAC secret belongs only to the server relay.
 */
export function createAdminRefresh({ worker, authenticate, secret, now = Date.now, maxAgeMs = 300_000, maxNonces = 128 } = {}) {
  if (!worker || typeof worker.refresh !== 'function' || typeof worker.getSource !== 'function'
    || typeof authenticate !== 'function' || typeof secret !== 'string' || Buffer.byteLength(secret) < 32
    || !Number.isSafeInteger(maxAgeMs) || maxAgeMs < 1 || maxAgeMs > 300_000
    || !Number.isSafeInteger(maxNonces) || maxNonces < 1 || maxNonces > 128) throw new Error('REFRESH_CONFIG');
  const nonces = new Map();
  return {
    async handle(request) {
      try {
        const receivedAt = now();
        if (!Number.isSafeInteger(receivedAt) || receivedAt < 0) return reply(503, 'CLOCK_INVALID');
        // Copy the exact signed bytes once; never parse role/org/id from the request body.
        const body = request?.body;
        if (typeof body !== 'string' || Buffer.byteLength(body) > 1024) return reply(400, 'REQUEST_INVALID');
        const headers = new Map();
        for (const [name, value] of Object.entries(request.headers ?? {})) {
          const normalized = name.toLowerCase();
          if (!['x-sync-timestamp', 'x-sync-nonce', 'x-sync-signature'].includes(normalized)) continue;
          if (headers.has(normalized) || typeof value !== 'string') return reply(400, 'REQUEST_INVALID');
          headers.set(normalized, value);
        }
        const timestamp = headers.get('x-sync-timestamp');
        const nonce = headers.get('x-sync-nonce');
        const signature = headers.get('x-sync-signature');
        if (!timestamp || !/^[0-9]{1,16}$/.test(timestamp) || !Number.isSafeInteger(Number(timestamp))
          || Math.abs(receivedAt - Number(timestamp)) > maxAgeMs) return reply(401, 'TIMESTAMP_INVALID');
        if (!nonce || !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(nonce)
          || !signature || !/^[0-9a-f]{64}$/.test(signature)) return reply(401, 'SIGNATURE_INVALID');
        const expected = createHmac('sha256', secret).update(`${timestamp}\n${nonce}\n${body}`, 'utf8').digest();
        if (!timingSafeEqual(expected, Buffer.from(signature, 'hex'))) return reply(401, 'SIGNATURE_INVALID');
        let command;
        try { command = JSON.parse(body); } catch { return reply(400, 'REQUEST_INVALID'); }
        if (!command || Object.keys(command).sort().join(',') !== 'action,sourceId'
          || command.action !== 'refresh' || typeof command.sourceId !== 'string') return reply(400, 'REQUEST_INVALID');
        const actor = await authenticate(request);
        if (!actor || actor.active !== true || actor.role !== 'admin'
          || typeof actor.orgId !== 'string' || typeof actor.id !== 'string' || !actor.id) return reply(403, 'FORBIDDEN');
        const source = worker.getSource(command.sourceId);
        if (!source || actor.orgId !== source.orgId) return reply(403, 'FORBIDDEN');
        // Recheck after async authentication; an old request cannot gain time while waiting.
        const authenticatedAt = now();
        if (!Number.isSafeInteger(authenticatedAt) || authenticatedAt < 0) return reply(503, 'CLOCK_INVALID');
        if (Math.abs(authenticatedAt - Number(timestamp)) > maxAgeMs) return reply(401, 'TIMESTAMP_INVALID');
        for (const [org, pool] of nonces) {
          for (const [key, expiry] of pool) if (expiry <= authenticatedAt) pool.delete(key);
          if (!pool.size) nonces.delete(org);
        }
        const pool = nonces.get(actor.orgId) ?? new Map();
        if (pool.has(nonce)) return reply(409, 'REPLAY_REJECTED');
        if (pool.size >= maxNonces) return reply(429, 'REPLAY_CAPACITY');
        // This synchronous reservation precedes the first worker await.
        pool.set(nonce, Number(timestamp) + maxAgeMs + 1);
        nonces.set(actor.orgId, pool);
        const result = await worker.refresh(command.sourceId);
        const status = result.code === 'SYNCED' ? 200
          : result.code === 'RATE_LIMITED' || result.code === 'POLL_BUSY' ? 429
          : result.code === 'EMPTY_REQUIRES_CONFIRMATION' || result.code === 'LARGE_DELETION_REQUIRES_CONFIRMATION' ? 202
          : 503;
        return reply(status, result.code, result);
      } catch {
        return reply(503, 'REFRESH_FAILED');
      }
    },
  };
}
