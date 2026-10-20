import { KeyObject, sign } from 'node:crypto';

export const TOKEN_ENDPOINT = 'https://oauth2.googleapis.com/token';
export const SHEETS_READONLY_SCOPE = 'https://www.googleapis.com/auth/spreadsheets.readonly';
export const SYNTHETIC_ISSUER = 'synthetic-service@school.invalid';
const knownErrors = new WeakSet();
function failure(code) {
  const error = new Error(code);
  error.code = code;
  knownErrors.add(error);
  return error;
}
const encode = (value) => Buffer.from(JSON.stringify(value)).toString('base64url');

/** SYNTHETIC protocol model only. No fetch, environment, files or real credentials.
 * Production should use Google's official auth library, not this teaching model.
 * Spec: https://developers.google.com/identity/protocols/oauth2/service-account */
export function createGoogleAuth({ privateKey, transport, now = Date.now,
  timeoutMs = 10_000, expiryMarginMs = 60_000 } = {}) {
  if (!(privateKey instanceof KeyObject) || privateKey.type !== 'private'
    || privateKey.asymmetricKeyType !== 'rsa' || privateKey.asymmetricKeyDetails.modulusLength < 2048
    || typeof transport !== 'function' || typeof now !== 'function'
    || !Number.isSafeInteger(timeoutMs) || timeoutMs < 1 || timeoutMs > 60_000
    || !Number.isSafeInteger(expiryMarginMs) || expiryMarginMs < 0 || expiryMarginMs >= 3_600_000) {
    throw failure('AUTH_CONFIG');
  }
  let cached = null;
  let flight = null;
  let generation = 0;

  function startExchange() {
    const epoch = generation;
    const controller = new AbortController();
    const current = { waiters: 0, promise: null, cancel: null };
    let timer;
    let stopped = false;
    const stop = new Promise((_, reject) => {
      current.cancel = (code) => {
        if (stopped) return;
        stopped = true;
        controller.abort();
        reject(failure(code));
      };
      timer = setTimeout(() => current.cancel('AUTH_TIMEOUT'), timeoutMs);
    });
    const exchange = Promise.resolve().then(async () => {
      if (controller.signal.aborted) throw failure('AUTH_ABORTED');
      const startedAt = now();
      if (!Number.isSafeInteger(startedAt) || startedAt < 0) throw failure('AUTH_CLOCK');
      const iat = Math.floor(startedAt / 1000);
      const unsigned = `${encode({ alg: 'RS256', typ: 'JWT' })}.${encode({
        iss: SYNTHETIC_ISSUER, scope: SHEETS_READONLY_SCOPE,
        aud: TOKEN_ENDPOINT, iat, exp: iat + 3600,
      })}`;
      const assertion = `${unsigned}.${sign('RSA-SHA256', Buffer.from(unsigned), privateKey).toString('base64url')}`;
      const response = await transport(TOKEN_ENDPOINT, {
        method: 'POST', redirect: 'error',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({ grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion }).toString(),
        signal: controller.signal,
      });
      if (controller.signal.aborted || epoch !== generation) throw failure('AUTH_ABORTED');
      const status = response?.status;
      if (status === 400) throw failure('AUTH_REJECTED');
      if (status === 401 || status === 403) throw failure('AUTH_REVOKED');
      if (status === 429) throw failure('AUTH_QUOTA');
      if (Number.isInteger(status) && status >= 500 && status <= 599) throw failure('AUTH_TRANSIENT');
      if (status !== 200) throw failure('AUTH_RESPONSE');
      const body = response.body;
      if (typeof body !== 'string' || Buffer.byteLength(body) > 16_384) throw failure('AUTH_RESPONSE');
      let token;
      try { token = JSON.parse(body); } catch { throw failure('AUTH_RESPONSE'); }
      if (!token || typeof token.access_token !== 'string' || token.access_token.length > 8192
        || !/^[A-Za-z0-9._~-]+$/.test(token.access_token) || token.token_type !== 'Bearer'
        || !Number.isSafeInteger(token.expires_in) || token.expires_in < 1 || token.expires_in > 3600) {
        throw failure('AUTH_RESPONSE');
      }
      const expiresAt = startedAt + token.expires_in * 1000;
      const receivedAt = now();
      if (!Number.isSafeInteger(receivedAt) || receivedAt < startedAt) throw failure('AUTH_CLOCK');
      if (receivedAt >= expiresAt - expiryMarginMs) throw failure('AUTH_EXPIRED');
      if (controller.signal.aborted || epoch !== generation) throw failure('AUTH_ABORTED');
      cached = { token: token.access_token, expiresAt, receivedAt };
      return token.access_token;
    });
    current.promise = Promise.race([exchange, stop])
      .catch((error) => { throw knownErrors.has(error) ? error : failure('AUTH_UNAVAILABLE'); })
      .finally(() => {
        clearTimeout(timer);
        if (flight === current) flight = null;
      });
    flight = current;
    return current;
  }

  async function acquire({ signal } = {}) {
    if (signal?.aborted) throw failure('AUTH_ABORTED');
    const at = now();
    if (!Number.isSafeInteger(at) || at < 0) throw failure('AUTH_CLOCK');
    if (cached && at >= cached.receivedAt && at < cached.expiresAt - expiryMarginMs) return cached.token;
    cached = null;
    const current = flight ?? startExchange();
    current.waiters++;
    return new Promise((resolve, reject) => {
      let settled = false;
      const finish = (callback, value) => {
        if (settled) return;
        settled = true;
        signal?.removeEventListener('abort', abort);
        current.waiters--;
        callback(value);
      };
      const abort = () => {
        finish(reject, failure('AUTH_ABORTED'));
        if (current.waiters === 0) {
          current.cancel('AUTH_ABORTED');
          if (flight === current) flight = null;
        }
      };
      signal?.addEventListener('abort', abort, { once: true });
      if (signal?.aborted) abort();
      current.promise.then((value) => finish(resolve, value), (error) => finish(reject, error));
    });
  }
  async function getToken(options) {
    try { return await acquire(options); }
    catch (error) { throw knownErrors.has(error) ? error : failure('AUTH_UNAVAILABLE'); }
  }
  function invalidate() {
    generation++;
    cached = null;
    flight?.cancel('AUTH_ABORTED');
    flight = null;
  }
  return { getToken, invalidate };
}
