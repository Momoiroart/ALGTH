import { test } from 'vitest';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { bundleProblems, headersFor, projectEnv } from './cloud-build.mjs';

const platform = fileURLToPath(new URL('..', import.meta.url));
const TEST = { url: 'https://testtesttesttesttest.supabase.co', key: 'sb_publishable_synthetictestkey', ref: 'testtesttesttesttest' };
const PROD = { url: 'https://prodprodprodprodprod.supabase.co', key: 'sb_publishable_syntheticprodkey', ref: 'prodprodprodprodprod' };
const part = (value) => Buffer.from(JSON.stringify(value)).toString('base64url');

test('reads only the TEST and PROD project names from the repo-root .env, and refuses a secret as the key', () => {
  const text = ['OTHER_API_KEY=synthetic-secret', `TEST_VITE_SUPABASE_URL="${TEST.url}"`, `TEST_VITE_SUPABASE_PUBLISHABLE_KEY=${TEST.key}`,
    `PROD_VITE_SUPABASE_URL=${PROD.url}`, `PROD_VITE_SUPABASE_PUBLISHABLE_KEY=${PROD.key}`, 'VITE_SUPABASE_URL=https://ignoredignoredignor.supabase.co'].join('\r\n');
  assert.deepEqual(projectEnv(text), { test: TEST, production: PROD });
  assert.equal(JSON.stringify(projectEnv(text)).includes('synthetic-secret'), false);
  assert.equal(projectEnv(text.replace(TEST.key, 'sb_secret_synthetic')).test, null, 'a secret key is never a build key');
  assert.equal(projectEnv(text.replace(PROD.url, 'http://127.0.0.1:54321')).production, null, 'only a hosted project');
  assert.deepEqual(projectEnv(''), { test: null, production: null });
});

test('the Netlify headers allow only this project to be contacted, no referrer and no framing', () => {
  const headers = headersFor(TEST.url);
  const csp = /Content-Security-Policy: (.*)/.exec(headers)[1];
  assert.match(csp, /connect-src 'self' https:\/\/testtesttesttesttest\.supabase\.co wss:\/\/testtesttesttesttest\.supabase\.co;/);
  assert.match(csp, /frame-ancestors 'none'/);
  assert.match(csp, /script-src 'self' 'wasm-unsafe-eval';/);
  assert.doesNotMatch(csp, /'unsafe-eval'|\*/, 'no plain eval and no wildcard source');
  assert.match(headers, /Referrer-Policy: no-referrer/);
  assert.equal(headers.startsWith('/*\n'), true);
  assert.throws(() => headersFor('http://127.0.0.1:54321'));
});

test('the SPA redirect file ships with the app', () => {
  assert.equal(readFileSync(join(platform, 'apps', 'web', 'public', '_redirects'), 'utf8').trim(), '/*    /index.html   200');
});

test('the bundle check refuses local addresses, secrets, service keys and the other project, and needs this project', () => {
  const clean = [`const url="${TEST.url}",key="${TEST.key}";`, 'const hosts=["127.0.0.1","localhost","[::1]"];'];
  assert.deepEqual(bundleProblems(clean, TEST, PROD), [], 'the app\'s own host-name list is fine');
  assert.deepEqual(bundleProblems([...clean, 'fetch("http://127.0.0.1:54321/rest/v1")'], TEST, PROD), ['local address']);
  assert.deepEqual(bundleProblems([...clean, 'new WebSocket("ws://localhost:54321")'], TEST, PROD), ['local address']);
  assert.deepEqual(bundleProblems([...clean, 'x="http://[::1]:54321"'], TEST, PROD), ['local address']);
  assert.deepEqual(bundleProblems([...clean, 'x="sb_secret_abc"'], TEST, PROD), ['secret key']);
  const service = `${part({ alg: 'HS256' })}.${part({ role: 'service_role' })}.c2lnbmF0dXJl`;
  const anon = `${part({ alg: 'HS256' })}.${part({ role: 'anon' })}.c2lnbmF0dXJl`;
  assert.deepEqual(bundleProblems([...clean, `x="${service}"`], TEST, PROD), ['service key']);
  assert.deepEqual(bundleProblems([...clean, `x="${anon}"`], TEST, PROD), []);
  assert.deepEqual(bundleProblems([...clean, `x="${PROD.url}"`], TEST, PROD), ['other project']);
  assert.deepEqual(bundleProblems(['nothing here'], TEST, PROD), ['project URL missing', 'publishable key missing']);
});
