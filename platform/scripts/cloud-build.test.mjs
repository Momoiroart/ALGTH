import { test } from 'vitest';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { assertPreviewBuildTool, buildArgs, buildFailureMessage, buildProject, bundleProblems, headersFor, projectEnv } from './cloud-build.mjs';

const platform = fileURLToPath(new URL('..', import.meta.url));
const TEST = { url: 'https://testtesttesttesttest.supabase.co', key: 'sb_publishable_synthetictestkey', ref: 'testtesttesttesttest' };
const PROD = { url: 'https://prodprodprodprodprod.supabase.co', key: 'sb_publishable_syntheticprodkey', ref: 'prodprodprodprodprod' };
const PREVIEW = { url: 'https://prevprevprevprevprev.supabase.co', key: 'sb_publishable_syntheticpreviewkey', ref: 'prevprevprevprevprev' };
const SHA = '0123456789abcdef0123456789abcdef01234567';
const pair = (prefix, project) => `${prefix}_VITE_SUPABASE_URL=${project.url}\n${prefix}_VITE_SUPABASE_PUBLISHABLE_KEY=${project.key}`;
const projects = [pair('TEST', TEST), pair('PROD', PROD), pair('PREVIEW', PREVIEW)].join('\n');
const part = (value) => Buffer.from(JSON.stringify(value)).toString('base64url');
// Exact emitted fixtures from the synthetic preview build: auth-js/supabase-js 2.117.2 and react-router 8.4.0.
const vendorConstructs = [
  'Cn=`2.117.2`,N=3e4,wn=3*N,Tn=2*N,En=`http://localhost:9999`,Dn=`supabase.auth.token`,On={"X-Client-Info":`gotrue-js/${Cn}`}',
  'function T(e,t,n=!1){let r=`http://localhost`;e&&(r=e.location.origin===`null`?e.location.href:e.location.origin),_(r,`No window.location.(origin|href) available to create URL`);let i=typeof t==`string`?t:S(t);return i=i.replace(/ $/,`%20`),!n&&f.test(i)&&(i=r+i),new URL(i,r)}',
  'var De=new URL(`http://localhost`);function Oe(e){if(e.createURL)return e.createURL(`/`);try{return new URL(e.createHref(`/`),De)}catch{return De}}',
];

test('reads only the configured project names from supplied text, and refuses a secret as the key', () => {
  const text = ['OTHER_API_KEY=synthetic-secret', `TEST_VITE_SUPABASE_URL="${TEST.url}"`, `TEST_VITE_SUPABASE_PUBLISHABLE_KEY=${TEST.key}`,
    `PROD_VITE_SUPABASE_URL=${PROD.url}`, `PROD_VITE_SUPABASE_PUBLISHABLE_KEY=${PROD.key}`, 'VITE_SUPABASE_URL=https://ignoredignoredignor.supabase.co'].join('\r\n');
  assert.deepEqual(projectEnv(text), { test: TEST, production: PROD, preview: null });
  assert.equal(JSON.stringify(projectEnv(text)).includes('synthetic-secret'), false);
  assert.equal(projectEnv(text.replace(TEST.key, 'sb_secret_synthetic')).test, null, 'a secret key is never a build key');
  assert.equal(projectEnv(text.replace(PROD.url, 'http://127.0.0.1:54321')).production, null, 'only a hosted project');
  assert.deepEqual(projectEnv(''), { test: null, production: null, preview: null });
  assert.deepEqual(projectEnv(projects), { test: TEST, production: PROD, preview: PREVIEW });
});

test('preview requires a full explicit commit before configuration or filesystem access', () => {
  assert.deepEqual(buildArgs(['--target', 'preview', '--commit', SHA]), { targetName: 'preview', commit: SHA });
  for (const commit of [undefined, '', 'HEAD', 'master', SHA.slice(0, 12), `${SHA}^`, 'z'.repeat(40)]) {
    const args = ['--target', 'preview', ...(commit === undefined ? [] : ['--commit', commit])];
    assert.throws(() => buildArgs(args), /Preview requires an explicit reviewed full commit SHA\./);
  }
  for (const target of ['test', 'production']) {
    assert.deepEqual(buildArgs(['--target', target]), { targetName: target, commit: 'HEAD' });
    assert.deepEqual(buildArgs(['--target', target, '--commit', 'release']), { targetName: target, commit: 'release' });
  }
});

test('preview chooses only PREVIEW and keeps TEST and PROD configuration unchanged', () => {
  assert.deepEqual(buildProject(projects, 'preview'), { target: PREVIEW, others: [TEST, PROD].map(({ url, ref }) => ({ url, ref })) });
  assert.deepEqual(buildProject(projects, 'test'), { target: TEST, others: [PROD] });
  assert.deepEqual(buildProject(projects, 'production'), { target: PROD, others: [TEST] });
  assert.deepEqual(buildProject(pair('PREVIEW', PREVIEW), 'preview'), { target: PREVIEW, others: [] });
  const noPreview = [pair('TEST', TEST), pair('PROD', PROD), pair('', PREVIEW)].join('\n');
  assert.throws(() => buildProject(noPreview, 'preview'), /no valid URL and publishable key/);
  for (const invalid of [projects.replace(PREVIEW.key, 'sb_secret_synthetic'), projects.replace(PREVIEW.url, 'http://127.0.0.1:54321')]) {
    assert.throws(() => buildProject(invalid, 'preview'), /no valid URL and publishable key/);
  }
});

test('preview refuses sharing either configured TEST or PROD URL, including incomplete other key pairs', () => {
  for (const [prefix, other] of [['TEST', TEST], ['PROD', PROD]]) {
    assert.throws(() => buildProject(projects.replace(PREVIEW.url, other.url), 'preview'), /separate project from TEST and PROD/);
    const incomplete = `${pair('PREVIEW', PREVIEW)}\n${prefix}_VITE_SUPABASE_URL="${PREVIEW.url}"`;
    assert.throws(() => buildProject(incomplete, 'preview'), /separate project from TEST and PROD/);
    const reserved = buildProject(`${pair('PREVIEW', PREVIEW)}\n${prefix}_VITE_SUPABASE_URL='${other.url}'`, 'preview');
    assert.deepEqual(bundleProblems([PREVIEW.url, PREVIEW.key, other.ref], reserved.target, reserved.others), ['other project']);
  }
});

test('preview source guard accepts Windows line endings but refuses a different exported builder', () => {
  const source = '// synthetic builder\nexport const mode = "preview";\n';
  assert.doesNotThrow(() => assertPreviewBuildTool(source.replace(/\n/g, '\r\n'), source));
  assert.throws(() => assertPreviewBuildTool(source, source.replace('preview', 'production')), /differs from the reviewed commit/);
  assert.throws(() => assertPreviewBuildTool(source, ''), /differs from the reviewed commit/);
});

const reservedUrlShapes = [
  ['spaces around equals', (name, url) => `${name} = ${url}`],
  ['mixed-case name', (name, url) => `${name.slice(0, 1)}${name.slice(1).toLowerCase()}=${url}`],
  ['trailing slash', (name, url) => `${name}=${url}/`],
  ['export prefix', (name, url) => `export ${name}=${url}`],
  ['inline comment', (name, url) => `${name}=${url} # reserved deployment`],
  ['quoted value and comment', (name, url) => `${name}="${url}" # reserved deployment`],
  ['uppercase host', (name, url) => `${name}=${url.toUpperCase()}`],
  ['combined whitespace and case', (name, url) => ` \tEXPORT\t${name.toLowerCase()} \t=\t '${url}/' # reserved deployment `],
];

for (const [label, format] of reservedUrlShapes) {
  test(`preview reserves TEST and PROD URLs with ${label}`, () => {
    for (const [prefix, other] of [['TEST', TEST], ['PROD', PROD]]) {
      const name = `${prefix}_VITE_SUPABASE_URL`;
      assert.throws(() => buildProject(`${pair('PREVIEW', other)}\n${format(name, other.url)}`, 'preview'), /separate project from TEST and PROD/);
      const { target, others } = buildProject(`${pair('PREVIEW', PREVIEW)}\n${format(name, other.url)}`, 'preview');
      assert.deepEqual(others, [{ url: other.url, ref: other.ref }]);
      assert.deepEqual(bundleProblems([target.url, target.key, other.ref], target, others), ['other project']);
    }
  });
}

test('preview reserves every reference on duplicate and commented reserved URL values', () => {
  const text = `${pair('PREVIEW', PREVIEW)}\nPROD_VITE_SUPABASE_URL=${PROD.url} # earlier target ${TEST.url}\nexport Prod_VITE_SUPABASE_URL = ${PREVIEW.url}`;
  assert.throws(() => buildProject(text, 'preview'), /separate project from TEST and PROD/);
  const { target, others } = buildProject(text.replace(`export Prod_VITE_SUPABASE_URL = ${PREVIEW.url}`, ''), 'preview');
  assert.deepEqual(others.map(({ ref }) => ref), [PROD.ref, TEST.ref]);
  for (const other of [TEST, PROD]) assert.deepEqual(bundleProblems([target.url, target.key, other.ref], target, others), ['other project']);
});

test('preview fails closed with a fixed diagnostic when a reserved URL contains no project reference', () => {
  for (const prefix of ['TEST', 'PROD']) {
    for (const value of ['', '""', 'https://short.supabase.co', 'http://localhost:54321', '${PRIVATE_URL}', 'sb_secret_synthetic_private']) {
      let refused = false;
      try { buildProject(`${pair('PREVIEW', PREVIEW)}\nexport ${prefix.toLowerCase()}_VITE_SUPABASE_URL = ${value}`, 'preview'); }
      catch (error) {
        refused = true;
        assert.equal(buildFailureMessage(error), 'A configured TEST or PROD URL has no recognizable project reference.');
      }
      assert.equal(refused, true, 'unrecognizable reserved URL must stop the preview build');
    }
  }
});

test('preview ignores commented assignments and unrelated names without widening target parsing', () => {
  const unrelated = `# PROD_VITE_SUPABASE_URL=${PREVIEW.url}\nOTHER_PROD_VITE_SUPABASE_URL=${PREVIEW.url}\nPROD_VITE_SUPABASE_PUBLISHABLE_KEY=sb_secret_synthetic_private`;
  assert.deepEqual(buildProject(`${pair('PREVIEW', PREVIEW)}\n${unrelated}`, 'preview'), { target: PREVIEW, others: [] });
  assert.throws(() => buildProject(`export preview_vite_supabase_url = ${PREVIEW.url}\nPREVIEW_VITE_SUPABASE_PUBLISHABLE_KEY=${PREVIEW.key}`, 'preview'), /no valid URL and publishable key/);
});

test('build diagnostics expose only fixed messages, never credentials or caller-controlled parser/process text', () => {
  const caught = (fn) => { try { fn(); } catch (error) { return error; } assert.fail('expected refusal'); };
  const fixed = caught(() => buildProject(projects.replace(PREVIEW.key, 'sb_secret_synthetic'), 'preview'));
  assert.equal(buildFailureMessage(fixed), 'The .env has no valid URL and publishable key for that target.');
  for (const error of [
    caught(() => buildArgs(['--sb_secret_synthetic'])),
    new Error(`Process output ${PREVIEW.key} ${TEST.url} sb_secret_synthetic`),
    new Error('Sensitive password is SyntheticExample'),
    { message: PREVIEW.key },
  ]) assert.equal(buildFailureMessage(error), 'The cloud build failed.');
});

test('the Netlify headers allow only this project to be contacted, no referrer and no framing', () => {
  const headers = headersFor(TEST.url);
  const csp = /Content-Security-Policy: (.*)/.exec(headers)[1];
  assert.match(csp, /connect-src 'self' blob: https:\/\/testtesttesttesttest\.supabase\.co wss:\/\/testtesttesttesttest\.supabase\.co;/);
  assert.match(csp, /frame-ancestors 'none'/);
  assert.match(csp, /script-src 'self' 'wasm-unsafe-eval' 'unsafe-eval';/, 'eval only for the KTX2 texture decoder');
  assert.doesNotMatch(csp, /\*|script-src[^;]*'unsafe-inline'/, 'no wildcard source and no inline scripts');
  assert.match(headers, /Referrer-Policy: no-referrer/);
  assert.equal(headers.startsWith('/*\n'), true);
  assert.match(headers, /\n\/python\/\*\n  Cache-Control: public, max-age=31536000, immutable\n/);
  assert.match(headers, /\n\/assets\/\*\n  Cache-Control: public, max-age=31536000, immutable\n/);
  assert.equal(headers.match(/Cache-Control/g).length, 2, 'index.html and the rest stay revalidated');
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

test('preview bundle check rejects either other project and retains the existing secret guards', () => {
  const { target, others } = buildProject(projects, 'preview');
  const clean = [PREVIEW.url, PREVIEW.key, headersFor(PREVIEW.url)];
  assert.deepEqual(bundleProblems(clean, target, others), []);
  for (const other of [TEST, PROD]) {
    assert.deepEqual(bundleProblems([...clean, other.url], target, others), ['other project']);
    assert.deepEqual(bundleProblems([...clean, other.ref], target, others), ['other project']);
  }
  assert.deepEqual(bundleProblems([...clean, TEST.url, PROD.url], target, others), ['other project']);
  assert.deepEqual(bundleProblems([...clean, 'sb_secret_synthetic'], target, others), ['secret key']);
  assert.deepEqual(bundleProblems([TEST.url, TEST.key], target, others), ['project URL missing', 'publishable key missing', 'other project']);
});

test('the actual SDK bare-prefix classifier is not a key', () => {
  const sdkClassifier = readFileSync(join(platform, 'apps/web/node_modules/@supabase/supabase-js/src/lib/fetch.ts'), 'utf8');
  assert.match(sdkClassifier, /key\.startsWith\('sb_secret_'\)/, 'source breadcrumb must still be present');
  const clean = [PREVIEW.url, PREVIEW.key, sdkClassifier];
  assert.deepEqual(bundleProblems(clean, PREVIEW, []), []);
});

test.each(['a', '0', '_', '-', 'syntheticActualCredential'])('a concrete secret-key suffix %s remains forbidden beside a bare-prefix classifier', (suffix) => {
  const clean = [PREVIEW.url, PREVIEW.key, "key.startsWith('sb_secret_')"];
  assert.deepEqual(bundleProblems([...clean, `const leaked="sb_secret_${suffix}"`], PREVIEW, []), ['secret key']);
});

test('only the three pinned inert URL constructs are masked, each at most once across all bundle files', () => {
  const clean = [PREVIEW.url, PREVIEW.key];
  assert.deepEqual(bundleProblems([...clean, ...vendorConstructs], PREVIEW, []), []);
  for (const source of vendorConstructs) {
    assert.deepEqual(bundleProblems([...clean, source], PREVIEW, []), []);
    assert.deepEqual(bundleProblems([...clean, source, source], PREVIEW, []), ['local address'], 'duplicate in separate chunks fails closed');
    assert.deepEqual(bundleProblems([...clean, source + source], PREVIEW, []), ['local address'], 'duplicate in one chunk fails closed');
  }
});

test('the pinned constructs still match when the minifier renames its own names, and only then', () => {
  const clean = [PREVIEW.url, PREVIEW.key];
  // 4 Oct: the scratch paper's bundle emitted the router construct as Ee/De instead of De/Oe, and the build refused.
  const renamed = [
    'Xa=`2.117.2`,q=3e4,Ya=3*q,Za=2*q,$a=`http://localhost:9999`,_b=`supabase.auth.token`,ab={"X-Client-Info":`gotrue-js/${Xa}`}',
    vendorConstructs[1].replaceAll('(e,t,n=!1)', '(a,b,c=!1)').replace('function T(', 'function k(')
      .replaceAll('e&&(r=e.location.origin===`null`?e.location.href:e.location.origin)', 'a&&(r=a.location.origin===`null`?a.location.href:a.location.origin)')
      .replace('typeof t==`string`?t:S(t)', 'typeof b==`string`?b:S(b)').replace('!n&&', '!c&&'),
    'var Ee=new URL(`http://localhost`);function De(e){if(e.createURL)return e.createURL(`/`);try{return new URL(e.createHref(`/`),Ee)}catch{return Ee}}',
  ];
  renamed.forEach((source, i) => assert.notEqual(source, vendorConstructs[i], `construct ${i + 1} is really renamed`));
  assert.deepEqual(bundleProblems([...clean, ...renamed], PREVIEW, []), []);
  for (const source of renamed) assert.deepEqual(bundleProblems([...clean, source, source], PREVIEW, []), ['local address'], 'a renamed duplicate fails closed');
  // A name that no longer agrees with itself (the URL handed to another variable) is not the pinned construct.
  for (const source of [
    'var Ee=new URL(`http://localhost`);function De(e){if(e.createURL)return e.createURL(`/`);try{return new URL(e.createHref(`/`),Ee)}catch{return Fe}}',
    'Xa=`2.117.2`,q=3e4,Ya=3*q,Za=2*q,$a=`http://localhost:9999`,_b=`supabase.auth.token`,ab={"X-Client-Info":`gotrue-js/${Yb}`}',
  ]) assert.deepEqual(bundleProblems([...clean, source], PREVIEW, []), ['local address']);
});

test('vendor-default mutations remain forbidden and injected request endpoints are never masked', () => {
  const clean = [PREVIEW.url, PREVIEW.key];
  const mutations = [
    vendorConstructs[0].replace('2.117.2', '2.117.3'),
    vendorConstructs[0].replace('supabase.auth.token', 'custom.storage.key'),
    vendorConstructs[1].replace('e&&(r=e.location.origin===`null`?e.location.href:e.location.origin),', ''),
    vendorConstructs[1].replace('new URL(i,r)', 'fetch(r)'),
    vendorConstructs[2].replace('new URL(e.createHref(`/`),De)', 'fetch(De)'),
  ];
  for (const source of mutations) assert.deepEqual(bundleProblems([...clean, source], PREVIEW, []), ['local address']);
  for (const injection of [
    'fetch(`http://localhost:9999/auth/v1`)',
    'fetch(`http://localhost`)',
    'new WebSocket(`ws://localhost:54321`)',
    'createClient(`http://localhost:9999`,`synthetic-key`)',
    'const url=`http://127.0.0.1:54321`',
    'const socket=`wss://[::1]:54321`',
  ]) assert.deepEqual(bundleProblems([...clean, ...vendorConstructs, injection], PREVIEW, []), ['local address']);
  assert.deepEqual(bundleProblems([...clean, ...vendorConstructs, 'const key=`sb_secret_concreteSyntheticKey`', TEST.url], PREVIEW, [TEST]), ['secret key', 'other project']);
});

test('the router fallback may share a var declaration, but its body and unique occurrence stay pinned', () => {
  const clean = [PREVIEW.url, PREVIEW.key];
  const merged = `var previous=class{},${vendorConstructs[2].slice(4)}`;
  assert.deepEqual(bundleProblems([...clean, merged], PREVIEW, []), []);
  assert.deepEqual(bundleProblems([...clean, merged, vendorConstructs[2]], PREVIEW, []), ['local address']);
  assert.deepEqual(bundleProblems([...clean, merged, merged], PREVIEW, []), ['local address']);
  assert.deepEqual(bundleProblems([...clean, merged.replace('new URL(e.createHref(`/`),De)', 'fetch(De)')], PREVIEW, []), ['local address']);
  assert.deepEqual(bundleProblems([...clean, merged.replace('catch{return De}', 'catch{return other}')], PREVIEW, []), ['local address']);
  assert.deepEqual(bundleProblems([...clean, merged, 'fetch(`http://localhost`)'], PREVIEW, []), ['local address']);
});
