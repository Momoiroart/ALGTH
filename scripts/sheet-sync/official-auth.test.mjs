import test from 'node:test';
import assert from 'node:assert/strict';
import { createOfficialAuth, READ_SCOPES } from './official-auth.mjs';

const credentials = { client_email: 'synthetic@synthetic-project.iam.gserviceaccount.com', private_key: '-----BEGIN PRIVATE KEY-----synthetic' };
const code = expected => error => error.code === expected && error.message === expected;
/** A fake of the library's JWT client: records its options and answers getAccessToken with the given function. */
function fakeJwt(answer) {
  const made = [];
  class JWT {
    constructor(options) { this.options = options; this.credentials = { access_token: 'cached' }; made.push(this); }
    getAccessToken() { return answer(this); }
  }
  return { JWT, made };
}

test('one client with the two read-only scopes; the token is returned and invalidate clears the cache', async () => {
  const { JWT, made } = fakeJwt(async () => ({ token: 'synthetic-token' }));
  const auth = createOfficialAuth({ credentials, JWT });
  assert.equal(await auth.getToken(), 'synthetic-token');
  assert.equal(await auth.getToken(), 'synthetic-token');
  assert.equal(made.length, 1);
  assert.deepEqual(made[0].options, { email: credentials.client_email, key: credentials.private_key, scopes: READ_SCOPES });
  assert.deepEqual(READ_SCOPES, ['https://www.googleapis.com/auth/spreadsheets.readonly', 'https://www.googleapis.com/auth/drive.metadata.readonly']);
  auth.invalidate();
  assert.deepEqual(made[0].credentials, {});
});

test('library failures become codes and no library message is passed on', async () => {
  for (const [status, expected] of [[400, 'AUTH_REJECTED'], [401, 'AUTH_REVOKED'], [403, 'AUTH_REVOKED'], [429, 'AUTH_QUOTA'], [503, 'AUTH_TRANSIENT'], [undefined, 'AUTH_UNAVAILABLE']]) {
    const { JWT } = fakeJwt(async () => { throw Object.assign(new Error('secret library text'), { response: { status } }); });
    await assert.rejects(createOfficialAuth({ credentials, JWT }).getToken(), code(expected));
  }
  const { JWT } = fakeJwt(async () => ({ token: '' }));
  await assert.rejects(createOfficialAuth({ credentials, JWT }).getToken(), code('AUTH_RESPONSE'));
});

test('a stop or a timeout ends the wait', async () => {
  const { JWT } = fakeJwt(() => new Promise(() => {}));
  await assert.rejects(createOfficialAuth({ credentials, JWT, timeoutMs: 20 }).getToken(), code('AUTH_TIMEOUT'));
  const controller = new AbortController();
  const pending = createOfficialAuth({ credentials, JWT }).getToken({ signal: controller.signal });
  controller.abort();
  await assert.rejects(pending, code('AUTH_ABORTED'));
  await assert.rejects(createOfficialAuth({ credentials, JWT }).getToken({ signal: controller.signal }), code('AUTH_ABORTED'));
});

test('a bad configuration is refused before any call', () => {
  for (const bad of [{}, { credentials: { client_email: 'x' } }, { credentials, JWT: 'x' }, { credentials, timeoutMs: 0 }])
    assert.throws(() => createOfficialAuth(bad), code('AUTH_CONFIG'));
});

test('the real library loads and has the JWT client this module uses', async () => {
  const { JWT } = await import('google-auth-library');
  assert.equal(typeof JWT, 'function');
  assert.equal(typeof JWT.prototype.getAccessToken, 'function');
});
