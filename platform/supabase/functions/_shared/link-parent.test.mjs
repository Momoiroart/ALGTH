// link-parent (Owner #10775 / #11777): admin makes or finds a parent account and links it to a pupil in one call.
// Fakes only, no backend: node --test supabase/functions/_shared/link-parent.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { CARD_ALPHABET } from './auth-core.mjs';
import { createHandler } from './handler.mjs';

const actorId = '11111111-1111-4111-8111-111111111111', org = '22222222-2222-4222-8222-222222222222';
const pupil = '33333333-3333-4333-8333-333333333333', parent = '44444444-4444-4444-8444-444444444444';
const requestId = '55555555-5555-4555-8555-555555555555';
const on = { origins: 'http://127.0.0.1:5175', studentDomain: 'students.algorithmics.local', directParentLinks: true, parentConsentVersion: 'synthetic-tester-v1' };
const call = (body, headers = {}) => new Request('http://localhost/link-parent', { method: 'POST',
  headers: { 'content-type': 'application/json', authorization: 'Bearer synthetic', ...headers }, body: JSON.stringify(body) });
const good = (extra = {}) => ({ request_id: requestId, student_id: pupil, email: ' Parent.New@Example.test ', consent: true, ...extra });

/** A fake service client: `lookup` answers admin_parent_lookup, `link` answers admin_link_parent. */
function fake({ roles = ['admin'], pupilOrg = org, pupilStatus = 'active', pupilRoles = ['student'], lookup = { data: null },
  link = { data: { parent_id: parent, created: true, already_linked: false } }, createError = false, deleteError = false, lookups = null } = {}) {
  const calls = []; let lookupN = 0;
  const client = {
    auth: {
      getUser: async () => ({ data: { user: { id: actorId, email: 'admin@example.test' } } }),
      admin: {
        createUser: async (value) => { calls.push(['create', value]); return createError ? { error: { message: 'private' }, data: null } : { data: { user: { id: parent } } }; },
        updateUserById: async (...args) => { calls.push(['update', ...args]); return { data: { user: { id: args[0] } } }; },
        deleteUser: async (id) => { calls.push(['delete', id]); return deleteError ? { error: { message: 'private' } } : { data: {} }; },
      },
    },
    rpc: async (name, args) => {
      calls.push(['rpc', name, args]);
      if (name === 'admin_parent_lookup') return lookups ? lookups[lookupN++] : lookup;
      if (name === 'admin_link_parent') return typeof link === 'function' ? link(args) : link;
      return { data: null };
    },
    from: (table) => {
      const filters = {};
      const q = { select: () => q, eq: (k, v) => { filters[k] = v; return q; },
        single: async () => result(true), maybeSingle: async () => result(true), then: (res, rej) => Promise.resolve(result(false)).then(res, rej) };
      function result() {
        if (table === 'profiles') return filters.id === actorId ? { data: { id: actorId, org_id: org, status: 'active' } } : { data: { status: pupilStatus } };
        if (table === 'user_roles') return { data: (filters.user_id === actorId ? roles : pupilRoles).map((role) => ({ role })) };
        if (table === 'student_profiles') return { data: { user_id: pupil, org_id: pupilOrg } };
        return { data: [] };
      }
      return q;
    },
  };
  return { client, calls };
}
const run = async (f, body, settings = on) => {
  const res = await createHandler('link-parent', f.client, settings)(call(body));
  return { status: res.status, json: await res.json() };
};
const writes = (calls) => calls.filter(([kind, name]) => kind === 'create' || kind === 'update' || kind === 'delete' || name === 'admin_link_parent');

test('a new parent: one Auth user, confirmed, owned by this request; linked; one card that works at once', async () => {
  const f = fake();
  const { status, json } = await run(f, good({ name: ' Khun Synthetic ', phone: '081-234-5678', line_id: 'synthetic.line' }));
  assert.equal(status, 200);
  assert.equal(json.created, true);
  assert.equal(json.card.email, 'parent.new@example.test');
  assert.equal(json.card.user_id, parent);
  assert.equal(json.card.temporary_password.length, 12);
  assert.ok([...json.card.temporary_password].every((c) => CARD_ALPHABET.includes(c)));
  const create = f.calls.find(([k]) => k === 'create')[1];
  assert.equal(create.email, 'parent.new@example.test');
  assert.equal(create.email_confirm, true);
  assert.equal(create.password, json.card.temporary_password);
  assert.deepEqual(create.app_metadata, { parent_link_request: requestId, parent_link_actor: actorId, parent_link_org: org });
  const link = f.calls.find(([, n]) => n === 'admin_link_parent')[2];
  assert.deepEqual(link, { p_actor: actorId, p_request: requestId, p_student: pupil, p_parent: parent,
    p_name: 'Khun Synthetic', p_phone: '081-234-5678', p_line: 'synthetic.line', p_consent: 'synthetic-tester-v1' });
});

test('an existing parent of the school: linked, no new account, no password change, no card', async () => {
  const f = fake({ lookup: { data: { user_id: parent, created: false } }, link: { data: { parent_id: parent, created: false, already_linked: false } } });
  const { status, json } = await run(f, good());
  assert.equal(status, 200);
  assert.deepEqual([json.parent_id, json.created, json.card], [parent, false, null]);
  assert.ok(!f.calls.some(([k]) => k === 'create' || k === 'update'));
});

test('a retry after a lost reply reuses the account this request made and gives it a fresh card', async () => {
  const f = fake({ lookup: { data: { user_id: parent, created: true } }, link: { data: { parent_id: parent, created: true, already_linked: true } } });
  const { status, json } = await run(f, good());
  assert.equal(status, 200);
  assert.ok(!f.calls.some(([k]) => k === 'create'));
  const update = f.calls.find(([k]) => k === 'update');
  assert.equal(update[1], parent);
  assert.equal(update[2].password, json.card.temporary_password);
});

test('staff, pupil, paused or other-school accounts are one refusal, before any write', async () => {
  const f = fake({ lookup: { error: { code: '42501', message: 'Account not eligible' } } });
  const { status, json } = await run(f, good());
  assert.equal(status, 409);
  assert.deepEqual(json, { error: 'parent_unavailable' });
  assert.deepEqual(writes(f.calls), []);
});

test('only an admin may link (teachers read only, Q6 a)', async () => {
  for (const roles of [['teacher'], ['parent'], ['student']]) {
    const f = fake({ roles });
    const { status, json } = await run(f, good());
    assert.equal(status, 403);
    assert.equal(json.error, 'admin_required');
    assert.deepEqual(f.calls, []);
  }
});

test('the switch must be on, with a consent version', async () => {
  for (const settings of [{ ...on, directParentLinks: false }, { ...on, parentConsentVersion: '' }]) {
    const f = fake();
    const { status, json } = await run(f, good(), settings);
    assert.equal(status, 409);
    assert.equal(json.error, 'direct_parent_link_disabled');
    assert.deepEqual(f.calls, []);
  }
});

test('the consent tick is required', async () => {
  for (const consent of [false, undefined, 'yes']) {
    const f = fake();
    const { status, json } = await run(f, good({ consent }));
    assert.equal(status, 400);
    assert.equal(json.error, 'parent_consent_required');
    assert.deepEqual(f.calls, []);
  }
});

test('pupil and no-login addresses are never a parent sign-in', async () => {
  for (const address of ['kid@students.algorithmics.local', 'x@nologin.algorithmics.invalid', 'x@sub.nologin.algorithmics.invalid']) {
    const f = fake();
    const { status, json } = await run(f, good({ email: address }));
    assert.equal(status, 400);
    assert.equal(json.error, 'adult_email_required');
    assert.deepEqual(f.calls, []);
  }
});

test('bad input is refused before any call', async () => {
  for (const body of [good({ email: 'not-an-email' }), good({ student_id: 'x' }), good({ request_id: undefined }),
    good({ phone: 'call me' }), good({ line_id: 'has space' }), good({ name: 'x'.repeat(101) })]) {
    const f = fake();
    const { status } = await run(f, body);
    assert.equal(status, 400);
    assert.deepEqual(writes(f.calls), []);
  }
});

test('another school\'s pupil, or a paused pupil, is refused before any account is made', async () => {
  const other = fake({ pupilOrg: '99999999-9999-4999-8999-999999999999' });
  assert.equal((await run(other, good())).status, 403);
  assert.deepEqual(writes(other.calls), []);
  const paused = fake({ pupilStatus: 'frozen' });
  assert.equal((await run(paused, good())).status, 409);
  assert.deepEqual(writes(paused.calls), []);
});

test('a link refused by the database removes only the account this call made', async () => {
  const f = fake({ link: { error: { code: '42501', message: 'Student unavailable' } } });
  const { status, json } = await run(f, good());
  assert.equal(status, 409);
  assert.deepEqual(json, { error: 'operation_failed' });
  assert.deepEqual(f.calls.filter(([k]) => k === 'delete'), [['delete', parent]]);
  const existing = fake({ lookup: { data: { user_id: parent, created: false } }, link: { error: { code: '42501' } } });
  assert.equal((await run(existing, good())).status, 409);
  assert.ok(!existing.calls.some(([k]) => k === 'delete'), 'an existing parent is never deleted');
});

test('a failed clean-up is reported, never hidden', async () => {
  const f = fake({ link: { error: { code: '42501' } }, deleteError: true });
  const { status, json } = await run(f, good());
  assert.equal(status, 500);
  assert.equal(json.error, 'provision_cleanup_required');
});

test('createUser losing a race to another tab uses the account found on the second look, with no card', async () => {
  const f = fake({ createError: true, lookups: [{ data: null }, { data: { user_id: parent, created: false } }],
    link: { data: { parent_id: parent, created: false, already_linked: true } } });
  const { status, json } = await run(f, good());
  assert.equal(status, 200);
  assert.equal(json.card, null);
  const g = fake({ createError: true, lookups: [{ data: null }, { data: null }] });
  const refused = await run(g, good());
  assert.equal(refused.status, 409);
  assert.equal(refused.json.error, 'account_create_failed');
});

test('replies carry no provider text and no password outside the card', async () => {
  const f = fake({ lookup: { error: { code: 'XX000', message: 'private provider detail' } } });
  const { json } = await run(f, good());
  assert.ok(!JSON.stringify(json).includes('private'));
  const ok = await run(fake(), good());
  const { temporary_password, ...rest } = ok.json.card;
  assert.ok(!JSON.stringify({ ...ok.json, card: rest }).includes(temporary_password));
});
