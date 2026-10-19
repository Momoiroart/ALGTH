// submit-registration (rule 38): pure checks with a fake client and fetch. Synthetic values only; nothing is contacted.
//   node --test supabase/functions/_shared/registration.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { createRegistrationHandler, normalizePhone, normalizeEntry, hmacHex, registrationConfig, clientIp } from './registration.mjs';

const org = '33333333-3333-4333-8333-333333333333';
const course = '44444444-4444-4444-8444-444444444444';
const origins = 'http://127.0.0.1:5175';
const env = { REGISTRATION_OPEN: 'true', REGISTRATION_ORG_ID: org, TURNSTILE_SECRET_KEY: 'synthetic-secret',
  TURNSTILE_SITE_KEY: 'synthetic-site-key', REGISTRATION_HASH_KEY: 'synthetic-hash-key-0123456789abcdef' };
const year = new Date(Date.now() + 7 * 3600000).getUTCFullYear();
const entry = (extra = {}) => ({ email: 'Parent@Example.test', contact_name: '  Synthetic  Parent ', phone: '081-234-5678',
  children: [{ nickname: 'Mali', birth_year: year - 9 }], course_id: course, weekdays: [6, 1], time_band: 'morning',
  consent_version: 'rule38-v1', turnstile_token: 'synthetic-token', ...extra });
// Every submitted value checked against every reply and log line.
const SENSITIVE = ['parent@example.test', 'Parent@Example.test', 'Synthetic', '081-234-5678', '812345678', 'Mali', 'synthetic-token'];

function fixture({ settings = env, turnstile = { success: true }, rpc = { data: 'ok' }, courses = { data: [{ id: course, name: 'Synthetic Course', extra: 1 }] } } = {}) {
  const calls = [], fetches = [], logs = [];
  const client = { rpc: async (name, args) => { calls.push([name, args]); return name === 'registration_courses' ? courses : rpc; } };
  const fetch = async (url, init) => { fetches.push([url, init]);
    return turnstile instanceof Error ? Promise.reject(turnstile) : new Response(JSON.stringify(turnstile), { status: 200 }); };
  const handler = createRegistrationHandler(client, { origins, env: settings, fetch, log: stage => logs.push(stage) });
  return { handler, calls, fetches, logs };
}
const post = (body, headers = {}) => new Request('http://localhost/submit-registration', { method: 'POST',
  headers: { 'content-type': 'application/json', origin: origins, 'x-forwarded-for': '203.0.113.7, 10.0.0.1', ...headers },
  body: typeof body === 'string' ? body : JSON.stringify(body) });
const get = (headers = {}) => new Request('http://localhost/submit-registration', { headers: { origin: origins, ...headers } });
const read = async response => ({ status: response.status, body: await response.json() });
const clean = (...texts) => { for (const t of texts) for (const value of SENSITIVE) assert.ok(!t.includes(value), `leaked ${value}`); };

test('closed by default: GET says closed, POST 503 without any call', async () => {
  for (const settings of [{}, { ...env, REGISTRATION_OPEN: 'yes' }, { ...env, REGISTRATION_HASH_KEY: 'short' },
    { ...env, REGISTRATION_ORG_ID: 'not-a-uuid' }, { ...env, TURNSTILE_SITE_KEY: '' }]) {
    assert.equal(registrationConfig(settings).open, false);
    const f = fixture({ settings });
    assert.deepEqual(await read(await f.handler(get())), { status: 200, body: { open: false } });
    assert.deepEqual(await read(await f.handler(post(entry()))), { status: 503, body: { error: 'closed' } });
    assert.equal(f.calls.length + f.fetches.length, 0);
  }
});

test('GET when open lists courses (id and name only) and the site key', async () => {
  const f = fixture();
  const response = await f.handler(get());
  assert.equal(response.headers.get('access-control-allow-origin'), origins);
  assert.deepEqual(await read(response), { status: 200, body: { open: true, site_key: 'synthetic-site-key', courses: [{ id: course, name: 'Synthetic Course' }] } });
  assert.deepEqual(f.calls, [['registration_courses', { p_org: org }]]);
  const failing = fixture({ courses: { error: { code: 'XX000' } } });
  assert.deepEqual(await read(await failing.handler(get())), { status: 500, body: { error: 'unavailable' } });
});

test('Thai and E.164 phone normalisation', () => {
  const table = [['0812345678', '+66812345678'], ['081-234-5678', '+66812345678'], ['+66 81 234 5678', '+66812345678'],
    ['66812345678', '+66812345678'], ['02 123 4567', '+6621234567'], ['(081) 234.5678', '+66812345678'], ['+44 20 7946 0958', '+442079460958'],
    ['+1 415 555 0100', '+14155550100'], ['081234567', '+6681234567'],
    ['12345', null], ['+66 0812345678', null], ['08123456789', null], ['+6681234', null], ['abc', null], ['081-234-5678x', null],
    ['+0 812345678', null], ['++66812345678', null], ['', null], [66812345678, null], ['0'.repeat(40), null], ['08\u200b12345678', null]];
  for (const [input, expected] of table) assert.equal(normalizePhone(input), expected, String(input));
});

test('normalizeEntry folds names and sorts weekdays; bad shapes are refused', () => {
  const { entry: ok, token } = normalizeEntry(entry({ contact_name: 'Synthe\u0301tic  Parent' }));
  assert.equal(ok.contact_name, 'Synth\u00e9tic Parent'); // NFC + inner spaces folded
  assert.equal(ok.email, 'parent@example.test');
  assert.equal(ok.phone, '+66812345678');
  assert.deepEqual(ok.weekdays, [1, 6]);
  assert.equal(token, 'synthetic-token');
  assert.ok(!('turnstile_token' in ok));
  const bad = [
    { ...entry(), extra: 1 }, (({ phone, ...rest }) => rest)(entry()), entry({ email: 'nope' }), entry({ contact_name: '' }),
    entry({ contact_name: 'x'.repeat(81) }), entry({ contact_name: 'Syn\u200bthetic' }), entry({ contact_name: 'Syn\nthetic' }),
    entry({ children: [] }), entry({ children: Array(5).fill({ nickname: 'Mali', birth_year: year - 9 }) }),
    entry({ children: [{ nickname: 'Mali', birth_year: year - 9, surname: 'X' }] }), entry({ children: [{ nickname: 'x'.repeat(41), birth_year: year - 9 }] }),
    entry({ children: [{ nickname: 'Mali', birth_year: String(year - 9) }] }), entry({ children: [{ nickname: 'Mali', birth_year: year - 1 }] }),
    entry({ children: [{ nickname: 'Mali', birth_year: year - 21 }] }), entry({ course_id: 'x' }), entry({ course_id: undefined }),
    entry({ weekdays: [0] }), entry({ weekdays: [8] }), entry({ weekdays: [1, 1] }), entry({ weekdays: '1' }), entry({ weekdays: [1.5] }),
    entry({ time_band: 'night' }), entry({ consent_version: '' }), entry({ consent_version: 'v 1' }), entry({ turnstile_token: '' }),
    entry({ phone: '12345' }), [], null,
  ];
  for (const body of bad) assert.throws(() => normalizeEntry(body), error => error.status === 400 && error.message === 'invalid', JSON.stringify(body));
  assert.equal(normalizeEntry(entry({ course_id: null, weekdays: [] })).entry.course_id, null);
});

test('bad shapes and bad JSON answer 400 invalid with no call', async () => {
  const f = fixture();
  for (const body of [entry({ phone: 'abc' }), { ...entry(), note: 'free text' }, '{oops', '[]']) {
    assert.deepEqual(await read(await f.handler(post(body))), { status: 400, body: { error: 'invalid' } });
  }
  assert.equal(f.calls.length + f.fetches.length, 0);
});

test('turnstile failure answers 400; an outage answers 500; the RPC is never called', async () => {
  const failed = fixture({ turnstile: { success: false, 'error-codes': ['invalid-input-response'] } });
  assert.deepEqual(await read(await failed.handler(post(entry()))), { status: 400, body: { error: 'invalid' } });
  assert.equal(failed.calls.length, 0);
  const [url, init] = failed.fetches[0];
  assert.equal(url, 'https://challenges.cloudflare.com/turnstile/v0/siteverify');
  assert.equal(init.method, 'POST');
  assert.deepEqual(Object.fromEntries(init.body), { secret: 'synthetic-secret', response: 'synthetic-token', remoteip: '203.0.113.7' });
  const down = fixture({ turnstile: new Error('network') });
  assert.deepEqual(await read(await down.handler(post(entry()))), { status: 500, body: { error: 'unavailable' } });
  assert.deepEqual(down.logs, ['turnstile']);
  assert.equal(down.calls.length, 0);
});

test('ok and limited both answer 202; 22023 answers 400; other errors 500', async () => {
  for (const data of ['ok', 'limited']) {
    const f = fixture({ rpc: { data } });
    assert.deepEqual(await read(await f.handler(post(entry()))), { status: 202, body: { ok: true } });
    const [name, args] = f.calls[0];
    assert.equal(name, 'submit_parent_registration');
    assert.equal(args.p_org, org);
    assert.deepEqual(args.p_entry, { email: 'parent@example.test', contact_name: 'Synthetic Parent', phone: '+66812345678',
      children: [{ nickname: 'Mali', birth_year: year - 9 }], course_id: course, weekdays: [1, 6], time_band: 'morning', consent_version: 'rule38-v1' });
  }
  assert.deepEqual(await read(await fixture({ rpc: { error: { code: '22023' } } }).handler(post(entry()))), { status: 400, body: { error: 'invalid' } });
  for (const rpc of [{ error: { code: '42501', message: 'x' } }, { data: 'surprise' }]) {
    assert.deepEqual(await read(await fixture({ rpc }).handler(post(entry()))), { status: 500, body: { error: 'unavailable' } });
  }
});

test('HMAC keys are hex64, keyed, and differ per kind', async () => {
  const f = fixture();
  await f.handler(post(entry()));
  const { p_ip_key, p_email_key, p_phone_key } = f.calls[0][1];
  for (const key of [p_ip_key, p_email_key, p_phone_key]) assert.match(key, /^[0-9a-f]{64}$/);
  assert.equal(new Set([p_ip_key, p_email_key, p_phone_key]).size, 3);
  assert.equal(p_email_key, await hmacHex(env.REGISTRATION_HASH_KEY, 'email:parent@example.test'));
  assert.equal(p_phone_key, await hmacHex(env.REGISTRATION_HASH_KEY, 'phone:+66812345678'));
  assert.equal(p_ip_key, await hmacHex(env.REGISTRATION_HASH_KEY, 'ip:203.0.113.7'));
  assert.notEqual(p_email_key, await hmacHex('another-synthetic-hash-key-0123456789', 'email:parent@example.test'));
  // RFC 4231 test case 2 pins the HMAC itself.
  assert.equal(await hmacHex('Jefe', 'what do ya want for nothing?'), '5bdcc146bf60754e6a042426089575c75a003f089d2739839dec58b964ec3843');
});

test('client IP: cf-connecting-ip first, then the first x-forwarded-for entry, else unknown', () => {
  const ip = headers => clientIp(new Request('http://localhost/', { headers }));
  assert.equal(ip({ 'cf-connecting-ip': '198.51.100.2', 'x-forwarded-for': '203.0.113.7' }), '198.51.100.2');
  assert.equal(ip({ 'x-forwarded-for': '2001:db8::1, 10.0.0.1' }), '2001:db8::1');
  assert.equal(ip({ 'x-forwarded-for': 'not an ip' }), 'unknown');
  assert.equal(ip({}), 'unknown');
});

test('CORS: a foreign origin is refused before anything else; preflight allows GET and POST', async () => {
  const f = fixture();
  assert.deepEqual(await read(await f.handler(post(entry(), { origin: 'https://evil.example.test' }))), { status: 403, body: { error: 'origin_not_allowed' } });
  assert.deepEqual(await read(await f.handler(get({ origin: 'https://evil.example.test' }))), { status: 403, body: { error: 'origin_not_allowed' } });
  assert.equal(f.calls.length + f.fetches.length, 0);
  const preflight = await f.handler(new Request('http://localhost/', { method: 'OPTIONS', headers: { origin: origins } }));
  assert.equal(preflight.status, 204);
  assert.equal(preflight.headers.get('access-control-allow-methods'), 'GET, POST, OPTIONS');
  assert.equal((await f.handler(new Request('http://localhost/', { method: 'PUT', headers: { origin: origins } }))).status, 405);
});

test('no submitted value appears in any reply or log', async () => {
  const lines = [];
  const original = {};
  for (const method of ['log', 'info', 'warn', 'error', 'debug']) {
    original[method] = console[method];
    console[method] = (...args) => lines.push(args.map(String).join(' '));
  }
  try {
    const replies = [];
    const cases = [fixture(), fixture({ rpc: { data: 'limited' } }), fixture({ rpc: { error: { code: '22023', message: 'Bad entry' } } }),
      fixture({ rpc: { error: { code: 'XX000', message: 'parent@example.test' } } }), fixture({ turnstile: { success: false } }),
      fixture({ turnstile: new Error('synthetic-token') })];
    for (const f of cases) {
      replies.push(await (await f.handler(post(entry()))).text(), ...f.logs);
      replies.push(await (await f.handler(post(entry({ phone: 'bad 081-234-5678 Mali' })))).text());
    }
    // The default logger (console) too.
    const plain = createRegistrationHandler({ rpc: async () => ({ error: { message: 'parent@example.test' } }) },
      { origins, env, fetch: async () => new Response('{"success":true}') });
    replies.push(await (await plain(post(entry()))).text());
    clean(...replies, ...lines);
    assert.ok(lines.some(line => line === 'submit-registration: submit'));
  } finally { Object.assign(console, original); }
});
