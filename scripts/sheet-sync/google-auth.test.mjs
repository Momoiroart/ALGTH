import test from 'node:test';
import assert from 'node:assert/strict';
import { generateKeyPairSync, verify } from 'node:crypto';
import { createGoogleAuth, TOKEN_ENDPOINT, SHEETS_READONLY_SCOPE, SYNTHETIC_ISSUER } from './google-auth.mjs';

// Never serialized or written: this key pair exists only for synthetic protocol tests.
const { privateKey, publicKey } = generateKeyPairSync('rsa', { modulusLength: 2048 });
const canary = 'SYNTHETIC_PRIVATE_CANARY@example.invalid';
const ok = (access_token = 'synthetic-access-token', expires_in = 3600) => ({
  status: 200, body: JSON.stringify({ access_token, token_type: 'Bearer', expires_in }),
});
function fixture(options = {}) {
  let clock = 1_800_000_000_000;
  const calls = [];
  const auth = createGoogleAuth({ privateKey, now: () => clock,
    transport: async (url, request) => { calls.push({ url, request }); return ok(); }, ...options });
  return { auth, calls, advance: (ms) => { clock += ms; } };
}
function safeReject(promise, code) {
  return assert.rejects(promise, (error) => {
    assert.equal(error.code, code);
    assert.equal(error.message, code);
    assert.ok(!`${error.stack}${JSON.stringify(error)}`.includes(canary));
    assert.equal(error.cause, undefined);
    return true;
  });
}

test('RS256 assertion uses fixed audience/read-only scope/issuer, one-hour expiry and no impersonation', async () => {
  const { auth, calls } = fixture();
  assert.equal(await auth.getToken(), 'synthetic-access-token');
  const { url, request } = calls[0];
  assert.equal(url, TOKEN_ENDPOINT);
  assert.equal(request.method, 'POST');
  assert.equal(request.redirect, 'error');
  assert.equal(request.headers['Content-Type'], 'application/x-www-form-urlencoded');
  const form = new URLSearchParams(request.body);
  assert.equal(form.get('grant_type'), 'urn:ietf:params:oauth:grant-type:jwt-bearer');
  const [header, claims, signature] = form.get('assertion').split('.');
  assert.deepEqual(JSON.parse(Buffer.from(header, 'base64url')), { alg: 'RS256', typ: 'JWT' });
  assert.deepEqual(JSON.parse(Buffer.from(claims, 'base64url')), {
    iss: SYNTHETIC_ISSUER, scope: SHEETS_READONLY_SCOPE, aud: TOKEN_ENDPOINT,
    iat: 1_800_000_000, exp: 1_800_003_600,
  });
  assert.ok(verify('RSA-SHA256', Buffer.from(`${header}.${claims}`), publicKey, Buffer.from(signature, 'base64url')));
});

test('cache refreshes at its expiry margin and invalidate removes cached tokens', async () => {
  const { auth, calls, advance } = fixture();
  await auth.getToken();
  advance(3_539_999);
  await auth.getToken();
  assert.equal(calls.length, 1);
  advance(1);
  await auth.getToken();
  assert.equal(calls.length, 2);
  auth.invalidate();
  await auth.getToken();
  assert.equal(calls.length, 3);
});

test('concurrent callers share one token exchange', async () => {
  let finish;
  let count = 0;
  const { auth } = fixture({ transport: () => { count++; return new Promise((resolve) => { finish = resolve; }); } });
  const requests = [auth.getToken(), auth.getToken(), auth.getToken()];
  await Promise.resolve();
  assert.equal(count, 1);
  finish(ok());
  assert.deepEqual(await Promise.all(requests), Array(3).fill('synthetic-access-token'));
});

test('mapped denied/quota/server errors never expose response details', async () => {
  for (const [status, code] of [[400,'AUTH_REJECTED'],[401,'AUTH_REVOKED'],[403,'AUTH_REVOKED'],
    [429,'AUTH_QUOTA'],[503,'AUTH_TRANSIENT'],[302,'AUTH_RESPONSE']]) {
    const { auth } = fixture({ transport: async () => ({ status, get body() { throw new Error(canary); } }) });
    await safeReject(auth.getToken(), code);
  }
});

test('malformed and expired responses are rejected without token or raw-body leakage', async () => {
  for (const response of [
    { status: 200, body: canary }, { status: 200, body: 'x'.repeat(16_385) },
    ok('bad\r\nheader'), ok('', 3600), ok('synthetic', 3601),
    { status: 200, body: JSON.stringify({ access_token: canary, token_type: 'Bearer', expires_in: 3600 }) },
    { status: 200, body: JSON.stringify({ access_token: 'synthetic', token_type: 'Basic', expires_in: 3600 }) },
  ]) await safeReject(fixture({ transport: async () => response }).auth.getToken(), 'AUTH_RESPONSE');
  await safeReject(fixture({ transport: async () => ok('synthetic', 60) }).auth.getToken(), 'AUTH_EXPIRED');
});

test('hung transport times out and is aborted even when it ignores cancellation', async () => {
  let signal;
  const { auth } = fixture({ timeoutMs: 10, transport: async (_, request) => {
    signal = request.signal;
    return new Promise(() => {});
  } });
  await safeReject(auth.getToken(), 'AUTH_TIMEOUT');
  assert.equal(signal.aborted, true);
});

test('one caller abort does not cancel another; last caller abort cancels transport', async () => {
  let finish;
  let signal;
  const { auth } = fixture({ transport: async (_, request) => {
    signal = request.signal;
    return new Promise((resolve) => { finish = resolve; });
  } });
  const cancel = new AbortController();
  const first = auth.getToken({ signal: cancel.signal });
  const second = auth.getToken();
  await Promise.resolve();
  cancel.abort();
  await safeReject(first, 'AUTH_ABORTED');
  assert.equal(signal.aborted, false);
  finish(ok());
  assert.equal(await second, 'synthetic-access-token');
  auth.invalidate();
  const last = new AbortController();
  const pending = auth.getToken({ signal: last.signal });
  await Promise.resolve();
  last.abort();
  await safeReject(pending, 'AUTH_ABORTED');
  assert.equal(signal.aborted, true);
});

test('invalidate rejects pending exchange and late responses never repopulate cache', async () => {
  let finish;
  let calls = 0;
  const { auth } = fixture({ transport: async () => {
    if (++calls === 1) return new Promise((resolve) => { finish = resolve; });
    return ok('synthetic-new-token');
  } });
  const pending = auth.getToken();
  await Promise.resolve();
  auth.invalidate();
  await safeReject(pending, 'AUTH_ABORTED');
  finish(ok('synthetic-old-token'));
  assert.equal(await auth.getToken(), 'synthetic-new-token');
  assert.equal(await auth.getToken(), 'synthetic-new-token');
  assert.equal(calls, 2);
});

test('arbitrary transport exceptions and hostile accessors become static errors', async () => {
  for (const transport of [
    async () => { throw new Error(canary, { cause: canary }); },
    async () => ({ get status() { throw new Error(canary); } }),
  ]) await safeReject(fixture({ transport }).auth.getToken(), 'AUTH_UNAVAILABLE');
  await safeReject(fixture({ now: () => { throw new Error(canary); } }).auth.getToken(), 'AUTH_UNAVAILABLE');
});

test('pre-aborted callers make no exchange, and no transport/default credentials are inferred', async () => {
  const { auth, calls } = fixture();
  const cancel = new AbortController();
  cancel.abort();
  await safeReject(auth.getToken({ signal: cancel.signal }), 'AUTH_ABORTED');
  assert.equal(calls.length, 0);
  assert.throws(() => createGoogleAuth(), { message: 'AUTH_CONFIG' });
  assert.throws(() => createGoogleAuth({ privateKey }), { message: 'AUTH_CONFIG' });
});
