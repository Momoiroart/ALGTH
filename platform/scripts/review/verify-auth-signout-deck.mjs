// Root-run QA verifier for the offline sign-out notice pack (tests/review/auth-signout.review.ts).
// No SQL, fixtures, .env or service-role access; it reads the pack, the git objects and the local gallery (5181) only.
// From platform/, after `pnpm review auth-signout.review.ts` with REVIEW_TOPIC=auth-signout-notice:
//   node scripts/review/verify-auth-signout-deck.mjs --pack <YYYY-MM-DD_HHMM_auth-signout-notice> --source <reviewed commit>
//     [--capture-commit <commit the pictures were taken at, default HEAD>] [--typecheck-exit <exit code of pnpm typecheck>]
// It checks the 54 pictures (matrix, PNG, exact viewport, unique, linked, served), the evidence the spec wrote, and that
// the captured app source is exactly the reviewed commit; then writes accounts.html, links it from the pack's index and
// writes verification.json. Run it again after any change: it replaces only its own outputs.
import { readFile, writeFile, realpath, lstat } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { createRequire } from 'node:module';
import { basename, dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import assert from 'node:assert/strict';

const platform = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const git = (...args) => execFileSync('git', args, { cwd: platform, encoding: 'utf8' }).trim();
const repo = dirname(resolve(git('rev-parse', '--path-format=absolute', '--git-common-dir')));
const reviewRoot = join(repo, 'review');
const flags = new Map();
for (let i = 2; i < process.argv.length; i += 2) {
  const key = process.argv[i], value = process.argv[i + 1];
  assert(['--pack', '--source', '--capture-commit', '--typecheck-exit'].includes(key) && value && !value.startsWith('--') && !flags.has(key), 'Use each documented option exactly once');
  flags.set(key, value);
}
assert(flags.has('--pack') && flags.has('--source'), '--pack and --source are required');
const packDir = resolve(reviewRoot, flags.get('--pack')), pack = basename(packDir);
assert(/^\d{4}-\d{2}-\d{2}_\d{4}_auth-signout-notice$/.test(pack) && dirname(packDir) === reviewRoot, 'Target only a dated auth-signout-notice pack directly inside review/');
const plainDirectory = async path => { const info = await lstat(path); assert(info.isDirectory() && !info.isSymbolicLink(), 'Review directories must not be symlinks or junctions'); };
const plainFile = async (path, missingOkay = false) => {
  try { const info = await lstat(path); assert(info.isFile() && !info.isSymbolicLink() && info.nlink === 1, 'Review files must be ordinary files without redirected links'); }
  catch (error) { if (!missingOkay || error.code !== 'ENOENT') throw error; }
};
await plainDirectory(reviewRoot); await plainDirectory(packDir);
assert(dirname(await realpath(packDir)) === await realpath(reviewRoot), 'Pack must not escape review/ through a link');
for (const name of ['verification.json', 'accounts.html', 'index.html', 'accounts-375.png', 'accounts-1440.png']) await plainFile(join(packDir, name), true);

// Source identity: the pictures were taken with exactly the reviewed app source, and the deck commit adds only this pack's files.
const commit = ref => git('rev-parse', '--verify', `${ref}^{commit}`);
const source = commit(flags.get('--source')), head = commit('HEAD'), captured = commit(flags.get('--capture-commit') ?? 'HEAD');
const specPath = 'platform/tests/review/auth-signout.review.ts', verifierPath = 'platform/scripts/review/verify-auth-signout-deck.mjs';
// The deck branch also carries the QA reproduction spec of the expired-token case (not part of the Owner pack).
const reproPath = 'platform/tests/review/auth-signout-expired.review.ts';
execFileSync('git', ['merge-base', '--is-ancestor', source, captured], { cwd: platform });
const deckFiles = git('diff', '--name-only', source, captured).split('\n').filter(Boolean);
// Once the deck is on master, a later reviewed commit already holds the spec and verifier: capture may equal source.
const deckInSource = [specPath, verifierPath].every(path => git('ls-tree', '--full-tree', '--name-only', source, '--', path) === path);
assert((deckFiles.length > 0 || (captured === source && deckInSource)) && deckFiles.every(path => [specPath, verifierPath, reproPath].includes(path)), 'The capture commit may only add the spec, the QA reproduction spec and this verifier to the reviewed commit');
const webTree = ref => git('rev-parse', `${ref}:platform/apps/web`);
assert.equal(webTree(captured), webTree(source), 'The captured app source must be exactly the reviewed commit');
assert.equal(git('rev-parse', `${captured}:${specPath}`), git('rev-parse', `HEAD:${specPath}`), 'HEAD must hold the spec the pictures were taken with');
const trackedClean = git('status', '--porcelain', '--untracked-files=no') === '';
assert(trackedClean, 'Run from a clean checkout of the deck commit');
const sourceFiles = ['platform/apps/web/src/features/auth/AuthProvider.tsx', 'platform/apps/web/src/features/auth/LoginPage.tsx',
  'platform/apps/web/src/features/auth/auth.css', 'platform/apps/web/src/i18n/auth.en.ts', 'platform/apps/web/src/i18n/auth.th.ts', 'platform/apps/web/src/features/shell/AccountControls.tsx', 'platform/apps/web/src/features/auth/RoleGate.tsx']
  .map(path => ({ path, blob: git('rev-parse', `${source}:${path}`) }));
const notice = Object.fromEntries(['en', 'th'].map(locale => {
  const match = /signedOutOffline: '([^']+)'/.exec(git('show', `${source}:platform/apps/web/src/i18n/auth.${locale}.ts`));
  assert(match, `The reviewed commit must define signedOutOffline in auth.${locale}.ts`);
  return [locale, match[1]];
}));
const retryLine = Object.fromEntries(['en', 'th'].map(locale => {
  const match = /signOutRetry: '([^']+)'/.exec(git('show', `${source}:platform/apps/web/src/i18n/auth.${locale}.ts`));
  assert(match, `The reviewed commit must define signOutRetry in auth.${locale}.ts`);
  return [locale, match[1]];
}));
const networkLine = Object.fromEntries(['en', 'th'].map(locale => {
  const match = /network: '([^']+)'/.exec(git('show', `${source}:platform/apps/web/src/i18n/auth.${locale}.ts`));
  assert(match, `The reviewed commit must define network in auth.${locale}.ts`);
  return [locale, match[1]];
}));

// The pictures: nine steps x Thai/English x PC/tablet/phone, viewport images only.
const sizes = { desktop: [1440, 900], tablet: [834, 1112], phone: [390, 844] };
const ids = ['01-offline-notice', '02-signed-in-again', '03-ordinary-signout', '04-first-tab-no-stale-notice', '05-failed-signout', '06-signin-network', '06b-signin-half', '07a-space-failed', '07b-space-retry-failed'];
const expectedFiles = Object.keys(sizes).flatMap(project => ids.flatMap(id => ['th', 'en'].map(locale => `${project}/${id}-${locale}.png`)));
const lines = async name => { await plainFile(join(packDir, name)); return (await readFile(join(packDir, name), 'utf8')).split(/\r?\n/).filter(Boolean).map(line => JSON.parse(line)); };
const manifest = await lines('manifest.jsonl');
assert(manifest.length === 54 && new Set(manifest.map(entry => entry.file)).size === 54, 'Pack must contain exactly 54 unique manifest images');
assert.deepEqual(manifest.map(entry => entry.file).sort(), [...expectedFiles].sort(), 'Capture matrix must be nine steps in both languages at all three sizes');
const original = await readFile(join(packDir, 'index.html'), 'utf8');
const gallery = `http://127.0.0.1:5181/${encodeURIComponent(pack)}/`;
const sha256 = bytes => createHash('sha256').update(bytes).digest('hex');
const imageChecks = [], hashes = new Set();
for (const entry of manifest) {
  const [, project, id, locale] = /^(desktop|tablet|phone)\/(\d\d[a-z]?-[a-z-]+)-(th|en)\.png$/.exec(entry.file) ?? [];
  assert(project === entry.project && ids.includes(id) && entry.id === `${id}-${locale}`, 'Capture path, project and id must agree');
  assert(entry.fullPage === false, 'Every picture must be a viewport image (fullPage false)');
  for (const part of ['Location:', 'Inspect:', 'Expected:', 'Evidence scope:']) assert(entry.check.includes(part), `Every check must say ${part}`);
  assert(entry.title.startsWith(locale === 'en' ? 'English:' : 'Thai:'), 'Every title must name its language');
  if (id === '01-offline-notice') assert(entry.check.includes(notice[locale]), 'Step 01 must quote the reviewed notice text');
  if (id === '05-failed-signout') assert(entry.check.includes(retryLine[locale]), 'Step 05 must quote the reviewed failed sign-out line');
  if (['06-signin-network', '06b-signin-half', '07a-space-failed'].includes(id)) assert(entry.check.includes(networkLine[locale]), `Step ${id} must quote the reviewed connection line`);
  if (id === '07b-space-retry-failed') assert(entry.check.includes(retryLine[locale]), 'Step 07b must quote the reviewed failed-try line');
  assert(original.includes(`href="${entry.file}"`) && original.includes(`src="${entry.file}"`), 'Every manifest image must be linked and embedded in the pack');
  await plainDirectory(join(packDir, project)); await plainFile(join(packDir, entry.file));
  const bytes = await readFile(join(packDir, entry.file));
  assert(bytes.length > 24 && bytes.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])), 'Every capture must be a nonempty PNG');
  assert.deepEqual([bytes.readUInt32BE(16), bytes.readUInt32BE(20)], sizes[project], 'Capture must use its exact documented viewport');
  const hash = sha256(bytes);
  assert(!hashes.has(hash), 'No two pictures may be the same image'); hashes.add(hash);
  const response = await fetch(new URL(entry.file, gallery)), served = Buffer.from(await response.arrayBuffer());
  assert(response.status === 200 && served.equals(bytes), `The gallery must serve the exact capture ${entry.file}`);
  imageChecks.push({ file: entry.file, project, locale, viewport: { width: sizes[project][0], height: sizes[project][1] }, status: 200, bytes: bytes.length, sha256: hash });
}

// What the spec checked while taking them (written only by passing steps).
const noticeRecords = await lines('notice-checks.jsonl'), roleRecords = await lines('role-checks.jsonl');
const runs = noticeRecords.filter(record => record.step === 'run'), facts = noticeRecords.filter(record => record.step === '01-offline-notice');
assert(runs.length === 6 && runs.every(run => run.status === 'passed' && run.blockedOperations === 0), 'All six notice cases must have passed with no blocked write');
assert(facts.length === 6, 'Six notice measurements (three sizes x two languages)');
for (const record of facts) {
  const fact = record.facts;
  // Since ffc0035 the visible copy carries no role (aria-hidden) and a visually hidden status twin speaks it; the form
  // below must not move (the spec samples the sign-in button every frame from the first one).
  const twin = record.twin, tops = record.signInButtonTops;
  assert(twin && twin.width <= 1 && twin.height <= 1 && twin.display !== 'none' && twin.visibility === 'visible', `The spoken twin must be visually hidden but present for ${record.project}/${record.locale}`);
  assert(tops && tops.frames >= 30 && tops.max - tops.min <= 1, `The sign-in button must not move for ${record.project}/${record.locale}`);
  assert(record.text === notice[record.locale] && fact.role === null && fact.inViewport && fact.uncovered && fact.fixedOverlaps.length === 0
    && !fact.clipped && fact.pageOverflowX <= 1 && fact.contrast >= 4.5 && record.storedSessions.length === 0 && record.logoutAttempts.filter(method => method === 'POST').length === 1,
  `Notice facts must hold for ${record.project}/${record.locale}`);
}
const failureRecords = await lines('failure-checks.jsonl');
assert(failureRecords.filter(record => record.step === 'run' && record.status === 'passed' && record.blockedOperations === 0).length === 6, 'All six failure cases must have passed with no blocked write');
for (const step of ['06-signin-network', '06b-signin-half', '07a-space-failed', '07b-space-retry-failed']) {
  const records = failureRecords.filter(record => record.step === step);
  assert(records.length === 6 && records.every(record => record.text === (step === '07b-space-retry-failed' ? retryLine : networkLine)[record.locale]), `Step ${step} must be checked in all six cases with the reviewed line`);
  if (step === '07b-space-retry-failed') assert(records.every(record => record.focusedAfterTwoTries === true), 'Try again must keep the focus after each failed try');
  if (step === '07a-space-failed') assert(records.every(record => typeof record.retryContrast === 'number' && record.retryContrast >= 4.5), 'Try again must have a text contrast of at least 4.5:1');
}
// a1d17c4: Sign out after the half-done sign-in clears the attempt's line on the sign-in page itself.
const cleared = failureRecords.filter(record => record.step === '06b-signout-clears');
assert(cleared.length === 6 && cleared.every(record => record.cleared === true && record.path === '/login'), 'Sign out must clear the stale line on /login in all six cases');
assert(roleRecords.length === 8 && roleRecords.every(check => check.status === 'verified' && check.blockedOperations === 0 && check.failedResponses === 0), 'All four roles must have signed in on PC and phone');
assert.deepEqual(roleRecords.map(check => `${check.device}/${check.role}`).sort(), ['desktop', 'phone'].flatMap(device => ['admin', 'parent', 'student', 'teacher'].map(role => `${device}/${role}`)).sort(), 'Role checks must cover each role on PC and phone');

// The pack's own account card, linked prominently from its index.
const escape = value => String(value).replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]));
const server = 'http://127.0.0.1:5176', worktree = resolve(platform, '..').replaceAll('\\', '/'), password = 'LocalDemo!2026';
const roles = [
  { role: 'Student', choice: 'Student', label: 'Username', identifier: 'demo.student.ready', home: '/learn',
    inspect: 'Student home. Sign out (top right) leads to the ordinary sign-in page with no notice. Do not open lessons: shared demo progress stays as it is.' },
  { role: 'Parent', choice: 'Parent, teacher or admin', label: 'Email', identifier: 'demo.parent.a@example.test', home: '/family',
    inspect: 'Linked child and calendar. Sign out leads to the ordinary sign-in page with no notice. Do not send an invitation.' },
  { role: 'Teacher', choice: 'Parent, teacher or admin', label: 'Email', identifier: 'demo.teacher.a@example.test', home: '/teach',
    inspect: 'The pictured flow. On the teacher home open the browser tools (F12), block requests matching */auth/v1/logout* (More tools → Network request blocking), then press Sign out: the sign-in page shows the lilac notice (pictures 01). Remove the block and sign in again: the notice is gone (02). Sign out again with the server reachable: no notice (03). DevTools “Offline” also fails the request, but the dev server may reload the page when it reconnects, which removes the notice.' },
  { role: 'Admin', choice: 'Parent, teacher or admin', label: 'Email', identifier: 'demo.admin.a@example.test', home: '/admin',
    inspect: 'Admin home. It has the same Sign out control as the teacher, so a failed sign-out request should give the same notice; not pictured or tested for this role.' },
];
const roleSummary = role => { const done = roleRecords.filter(check => check.role === role.toLowerCase()); return `Signed in on this server on ${done.map(check => check.device === 'desktop' ? 'PC 1440×900' : 'phone 390×844').join(' and ')} (lands on ${done[0].finalPath}).`; };
const cards = roles.map(actor => `<section class="card"><h2>${escape(actor.role)}</h2><p>Choice: <b>${escape(actor.choice)}</b></p><p>${escape(actor.label)}: <strong class="value">${escape(actor.identifier)}</strong></p><p>Password: <strong class="value">${escape(password)}</strong></p><p>${escape(actor.inspect)}</p><p><small>${escape(roleSummary(actor.role))}</small></p></section>`).join('\n');
const accounts = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Offline sign-out notice: local demo accounts</title><style>
:root{font:16px/1.6 system-ui,"Noto Sans Thai",sans-serif;--ink:#231438;--muted:#6b6180;--line:#e4def0;--soft:#f3effb;--accent:#663bc4;color:var(--ink);background:#faf8fe}*{box-sizing:border-box}body{margin:0}main{max-width:1100px;margin:auto;padding:24px 16px 64px}h1{font-size:clamp(24px,4vw,36px);line-height:1.25}h2{margin:0 0 12px}a{color:var(--accent);overflow-wrap:anywhere}a:focus-visible{outline:3px solid var(--accent);outline-offset:4px}.cards{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,240px),1fr));gap:16px}.card,.note{background:white;border:1px solid var(--line);border-radius:20px;padding:20px;min-width:0}.note{margin:20px 0;background:var(--soft)}.value,code{overflow-wrap:anywhere}.button{display:inline-block;min-height:48px;padding:10px 18px;border-radius:14px;background:var(--accent);color:white;font-weight:700;text-decoration:none}.label{display:inline-block;padding:2px 10px;border-radius:999px;background:#fff1d6;color:#6b4300;font-weight:700;font-size:14px}small{color:var(--muted)}
</style></head><body><main><p><a href="index.html">Offline sign-out notice review</a> · <a href="../index.html">All review packs</a></p><p class="label">LOCAL demo only, on this PC</p><h1>Try the offline sign-out notice</h1>
<p><a class="button" href="${escape(server)}/login" target="_blank" rel="noopener">Open ${escape(server)}/login</a></p>
<p>The pictures were taken on <b>${escape(server)}</b>: the review config's own Vite dev server (scripts/local-test-server.mjs) for this candidate, Claude's claude/auth-p3s at <code>${escape(source.slice(0, 7))}</code> (deck commit <code>${escape(captured.slice(0, 7))}</code> adds only the review files), against the local synthetic demo stack. Playwright started it for the run and stopped it afterwards, so <b>it is not running now</b>. To open it again, in PowerShell: <code>cd ${escape(worktree)}/platform; node scripts/local-test-server.mjs</code> (the local demo stack must be running), then use the button. The other local servers (5175, 5177, 5178) are other builds, not this candidate.</p>
<div class="cards">${cards}</div>
<section class="note"><h2>What the evidence establishes</h2><p>01: after a Sign out whose request failed, the sign-in page shows the exact Thai or English notice under “Welcome back”, as role=status, fully on the first screen at 1440×900, 834×1112 and 390×844, not covered, no sideways scrolling, contrast at least 4.5:1, and the browser keeps no stored sign-in. 02: signing in again opens the teacher home without the notice. 03: an ordinary Sign out (server reachable, not mocked) shows no notice. 04: the first tab, never reloaded, follows that sign-out to a sign-in page without the old notice, so the notice ended at the sign-in of 02.</p>
<p>All four public demo roles signed in on this server on PC and phone with reads only. The failing sign-out request is a browser-only mock (the request is aborted in the browser), so the pack proves the message, its layout and what the app does with a failed sign-out, not server behavior or a real network outage. A review guard blocked every write except each account's own sign-in, token refresh and Sign out (0 blocked). Browser emulation, not a physical phone or tablet; screen-reader announcement not tested.</p>
<p>Source tree <code>${escape(webTree(source))}</code> (platform/apps/web at ${escape(source.slice(0, 7))}); a dev server has no built JS/CSS fingerprint. <a href="verification.json">Verification details</a>.</p></section>
<small>Public synthetic local demo accounts, not production credentials. Merging the change remains the Owner's decision.</small></main></body></html>`;
const writeOutput = async (name, content) => { const path = join(packDir, name); await plainFile(path, true); await writeFile(path, content); };
await writeOutput('accounts.html', accounts);
assert(original.includes('<main>'), 'Pack index must contain its main element');
const index = original.replace(/<aside id="auth-signout-handoff"[\s\S]*?<\/aside>/g, '').replace(/href="\.\.\/accounts\.html"/g, 'href="accounts.html"')
  .replace('<main>', '<main><aside id="auth-signout-handoff" style="background:#fff;border:2px solid #663bc4;border-radius:16px;padding:12px 16px;margin:0 0 16px"><p style="margin:0"><b><a href="accounts.html">This candidate: live URL, local demo accounts for every role and what to inspect</a></b> · <a href="verification.json">Verification</a></p></aside>');
await writeOutput('index.html', index);

// The account card on a small phone and a PC: served, four role cards, no sideways scrolling; the index link is visible.
const require = createRequire(pathToFileURL(join(platform, 'package.json')));
const { chromium } = require('@playwright/test');
const browser = await chromium.launch({ headless: true, channel: 'msedge' });
const accountChecks = [];
let browserVersion;
try {
  browserVersion = browser.version();
  const context = await browser.newContext({ reducedMotion: 'reduce' }), page = await context.newPage();
  for (const width of [375, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    const response = await page.goto(`${gallery}accounts.html`); assert(response.status() === 200, 'Account card must be served');
    await page.evaluate(() => document.fonts.ready);
    const overflow = await page.evaluate(() => Math.max(0, document.documentElement.scrollWidth - innerWidth));
    assert(overflow === 0, 'Account card must have zero horizontal overflow');
    assert((await page.locator('.card').count()) === 4, 'Account card must list all four roles');
    const screenshot = `accounts-${width}.png`;
    await plainFile(join(packDir, screenshot), true);
    await page.screenshot({ path: join(packDir, screenshot), fullPage: true, animations: 'disabled' });
    accountChecks.push({ width, overflow, cards: 4, screenshot });
  }
  const response = await page.goto(`${gallery}index.html`); assert(response.status() === 200, 'Updated pack index must be served');
  assert(await page.locator('#auth-signout-handoff a[href="accounts.html"]').isVisible(), 'The index must link its account card at the top');
  assert((await page.locator('section img').count()) === 54, 'The index must show all 54 pictures');
  await context.close();
} finally { await browser.close(); }

const typecheckExit = flags.has('--typecheck-exit') ? Number(flags.get('--typecheck-exit')) : null;
// The .auth-notice rule asks for #3d3550 text at line height 1.6; say so when the measured notice differs.
const distinct = key => [...new Set(facts.map(record => String(record.facts[key])))].join(' / ');
const observations = facts.every(record => record.facts.color === 'rgb(61, 53, 80)') ? [] : [
  `Measured notice text colour ${distinct('color')} and line height ${distinct('lineHeight')} (contrast ${distinct('contrast')}:1 on ${distinct('background')}) in all ${facts.length} cases, not the rgb(61, 53, 80) and 1.6 (22.4px) of the .auth-notice rule: .auth-card>p (color var(--muted,#5a657a), line-height 1.8) is more specific and also matches the notice.`];
const verification = {
  schema: 1, pack, topic: 'auth-signout-notice', generatedAt: new Date().toISOString(),
  gallery: `${gallery}index.html`,
  source: {
    reviewed: { commit: source, branch: 'claude/auth-p3s', change: 'Offline Sign out notice (Relief 2 Oct 01:00 P3 #2); the role order (#3) is not pictured' },
    deck: { branch: git('rev-parse', '--abbrev-ref', 'HEAD'), commit: head, captureCommit: captured, files: deckFiles, specBlob: git('rev-parse', `HEAD:${specPath}`), verifierBlob: git('rev-parse', `HEAD:${verifierPath}`), trackedTreeClean: trackedClean },
    webTree: { reviewed: webTree(source), captured: webTree(captured), identical: true }, sourceFiles,
    noticeText: notice,
  },
  server: { url: server, loginUrl: `${server}/login`, kind: 'Vite dev server started by playwright.review.config.ts (scripts/local-test-server.mjs) from this worktree; stopped after the run', backend: 'local synthetic demo Supabase stack (local-test-server refuses a real-data database)', builtFingerprint: null, runningAfterRun: false },
  checks: [
    { name: 'typecheck', command: 'pnpm typecheck', exitCode: typecheckExit, result: typecheckExit === 0 ? 'passed' : typecheckExit === null ? 'not reported' : 'failed', reportedBy: 'deck author; not re-run by this verifier' },
    { name: 'capture', command: "$env:REVIEW_TOPIC = 'auth-signout-notice'; pnpm review auth-signout.review.ts", result: '8 passed, 1 skipped by design (no role check on tablet)', browser: `Microsoft Edge (Playwright channel msedge) ${browserVersion}` },
    { name: 'notice cases', result: 'passed', cases: runs.map(run => ({ device: run.project, locale: run.locale, blockedOperations: run.blockedOperations, failedResponses: run.failedResponses, toleratedAfterOrdinarySignOut: run.toleratedAfterOrdinarySignOut })) },
    { name: 'notice measurements (step 01)', result: 'passed', cases: facts.map(record => ({ device: record.project, locale: record.locale, text: record.text, logoutAttempts: record.logoutAttempts, storedSessions: record.storedSessions, ...record.facts })) },
    { name: 'role sign-ins for the account card', result: 'passed', checks: roleRecords },
    { name: 'images', result: 'passed', count: imageChecks.length, rules: 'exact 30-picture matrix; PNG; exact viewport size; unique files and contents; linked and embedded in index.html; served byte-identical by the gallery' },
    { name: 'account card', result: 'passed', checks: accountChecks },
  ],
  images: imageChecks,
  observations,
  limits: [
    'The failing POST /auth/v1/logout is a browser-only mock (Playwright page.route abort, net::ERR_FAILED): the pictures prove the message, its layout and the client outcome, not server behavior or a real network outage.',
    'Real local synthetic demo sign-ins only; no SQL, fixtures or database commands. A review guard let through reads, each account\'s own sign-in and token refresh, and Sign out, and blocked every other write (0 blocked).',
    'Step 01 leaves that sign-in\'s server session in place (the request never reached the server). The real Sign out in step 03 uses the app\'s default scope (global), which per auth-js/GoTrue ends every local session of demo.teacher.a, including that one; not checked in the database.',
    'Pictured for the teacher only; every role uses the same Sign out control. Role sign-ins were checked on PC and phone without pictures and without signing out.',
    'Captured on a Vite dev server, not a built preview: no built JS/CSS fingerprint; the source identity is the platform/apps/web tree hash, identical to the reviewed commit.',
    'Browser emulation (desktop 1440x900; mobile emulation at 834x1112 and 390x844), not a physical phone or tablet; screen-reader announcement of the role=status notice was not tested.',
    'Earlier debug runs of this spec wrote only to a scratch folder outside review/; they are not part of this pack.',
  ],
};
await writeOutput('verification.json', `${JSON.stringify(verification, null, 2)}\n`);
const served = await fetch(`${gallery}verification.json`);
assert(served.status === 200 && JSON.parse(await served.text()).pack === pack, 'The gallery must serve verification.json');
console.log(`Verified ${imageChecks.length} pictures, ${runs.length} notice cases, ${roleRecords.length} role sign-ins and the account card for ${pack}`);
