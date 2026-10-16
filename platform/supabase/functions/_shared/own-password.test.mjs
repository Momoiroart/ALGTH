// change-own-password (C4): pure checks with fake clients. Synthetic values only; no backend is contacted.
//   node --test supabase/functions/_shared/own-password.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { inspect } from 'node:util';
import { createOwnPasswordHandler, tokenClaims, weakReasons } from './own-password.mjs';

const id = '11111111-1111-4111-8111-111111111111';
const org = '22222222-2222-4222-8222-222222222222';
const email = 'synthetic.teacher@example.test';
const origins = 'http://127.0.0.1:5175';
const card = 'SYNTHCARD234'; const chosen = 'garden-river-lamp'; const other = 'window-cloud-tree';
const lastReset = 7; // the newest account.password_reset row ID the gate names
// A gate reply: allowed, not pending, an earlier reset recorded as done; `extra` overrides. (The gate no longer reports
// the flag: the function never used it, Relief's P3 #5.)
const gateReply = (extra = {}) => ({ data: { allowed: true, change_open: false, reset_pending: false, reset: lastReset, ...extra } });
const jwt = claims => `x.${Buffer.from(JSON.stringify(claims)).toString('base64url')}.y`;
const token = jwt({ sub: id, aal: 'aal1' });
const replies = []; // every body sent back, checked for passwords at the end
// Every console line written while this file runs (the handler included), also checked at the end: passwords are
// never logged. Objects are expanded, so a password inside a logged object is found too.
const consoleLines = [];
for (const method of ['log', 'info', 'warn', 'error', 'debug', 'trace']) {
  const original = console[method].bind(console);
  console[method] = (...args) => { consoleLines.push(args.map(arg => typeof arg === 'string' ? arg : inspect(arg, { depth: 6 })).join(' ')); original(...args); };
}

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
  authError = false, user = {}, status = 'active', roles = ['teacher'], gate = gateReply(),
  passwords = { [card]: 'ok' }, update = { data: { user: { id } } }, changed = { data: true }, refused = { data: null },
  started = { data: null }, failed = { data: null }, signOut = { data: null, error: null },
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
      if (name === 'own_password_gate') return typeof gate === 'function' ? gate() : gate;
      if (name === 'own_password_changed') return typeof changed === 'function' ? changed() : changed;
      if (name === 'own_password_refused') return refused;
      if (name === 'own_password_change_started') return started;
      if (name === 'own_password_change_failed') { if (failed === 'throw') throw new Error('private'); return failed; }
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

test('the happy path, in the exact order: staff check, gate, current password (then signed out), start, Auth update, flag, other devices', async () => {
  const f = fixture();
  const { status, body, response } = await run(f);
  assert.equal(status, 200);
  assert.deepEqual(body, { ok: true, others_signed_out: true });
  assert.equal(response.headers.get('Cache-Control'), 'no-store');
  assert.deepEqual(f.calls, [
    ['getUser', true], ['from', 'profiles'], ['from', 'user_roles'],
    ['rpc', 'own_password_gate', { p_user: id }],
    ['signIn', 0, 'card'], ['signOutCheck', 0, 'local'],
    ['rpc', 'own_password_change_started', { p_user: id, p_reset: lastReset }],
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

test('only an active adult: frozen, student and no-role accounts stop before the gate', async () => {
  let f = fixture({ status: 'frozen' }); let r = await run(f);
  assert.deepEqual([r.status, r.body], [403, { error: 'active_account_required' }]); assert.deepEqual(names(f.calls), ['getUser', 'from']);
  for (const roles of [['student'], []]) {
    f = fixture({ roles }); r = await run(f);
    assert.deepEqual([r.status, r.body], [403, { error: 'adult_required' }], roles.join()); assert.deepEqual(names(f.calls), ['getUser', 'from', 'from']);
  }
});

test('parents use the same current-password verification, gate, update and completion sequence as staff', async () => {
  const parent=fixture({roles:['parent']}),teacher=fixture();
  assert.equal((await run(parent)).status,200);assert.equal((await run(teacher)).status,200);
  assert.deepEqual(names(parent.calls),names(teacher.calls));
  const wrong=fixture({roles:['parent'],passwords:{}});
  assert.deepEqual((await run(wrong)).body,{error:'current_password_incorrect'});
  assert.ok(names(wrong.calls).includes('own_password_refused'));assert.ok(!names(wrong.calls).includes('update'));
  const blocked=fixture({roles:['parent'],gate:gateReply({allowed:false})});
  assert.equal((await run(blocked)).status,429);assert.ok(!names(blocked.calls).includes('signIn'));
  const frozen=fixture({roles:['parent'],status:'frozen'});
  assert.equal((await run(frozen)).status,403);assert.ok(!names(frozen.calls).includes('own_password_gate'));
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
    // The order of the local checks: the length comes before "the same as the current one".
    ['short1', 422, { error: 'weak_password', reasons: ['length'] }, 'short1'],
    ['สวนดอกไม้', 422, { error: 'weak_password', reasons: ['length'] }],
    ['a'.repeat(73), 400, { error: 'invalid_request' }],
    ['ก'.repeat(25), 400, { error: 'invalid_request' }],
    [`garden${String.fromCharCode(9)}river-lamp`, 400, { error: 'invalid_request' }],
    [`garden${String.fromCharCode(0)}river-lamp`, 400, { error: 'invalid_request' }],
    [card, 422, { error: 'same_password' }],
  ];
  for (const [next, status, body, current = card] of cases) {
    const f = fixture(); const r = await run(f, request({ current_password: current, new_password: next }));
    assert.deepEqual([r.status, r.body], [status, body], JSON.stringify(next));
    assert.deepEqual(names(f.calls), ['getUser', 'from', 'from']);
    assert.equal(f.verifiers.length, 0);
  }
  const f = fixture(); assert.equal((await run(f, request({ current_password: card, new_password: 'a'.repeat(72) }))).status, 200, '72 bytes pass');
});

test('the gate: a non-staff answer is 403, 5 refusals are 429, a pending reset 409 try_again, any other failure or shape 409; no password is checked', async () => {
  for (const [gate, status, error, label = error] of [
    [{ error: { code: '42501', message: 'Staff account required' } }, 403, 'adult_required'],
    [gateReply({ allowed: false }), 429, 'too_many_attempts'],
    [gateReply({ allowed: false, reset_pending: true }), 429, 'too_many_attempts', 'blocked and pending'],
    // An admin's reset has not reached Auth yet: the password it replaces may still pass the check.
    [gateReply({ reset_pending: true }), 409, 'try_again'],
    [gateReply({ reset_pending: true, change_open: true }), 409, 'try_again', 'pending with an open change (no resend either)'],
    [{ error: { code: 'XX000', message: 'private' } }, 409, 'operation_failed'],
    [{ data: null }, 409, 'operation_failed', 'no data'],
    [{ data: { allowed: true, must_change: true, change_open: false } }, 409, 'operation_failed', 'no reset fields (an older database)'],
    [gateReply({ reset_pending: 'false' }), 409, 'operation_failed', 'reset_pending not a boolean'],
    [gateReply({ change_open: 'true' }), 409, 'operation_failed', 'change_open not a boolean'],
    [gateReply({ change_open: undefined }), 409, 'operation_failed', 'change_open missing'],
    [gateReply({ reset: '7' }), 409, 'operation_failed', 'reset a string'],
    [gateReply({ reset: 0 }), 409, 'operation_failed', 'reset 0'],
    [gateReply({ reset: 7.5 }), 409, 'operation_failed', 'reset not an integer'],
    [gateReply({ reset: undefined }), 409, 'operation_failed', 'reset missing'],
  ]) {
    const f = fixture({ gate }); const r = await run(f);
    assert.deepEqual([r.status, r.body], [status, { error }], label);
    assert.deepEqual(names(f.calls), ['getUser', 'from', 'from', 'own_password_gate'], label);
    assert.equal(f.verifiers.length, 0, label);
  }
});

test('the gate reports no reset: the start is sent with p_reset null', async () => {
  const f = fixture({ gate: gateReply({ reset: null }) });
  assert.equal((await run(f)).status, 200);
  assert.deepEqual(f.calls.find(call => call[1] === 'own_password_change_started'), ['rpc', 'own_password_change_started', { p_user: id, p_reset: null }]);
});

test('an admin reset after the gate: the start is refused (55000), 409 try_again, and Auth is never called', async () => {
  const f = fixture({ started: { error: { code: '55000', message: 'Password reset since the check' } } });
  const r = await run(f);
  assert.deepEqual([r.status, r.body], [409, { error: 'try_again' }]);
  assert.deepEqual(names(f.calls).slice(-3), ['signIn', 'signOutCheck', 'own_password_change_started']);
  assert.ok(!names(f.calls).includes('update') && !names(f.calls).includes('own_password_changed'));
  assert.equal(f.current.passwords[card], 'ok', 'the password is untouched');
});

test('a wrong current password with no open change: one check only, one refusal row and 403; nothing changes', async () => {
  const f = fixture();
  const r = await run(f, request({ current_password: other, new_password: chosen }));
  assert.deepEqual([r.status, r.body], [403, { error: 'current_password_incorrect' }]);
  assert.deepEqual(f.calls.slice(3), [
    ['rpc', 'own_password_gate', { p_user: id }], ['signIn', 0, 'other'],
    ['rpc', 'own_password_refused', { p_user: id }],
  ]);
});

test('K20: the card password sent as the new one with a wrong current one never clears the flag (no Auth update was started)', async () => {
  // A flagged teacher still has the card password; nothing has changed it. Without an open change the "new" password
  // is not even tried: a wrong current password, counted.
  let f = fixture();
  let r = await run(f, request({ current_password: 'any-wrong-guess', new_password: card }));
  assert.deepEqual([r.status, r.body], [403, { error: 'current_password_incorrect' }]);
  assert.deepEqual(names(f.calls).slice(3), ['own_password_gate', 'signIn', 'own_password_refused']);
  assert.equal(f.current.passwords[card], 'ok', 'the card still signs in');
  // With a change reported open (an earlier try whose Auth update failed without saying so), the card does sign in,
  // but the database has no change of this function to record (55000): still a wrong current password, counted.
  f = fixture({ gate: gateReply({ change_open: true }), changed: { error: { code: '55000', message: 'private' } } });
  r = await run(f, request({ current_password: 'any-wrong-guess', new_password: card }));
  assert.deepEqual([r.status, r.body], [403, { error: 'current_password_incorrect' }]);
  // The new password is a second check, so it passes the gate again first (one try per check).
  assert.deepEqual(names(f.calls).slice(3), ['own_password_gate', 'signIn', 'own_password_gate', 'signIn', 'signOutCheck', 'own_password_changed', 'own_password_refused']);
  assert.ok(!names(f.calls).includes('update') && !names(f.calls).includes('own_password_change_started'));
});

test('an open change: the new password passes the gate again and is tried on a new client; a wrong one is one refusal row and 403', async () => {
  const f = fixture({ gate: gateReply({ change_open: true }) });
  const r = await run(f, request({ current_password: other, new_password: chosen }));
  assert.deepEqual([r.status, r.body], [403, { error: 'current_password_incorrect' }]);
  assert.deepEqual(f.calls.slice(3), [
    ['rpc', 'own_password_gate', { p_user: id }], ['signIn', 0, 'other'],
    ['rpc', 'own_password_gate', { p_user: id }], ['signIn', 1, 'chosen'],
    ['rpc', 'own_password_refused', { p_user: id }],
  ]);
  assert.notEqual(f.verifiers[0], f.verifiers[1], 'a new verifier client for every check');
});

test('a technical failure of the resend check (a 500 or a network error) is 409 with no refusal row, like the first check', async () => {
  // Relief's P3 #3. The gate has already counted this request as a try, so no row here cannot be used to guess freely.
  for (const outcome of ['error', 'throw']) {
    const f = fixture({ gate: gateReply({ change_open: true }), passwords: { [card]: 'ok', [chosen]: outcome } });
    const r = await run(f, request({ current_password: other, new_password: chosen }));
    assert.deepEqual([r.status, r.body], [409, { error: 'operation_failed' }], outcome);
    assert.deepEqual(names(f.calls).slice(3), ['own_password_gate', 'signIn', 'own_password_gate', 'signIn'], outcome);
  }
});

test('a refusal row that cannot be written is 409, not a confirmed wrong password', async () => {
  const f = fixture({ refused: { error: { message: 'private' } } });
  const r = await run(f, request({ current_password: other, new_password: chosen }));
  assert.deepEqual([r.status, r.body], [409, { error: 'operation_failed' }]);
});

test('GoTrue 429: on the current password 429 with nothing written; on the second check the wrong current password is counted first', async () => {
  let f = fixture({ passwords: { [card]: 'busy' } }); let r = await run(f);
  assert.deepEqual([r.status, r.body], [429, { error: 'too_many_attempts' }]);
  assert.deepEqual(names(f.calls).slice(3), ['own_password_gate', 'signIn']);
  f = fixture({ gate: gateReply({ change_open: true }), passwords: { [other]: 'wrong', [chosen]: 'busy' } });
  r = await run(f, request({ current_password: other, new_password: chosen }));
  assert.deepEqual([r.status, r.body], [429, { error: 'too_many_attempts' }]);
  assert.deepEqual(names(f.calls).slice(3), ['own_password_gate', 'signIn', 'own_password_gate', 'signIn', 'own_password_refused']);
});

test('the second check passes the gate again: blocked, one refusal row for the wrong current password and 429; a reset or a closed change, no second check', async () => {
  // Security review of 31f699e: while a change is open a request makes two password checks, so each needs its own try.
  const second = replies => { let n = 0; return () => replies[Math.min(n++, replies.length - 1)]; };
  let f = fixture({ gate: second([gateReply({ change_open: true }), gateReply({ allowed: false, change_open: true })]) });
  let r = await run(f, request({ current_password: other, new_password: chosen }));
  assert.deepEqual([r.status, r.body], [429, { error: 'too_many_attempts' }]);
  assert.deepEqual(names(f.calls).slice(3), ['own_password_gate', 'signIn', 'own_password_gate', 'own_password_refused']);
  for (const [again, label] of [[gateReply({ reset_pending: true, change_open: false }), 'a reset pending since the first gate'],
    [gateReply({ change_open: false }), 'the change closed since the first gate']]) {
    f = fixture({ gate: second([gateReply({ change_open: true }), again]) });
    r = await run(f, request({ current_password: other, new_password: chosen }));
    assert.deepEqual([r.status, r.body], [403, { error: 'current_password_incorrect' }], label);
    assert.deepEqual(names(f.calls).slice(3), ['own_password_gate', 'signIn', 'own_password_gate', 'own_password_refused'], label);
  }
  for (const [again, status, error] of [[{ error: { code: '42501', message: 'private' } }, 403, 'adult_required'], [{ data: null }, 409, 'operation_failed']]) {
    f = fixture({ gate: second([gateReply({ change_open: true }), again]) });
    r = await run(f, request({ current_password: other, new_password: chosen }));
    assert.deepEqual([r.status, r.body], [status, { error }], error);
    assert.deepEqual(names(f.calls).slice(3), ['own_password_gate', 'signIn', 'own_password_gate'], error);
  }
});

test('any other check failure is 409 with no Auth update: provider error, network, and a sign-in that returns another user', async () => {
  for (const outcome of ['error', 'throw', 'other-user']) {
    const f = fixture({ passwords: { [card]: outcome } }); const r = await run(f);
    assert.deepEqual([r.status, r.body], [409, { error: 'operation_failed' }], outcome);
    assert.ok(!names(f.calls).includes('update') && !names(f.calls).includes('own_password_changed'), outcome);
    assert.ok(!names(f.calls).includes('own_password_refused') && !names(f.calls).includes('own_password_change_started'), outcome);
  }
  const f = fixture({ passwords: { [card]: 'other-user' } }); await run(f);
  assert.deepEqual(f.calls.filter(call => call[0] === 'signOutCheck'), [['signOutCheck', 0, 'local']], 'that session is signed out too');
});

test('the start is written before Auth is called; if it cannot be, 409 and no Auth update', async () => {
  const f = fixture({ started: { error: { message: 'private' } } });
  const r = await run(f);
  assert.deepEqual([r.status, r.body], [409, { error: 'operation_failed' }]);
  assert.deepEqual(names(f.calls).slice(-2), ['signOutCheck', 'own_password_change_started']);
});

test('GoTrue weak_password: 422 with the known reasons only, never the provider message; the change is closed and the flag untouched', async () => {
  for (const [reasons, expected] of [[['pwned'], ['pwned']], [['characters', 'length'], ['length', 'characters']], [['Password is known to be weak', 7], []], [undefined, []]]) {
    const f = fixture({ update: { data: { user: null }, error: { name: 'AuthWeakPasswordError', code: 'weak_password', status: 422, message: 'private provider text', reasons } } });
    const r = await run(f);
    assert.deepEqual([r.status, r.body], [422, { error: 'weak_password', reasons: expected }], String(reasons));
    assert.deepEqual(names(f.calls).slice(-3), ['own_password_change_started', 'update', 'own_password_change_failed']);
  }
  assert.deepEqual(weakReasons(['pwned', 'pwned', 'length', 'x']), ['length', 'pwned']);
  for (const failed of [{ error: { message: 'private' } }, 'throw']) {
    const f = fixture({ failed, update: { data: { user: null }, error: { code: 'weak_password', status: 422, message: 'private', reasons: ['pwned'] } } });
    assert.deepEqual((await run(f)).body, { error: 'weak_password', reasons: ['pwned'] }, 'closing the change is best effort');
  }
});

test('any other Auth update error is 409, the change stays open (Auth may have applied it) and the flag is untouched', async () => {
  const f = fixture({ update: { data: { user: null }, error: { status: 500, message: 'private provider text' } } });
  const r = await run(f);
  assert.deepEqual([r.status, r.body], [409, { error: 'operation_failed' }]);
  assert.deepEqual(names(f.calls).slice(-3), ['signOutCheck', 'own_password_change_started', 'update']);
});

test('the flag is cleared only after Auth succeeded; if that fails, 409 changed_not_recorded, and the same form again finishes without a second update', async () => {
  let failFlag = true; let open = false;
  const f = fixture({
    gate: () => gateReply({ change_open: open }),
    changed: () => failFlag ? { error: { code: 'XX000', message: 'private' } } : { data: true },
  });
  let r = await run(f);
  assert.deepEqual([r.status, r.body], [409, { error: 'changed_not_recorded' }]);
  assert.deepEqual(names(f.calls).slice(-4), ['signOutCheck', 'own_password_change_started', 'update', 'own_password_changed']);
  failFlag = false; open = true; f.calls.length = 0;
  r = await run(f); // the same form again: the card no longer works, the chosen password does, and the change is open
  assert.deepEqual([r.status, r.body], [200, { ok: true, others_signed_out: true }]);
  assert.deepEqual(names(f.calls), ['getUser', 'from', 'from', 'own_password_gate', 'signIn', 'own_password_gate', 'signIn', 'signOutCheck', 'own_password_changed', 'signOutOthers']);
  assert.ok(!names(f.calls).includes('update') && !names(f.calls).includes('own_password_change_started'), 'no second start or Auth update');
  assert.ok(!names(f.calls).includes('own_password_refused'), 'a resend is not a wrong password');
});

test('a resend that the database cannot record for another reason is 409 changed_not_recorded, not a wrong password', async () => {
  const f = fixture({ gate: gateReply({ change_open: true }), passwords: { [chosen]: 'ok' }, changed: { error: { code: 'XX000', message: 'private' } } });
  const r = await run(f);
  assert.deepEqual([r.status, r.body], [409, { error: 'changed_not_recorded' }]);
  assert.ok(!names(f.calls).includes('own_password_refused'));
});

/**
 * A fake that follows migration 20260930050000 (Relief's 08:05 probe, P2 #1): the audit rows, the flag, the fingerprint
 * of the Auth hash that own_password_change_started keeps, and Auth itself (the password, and a new hash on every
 * applied update). `auth.update`: 'ok'; 'fail', a GoTrue 500 that did not apply; or 'lost', applied and then an error
 * (a timeout after the write). `fingerprintRule: false` is the SQL before this fix: any open change is recorded.
 * The gate counts as the SQL does: at most 10 tries, and at most 5 wrong passwords, where every try is wrong until a
 * started row shows its current password was right (never fewer than the refusal rows). `holdSignIns(n)`: every
 * password check waits until the gate has been called n more times, so parallel requests all pass (or meet) the gate
 * before any of them has checked a password or written a refusal row (the order the security review forced).
 */
function sqlFake({ fingerprintRule = true } = {}) {
  const db = { rows: [], flag: true, print: null };
  const auth = { password: card, hash: 1, update: 'ok', signIns: 0 };
  const barrier = { gates: 0, until: 0, release: () => {}, wait: Promise.resolve() };
  const holdSignIns = n => { barrier.until = barrier.gates + n; barrier.wait = new Promise(resolve => { barrier.release = resolve; }); };
  const row = action => { db.rows.push({ id: db.rows.length + 1, action }); return db.rows.length; };
  const count = action => db.rows.filter(entry => entry.action === action).length;
  const open = () => [...db.rows].reverse().find(entry => ['started', 'failed', 'changed', 'reset'].includes(entry.action))?.action === 'started';
  const done = data => ({ data, error: null });
  const client = {
    auth: {
      getUser: async () => done({ user: { id, email } }),
      admin: {
        updateUserById: async (_who, { password }) => {
          if (auth.update === 'fail') return { data: { user: null }, error: { status: 500, message: 'private provider text' } };
          auth.password = password; auth.hash += 1;
          return auth.update === 'lost' ? { data: { user: null }, error: { status: 504, message: 'private provider text' } } : done({ user: { id } });
        },
        signOut: async () => done(null),
      },
    },
    rpc: async name => {
      if (name === 'own_password_gate') {
        barrier.gates += 1; if (barrier.gates >= barrier.until) barrier.release();
        const wrong = Math.max(count('refused'), count('attempt') - count('started'));
        const allowed = wrong < 5 && count('attempt') < 10;
        if (allowed) row('attempt');
        return done({ allowed, change_open: open(), reset_pending: false, reset: null });
      }
      if (name === 'own_password_refused') { row('refused'); return done(null); }
      if (name === 'own_password_change_started') { db.print = { started: row('started'), hash: auth.hash }; return done(null); }
      if (name === 'own_password_change_failed') { row('failed'); db.print = null; return done(null); }
      if (name === 'own_password_changed') {
        if (!open()) return { data: null, error: { code: '55000', message: 'No password change to record' } };
        const newestStart = Math.max(...db.rows.filter(entry => entry.action === 'started').map(entry => entry.id));
        if (fingerprintRule && (!db.print || db.print.started !== newestStart || db.print.hash === auth.hash)) {
          return { data: null, error: { code: '55000', message: 'Password unchanged in Auth' } };
        }
        const before = db.flag; db.flag = false; db.print = null; row('changed'); return done(before);
      }
      return { data: null, error: { message: 'unknown' } };
    },
    from: table => {
      const query = {
        select: () => query, eq: () => query,
        single: async () => done({ id, org_id: org, status: 'active' }),
        then: (resolve, reject) => Promise.resolve(done(table === 'user_roles' ? [{ role: 'teacher' }] : [])).then(resolve, reject),
      };
      return query;
    },
  };
  const verifier = () => ({
    auth: {
      signInWithPassword: async ({ password }) => {
        await barrier.wait;
        auth.signIns += 1;
        return password === auth.password
          ? done({ user: { id }, session: { access_token: 'synthetic-session' } })
          : { data: { user: null, session: null }, error: { status: 400, code: 'invalid_credentials', message: 'private' } };
      },
      signOut: async () => ({ error: null }),
    },
  });
  return { db, auth, count, holdSignIns, handler: createOwnPasswordHandler(client, { origins, verifier }) };
}

const statuses = results => Object.entries(results.reduce((all, { status }) => ({ ...all, [status]: (all[status] ?? 0) + 1 }), {}))
  .sort(([a], [b]) => a - b).map(([status, n]) => `${n}x${status}`).join(' ');

test('parallel wrong guesses (security review of 31f699e): 14 at once still get 5 password checks, as 14 in a row do', async () => {
  // Every gate runs before any sign-in, so no refusal row exists yet when the 6th request meets the gate: the tries
  // that have not proved right count as wrong.
  let f = sqlFake(); f.holdSignIns(14);
  const guess = n => request({ current_password: `wrong-guess-${n}`, new_password: chosen });
  const parallel = await Promise.all(Array.from({ length: 14 }, (_, n) => run(f, guess(n))));
  assert.equal(statuses(parallel), '5x403 9x429');
  assert.deepEqual([f.auth.signIns, f.count('attempt'), f.count('refused')], [5, 5, 5], 'five sign-ins, five try rows, five refusal rows');
  // The same in a row: 5 wrong, then 429, the card included.
  f = sqlFake();
  const inRow = [];
  for (let n = 0; n < 6; n += 1) inRow.push((await run(f, guess(n))).status);
  inRow.push((await run(f, request())).status);
  assert.deepEqual(inRow, [403, 403, 403, 403, 403, 429, 429]);
  assert.equal(f.auth.signIns, 5);
});

test('a right current password takes no wrong one back, and adds none: 4 wrong, the card, then one more wrong, then 429', async () => {
  const f = sqlFake(); f.auth.update = 'fail'; // Auth never applies, so the card keeps working and every try is a new change
  const results = [];
  for (let n = 0; n < 4; n += 1) results.push((await run(f, request({ current_password: `wrong-guess-${n}`, new_password: chosen }))).status);
  results.push((await run(f, request())).status); // the card: right, so its try is not a wrong one (409: Auth failed)
  // The change is open now, so a wrong current password is followed by a check of the new one: its own try, and the 5th wrong.
  results.push((await run(f, request({ current_password: 'wrong-guess-4', new_password: other }))).status);
  results.push((await run(f, request())).status);
  assert.deepEqual(results, [403, 403, 403, 403, 409, 429, 429]);
  assert.deepEqual([f.count('attempt'), f.count('started'), f.auth.signIns], [6, 1, 6]);
});

test('an open change and parallel {guess, guess} pairs: every password check is one try, so still at most 5 wrong checks', async () => {
  const f = sqlFake(); f.auth.update = 'fail';
  let r = await run(f, request()); // {card -> chosen}: the Auth update fails without applying; the change stays open
  assert.deepEqual([r.status, f.db.flag, f.auth.password], [409, true, card]);
  const before = f.auth.signIns; f.holdSignIns(12);
  const pairs = Array.from({ length: 12 }, (_, n) => request({ current_password: `wrong-guess-${n}`, new_password: `wrong-guess-new-${n}` }));
  const results = await Promise.all(pairs.map(req => run(f, req)));
  assert.equal(statuses(results), '12x429', 'five pass the first gate; their second check meets a full gate');
  assert.equal(f.auth.signIns - before, 5, 'five password checks, not ten or eighteen');
  assert.deepEqual([f.count('attempt'), f.count('refused'), f.db.flag, f.auth.password], [6, 5, true, card]);
  // After a lost reply the resend still completes (two tries, both within the limits).
  const g = sqlFake(); g.auth.update = 'lost';
  assert.equal((await run(g, request())).status, 409);
  g.auth.update = 'ok';
  r = await run(g, request());
  assert.deepEqual([r.status, g.db.flag, g.count('attempt'), g.count('started'), g.count('changed')], [200, false, 3, 1, 1]);
});

test("Relief's probe (P2 #1): after an Auth update that failed without applying, {current: any text, new: the card} never clears the flag", async () => {
  const f = sqlFake(); f.auth.update = 'fail';
  let r = await run(f, request({ current_password: card, new_password: chosen }));
  assert.deepEqual([r.status, r.body], [409, { error: 'operation_failed' }]);
  assert.deepEqual([f.db.flag, f.auth.password, f.count('started')], [true, card, 1], 'nothing changed, and the change stays open');
  f.auth.update = 'ok';
  r = await run(f, request({ current_password: 'any-wrong-guess', new_password: card }));
  assert.deepEqual([r.status, r.body], [403, { error: 'current_password_incorrect' }]);
  assert.equal(f.db.flag, true, 'the flag stays raised');
  assert.equal(f.auth.password, card, 'the card still signs in');
  assert.deepEqual([f.count('refused'), f.count('changed')], [1, 0], 'counted as a wrong current password; nothing recorded');
  // The control: the first form again is a new change with the card, and completes normally.
  r = await run(f, request({ current_password: card, new_password: chosen }));
  assert.deepEqual([r.status, r.body], [200, { ok: true, others_signed_out: true }]);
  assert.deepEqual([f.db.flag, f.auth.password, f.count('changed')], [false, chosen, 1]);
});

test('the probe against the SQL before the fix (any open change recorded) cleared the flag while the card still worked', async () => {
  const f = sqlFake({ fingerprintRule: false }); f.auth.update = 'fail';
  await run(f, request({ current_password: card, new_password: chosen }));
  f.auth.update = 'ok';
  const r = await run(f, request({ current_password: 'any-wrong-guess', new_password: card }));
  assert.deepEqual([r.status, f.db.flag, f.auth.password], [200, false, card], 'the defect this fake reproduces');
});

test('a lost reply after Auth applied the change (a timeout after the write): the same form again completes it, with no second update', async () => {
  const f = sqlFake(); f.auth.update = 'lost';
  let r = await run(f, request());
  assert.deepEqual([r.status, r.body], [409, { error: 'operation_failed' }]);
  assert.deepEqual([f.db.flag, f.auth.password], [true, chosen], 'Auth has the new password; the flag is not cleared yet');
  f.auth.update = 'ok';
  r = await run(f, request());
  assert.deepEqual([r.status, r.body], [200, { ok: true, others_signed_out: true }]);
  assert.deepEqual([f.db.flag, f.count('started'), f.count('changed'), f.count('refused')], [false, 1, 1, 0]);
});

test('other devices: a failed sign-out says so; a session already ended by the password change counts as signed out', async () => {
  let f = fixture({ signOut: { data: null, error: { name: 'AuthApiError', status: 500, message: 'private' } } });
  assert.deepEqual((await run(f)).body, { ok: true, others_signed_out: false });
  f = fixture({ signOut: 'throw' });
  assert.deepEqual((await run(f)).body, { ok: true, others_signed_out: false });
  f = fixture({ signOut: { data: null, error: { name: 'AuthSessionMissingError', status: 400, message: 'private' } } });
  assert.deepEqual((await run(f)).body, { ok: true, others_signed_out: true });
});

test('a caller without an Auth email is refused before the gate counts a try, and before any password check', async () => {
  const f = fixture({ user: { email: undefined } });
  const r = await run(f);
  assert.deepEqual([r.status, r.body], [409, { error: 'operation_failed' }]);
  assert.deepEqual(names(f.calls), ['getUser', 'from', 'from']);
  assert.equal(f.verifiers.length, 0);
});

test('no reply ever contains a password or a provider message, and nothing is logged with a password', () => {
  assert.ok(replies.length > 40);
  for (const text of replies) {
    for (const secret of [card, chosen, other, 'garden-99', 'private', 'Password is known', 'Password reset since']) assert.ok(!text.includes(secret), `${secret} in ${text}`);
  }
  for (const line of consoleLines) {
    for (const secret of [card, chosen, other, 'garden-99', 'short1', 'any-wrong-guess']) assert.ok(!line.includes(secret), 'a password was logged');
  }
});
