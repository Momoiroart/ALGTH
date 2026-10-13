import { test, vi } from 'vitest';
import assert from 'node:assert/strict';
import { createHash, createHmac, createPrivateKey, sign } from 'node:crypto';
import { mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { isAbsolute, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  APP_URL, CA_IN_CONTAINER, checkDump, pickDbContainer, storeDump, dumpLocal, runDocker, UNUSABLE, DUMP_EXCLUDED_DATA, DUMP_USAGE, dumpHosted, dumpName, failureText, hostedRefFromEnv, pgDumpInvocation, POOLER_HOST, StackError, DISPLAY_NAME, EMAIL, PORTS, PROJECT_ID, ensureKeys, keyFingerprints, literal, ownKeys, passwordOk, prepare, productionFromEnv, readKeys,
  realDataConfig, sqlMessage, verifyJwt, withTarget,
} from './real-data-stack.mjs';
import { bindCreate } from './docker-loopback.mjs';

const platform = fileURLToPath(new URL('..', import.meta.url));
const demo = readFileSync(join(platform, 'supabase', 'config.toml'), 'utf8');
const section = (text, name) => {
  const start = text.indexOf(`\n[${name}]\n`);
  const end = text.indexOf('\n[', start + 1);
  return text.slice(start, end < 0 ? undefined : end);
};
const withStack = (callback) => {
  const stack = mkdtempSync(join(tmpdir(), 'real-data-stack-'));
  try {
    return callback(stack);
  } finally {
    rmSync(stack, { recursive: true, force: true });
  }
};
// Exercise copying with a bounded source, not every migration/function in the growing repository.
const withSource = (callback) => withStack((source) => {
  const files = {
    'config.toml': demo,
    'migrations/002_second.sql': 'select 2;\n',
    'migrations/001_first.sql': 'select 1;\n',
    'functions/_shared/helper.ts': 'export const synthetic = true;\n',
    'functions/_shared/helper.test.mjs': 'throw new Error("must not copy");\n',
    'functions/_shared/helper.integration.mjs': 'throw new Error("must not copy");\n',
  };
  for (const [name, content] of Object.entries(files)) {
    const file = join(source, 'supabase', name);
    mkdirSync(join(file, '..'), { recursive: true });
    writeFileSync(file, content);
  }
  return callback(source);
});
const part = (value) => Buffer.from(JSON.stringify(value)).toString('base64url');
const hs256 = (secret, payload) => {
  const data = `${part({ alg: 'HS256', typ: 'JWT' })}.${part(payload)}`;
  return `${data}.${createHmac('sha256', secret).update(data).digest('base64url')}`;
};
const es256 = (jwk, payload, kid = jwk.kid) => {
  const data = `${part({ alg: 'ES256', typ: 'JWT', kid })}.${part(payload)}`;
  const key = createPrivateKey({ key: { kty: 'EC', crv: 'P-256', x: jwk.x, y: jwk.y, d: jwk.d }, format: 'jwk' });
  return `${data}.${sign('sha256', Buffer.from(data), { key, dsaEncoding: 'ieee-p1363' }).toString('base64url')}`;
};

test('the real-data config has its own project, ports, no Studio, mail catcher, analytics, pooler or seeds', () => {
  const config = realDataConfig(demo);
  assert.match(config, new RegExp(`^project_id = "${PROJECT_ID}"$`, 'm'));
  for (const name of ['studio', 'local_smtp', 'analytics', 'db.seed', 'db.pooler']) assert.match(section(config, name), /\nenabled = false\n/, name);
  assert.match(section(config, 'db.seed'), /\nsql_paths = \[\]\n/);
  for (const [demoPort, realPort] of Object.entries(PORTS)) {
    assert.doesNotMatch(config, new RegExp(`port = ${demoPort}\\b`), `demo port ${demoPort} is gone`);
    assert.match(config, new RegExp(`port = ${realPort}\\b`), `real-data port ${realPort} is set`);
  }
  assert.match(section(config, 'auth'), new RegExp(`\nsite_url = "${APP_URL}"\n`));
  assert.match(section(config, 'auth'), /\nenable_signup = false\n/);
  assert.match(section(config, 'edge_runtime'), /\nenabled = true\n/);
});

test('the real-data config signs with the stack key and its functions allow only the real-data app', () => {
  const config = realDataConfig(demo);
  assert.match(section(config, 'auth'), /\nsigning_keys_path = "\.\/signing_keys\.json"\n/);
  assert.equal(config.match(/^\[edge_runtime\.secrets\]$/gm).length, 1);
  assert.match(section(config, 'edge_runtime.secrets'), new RegExp(`\nALLOWED_ORIGINS = "${APP_URL}"\n`));
  assert.doesNotMatch(config, /5175|4175|5176/, 'no demo origin');
});

test('a demo config the transform does not recognize is refused', () => {
  assert.throws(() => realDataConfig(demo.replace('port = 54329', 'port = 54330')), /Unmapped port/);
  assert.throws(() => realDataConfig(demo.replace('[analytics]', '[analytics_renamed]')), /review the real-data transform/);
  assert.throws(() => realDataConfig(demo.replace(/^# signing_keys_path.*$/m, '')), /review the real-data transform/);
  assert.throws(() => realDataConfig(`${demo}\n[edge_runtime.secrets]\nX = "1"\n`), /review the real-data transform/);
});

test('prepare copies migrations and functions without test or integration runners, and records their digest', () => withSource((source) => withStack((stack) => {
  // A previous export must not leave an obsolete migration or function behind.
  for (const folder of ['migrations', 'functions']) {
    mkdirSync(join(stack, 'supabase', folder), { recursive: true });
    writeFileSync(join(stack, 'supabase', folder, 'obsolete.sql'), 'select 0;');
  }
  const count = prepare(source, stack);
  assert.equal(count, 2);
  assert.deepEqual(readdirSync(join(stack, 'supabase', 'migrations')).sort(), ['001_first.sql', '002_second.sql']);
  assert.deepEqual(readdirSync(join(stack, 'supabase', 'functions')).sort(), ['.env', '_shared']);
  assert.deepEqual(readdirSync(join(stack, 'supabase', 'functions', '_shared')), ['helper.ts']);
  assert.equal(readFileSync(join(stack, 'supabase', 'functions', '_shared', 'helper.ts'), 'utf8'), 'export const synthetic = true;\n');
  assert.equal(readFileSync(join(stack, 'supabase', 'migrations', '001_first.sql'), 'utf8'), 'select 1;\n');
  assert.equal(readFileSync(join(stack, 'supabase', 'migrations', '002_second.sql'), 'utf8'), 'select 2;\n');
  const digest = createHash('sha256').update('001_first.sqlselect 1;\n002_second.sqlselect 2;\n').digest('hex');
  assert.equal(readFileSync(join(stack, 'migrations.sha256'), 'utf8'), `${digest}  2 migrations\n`);
  assert.match(readFileSync(join(stack, 'supabase', 'config.toml'), 'utf8'), new RegExp(`project_id = "${PROJECT_ID}"`));
  assert.equal(readFileSync(join(stack, 'supabase', 'functions', '.env'), 'utf8'), `ALLOWED_ORIGINS=${APP_URL}\n`);
})));

test('the stack keys are made once, kept on every later prepare, and refused when damaged', () => withSource((source) => withStack((stack) => {
  const first = ensureKeys(stack);
  assert.match(first.jwt_secret, /^[0-9a-f]{64}$/);
  assert.match(first.publishable_key, /^sb_publishable_[\w-]{32}$/);
  assert.match(first.secret_key, /^sb_secret_[\w-]{32}$/);
  assert.equal(first.jwk.crv, 'P-256');
  const signing = JSON.parse(readFileSync(join(stack, 'supabase', 'signing_keys.json'), 'utf8'));
  assert.ok(Array.isArray(signing) && signing.length === 1, 'the CLI reads an array');
  prepare(source, stack);
  assert.deepEqual(readKeys(stack), first, 'prepare keeps the keys');
  assert.deepEqual(ensureKeys(stack), first);
  writeFileSync(join(stack, 'keys', 'stack-keys.json'), JSON.stringify({ ...first, jwt_secret: 'short' }));
  assert.throws(() => readKeys(stack), /not valid/);
  rmSync(join(stack, 'keys', 'stack-keys.json'));
  assert.throws(() => readKeys(stack), /missing or unreadable/);
})));

test('only tokens signed with the stack secret or the stack signing key verify', () => withStack((stack) => {
  const keys = ensureKeys(stack);
  const other = withStack((otherStack) => ensureKeys(otherStack));
  const claims = { role: 'service_role', iss: 'supabase-demo' };
  assert.equal(verifyJwt(hs256(keys.jwt_secret, claims), keys), true);
  assert.equal(verifyJwt(es256(keys.jwk, claims), keys), true);
  assert.equal(verifyJwt(hs256(other.jwt_secret, claims), keys), false);
  assert.equal(verifyJwt(es256(other.jwk, claims, keys.jwk.kid), keys), false, 'another key under our kid');
  assert.equal(verifyJwt(es256(keys.jwk, claims, other.jwk.kid), keys), false, 'our key under another kid');
  const [head, body] = hs256(keys.jwt_secret, claims).split('.');
  assert.equal(verifyJwt(`${part({ alg: 'none' })}.${body}.`, keys), false);
  assert.equal(verifyJwt(`${head}.${body}`, keys), false);
  assert.equal(verifyJwt(undefined, keys), false);
}));

test('the key check needs our secret, our signatures and no key shared with the demo stack', () => withStack((stack) => {
  const keys = ensureKeys(stack);
  const status = {
    ANON_KEY: hs256(keys.jwt_secret, { role: 'anon' }), SERVICE_ROLE_KEY: es256(keys.jwk, { role: 'service_role' }),
    PUBLISHABLE_KEY: keys.publishable_key, SECRET_KEY: keys.secret_key, JWT_SECRET: keys.jwt_secret, API_URL: 'http://127.0.0.1:55321',
  };
  const demoStatus = { ANON_KEY: 'a'.repeat(40), SERVICE_ROLE_KEY: 'b'.repeat(40), PUBLISHABLE_KEY: 'c'.repeat(40), SECRET_KEY: 'd'.repeat(40), JWT_SECRET: 'e'.repeat(40) };
  const demoHashes = keyFingerprints(demoStatus);
  assert.equal(demoHashes.length, 5);
  assert.deepEqual(ownKeys(status, keys, demoHashes), { own: 1, demoMatches: 0 });
  assert.deepEqual(ownKeys({ ...status, SECRET_KEY: demoStatus.SECRET_KEY }, keys, demoHashes), { own: 0, demoMatches: 1 }, 'a default secret key');
  assert.equal(ownKeys({ ...status, JWT_SECRET: 'f'.repeat(64) }, keys, demoHashes).own, 0, 'another JWT secret');
  assert.equal(ownKeys({ ...status, ANON_KEY: hs256('f'.repeat(64), { role: 'anon' }) }, keys, demoHashes).own, 0, 'a key signed elsewhere');
  assert.equal(ownKeys({ ...status, SERVICE_ROLE_KEY: undefined }, keys, demoHashes).own, 0, 'a missing key');
  assert.equal(keyFingerprints(status).some((hash) => JSON.stringify(status).includes(hash)), false, 'fingerprints only');
}));

test('Owner input is checked before anything is sent, and SQL values are quoted', () => {
  assert.ok(EMAIL.test('owner.name@school.co.th'));
  for (const bad of ['Owner@School.com', 'owner@school', "o'wner@school.com", 'owner@school.com\n', 'a@b.c']) assert.equal(EMAIL.test(bad), false, bad);
  assert.ok(DISPLAY_NAME.test('ครูใหญ่ Owner'));
  for (const bad of ['', ' lead', 'trail ', 'a\u200bb', 'a\u0000b', 'x'.repeat(81)]) assert.equal(DISPLAY_NAME.test(bad), false, JSON.stringify(bad));
  assert.equal(passwordOk('correct horse battery staple', 'owner@school.co.th'), true);
  assert.equal(passwordOk('short-password', 'owner@school.co.th'), false);
  assert.equal(passwordOk('owner-1234567890abcdef', 'owner@school.co.th'), false, 'contains the email name');
  assert.equal(passwordOk('x'.repeat(73), 'owner@school.co.th'), false, 'over 72 bytes');
  assert.equal(passwordOk('a bus to the airport, quickly', 'ab@school.co.th'), true, 'a short email name is not searched for');
  assert.equal(passwordOk('ก'.repeat(25), 'owner@school.co.th'), false, '75 bytes in UTF-8');
  assert.equal(literal("O'Brien"), "'O''Brien'");
  assert.equal(sqlMessage('psql:<stdin>:9: ERROR:  Not an empty database\nCONTEXT: ...', 'fallback'), 'Not an empty database');
  assert.equal(sqlMessage('ERROR:  duplicate key value violates unique constraint', 'fallback'), 'fallback');
});

test('the pgTAP bootstrap test runs the current bootstrap SQL, verbatim', () => {
  const pgtap = readFileSync(join(platform, 'supabase', 'tests', 'database', 'bootstrap.test.sql'), 'utf8');
  for (const name of ['school', 'admin', 'pay_rates']) {
    const sql = readFileSync(join(platform, 'supabase', 'bootstrap', `${name}.sql`), 'utf8');
    assert.ok(pgtap.includes(`create function pg_temp.${name}() returns void language plpgsql as $f$ begin execute $x$${sql}$x$; end $f$;`), name);
  }
});

test('the loopback boundary lets only the real-data project publish ports when asked to', () => {
  const body = JSON.stringify({ HostConfig: { PortBindings: { '80/tcp': [{ HostIp: '', HostPort: '55321' }] } } });
  const bound = JSON.parse(bindCreate(body, '/containers/create?name=supabase_kong_algth-realdata', '_algth-realdata'));
  assert.equal(bound.HostConfig.PortBindings['80/tcp'][0].HostIp, '127.0.0.1');
  assert.throws(() => bindCreate(body, '/containers/create?name=supabase_kong_algorithmics-thailand', '_algth-realdata'));
  assert.throws(() => bindCreate(body, '/containers/create?name=supabase_kong_algth-realdata'));
  assert.throws(() => bindCreate(body, '/containers/create?name=x', 'bad suffix'));
});

test('the allow-list keeps one entry per name, and production comes only from the PROD_ names of the .env', () => {
  const realData = { kind: 'real-data', url: 'http://127.0.0.1:55321', anon_key: 'sb_publishable_synthetic_real_data' };
  let list = withTarget([], 'real-data', realData);
  list = withTarget(list, 'real-data', { ...realData, anon_key: 'sb_publishable_synthetic_rotated' });
  assert.deepEqual(list, [{ name: 'real-data', ...realData, anon_key: 'sb_publishable_synthetic_rotated' }]);
  const env = ['OTHER_API_KEY=synthetic-secret', 'TEST_VITE_SUPABASE_URL=https://testtesttesttesttest.supabase.co',
    'PROD_VITE_SUPABASE_URL=https://prodprodprodprodprod.supabase.co', 'PROD_VITE_SUPABASE_PUBLISHABLE_KEY=sb_publishable_syntheticprod'].join('\r\n');
  const production = productionFromEnv(env);
  assert.deepEqual(production, { kind: 'production', url: 'https://prodprodprodprodprod.supabase.co', anon_key: 'sb_publishable_syntheticprod', project_ref: 'prodprodprodprodprod' });
  assert.equal(productionFromEnv(env.replace('sb_publishable_syntheticprod', 'sb_secret_synthetic')), null, 'never a secret key');
  assert.equal(productionFromEnv(env.replace('https://prodprodprodprodprod.supabase.co', 'http://127.0.0.1:55321')), null);
  list = withTarget(list, 'production', production);
  assert.deepEqual(list.map((item) => item.name), ['real-data', 'production']);
  assert.deepEqual(withTarget(list, 'production', null).map((item) => item.name), ['real-data']);
});

test("dump-production reads only the PROD_ or TEST_ URL of the .env and the pooler host the dashboard shows (R14 P2 #4)", () => {
  const text = "PROD_VITE_SUPABASE_URL=https://abcdefghijklmnopqrst.supabase.co\nTEST_VITE_SUPABASE_URL='https://bcdefghijklmnopqrstu.supabase.co'\nOTHER=x";
  assert.equal(hostedRefFromEnv(text, "PROD"), "abcdefghijklmnopqrst");
  assert.equal(hostedRefFromEnv(text, "TEST"), "bcdefghijklmnopqrstu");
  assert.equal(hostedRefFromEnv("PROD_VITE_SUPABASE_URL=http://127.0.0.1:54321", "PROD"), null);
  assert.equal(hostedRefFromEnv("", "PROD"), null);
  for (const host of ["aws-0-ap-southeast-1.pooler.supabase.com", "aws-1-ap-southeast-1.pooler.supabase.com"]) assert.ok(POOLER_HOST.test(host), host);
  for (const host of ["db.abcdefghijklmnopqrst.supabase.co", "aws-0-ap-southeast-1.pooler.supabase.com.evil.test", "127.0.0.1", ""]) assert.ok(!POOLER_HOST.test(host), host);
});

// Claude 30 Sep 05:07 P2 #2 and the P3s on dumpHosted: verify-full TLS, the invocation, the refusals, the messages.
const SYNTHETIC_CA = `-----BEGIN CERTIFICATE-----\n${'QUJD'.repeat(20)}\n-----END CERTIFICATE-----\n`;
const HOST = 'aws-0-ap-southeast-1.pooler.supabase.com', REF = 'bcdefghijklmnopqrstu', CONTAINER = 'supabase_db_algth-realdata';

test('pg_dump verifies the pooler against the project CA and proves the password with SCRAM; no value is in the arguments', () => {
  const run = pgDumpInvocation({ container: CONTAINER, poolerHost: HOST, ref: REF });
  assert.deepEqual(run.env, { PGSSLMODE: 'verify-full', PGSSLROOTCERT: CA_IN_CONTAINER, PGREQUIREAUTH: 'scram-sha-256' });
  assert.deepEqual(run.args.slice(0, 11), ['exec', '-i', '-e', 'PGPASSWORD', '-e', 'PGSSLMODE', '-e', 'PGSSLROOTCERT', '-e', 'PGREQUIREAUTH', CONTAINER]);
  assert.deepEqual(run.args.slice(11, 22), ['pg_dump', '-h', HOST, '-p', '5432', '-U', `postgres.${REF}`, '-d', 'postgres', '-Fc', '--exclude-table-data=auth.refresh_tokens']);
  assert.deepEqual(DUMP_EXCLUDED_DATA.map((table) => run.args.includes(`--exclude-table-data=${table}`)), DUMP_EXCLUDED_DATA.map(() => true));
  // The full list, pinned (Claude 07:10 and 08:22 P3s): rows that point at excluded rows, and short-lived state.
  assert.deepEqual(DUMP_EXCLUDED_DATA, ['auth.refresh_tokens', 'auth.sessions', 'auth.flow_state', 'auth.one_time_tokens', 'auth.mfa_challenges',
    'auth.mfa_amr_claims', 'auth.oauth_authorizations', 'auth.oauth_client_states', 'auth.webauthn_challenges', 'auth.saml_relay_states']);
  assert.ok(!run.args.some((arg) => /verify-full|scram|PGPASSWORD=/.test(arg)));
  for (const bad of [{ container: 'postgres', poolerHost: HOST, ref: REF }, { container: CONTAINER, poolerHost: `${HOST}.evil.test`, ref: REF },
    { container: CONTAINER, poolerHost: HOST, ref: 'short' }, { container: CONTAINER, poolerHost: HOST, ref: `${REF} -c x` }])
    assert.throws(() => pgDumpInvocation(bad), StackError);
});

test("the launcher prints its own messages whole, and anything else only through the filter", () => {
  for (const message of ['pg_dump failed (check the pooler host, the CA certificate, the password and Network restrictions); nothing was written.',
    '--target is production or test.', 'dump-production needs the Owner at an interactive terminal.', 'The .env has no valid PROD_VITE_SUPABASE_URL.',
    "Stop the demo stack first (pnpm db:stop): a production dump runs only in the real-data stack's container.",
    'Start the real-data stack first: a production dump runs in its database container.',
    UNUSABLE])
    assert.equal(failureText(new StackError(message)), message);
  assert.equal(failureText(new Error('Cancelled; nothing changed.')), 'Cancelled; nothing changed.');
  for (const message of ['eyJhbGciOiJIUzI1NiJ9.eyJyb2xlIjoic2VydmljZV9yb2xlIn0.c2lnbmF0dXJl', 'sb_secret_0123456789abcdef', 'key=sb_publishable_x'])
    assert.equal(failureText(new Error(message)), 'The real-data stack step failed.');
  assert.equal(failureText('text'), 'The real-data stack step failed.');
});

test('dump-production refuses before anything is asked or sent, and dumps with the certificate copied in and removed', async () => {
  const folder = mkdtempSync(join(tmpdir(), 'relief-dump-test-')), ca = join(folder, 'project-ca.crt');
  writeFileSync(ca, SYNTHETIC_CA);
  const calls = [];
  const io = (overrides = {}) => ({
    isTTY: () => true, question: async (text) => { calls.push(['question', text]); return REF; }, hidden: async () => { calls.push(['hidden']); return 'synthetic-password-1'; },
    repoEnv: () => `TEST_VITE_SUPABASE_URL=https://${REF}.supabase.co\n`, container: async () => CONTAINER, folder: () => join(folder, 'dumps'),
    docker: async (args, extra = {}, input) => { calls.push(['docker', args, extra, input]); return { code: 0, bytes: listing(args) }; },
    now: () => Date.parse('2026-10-03T08:00:00Z'), ...overrides,
  });
  const base = ['--target', 'test', '--pooler-host', HOST, '--ca-cert', ca];
  // pg_dump's archive, and pg_restore's listing of it: two entries after its comment lines.
  function listing(args) {
    if (args.includes('pg_dump')) return Buffer.from('PGDMP synthetic');
    if (args.includes('pg_restore')) return Buffer.from(';\n; Archive created at synthetic\n;\n101; 1259 1 TABLE public t1 postgres\n102; 1259 2 TABLE public t2 postgres\n');
    return Buffer.alloc(0);
  }
  const refused = async (args, overrides, pattern) => {
    calls.length = 0;
    await assert.rejects(dumpHosted(args, io(overrides)), (error) => error instanceof StackError && pattern.test(error.message));
    return calls.map(([kind]) => kind);
  };
  try {
    assert.deepEqual(await refused(base, { isTTY: () => false }, /interactive terminal/), []);
    assert.deepEqual(await refused(['--target', 'test', '--pooler-host', 'db.example.test', '--ca-cert', ca], {}, /pooler-host/), []);
    assert.deepEqual(await refused(['--target', 'test', '--pooler-host', HOST], {}, /ca-cert/), []);
    writeFileSync(join(folder, 'not-a-cert.crt'), 'hello');
    assert.deepEqual(await refused(['--target', 'test', '--pooler-host', HOST, '--ca-cert', join(folder, 'not-a-cert.crt')], {}, /ca-cert/), []);
    assert.deepEqual(await refused(base, { question: async () => 'abcdefghijklmnopqrst' }, /does not match/), []);
    assert.deepEqual(await refused(base, { repoEnv: () => '' }, /TEST_VITE_SUPABASE_URL/), []);
    // A copy that fails stops before pg_dump; a failed pg_dump writes nothing, and the certificate is still removed.
    assert.deepEqual(await refused(base, { docker: async (args) => { calls.push(['docker', args]); return { code: 1, bytes: Buffer.alloc(0) }; } }, /could not be copied/),
      ['question', 'hidden', 'docker']);
    await refused(base, { docker: async (args, extra) => { calls.push(['docker', args, extra]); return { code: args.includes('pg_dump') ? 1 : 0, bytes: Buffer.from(args.includes('pg_dump') ? 'PGDMP partial' : '') }; } }, /pg_dump failed/);
    assert.deepEqual(calls.filter(([kind]) => kind === 'docker').map(([, args]) => args[0] === 'exec' && args.includes('pg_dump') ? 'dump' : args.slice(0, 2).join(' ')),
      [`cp ${ca}`, 'dump', `exec ${CONTAINER}`]);
    assert.deepEqual(readdirSync(join(folder, 'dumps')), []);
    calls.length = 0;
    await dumpHosted(base, io());
    const docker = calls.filter(([kind]) => kind === 'docker');
    assert.deepEqual(docker[0][1], ['cp', ca, `${CONTAINER}:${CA_IN_CONTAINER}`]);
    assert.deepEqual(docker[1][2], { PGPASSWORD: 'synthetic-password-1', PGSSLMODE: 'verify-full', PGSSLROOTCERT: CA_IN_CONTAINER, PGREQUIREAUTH: 'scram-sha-256' });
    assert.deepEqual(docker[2][1], ['exec', CONTAINER, 'rm', '-f', CA_IN_CONTAINER]);
    // The dump is read back as a .partial, streamed in on stdin twice (the table of contents, then all of it), and only
    // then kept under its name with a .sha256 (Claude 08:22 P3).
    const written = join(folder, 'dumps', 'test-20261003T150000.dump');
    assert.deepEqual(docker.slice(3).map(([, args, , input]) => [args, input]), [[['exec', '-i', CONTAINER, 'pg_restore', '--list'], `${written}.partial`],
      [['exec', '-i', CONTAINER, 'pg_restore', '-f', '/dev/null'], `${written}.partial`]]);
    assert.deepEqual(readdirSync(join(folder, 'dumps')).sort(), ['test-20261003T150000.dump', 'test-20261003T150000.dump.sha256']);
    assert.ok(!JSON.stringify(docker.map(([, args]) => args)).includes('synthetic-password-1'));
  } finally {
    rmSync(folder, { recursive: true, force: true });
  }
});

test('a dump is named to the second, and is read back with pg_restore before it counts (Claude 05:07 P3)', async () => {
  assert.equal(dumpName('production-', Date.parse('2026-10-05T02:03:04Z')), 'production-20261005T090304.dump');
  assert.equal(dumpName('', Date.parse('2026-10-05T02:03:05Z')), '20261005T090305.dump');
  const run = (code, text) => async (args) => ({ code: args.includes('pg_restore') ? code : 0, bytes: Buffer.from(args.includes('pg_restore') ? text : '') });
  assert.equal(await checkDump(run(0, ';\n101; 1 TABLE a\n102; 2 TABLE b\n103; 3 INDEX c\n'), CONTAINER, 'x.dump'), 3);
  for (const [code, text] of [[1, '101; 1 TABLE a\n'], [0, ';\n; only comments\n'], [0, '']])
    await assert.rejects(checkDump(run(code, text), CONTAINER, 'x.dump'), StackError);
  // The file goes in on stdin (Claude 30 Sep 07:10 P2 #2), twice: the table of contents, then the whole archive (08:22 P3).
  const seen = [];
  await checkDump(async (args, extra, input) => { seen.push([args, extra, input]); return { code: 0, bytes: Buffer.from('101; 1 TABLE a\n') }; }, CONTAINER, 'x.dump');
  assert.deepEqual(seen, [[['exec', '-i', CONTAINER, 'pg_restore', '--list'], {}, 'x.dump'], [['exec', '-i', CONTAINER, 'pg_restore', '-f', '/dev/null'], {}, 'x.dump']]);
  // A dump cut short in its data lists fine but fails the full read.
  await assert.rejects(checkDump(async (args) => ({ code: args.includes('/dev/null') ? 1 : 0, bytes: Buffer.from('101; 1 TABLE a\n') }), CONTAINER, 'x.dump'),
    (error) => error instanceof StackError && error.message === UNUSABLE);
});

test('a dump is kept only after a full read-back: a .partial first, then the name and its .sha256; a failed one is .unusable (Claude 08:22 P3)', async () => {
  const folder = mkdtempSync(join(tmpdir(), 'relief-readback-test-'));
  const dump = join(folder, 'production-20261005T090304.dump');
  const inputs = [];
  const good = async (args, extra, input) => { inputs.push(input); return { code: 0, bytes: Buffer.from('101; 1 TABLE a\n102; 2 TABLE b\n') }; };
  try {
    assert.equal(await storeDump(good, CONTAINER, dump, Buffer.from('PGDMP synthetic')), 2);
    assert.deepEqual(inputs, [`${dump}.partial`, `${dump}.partial`]);
    assert.deepEqual(readdirSync(folder).sort(), ['production-20261005T090304.dump', 'production-20261005T090304.dump.sha256']);
    assert.match(readFileSync(`${dump}.sha256`, 'utf8'), /^[0-9a-f]{64}  production-20261005T090304\.dump\n$/);
    rmSync(folder, { recursive: true, force: true });
    const second = mkdtempSync(join(tmpdir(), 'relief-readback-test-')), bad = join(second, 'production-20261005T090305.dump');
    try {
      await assert.rejects(storeDump(async () => ({ code: 1, bytes: Buffer.alloc(0) }), CONTAINER, bad, Buffer.from('PGDMP cut')), /set aside as \.unusable/);
      assert.deepEqual(readdirSync(second), ['production-20261005T090305.dump.unusable']);
    } finally { rmSync(second, { recursive: true, force: true }); }
  } finally {
    rmSync(folder, { recursive: true, force: true });
  }
});

test("the local dump goes through the same read-back; runDocker streams a file to the program's stdin (Claude 08:22 P3)", async () => {
  const folder = mkdtempSync(join(tmpdir(), 'relief-local-dump-test-'));
  try {
    const calls = [];
    const docker = async (args, extra, input) => { calls.push([args.slice(0, 4).join(' '), input ?? null]);
      return { code: 0, bytes: Buffer.from(args.includes('pg_dump') ? 'PGDMP local' : '101; 1 TABLE a\n') }; };
    await dumpLocal({ docker, folder, now: () => Date.parse('2026-10-01T12:00:00Z') });
    const name = join(folder, '20261001T190000.dump');
    assert.deepEqual(calls, [['exec supabase_db_algth-realdata pg_dump -U', null], ['exec -i supabase_db_algth-realdata pg_restore', `${name}.partial`],
      ['exec -i supabase_db_algth-realdata pg_restore', `${name}.partial`]]);
    assert.deepEqual(readdirSync(folder).sort(), ['20261001T190000.dump', '20261001T190000.dump.sha256']);
    await assert.rejects(dumpLocal({ docker, folder, now: () => Date.parse('2026-10-01T12:00:00Z') }), /this second exists/);
    const file = join(folder, 'input.bin');
    writeFileSync(file, 'synthetic stdin line\n');
    const piped = await runDocker(['-e', 'process.stdin.pipe(process.stdout)'], {}, file, process.execPath);
    assert.deepEqual([piped.code, piped.bytes.toString('utf8')], [0, 'synthetic stdin line\n']);
  } finally {
    rmSync(folder, { recursive: true, force: true });
  }
});

test('a TEST dump runs only in the demo container, a production dump only in the real-data one, never beside the other stack', () => {
  const demo = 'supabase_db_algorithmics-thailand', real = 'supabase_db_algth-realdata';
  assert.equal(pickDbContainer([demo, 'supabase_rest_algorithmics-thailand'], 'test'), demo);
  assert.throws(() => pickDbContainer([demo, real], 'test'), (error) => error instanceof StackError && /Stop the real-data stack/.test(error.message));
  assert.throws(() => pickDbContainer([demo, 'supabase_kong_algth-realdata'], 'test'), StackError);
  assert.throws(() => pickDbContainer(['supabase_rest_algorithmics-thailand'], 'test'), /Start the demo stack/);
  assert.equal(pickDbContainer([real, 'supabase_kong_algth-realdata'], 'production'), real);
  // Claude 30 Sep 07:10 P2 #2: never the shared demo container, and not while any demo container runs (rule 21).
  for (const names of [[demo, real], [real, 'supabase_rest_algorithmics-thailand'], [demo]])
    assert.throws(() => pickDbContainer(names, 'production'), (error) => error instanceof StackError && /Stop the demo stack/.test(error.message));
  assert.throws(() => pickDbContainer([], 'production'), /Start the real-data stack/);
  assert.throws(() => pickDbContainer(['supabase_kong_algth-realdata'], 'production'), /Start the real-data stack/);
});

test('dump-production on production: the PROD ref, the real-data container, the backups folder; a bad read-back leaves only .unusable', async () => {
  const folder = mkdtempSync(join(tmpdir(), 'relief-dump-prod-test-')), ca = join(folder, 'project-ca.crt');
  writeFileSync(ca, SYNTHETIC_CA);
  const calls = [];
  const io = (restore) => ({
    isTTY: () => true, question: async (text) => { calls.push(['question', text]); return REF; }, hidden: async () => 'synthetic-password-1',
    repoEnv: () => `TEST_VITE_SUPABASE_URL=https://abcdefghijklmnopqrst.supabase.co\nPROD_VITE_SUPABASE_URL=https://${REF}.supabase.co\n`,
    container: async (kind) => { calls.push(['container', kind]); return CONTAINER; }, folder: (kind) => { calls.push(['folder', kind]); return join(folder, 'backups'); },
    docker: async (args, extra = {}, input) => {
      calls.push(['docker', args, input]);
      if (args.includes('pg_dump')) return { code: 0, bytes: Buffer.from('PGDMP synthetic') };
      if (args.includes('pg_restore')) return restore;
      return { code: 0, bytes: Buffer.alloc(0) };
    },
    now: () => Date.parse('2026-10-05T02:03:04Z'),
  });
  const args = ['--target', 'production', '--pooler-host', HOST, '--ca-cert', ca];
  try {
    await dumpHosted(args, io({ code: 0, bytes: Buffer.from('101; 1 TABLE a\n') }));
    // The container is picked before any question (Claude 08:22 P3).
    assert.deepEqual(calls.filter(([kind]) => kind !== 'docker').map((call) => call.join(' ')),
      ['container production', 'question Type the production project ref to confirm: ', 'folder production']);
    const written = join(folder, 'backups', 'production-20261005T090304.dump');
    assert.deepEqual(calls.filter(([kind]) => kind === 'docker').map(([, dockerArgs, input]) => [dockerArgs.slice(0, 2).join(' '), input ?? null]),
      [[`cp ${ca}`, null], ['exec -i', null], [`exec ${CONTAINER}`, null], ['exec -i', `${written}.partial`], ['exec -i', `${written}.partial`]]);
    assert.deepEqual(readdirSync(join(folder, 'backups')).sort(), ['production-20261005T090304.dump', 'production-20261005T090304.dump.sha256']);
    rmSync(join(folder, 'backups'), { recursive: true, force: true });
    await assert.rejects(dumpHosted(args, io({ code: 1, bytes: Buffer.alloc(0) })), (error) => error instanceof StackError && /unusable/.test(error.message));
    assert.deepEqual(readdirSync(join(folder, 'backups')), ['production-20261005T090304.dump.unusable']);
    // A relative --ca-cert is resolved to its full path, and a folder is not a certificate. The working folder is mocked
    // to the one holding ca.crt, so the name given is relative on any drive (Claude 09:59 P3 #9).
    rmSync(join(folder, 'backups'), { recursive: true, force: true });
    writeFileSync(join(folder, 'ca.crt'), SYNTHETIC_CA);
    assert.ok(!isAbsolute('ca.crt'));
    calls.length = 0;
    const cwd = vi.spyOn(process, 'cwd').mockReturnValue(folder);
    try {
      await dumpHosted(['--target', 'production', '--pooler-host', HOST, '--ca-cert', 'ca.crt'], io({ code: 0, bytes: Buffer.from('101; 1 TABLE a\n') }));
    } finally {
      cwd.mockRestore();
    }
    assert.equal(calls.find(([kind]) => kind === 'docker')[1][1], join(folder, 'ca.crt'));
    await assert.rejects(dumpHosted(['--target', 'production', '--pooler-host', HOST, '--ca-cert', folder], io({ code: 0, bytes: Buffer.alloc(0) })), /ca-cert/);
    // A wrong stack is refused before any question or password.
    calls.length = 0;
    await assert.rejects(dumpHosted(args, { ...io({ code: 0, bytes: Buffer.alloc(0) }), container: async () => { throw new StackError('Stop the demo stack first.'); } }),
      /Stop the demo stack/);
    assert.deepEqual(calls, []);
  } finally {
    rmSync(folder, { recursive: true, force: true });
  }
});

test('dump-production reads its options strictly: --name=value as --name value; an unknown flag, a repeat or a stray word is the usage error (Claude 09:59 P3 #8)', async () => {
  const folder = mkdtempSync(join(tmpdir(), 'relief-dump-args-test-')), ca = join(folder, 'project-ca.crt');
  writeFileSync(ca, SYNTHETIC_CA);
  const calls = [];
  let second = 0;
  const io = {
    isTTY: () => true, question: async (text) => { calls.push(`question ${text}`); return REF; }, hidden: async () => 'synthetic-password-1',
    repoEnv: () => `TEST_VITE_SUPABASE_URL=https://${REF}.supabase.co\n`,
    container: async (kind) => { calls.push(`container ${kind}`); return CONTAINER; }, folder: (kind) => { calls.push(`folder ${kind}`); return join(folder, kind); },
    docker: async (args) => ({ code: 0, bytes: Buffer.from(args.includes('pg_dump') ? 'PGDMP synthetic' : args.includes('pg_restore') ? '101; 1 TABLE a\n' : '') }),
    now: () => Date.parse('2026-10-03T08:00:00Z') + 1000 * second++,
  };
  const asTest = ['container test', 'question Type the test project ref to confirm: ', 'folder test'];
  try {
    // --target=test rehearses on TEST (it used to be skipped, so the run was production), alone or with every option so.
    for (const args of [['--target=test', '--pooler-host', HOST, '--ca-cert', ca], ['--target=test', `--pooler-host=${HOST}`, `--ca-cert=${ca}`],
      ['--target', 'test', '--pooler-host', HOST, '--ca-cert', ca]]) {
      calls.length = 0;
      await dumpHosted(args, io);
      assert.deepEqual(calls, asTest, JSON.stringify(args));
    }
    assert.deepEqual(readdirSync(join(folder, 'test')).filter((name) => name.endsWith('.dump')).length, 3);
    // Anything else stops before any container, question or docker call, with the usage line.
    calls.length = 0;
    for (const bad of [['--target', 'test', '--pooler-host', HOST, '--ca-cert', ca, '--bogus'], ['--target', 'test', '--pooler-host', HOST, '--ca-cert', ca, '--force=yes'],
      ['--target', 'test', '--target', 'production', '--pooler-host', HOST, '--ca-cert', ca], ['--target=test', '--target=production', '--pooler-host', HOST, '--ca-cert', ca],
      ['--target', 'test', '--pooler-host', HOST, '--ca-cert'], ['--target', '--pooler-host', HOST, '--ca-cert', ca], ['-t', 'test', '--pooler-host', HOST, '--ca-cert', ca],
      ['test', '--pooler-host', HOST, '--ca-cert', ca], ['--pooler-host', HOST, '--ca-cert', ca, '--', 'test']])
      await assert.rejects(dumpHosted(bad, io), (error) => error instanceof StackError && error.message === DUMP_USAGE, JSON.stringify(bad));
    assert.deepEqual(calls, []);
    assert.equal(failureText(new StackError(DUMP_USAGE)), DUMP_USAGE);
    assert.equal(DUMP_USAGE, 'Usage: node scripts/real-data-stack.mjs dump-production --pooler-host <host> --ca-cert <file> [--target test]; nothing was dumped.');
  } finally {
    rmSync(folder, { recursive: true, force: true });
  }
});

test("runDocker swallows the broken pipe of a child that exits without reading, and streams binary input byte for byte (Claude 09:59 P3 #10)", async () => {
  const folder = mkdtempSync(join(tmpdir(), 'relief-rundocker-test-'));
  try {
    // The child exits without reading its stdin. 8 MB is far past any pipe buffer, so the rest of the input hits a
    // closed pipe (EPIPE): runDocker must swallow it, and the exit code tells.
    const unread = join(folder, 'unread.bin');
    writeFileSync(unread, Buffer.alloc(8 * 1024 * 1024, 0x5a));
    const early = await runDocker(['-e', 'process.exit(3)'], {}, unread, process.execPath);
    assert.deepEqual([early.code, early.bytes.length], [3, 0]);
    // A broken pipe reported after the exit still falls inside this test (unguarded, it is an unhandled error).
    await new Promise((resolveWait) => setTimeout(resolveWait, 300));
    // Every byte value, CRLF, a lone CR and LF, and 0x1A (Ctrl-Z, a text-mode end of file), over many chunks.
    const pattern = Buffer.concat([Buffer.from(Array.from({ length: 256 }, (_, value) => value)), Buffer.from([0x0d, 0x0a, 0x0a, 0x0d, 0x1a, 0x0d, 0x0a, 0x1a, 0x00])]);
    const binary = Buffer.concat(Array.from({ length: 4096 }, () => pattern));
    const file = join(folder, 'binary.bin');
    writeFileSync(file, binary);
    const echoed = await runDocker(['-e', 'process.stdin.pipe(process.stdout)'], {}, file, process.execPath);
    const sha256 = (bytes) => createHash('sha256').update(bytes).digest('hex');
    assert.deepEqual([echoed.code, echoed.bytes.length, sha256(echoed.bytes)], [0, binary.length, sha256(binary)]);
  } finally {
    rmSync(folder, { recursive: true, force: true });
  }
});
