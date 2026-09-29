// change-own-password (C4): pure checks with fake clients. Synthetic values only; no backend is contacted.
//   node --test supabase/functions/_shared/own-password.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { createOwnPasswordHandler, tokenClaims, weakReasons } from './own-password.mjs';

const id = '11111111-1111-4111-8111-111111111111';
const org = '22222222-2222-4222-8222-222222222222';
const email = 'synthetic.teacher@example.test';
const origins = 'http://127.0.0.1:5175';
const card = 'SYNTHCARD234'; const chosen = 'garden-river-lamp'; const other = 'window-cloud-tree';
const jwt = claims => `x.${Buffer.from(JSON.stringify(claims)).toString('base64url')}.y`;
const token = jwt({ sub: id, aal: 'aal1' });
const replies = []; // every body sent back, checked for passwords at the end

const request = (body = { current_password: card, new_password: chosen }, { headers = {}, method = 'POST', raw } = {}) =>
  new Request('http://localhost/change-own-password', {
    method, headers: { 'content-type': 'application/json', authorization: `Bearer ${token}`, ...headers },
    body: method === 'GET' || method === 'OPTIONS' ? undefined : raw ?? JSON.stringify(body),
  });

/**
 * A fake service client and verifier. `passwords` maps a password to what a sign-in with it returns:
 * 'ok' (the caller), 'wrong', 'busy' (429), 'other-user', 'error' (a 500), 'throw' (network).
 */
function fixture({
  authError = false, user = {}, status = 'active', roles = ['teacher'], gate = { data: { allowed: true, must_change: true } },
  passwords = { [card]: 'ok' }, update = { data: { user: { id } } }, changed = { data: true }, refused = { data: null },
  signOut = { data: null, error: null },
} = {}) {
  const calls = []; const verifiers = [];
  const current = { passwords: { ...passwords } };
  const client = {
    auth: {
      getUser: async value => { calls.push(['getUser', value === token]); return authError ? { data: { user: null }, error: { message: 'private provider text' } } : { data: { user: { id, email, ...user } }, error: null }; },
      admin: {
        updateUserById: async (who, attributes) => {
          calls.push(['update', who, Object.keys(attributes)]);
          if (!update.error) current.passwords = { [attributes.password]: 'ok' };
          return update;
        },
        signOut: async (value, scope) => { calls.push(['signOutOthers', value === token, scope]); if (signOut === 'throw') throw new Error('private'); return signOut; },
      },
    },
    rpc: async (name, args) => {
      calls.push(['rpc', name, args]);
      if (name === 'own_password_gate') return gate;
      if (name === 'own_password_changed') return typeof changed === 'function' ? changed() : changed;
      if (name === 'own_password_refused') return refused;
      return { error: { message: 'unknown' } };
    },
    from: table => {
      const query = {
        select: () => query, eq: () => query,
        single: async () => { calls.push(['from', table]); return { data: { id, org_id: org, status }, error: null }; },
        then: (resolve, reject) => { calls.push(['from', table]); return Promise.resolve({ data: roles.map(role => ({ role })), error: null }).then(resolve, reject); },
      };
      return query;
    },
  };
  const verifier = () => {
    const n = verifiers.length; let session = null;
    const instance = {
      auth: {
        signInWithPassword: async ({ email: address, password }) => {
          const outcome = address === email ? current.passwords[password] ?? 'wrong' : 'wrong';
          calls.push(['signIn', n, password === card ? 'card' : password === chosen ? 'chosen' : password === other ? 'other' : 'unknown']);
          if (outcome === 'throw') throw new TypeError('offline');
          if (outcome === 'wrong') return { data: { user: null, session: null }, error: { status: 400, code: 'invalid_credentials', message: 'private' } };
          if (outcome === 'busy') return { data: { user: null, session: null }, error: { status: 429, code: 'over_request_rate_limit', message: 'private' } };
          if (outcome === 'error') return { data: { user: null, session: null }, error: { status: 500, message: 'private' } };
          session = { access_token: `session-${n}` };
          return { data: { user: { id: outcome === 'other-user' ? org : id }, session }, error: null };
        },
        signOut: async ({ scope }) => { calls.push(['signOutCheck', n, scope]); session = null; return { error: null }; },
      },
    };
    verifiers.push(instance); return instance;
  };
  return { client, calls, verifiers, current, handler: createOwnPasswordHandler(client, { origins, verifier }) };
}
async function run(f, req = request()) {
  const response = await f.handler(req);
  const text = response.status === 204 ? '' : await response.text();
  replies.push(text);
  return { status: response.status, body: text ? JSON.parse(text) : null, response };
}
const names = calls => calls.map(call => call[0] === 'rpc' ? call[1] : call[0]);

test('the happy path, in the exact order: staff check, gate, current password (then signed out), Auth update, flag, other devices', async () => {
  const f = fixture();
  const { status, body, response } = await run(f);
  assert.equal(status, 200);
  assert.deepEqual(body, { ok: true, others_signed_out: true });
  assert.equal(response.headers.get('Cache-Control'), 'no-store');
  assert.deepEqual(f.calls, [
    ['getUser', true], ['from', 'profiles'], ['from', 'user_roles'],
    ['rpc', 'own_password_gate', { p_user: id }],
    ['signIn', 0, 'card'], ['signOutCheck', 0, 'local'],
    ['update', id, ['password']],
    ['rpc', 'own_password_changed', { p_user: id }],
    ['signOutOthers', true, 'others'],
  ]);
  assert.equal(f.current.passwords[chosen], 'ok');
});

test('an admin may change the own password too', async () => {
  const f = fixture({ roles: ['admin'] });
  assert.equal((await run(f)).status, 200);
});

test('CORS, method and token refusals make no call at all (or only getUser)', async () => {
  let f = fixture();
  let r = await run(f, request(undefined, { headers: { origin: 'http://127.0.0.1:5175.evil' } }));
  assert.deepEqual([r.status, r.body], [403, { error: 'origin_not_allowed' }]); assert.deepEqual(f.calls, []);
  f = fixture(); r = await run(f, request(undefined, { method: 'OPTIONS', headers: { origin: origins } }));
  assert.equal(r.status, 204); assert.equal(r.response.headers.get('Access-Control-Allow-Origin'), origins); assert.deepEqual(f.calls, []);
  f = fixture(); r = await run(f, request(undefined, { method: 'GET' }));
  assert.deepEqual([r.status, r.body], [405, { error: 'method_not_allowed' }]); assert.deepEqual(f.calls, []);
  for (const authorization of ['', 'Basic abc', 'Bearer ', 'Bearer two words']) {
    f = fixture(); r = await run(f, request(undefined, { headers: { authorization } }));
    assert.deepEqual([r.status, r.body], [401, { error: 'authentication_required' }], authorization); assert.deepEqual(f.calls, []);
  }
  f = fixture({ authError: true }); r = await run(f);
  assert.deepEqual([r.status, r.body], [401, { error: 'authentication_required' }]); assert.deepEqual(names(f.calls), ['getUser']);
});

test('a malformed body is refused after getUser and before any read', async () => {
  const cases = [
    [request(undefined, { headers: { 'content-type': 'text/plain' } }), 415, 'json_required'],
    [request(undefined, { raw: 'not json' }), 400, 'invalid_json'],
    [request(undefined, { raw: JSON.stringify({ current_password: card, new_password: 'x'.repeat(33000) }) }), 413, 'request_too_large'],
    [request({ current_password: card }), 400, 'invalid_request'],
    [request({ new_password: chosen }), 400, 'invalid_request'],
    [request({ current_password: card, new_password: chosen, user_id: org }), 400, 'invalid_request'],
    [request({ password: chosen, new_password: chosen }), 400, 'invalid_request'],
    [request({ current_password: 12345678901, new_password: chosen }), 400, 'invalid_request'],
    [request({ current_password: card, new_password: null }), 400, 'invalid_request'],
    [request({ current_password: '', new_password: chosen }), 400, 'invalid_request'],
    [request({ current_password: 'ก'.repeat(25), new_password: chosen }), 400, 'invalid_request'],
  ];
  for (const [req, status, error] of cases) {
    const f = fixture(); const r = await run(f, req);
    assert.deepEqual([r.status, r.body], [status, { error }], error);
    assert.deepEqual(names(f.calls), ['getUser']);
  }
});

test('only an active teacher or admin: frozen, student, parent and no-role accounts stop before the gate', async () => {
  let f = fixture({ status: 'frozen' }); let r = await run(f);
  assert.deepEqual([r.status, r.body], [403, { error: 'active_account_required' }]); assert.deepEqual(names(f.calls), ['getUser', 'from']);
  for (const roles of [['student'], ['parent'], []]) {
    f = fixture({ roles }); r = await run(f);
    assert.deepEqual([r.status, r.body], [403, { error: 'staff_required' }], roles.join()); assert.deepEqual(names(f.calls), ['getUser', 'from', 'from']);
  }
});

test('a verified MFA factor needs an aal2 session (Phase 2 TOTP)', async () => {
  let f = fixture({ user: { factors: [{ status: 'verified', factor_type: 'totp' }] } }); let r = await run(f);
  assert.deepEqual([r.status, r.body], [403, { error: 'mfa_required' }]); assert.deepEqual(names(f.calls), ['getUser', 'from', 'from']);
  f = fixture({ user: { factors: [{ status: 'verified' }] } });
  r = await run(f, request(undefined, { headers: { authorization: `Bearer ${jwt({ sub: id, aal: 'aal2' })}` } }));
  assert.equal(r.status, 200);
  f = fixture({ user: { factors: [{ status: 'unverified' }] } });
  assert.equal((await run(f)).status, 200, 'an unverified factor does not count');
  assert.deepEqual(tokenClaims('not-a-token'), {}); assert.equal(tokenClaims(jwt({ aal: 'aal2' })).aal, 'aal2');
});

test('the new password is checked before any other call: 9 characters, 73 bytes, a control character, the same password', async () => {
  const cases = [
    ['garden-99', 422, { error: 'weak_password', reasons: ['length'] }],
    ['สวนดอกไม้', 422, { error: 'weak_password', reasons: ['length'] }],
    ['a'.repeat(73), 400, { error: 'invalid_request' }],
    ['ก'.repeat(25), 400, { error: 'invalid_request' }],
    [`garden${String.fromCharCode(9)}river-lamp`, 400, { error: 'invalid_request' }],
    [`garden${String.fromCharCode(0)}river-lamp`, 400, { error: 'invalid_request' }],
    [card, 422, { error: 'same_password' }],
  ];
  for (const [next, status, body] of cases) {
    const f = fixture(); const r = await run(f, request({ current_password: card, new_password: next }));
    assert.deepEqual([r.status, r.body], [status, body], JSON.stringify(next));
    assert.deepEqual(names(f.calls), ['getUser', 'from', 'from']);
    assert.equal(f.verifiers.length, 0);
  }
  const f = fixture(); assert.equal((await run(f, request({ current_password: card, new_password: 'a'.repeat(72) }))).status, 200, '72 bytes pass');
});

test('the gate: a non-staff answer is 403, 5 refusals are 429, any other failure 409; no password is checked', async () => {
  for (const [gate, status, error] of [
    [{ error: { code: '42501', message: 'Staff account required' } }, 403, 'staff_required'],
    [{ data: { allowed: false, must_change: true } }, 429, 'too_many_attempts'],
    [{ error: { code: 'XX000', message: 'private' } }, 409, 'operation_failed'],
    [{ data: null }, 409, 'operation_failed'],
  ]) {
    const f = fixture({ gate }); const r = await run(f);
    assert.deepEqual([r.status, r.body], [status, { error }], error);
    assert.deepEqual(names(f.calls), ['getUser', 'from', 'from', 'own_password_gate']);
    assert.equal(f.verifiers.length, 0);
  }
});

test('a wrong current password: the new one is tried (a resend), then one refusal row and 403; nothing changes', async () => {
  const f = fixture();
  const r = await run(f, request({ current_password: other, new_password: chosen }));
  assert.deepEqual([r.status, r.body], [403, { error: 'current_password_incorrect' }]);
  assert.deepEqual(f.calls.slice(3), [
    ['rpc', 'own_password_gate', { p_user: id }], ['signIn', 0, 'other'], ['signIn', 1, 'chosen'],
    ['rpc', 'own_password_refused', { p_user: id }],
  ]);
  assert.notEqual(f.verifiers[0], f.verifiers[1], 'a new verifier client for every check');
});

test('a refusal row that cannot be written is 409, not a confirmed wrong password', async () => {
  const f = fixture({ refused: { error: { message: 'private' } } });
  const r = await run(f, request({ current_password: other, new_password: chosen }));
  assert.deepEqual([r.status, r.body], [409, { error: 'operation_failed' }]);
});

test('GoTrue 429 on either check is 429 and writes nothing', async () => {
  let f = fixture({ passwords: { [card]: 'busy' } }); let r = await run(f);
  assert.deepEqual([r.status, r.body], [429, { error: 'too_many_attempts' }]);
  assert.deepEqual(names(f.calls).slice(3), ['own_password_gate', 'signIn']);
  f = fixture({ passwords: { [other]: 'wrong', [chosen]: 'busy' } }); r = await run(f, request({ current_password: other, new_password: chosen }));
  assert.deepEqual([r.status, r.body], [429, { error: 'too_many_attempts' }]);
  assert.deepEqual(names(f.calls).slice(3), ['own_password_gate', 'signIn', 'signIn']);
});

test('any other check failure is 409 with no Auth update: provider error, network, and a sign-in that returns another user', async () => {
  for (const outcome of ['error', 'throw', 'other-user']) {
    const f = fixture({ passwords: { [card]: outcome } }); const r = await run(f);
    assert.deepEqual([r.status, r.body], [409, { error: 'operation_failed' }], outcome);
    assert.ok(!names(f.calls).includes('update') && !names(f.calls).includes('own_password_changed'), outcome);
    assert.ok(!names(f.calls).includes('own_password_refused'), outcome);
  }
  const f = fixture({ passwords: { [card]: 'other-user' } }); await run(f);
  assert.deepEqual(f.calls.filter(call => call[0] === 'signOutCheck'), [['signOutCheck', 0, 'local']], 'that session is signed out too');
});

test('GoTrue weak_password: 422 with the known reasons only, never the provider message; the flag is untouched', async () => {
  for (const [reasons, expected] of [[['pwned'], ['pwned']], [['characters', 'length'], ['length', 'characters']], [['Password is known to be weak', 7], []], [undefined, []]]) {
    const f = fixture({ update: { data: { user: null }, error: { name: 'AuthWeakPasswordError', code: 'weak_password', status: 422, message: 'private provider text', reasons } } });
    const r = await run(f);
    assert.deepEqual([r.status, r.body], [422, { error: 'weak_password', reasons: expected }], String(reasons));
    assert.ok(!names(f.calls).includes('own_password_changed'));
  }
  assert.deepEqual(weakReasons(['pwned', 'pwned', 'length', 'x']), ['length', 'pwned']);
});

test('any other Auth update error is 409 and the flag is untouched', async () => {
  const f = fixture({ update: { data: { user: null }, error: { status: 500, message: 'private provider text' } } });
  const r = await run(f);
  assert.deepEqual([r.status, r.body], [409, { error: 'operation_failed' }]);
  assert.deepEqual(names(f.calls).slice(-2), ['signOutCheck', 'update']);
});

test('the flag is cleared only after Auth succeeded; if that fails, sending the same form again finishes without a second update', async () => {
  let failFlag = true;
  const f = fixture({ changed: () => failFlag ? { error: { message: 'private' } } : { data: true } });
  let r = await run(f);
  assert.deepEqual([r.status, r.body], [409, { error: 'operation_failed' }]);
  assert.deepEqual(names(f.calls).slice(-3), ['signOutCheck', 'update', 'own_password_changed']);
  failFlag = false; f.calls.length = 0;
  r = await run(f); // the same form again: the card no longer works, the chosen password does
  assert.deepEqual([r.status, r.body], [200, { ok: true, others_signed_out: true }]);
  assert.deepEqual(names(f.calls), ['getUser', 'from', 'from', 'own_password_gate', 'signIn', 'signIn', 'signOutCheck', 'own_password_changed', 'signOutOthers']);
  assert.ok(!names(f.calls).includes('update'), 'no second Auth update');
  assert.ok(!names(f.calls).includes('own_password_refused'), 'a resend is not a wrong password');
});

test('other devices: a failed sign-out says so; a session already ended by the password change counts as signed out', async () => {
  let f = fixture({ signOut: { data: null, error: { name: 'AuthApiError', status: 500, message: 'private' } } });
  assert.deepEqual((await run(f)).body, { ok: true, others_signed_out: false });
  f = fixture({ signOut: 'throw' });
  assert.deepEqual((await run(f)).body, { ok: true, others_signed_out: false });
  f = fixture({ signOut: { data: null, error: { name: 'AuthSessionMissingError', status: 400, message: 'private' } } });
  assert.deepEqual((await run(f)).body, { ok: true, others_signed_out: true });
});

test('a caller without an Auth email is refused before any password check', async () => {
  const f = fixture({ user: { email: undefined } });
  const r = await run(f);
  assert.deepEqual([r.status, r.body], [409, { error: 'operation_failed' }]);
  assert.equal(f.verifiers.length, 0);
});

test('no reply ever contains a password or a provider message', () => {
  assert.ok(replies.length > 40);
  for (const text of replies) {
    for (const secret of [card, chosen, other, 'garden-99', 'private', 'Password is known']) assert.ok(!text.includes(secret), `${secret} in ${text}`);
  }
});
