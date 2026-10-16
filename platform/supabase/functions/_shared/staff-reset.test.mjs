// reset-staff-password (C4): pure checks with fake clients. Synthetic values only; no backend is contacted.
//   node --test supabase/functions/_shared/staff-reset.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { inspect } from 'node:util';
import * as core from './auth-core.mjs';
import { createStaffResetHandler } from './staff-reset.mjs';

const admin = '00000000-0000-4000-8000-00000000a001';
const teacher = '00000000-0000-4000-8000-00000000b002';
const orgA = '11111111-1111-4111-8111-111111111111';
const orgB = '22222222-2222-4222-8222-222222222222';
const teacherEmail = 'synthetic.teacher@example.test';
const origins = 'http://127.0.0.1:5175';
const cards = ['RESETCARD234', 'RESETCARD567']; // what the fake generator hands out, in order
const resetId = 41; // the account.password_reset row ID that mark_staff_password_temporary returns
const jwt = claims => `x.${Buffer.from(JSON.stringify(claims)).toString('base64url')}.y`;
const token = jwt({ sub: admin, aal: 'aal1' });
const replies = []; // every body sent back, checked for passwords at the end
// Every console line written while this file runs (the handler included), checked at the end: the card is never logged.
const consoleLines = [];
for (const method of ['log', 'info', 'warn', 'error', 'debug', 'trace']) {
  const original = console[method].bind(console);
  console[method] = (...args) => { consoleLines.push(args.map(arg => typeof arg === 'string' ? arg : inspect(arg, { depth: 6 })).join(' ')); original(...args); };
}

const request = (body = { user_id: teacher }, { headers = {}, method = 'POST', raw } = {}) =>
  new Request('http://localhost/reset-staff-password', {
    method, headers: { 'content-type': 'application/json', authorization: `Bearer ${token}`, ...headers },
    body: method === 'GET' || method === 'OPTIONS' ? undefined : raw ?? JSON.stringify(body),
  });

/**
 * A fake service client. `profiles` maps an ID to its profile row (absent = no row); `roles` maps an ID to its
 * user_roles rows [{role, org_id}]. Each read, RPC and Auth call is recorded in `calls`, in order.
 */
function fixture({
  authError = false, user = {}, profiles = {}, roles = {}, readError = null, account = {}, accountResult = null,
  mark = { data: resetId, error: null }, update = { data: { user: { id: teacher } }, error: null }, cardPassword = 'fake',
  done = { data: null, error: null },
} = {}) {
  const calls = []; let issued = 0;
  const people = { [admin]: { id: admin, org_id: orgA, status: 'active' }, [teacher]: { id: teacher, org_id: orgA, status: 'active' }, ...profiles };
  const roleRows = { [admin]: [{ role: 'admin', org_id: orgA }, { role: 'teacher', org_id: orgA }], [teacher]: [{ role: 'teacher', org_id: orgA }], ...roles };
  const client = {
    auth: {
      getUser: async value => { calls.push(['getUser', value === token]); return authError ? { data: { user: null }, error: { message: 'private provider text' } } : { data: { user: { id: admin, email: 'synthetic.admin@example.test', ...user } }, error: null }; },
      admin: {
        getUserById: async who => {
          calls.push(['getUserById', who]);
          return accountResult ?? { data: { user: { id: who, email: teacherEmail, banned_until: null, ...account } }, error: null };
        },
        updateUserById: async (who, attributes) => { calls.push(['update', who, attributes]); return update; },
      },
    },
    rpc: async (name, args) => {
      calls.push(['rpc', name, args]);
      if (name === 'mark_staff_password_temporary') return mark;
      if (name === 'staff_password_reset_done') { if (done === 'throw') throw new Error('private'); return done; }
      return { error: { message: 'unknown' } };
    },
    from: table => {
      const filters = {};
      const result = () => {
        calls.push(['from', table, { ...filters }]);
        if (readError === table || readError === `${table}:${filters.id ?? filters.user_id}`) return { data: null, error: { message: 'private' } };
        if (table === 'profiles') return { data: people[filters.id] ?? null, error: null };
        let rows = roleRows[filters.user_id] ?? [];
        if (filters.org_id) rows = rows.filter(row => row.org_id === filters.org_id);
        return { data: rows.map(row => filters.org_id ? { role: row.role } : row), error: null };
      };
      const query = {
        select: () => query,
        eq: (column, value) => { filters[column] = value; return query; },
        maybeSingle: async () => result(),
        then: (resolve, reject) => Promise.resolve(result()).then(resolve, reject),
      };
      return query;
    },
  };
  const generator = () => { calls.push(['card']); return cards[issued++ % cards.length]; };
  const settings = cardPassword === 'fake' ? { origins, cardPassword: generator } : cardPassword === 'default' ? { origins } : { origins, cardPassword };
  return { client, calls, handler: createStaffResetHandler(client, settings) };
}
async function run(f, req = request()) {
  const response = await f.handler(req);
  const text = response.status === 204 ? '' : await response.text();
  replies.push(text);
  return { status: response.status, body: text ? JSON.parse(text) : null, response, text };
}
const names = calls => calls.map(call => call[0] === 'rpc' ? call[1] : call[0] === 'from' ? `from:${call[1]}` : call[0]);
const noWrite = calls => !calls.some(call => call[0] === 'rpc' || call[0] === 'update' || call[0] === 'card');

test('the happy path, in the exact order: caller, body, target reads, the flag, the card, Auth, done; the card is returned once', async () => {
  const f = fixture();
  const { status, body, response, text } = await run(f);
  assert.equal(status, 200);
  assert.deepEqual(body, { ok: true, card: { user_id: teacher, email: teacherEmail, temporary_password: cards[0] } });
  assert.equal(response.headers.get('Cache-Control'), 'no-store');
  assert.equal(text.split(cards[0]).length - 1, 1, 'the password appears once in the reply');
  assert.deepEqual(f.calls, [
    ['getUser', true],
    ['from', 'profiles', { id: admin }], ['from', 'user_roles', { user_id: admin, org_id: orgA }],
    ['from', 'profiles', { id: teacher }], ['from', 'user_roles', { user_id: teacher }],
    ['getUserById', teacher],
    ['rpc', 'mark_staff_password_temporary', { p_actor: admin, p_user: teacher }],
    ['card'],
    ['update', teacher, { password: cards[0] }],
    ['rpc', 'staff_password_reset_done', { p_actor: admin, p_user: teacher, p_reset: resetId }],
  ]);
});

test('a second reset makes a new card; an upper-case UUID is the same person', async () => {
  const f = fixture();
  assert.equal((await run(f)).body.card.temporary_password, cards[0]);
  const r = await run(f, request({ user_id: teacher.toUpperCase() }));
  assert.deepEqual(r.body.card, { user_id: teacher, email: teacherEmail, temporary_password: cards[1] });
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

test('the card generator: without one the function refuses with no call; the default is auth-core cardPassword()', async () => {
  // The default wiring (the Edge entry passes no generator): refused only on a tree without auth-core cardPassword.
  let f = fixture({ cardPassword: 'default' });
  const r = await run(f);
  if (typeof core.cardPassword === 'function') {
    // relief/migration-edge is merged: 12 characters from the card alphabet, one generated per reset.
    assert.equal(r.status, 200);
    assert.match(r.body.card.temporary_password, /^[ABCDEFGHJKLMNPQRSTUVWXYZ23456789]{12}$/);
    assert.deepEqual(names(f.calls).slice(-3), ['mark_staff_password_temporary', 'update', 'staff_password_reset_done']);
    assert.equal(f.calls.find(call => call[0] === 'update')[2].password, r.body.card.temporary_password);
  } else {
    // Before relief/migration-edge (58b7c7e) is merged, auth-core has no cardPassword: fail closed, nothing called.
    assert.deepEqual([r.status, r.body], [500, { error: 'server_configuration' }]);
    assert.deepEqual(f.calls, []);
  }
  f = fixture({ cardPassword: 'not a function' });
  assert.deepEqual([(await run(f)).status, f.calls], [500, []], 'a setting that is not a function is refused too');
  // The generator is checked on every POST, after CORS, OPTIONS and the method (none of which calls anything).
  f = fixture({ cardPassword: 'not a function' });
  let other = await run(f, request(undefined, { method: 'OPTIONS', headers: { origin: origins } }));
  assert.deepEqual([other.status, f.calls], [204, []], 'a preflight is still answered');
  other = await run(f, request(undefined, { method: 'GET' }));
  assert.deepEqual([other.status, other.body, f.calls], [405, { error: 'method_not_allowed' }, []], 'a GET is still 405');
  other = await run(f, request(undefined, { headers: { origin: 'http://127.0.0.1:5175.evil' } }));
  assert.deepEqual([other.status, other.body, f.calls], [403, { error: 'origin_not_allowed' }, []], 'a foreign origin is still 403');
});

test('a malformed request body is refused after getUser and before any read', async () => {
  for (const [req, status, error] of [
    [request(undefined, { headers: { 'content-type': 'text/plain' } }), 415, 'json_required'],
    [request(undefined, { raw: 'not json' }), 400, 'invalid_json'],
    [request(undefined, { raw: '[]' }), 400, 'invalid_json'],
    [request(undefined, { raw: JSON.stringify({ user_id: 'x'.repeat(33000) }) }), 413, 'request_too_large'],
  ]) {
    const f = fixture(); const r = await run(f, req);
    assert.deepEqual([r.status, r.body], [status, { error }], error);
    assert.deepEqual(names(f.calls), ['getUser']);
  }
});

test('only an active admin: every other caller is 403 admin_required before any target read', async () => {
  const cases = [
    [{ profiles: { [admin]: undefined } }, ['from:profiles']],
    [{ profiles: { [admin]: { id: admin, org_id: orgA, status: 'frozen' } } }, ['from:profiles']],
    [{ profiles: { [admin]: { id: admin, org_id: orgA, status: 'roster_only' } } }, ['from:profiles']],
    [{ roles: { [admin]: [{ role: 'teacher', org_id: orgA }] } }, ['from:profiles', 'from:user_roles']],
    [{ roles: { [admin]: [{ role: 'student', org_id: orgA }] } }, ['from:profiles', 'from:user_roles']],
    [{ roles: { [admin]: [{ role: 'parent', org_id: orgA }] } }, ['from:profiles', 'from:user_roles']],
    [{ roles: { [admin]: [] } }, ['from:profiles', 'from:user_roles']],
    // An admin of school B whose profile is in school A is no admin here.
    [{ roles: { [admin]: [{ role: 'admin', org_id: orgB }, { role: 'teacher', org_id: orgA }] } }, ['from:profiles', 'from:user_roles']],
  ];
  for (const [options, reads] of cases) {
    const f = fixture(options); const r = await run(f);
    assert.deepEqual([r.status, r.body], [403, { error: 'admin_required' }], JSON.stringify(options));
    assert.deepEqual(names(f.calls), ['getUser', ...reads], JSON.stringify(options));
  }
  // A non-admin with a malformed body still gets admin_required: the body says nothing to a non-admin.
  const f = fixture({ roles: { [admin]: [{ role: 'teacher', org_id: orgA }] } });
  assert.deepEqual((await run(f, request({ user_id: 'nope' }))).body, { error: 'admin_required' });
  for (const readError of ['profiles', 'user_roles']) {
    const g = fixture({ readError }); const r = await run(g);
    assert.deepEqual([r.status, r.body], [409, { error: 'operation_failed' }], readError); assert.ok(noWrite(g.calls));
  }
});

test('a verified MFA factor needs an aal2 session (Phase 2 TOTP)', async () => {
  let f = fixture({ user: { factors: [{ status: 'verified', factor_type: 'totp' }] } }); let r = await run(f);
  assert.deepEqual([r.status, r.body], [403, { error: 'mfa_required' }]); assert.deepEqual(names(f.calls), ['getUser', 'from:profiles', 'from:user_roles']);
  f = fixture({ user: { factors: [{ status: 'verified' }] } });
  r = await run(f, request(undefined, { headers: { authorization: `Bearer ${jwt({ sub: admin, aal: 'aal2' })}` } }));
  assert.equal(r.status, 200);
  f = fixture({ user: { factors: [{ status: 'unverified' }] } });
  assert.equal((await run(f)).status, 200, 'an unverified factor does not count');
});

test('the body is exactly {user_id} with a UUID: 400 invalid_request after the caller check and before any target read', async () => {
  for (const body of [{}, { user_id: 'not-a-uuid' }, { user_id: 12345 }, { user_id: null }, { student_id: teacher },
    { user_id: teacher, password: 'chosen-by-admin' }, { user_id: `${teacher} ` }]) {
    const f = fixture(); const r = await run(f, request(body));
    assert.deepEqual([r.status, r.body], [400, { error: 'invalid_request' }], JSON.stringify(body));
    assert.deepEqual(names(f.calls), ['getUser', 'from:profiles', 'from:user_roles'], JSON.stringify(body));
  }
});

test('every target refusal is 403 account_not_eligible, before any write, the flag or a card', async () => {
  const other = '00000000-0000-4000-8000-00000000c003';
  const cases = [
    ['the caller', {}, { user_id: admin }, []],
    ['the caller, upper case', {}, { user_id: admin.toUpperCase() }, []],
    ['no profile', {}, { user_id: other }, ['from:profiles']],
    ['another school', { profiles: { [teacher]: { id: teacher, org_id: orgB, status: 'active' } }, roles: { [teacher]: [{ role: 'teacher', org_id: orgB }] } }, undefined, ['from:profiles']],
    ['roster_only', { profiles: { [teacher]: { id: teacher, org_id: orgA, status: 'roster_only' } }, roles: { [teacher]: [{ role: 'student', org_id: orgA }] } }, undefined, ['from:profiles']],
    ['no role', { roles: { [teacher]: [] } }, undefined, ['from:profiles', 'from:user_roles']],
    ['a parent only in another school', { roles: { [teacher]: [{ role: 'parent', org_id: orgB }] } }, undefined, ['from:profiles', 'from:user_roles']],
    ['a teacher only in another school', { roles: { [teacher]: [{ role: 'teacher', org_id: orgB }] } }, undefined, ['from:profiles', 'from:user_roles']],
    ['a teacher and admin (Owner (a))', { roles: { [teacher]: [{ role: 'teacher', org_id: orgA }, { role: 'admin', org_id: orgA }] } }, undefined, ['from:profiles', 'from:user_roles']],
    ['a teacher here, admin elsewhere', { roles: { [teacher]: [{ role: 'teacher', org_id: orgA }, { role: 'admin', org_id: orgB }] } }, undefined, ['from:profiles', 'from:user_roles']],
    ['a teacher and a pupil', { roles: { [teacher]: [{ role: 'teacher', org_id: orgA }, { role: 'student', org_id: orgA }] } }, undefined, ['from:profiles', 'from:user_roles']],
    ['no Auth email', { account: { email: '' } }, undefined, ['from:profiles', 'from:user_roles', 'getUserById']],
    ['no Auth email at all', { account: { email: undefined } }, undefined, ['from:profiles', 'from:user_roles', 'getUserById']],
    // An active profile with a ban in force: an unfinished pause or resume, not a paused teacher.
    ['banned in Auth, profile active', { account: { banned_until: new Date(Date.now() + 3600e3).toISOString() } }, undefined, ['from:profiles', 'from:user_roles', 'getUserById']],
    // A pause never opens the other refusals: the school, the roles and the email still count.
    ['paused, another school', { profiles: { [teacher]: { id: teacher, org_id: orgB, status: 'frozen' } }, roles: { [teacher]: [{ role: 'teacher', org_id: orgB }] } }, undefined, ['from:profiles']],
    ['paused, a teacher and admin', { profiles: { [teacher]: { id: teacher, org_id: orgA, status: 'frozen' } }, roles: { [teacher]: [{ role: 'teacher', org_id: orgA }, { role: 'admin', org_id: orgA }] } }, undefined, ['from:profiles', 'from:user_roles']],
    ['paused, a teacher and a pupil', { profiles: { [teacher]: { id: teacher, org_id: orgA, status: 'frozen' } }, roles: { [teacher]: [{ role: 'teacher', org_id: orgA }, { role: 'student', org_id: orgA }] } }, undefined, ['from:profiles', 'from:user_roles']],
    ['paused, no Auth email', { profiles: { [teacher]: { id: teacher, org_id: orgA, status: 'frozen' } }, account: { email: '', banned_until: '2126-09-30T00:00:00Z' } }, undefined, ['from:profiles', 'from:user_roles', 'getUserById']],
  ];
  for (const [label, options, body, reads] of cases) {
    const f = fixture(options); const r = await run(f, request(body));
    assert.deepEqual([r.status, r.body], [403, { error: 'account_not_eligible' }], label);
    assert.deepEqual(names(f.calls), ['getUser', 'from:profiles', 'from:user_roles', ...reads], label);
    assert.ok(noWrite(f.calls), label);
  }
  const f = fixture({ account: { banned_until: new Date(Date.now() - 3600e3).toISOString() } });
  assert.equal((await run(f)).status, 200, 'a ban that has ended does not count');
});

test('a paused teacher gets a new card (lost phone: New card, then Resume); the Auth update sends the password only, so the ban stays', async () => {
  // freeze-account: profile 'frozen', then ban_duration 876000h (about 100 years). Claude's decision, TEAM_CHAT 07:50.
  for (const [label, account] of [
    ['paused and banned', { banned_until: new Date(Date.now() + 876000 * 3600e3).toISOString() }],
    ['paused, the ban not (yet) written', { banned_until: null }],
  ]) {
    const f = fixture({ profiles: { [teacher]: { id: teacher, org_id: orgA, status: 'frozen' } }, account });
    const r = await run(f);
    assert.deepEqual([r.status, r.body], [200, { ok: true, card: { user_id: teacher, email: teacherEmail, temporary_password: cards[0] } }], label);
    assert.deepEqual(names(f.calls), ['getUser', 'from:profiles', 'from:user_roles', 'from:profiles', 'from:user_roles', 'getUserById',
      'mark_staff_password_temporary', 'card', 'update', 'staff_password_reset_done'], label);
    // Exactly {password}: no ban_duration (GoTrue changes a ban only when it is sent), nothing else about the account.
    const update = f.calls.find(call => call[0] === 'update');
    assert.deepEqual(update, ['update', teacher, { password: cards[0] }], label);
    assert.deepEqual(Object.keys(update[2]), ['password'], label);
  }
});

test('a target read that fails is 409 operation_failed with no write', async () => {
  for (const [label, options] of [
    ['profiles', { readError: `profiles:${teacher}` }], ['roles', { readError: `user_roles:${teacher}` }],
    ['Auth read error', { accountResult: { data: { user: null }, error: { status: 500, message: 'private' } } }],
    ['Auth user not found', { accountResult: { data: { user: null }, error: { status: 404, code: 'user_not_found', message: 'private' } } }],
    ['Auth returns someone else', { accountResult: { data: { user: { id: admin, email: teacherEmail } }, error: null } }],
  ]) {
    const f = fixture(options); const r = await run(f);
    assert.deepEqual([r.status, r.body], [409, { error: 'operation_failed' }], label);
    assert.ok(noWrite(f.calls), label);
  }
});

test('the flag comes first: 42501 is 403 account_not_eligible, 55006 (a change in flight) 409 try_again, any other error or no reset ID 409; Auth is never called', async () => {
  for (const [mark, status, error] of [
    [{ data: null, error: { code: '42501', message: 'Account access denied' } }, 403, 'account_not_eligible'],
    [{ data: null, error: { code: '55006', message: 'Password change in progress' } }, 409, 'try_again'],
    [{ data: null, error: { code: 'XX000', message: 'private' } }, 409, 'operation_failed'],
    [{ data: null, error: { code: '40P01', message: 'private' } }, 409, 'operation_failed'],
    [{ data: null, error: null }, 409, 'operation_failed'],
    [{ data: '41', error: null }, 409, 'operation_failed'],
    [{ data: 0, error: null }, 409, 'operation_failed'],
    [{ data: 4.5, error: null }, 409, 'operation_failed'],
  ]) {
    const f = fixture({ mark }); const r = await run(f);
    const label = mark.error?.code ?? JSON.stringify(mark.data);
    assert.deepEqual([r.status, r.body], [status, { error }], label);
    assert.deepEqual(names(f.calls).slice(-2), ['getUserById', 'mark_staff_password_temporary'], label);
    assert.ok(!names(f.calls).includes('update') && !names(f.calls).includes('card'), 'no card and no Auth update');
  }
});

test('the done record is best effort: when it fails or throws, the card is still the password and is still returned', async () => {
  for (const done of [{ data: null, error: { code: '22023', message: 'Unknown password reset' } }, 'throw']) {
    const f = fixture({ done }); const r = await run(f);
    assert.deepEqual([r.status, r.body], [200, { ok: true, card: { user_id: teacher, email: teacherEmail, temporary_password: cards[0] } }], String(done));
    assert.deepEqual(names(f.calls).slice(-3), ['card', 'update', 'staff_password_reset_done']);
  }
});

test('an Auth update error after the flag is 409 operation_failed, with no card in the reply; the flag stays raised and no done row is written', async () => {
  for (const update of [
    { data: { user: null }, error: { name: 'AuthWeakPasswordError', code: 'weak_password', status: 422, message: 'private provider text', reasons: ['pwned'] } },
    { data: { user: null }, error: { name: 'AuthApiError', status: 500, message: 'private provider text' } },
    { data: { user: null }, error: { name: 'AuthRetryableFetchError', status: 0, message: 'private' } },
  ]) {
    const f = fixture({ update }); const r = await run(f);
    assert.deepEqual([r.status, r.body], [409, { error: 'operation_failed' }], update.error.name);
    assert.deepEqual(names(f.calls).slice(-3), ['mark_staff_password_temporary', 'card', 'update']);
    assert.equal(f.calls.filter(call => call[0] === 'rpc').length, 1, 'nothing clears or reverts the flag');
  }
});

test('an exception anywhere is a plain 500 operation_failed with no provider text', async () => {
  const f = fixture();
  f.client.auth.admin.updateUserById = async () => { throw new Error('private network text'); };
  const r = await run(f);
  assert.deepEqual([r.status, r.body], [500, { error: 'operation_failed' }]);
});

test('no reply but the success carries the card, no reply carries a provider message, and nothing is logged with a card', () => {
  assert.ok(replies.length > 50);
  const withCard = replies.filter(text => cards.some(card => text.includes(card)));
  for (const text of withCard) assert.equal(JSON.parse(text).ok, true, 'only a 200 carries a card');
  for (const text of replies) {
    for (const secret of ['private', 'chosen-by-admin', 'Account access denied', 'Password change in progress', 'Unknown password reset']) {
      assert.ok(!text.includes(secret), `${secret} in ${text}`);
    }
  }
  for (const line of consoleLines) {
    for (const card of cards) assert.ok(!line.includes(card), 'a card password was logged');
  }
});


test('same-school parent gets a replacement card through the same audited reset sequence', async () => {
  const f = fixture({ roles: { [teacher]: [{ role: 'parent', org_id: orgA }] }, account: { email: 'parent@example.test' } });
  const r = await run(f);
  assert.equal(r.status, 200);
  assert.equal(r.body.card.email, 'parent@example.test');
  assert.deepEqual(names(f.calls).slice(-4), ['mark_staff_password_temporary', 'card', 'update', 'staff_password_reset_done']);
  assert.deepEqual(f.calls.find(c => c[0] === 'update')[2], {password: cards[0]});
});
test('parent recovery retains mixed-role, cross-school, inactive, ban and in-flight guards', async () => {
  const parent = {role: 'parent', org_id: orgA};
  for (const extra of ['admin', 'student', 'teacher']) {
    const f = fixture({roles: {[teacher]: [parent, {role: extra, org_id: orgB}]}});
    assert.equal((await run(f)).status, 403); assert.ok(noWrite(f.calls));
  }
  for (const patch of [
    {profiles: {[teacher]: {id: teacher, org_id: orgB, status: 'active'}}},
    {profiles: {[teacher]: {id: teacher, org_id: orgA, status: 'roster_only'}}},
    {account: {banned_until: '2126-01-01T00:00:00Z'}},
  ]) {
    const f = fixture({roles: {[teacher]: [parent]}, ...patch});
    assert.equal((await run(f)).status, 403); assert.ok(noWrite(f.calls));
  }
  const pending = fixture({roles: {[teacher]: [parent]}, mark: {error: {code: '55006'}}});
  assert.deepEqual((await run(pending)).body, {error: 'try_again'});
  assert.ok(!pending.calls.some(c => c[0] === 'update' || c[0] === 'card'));
});
