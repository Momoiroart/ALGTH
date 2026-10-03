// Root-run QA verifier for the focus-ring-theme review pack (tests/review/focus-ring-theme.review.ts): every control's
// focus ring in the student's theme (Claude's claude/focus-ring), Try again's, and a teacher page's for comparison. No SQL, .env or service-role access: it reads the pack,
// its evidence, the git objects and the review spec only, and opens the account card it writes in a local browser.
// From platform/, after `pnpm review focus-ring-theme.review.ts` with REVIEW_TOPIC=focus-ring-theme, on a clean
// checkout of the deck commit:
//   node scripts/review/verify-focus-ring-deck.mjs --pack <YYYY-MM-DD_HHMM_focus-ring-theme> --source <reviewed commit>
//     [--capture <the review run's summary, e.g. "6 passed">] [--merged-with <master commit the deck branch merged>]
//     [--typecheck-exit <exit code of pnpm typecheck>]
// It checks the pictures (every step in Thai and English at PC 1440x900, tablet 834x1112 and phone 390x844; PNG; exact
// viewport; unique; linked and embedded in the pack's index), the evidence (each theme's five controls: the ring in the
// theme's primary at 3:1 or more on what it sits on; Try again's; the teacher's purple), and that app.css,
// features/auth and features/shell are exactly the reviewed commit's. Then it writes accounts.html and verification.json and links both from the index. Rerunning replaces only
// its own outputs.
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
const options = ['--pack', '--source', '--capture', '--merged-with', '--typecheck-exit'];
const flags = new Map();
for (let i = 2; i < process.argv.length; i += 2) {
  const key = process.argv[i], value = process.argv[i + 1];
  assert(options.includes(key) && value && !value.startsWith('--') && !flags.has(key), `Use each of ${options.join(', ')} at most once, with a value`);
  flags.set(key, value);
}
assert(flags.has('--pack') && flags.has('--source'), '--pack and --source are required');
const packDir = resolve(reviewRoot, flags.get('--pack')), pack = basename(packDir);
const topic = /^\d{4}-\d{2}-\d{2}_\d{4}_(focus-ring-theme)$/.exec(pack)?.[1];
assert(topic && dirname(packDir) === reviewRoot, 'Target only a dated focus-ring-theme pack directly inside review/');
const plainDirectory = async path => { const info = await lstat(path); assert(info.isDirectory() && !info.isSymbolicLink(), 'Review directories must not be symlinks or junctions'); };
const plainFile = async (path, missingOkay = false) => {
  try { const info = await lstat(path); assert(info.isFile() && !info.isSymbolicLink() && info.nlink === 1, 'Review files must be ordinary files without redirected links'); }
  catch (error) { if (!missingOkay || error.code !== 'ENOENT') throw error; }
};
await plainDirectory(reviewRoot); await plainDirectory(packDir);
assert(dirname(await realpath(packDir)) === await realpath(reviewRoot), 'Pack must not escape review/ through a link');
for (const name of ['verification.json', 'accounts.html', 'index.html', 'accounts-375.png', 'accounts-1440.png']) await plainFile(join(packDir, name), true);

// Source identity: the deck commit holds the reviewed commit, and its sign-in and theme code is exactly the reviewed
// commit's; beyond the reviewed commit and master, the deck adds only tests and review scripts.
const commit = ref => git('rev-parse', '--verify', `${ref}^{commit}`);
const source = commit(flags.get('--source')), head = commit('HEAD');
execFileSync('git', ['merge-base', '--is-ancestor', source, head], { cwd: platform });
const tree = (ref, path) => git('rev-parse', `${ref}:${path}`);
const areas = ['platform/apps/web/src/app.css', 'platform/apps/web/src/features/auth', 'platform/apps/web/src/features/shell'];
for (const area of areas) assert.equal(tree(head, area), tree(source, area), `The captured ${area} must be exactly the reviewed commit's`);
const trackedClean = git('status', '--porcelain', '--untracked-files=no') === '';
assert(trackedClean, 'Run from a clean checkout of the deck commit');
const merged = flags.has('--merged-with') ? commit(flags.get('--merged-with')) : null;
if (merged) execFileSync('git', ['merge-base', '--is-ancestor', merged, head], { cwd: platform });
const extra = git('diff', '--name-only', source, head).split('\n').filter(Boolean);
const outsideMaster = merged ? git('diff', '--name-only', merged, head).split('\n').filter(Boolean).filter(path => !git('diff', '--name-only', merged, source).split('\n').includes(path)) : [];
assert(outsideMaster.every(path => path.startsWith('platform/tests/') || path.startsWith('platform/scripts/review/')),
  `Beyond the reviewed commit and master, the deck commit may change only tests and review scripts: ${outsideMaster.join(', ')}`);

// The pictures: every step in Thai and English at all three sizes, viewport images only.
const steps = ['01-purple-dark-signout', '02-purple-dark-main', '03-ocean-dark-menu', '04-ocean-dark-hero', '05-berry-light-language', '06-berry-light-main', '07-forest-light-signout', '08-forest-light-hero', '09-try-again-ocean-dark', '10-teacher-menu'];
const sizes = { desktop: [1440, 900], tablet: [834, 1112], phone: [390, 844] };
const lines = async name => { await plainFile(join(packDir, name)); return (await readFile(join(packDir, name), 'utf8')).split(/\r?\n/).filter(Boolean).map(line => JSON.parse(line)); };
const manifest = await lines('manifest.jsonl');
const expected = Object.keys(sizes).flatMap(project => steps.flatMap(id => ['th', 'en'].map(locale => `${project}/${id}-${locale}.png`)));
assert(new Set(manifest.map(entry => entry.file)).size === manifest.length, 'No picture may be listed twice');
assert.deepEqual(manifest.map(entry => entry.file).sort(), expected.sort(), 'Every step must be pictured in both languages at all three sizes');
const original = await readFile(join(packDir, 'index.html'), 'utf8');
const sha256 = bytes => createHash('sha256').update(bytes).digest('hex');
const imageChecks = [], hashes = new Set();
for (const entry of manifest) {
  const [, project, id, locale] = /^(desktop|tablet|phone)\/(\d\d-[a-z0-9-]+)-(th|en)\.png$/.exec(entry.file);
  assert(project === entry.project && entry.id === `${id}-${locale}`, 'Capture path, project and id must agree');
  assert(entry.fullPage === false, 'Every picture must be a viewport image (fullPage false)');
  for (const part of ['Location:', 'Inspect:', 'Expected:', 'Evidence scope:']) assert(entry.check.includes(part), `Every check must say ${part}`);
  assert(entry.title.startsWith(locale === 'en' ? 'English:' : 'Thai:'), 'Every title must name its language');
  assert(original.includes(`href="${entry.file}"`) && original.includes(`src="${entry.file}"`), 'Every picture must be linked and embedded in the pack');
  await plainDirectory(join(packDir, project)); await plainFile(join(packDir, entry.file));
  const bytes = await readFile(join(packDir, entry.file));
  assert(bytes.length > 24 && bytes.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])), 'Every capture must be a nonempty PNG');
  assert.deepEqual([bytes.readUInt32BE(16), bytes.readUInt32BE(20)], sizes[project], 'Every capture must use its exact viewport');
  const hash = sha256(bytes);
  assert(!hashes.has(hash), `No two pictures may be the same image (${entry.file})`); hashes.add(hash);
  imageChecks.push({ file: entry.file, project, locale, viewport: { width: sizes[project][0], height: sizes[project][1] }, bytes: bytes.length, sha256: hash });
}

// The evidence the spec measured in the page, for every screen and language.
const records = await lines('ring-checks.jsonl');
const rgbOf = hex => `rgb(${[1, 3, 5].map(at => parseInt(hex.slice(at, at + 2), 16)).join(', ')})`;
const evidenceChecks = [];
for (const project of Object.keys(sizes)) for (const locale of ['th', 'en']) {
  const mine = records.filter(record => record.project === project && record.locale === locale);
  for (const key of ['purple-dark', 'ocean-dark', 'berry-light', 'forest-light']) {
    const theme = mine.find(record => record.step === key);
    assert(theme, `${project} ${locale} ${key}: ring evidence`);
    const controls = Object.entries(theme.controls);
    assert.equal(controls.length, 5, `${project} ${locale} ${key}: five controls measured`);
    for (const [name, control] of controls) {
      assert.equal(control.ring, rgbOf(theme.primary), `${project} ${locale} ${key} ${name}: the ring takes the theme's primary`);
      assert(control.lowest >= 3, `${project} ${locale} ${key} ${name}: 3:1 or more on what it sits on`);
    }
    evidenceChecks.push({ project, locale, step: key, theme: theme.theme, primary: theme.primary, lowest: Math.min(...controls.map(([, control]) => control.lowest)) });
  }
  const retry = mine.find(record => record.step === 'try-again'), staff = mine.find(record => record.step === 'teacher');
  assert(retry && retry.ring === rgbOf(retry.primary) && retry.lowest >= 3, `${project} ${locale}: Try again's ring in the theme's primary, 3:1 or more`);
  assert(staff && staff.ring === rgbOf('#663bc4') && staff.lowest >= 3, `${project} ${locale}: the teacher's ring is the default purple, 3:1 or more`);
  const run = mine.find(record => record.step === 'run');
  assert(run && run.status === 'passed', `${project} ${locale}: the run passed`);
  evidenceChecks.push({ project, locale, step: 'try-again/teacher', tryAgain: retry.lowest, teacher: staff.lowest, blockedOperations: run.blockedOperations });
}

// The pack's own account card, linked from the top of its index.
const escape = value => String(value).replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]));
const demo = 'http://127.0.0.1:5175', worktree = resolve(platform, '..').replaceAll('\\', '/'), password = 'LocalDemo!2026';
const roles = [
  { role: 'Student', choice: 'Student', label: 'Username', identifier: 'demo.student.ready',
    inspect: 'After the merge: on the Me page pick the dark theme and a colour, then press Tab through the home page. Every focus ring (Sign out, the menu, the language select, Keep building, the hero card) is in your colour, and easy to see on the dark page.' },
  { role: 'Teacher', choice: 'Parent, teacher or admin', label: 'Email', identifier: 'demo.teacher.a@example.test',
    inspect: 'Press Tab on the teacher pages: the ring is the default purple, as before (staff have no theme).' },
  { role: 'Parent', choice: 'Parent, teacher or admin', label: 'Email', identifier: 'demo.parent.a@example.test',
    inspect: 'Nothing changes: the default purple ring.' },
  { role: 'Admin', choice: 'Parent, teacher or admin', label: 'Email', identifier: 'demo.admin.a@example.test',
    inspect: 'Nothing changes: the default purple ring.' },
];
const cards = roles.map(actor => `<section class="card"><h2>${escape(actor.role)}</h2><p>Choice: <b>${escape(actor.choice)}</b></p><p>${escape(actor.label)}: <strong class="value">${escape(actor.identifier)}</strong></p><p>Password: <strong class="value">${escape(password)}</strong></p><p>${escape(actor.inspect)}</p></section>`).join('\n');
const spec = 'platform/tests/review/focus-ring-theme.review.ts';
const accounts = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${escape(topic)}: local demo accounts</title><style>
:root{font:16px/1.6 system-ui,"Noto Sans Thai",sans-serif;--ink:#231438;--muted:#6b6180;--line:#e4def0;--soft:#f3effb;--accent:#663bc4;color:var(--ink);background:#faf8fe}*{box-sizing:border-box}body{margin:0}main{max-width:1100px;margin:auto;padding:24px 16px 64px}h1{font-size:clamp(24px,4vw,36px);line-height:1.25}h2{margin:0 0 12px}a{color:var(--accent);overflow-wrap:anywhere}a:focus-visible{outline:3px solid var(--accent);outline-offset:4px}.cards{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,240px),1fr));gap:16px}.card,.note{background:white;border:1px solid var(--line);border-radius:20px;padding:20px;min-width:0}.note{margin:20px 0;background:var(--soft)}.value,code{overflow-wrap:anywhere}.button{display:inline-block;min-height:48px;padding:10px 18px;border-radius:14px;background:var(--accent);color:white;font-weight:700;text-decoration:none}.label{display:inline-block;padding:2px 10px;border-radius:999px;background:#fff1d6;color:#6b4300;font-weight:700;font-size:14px}small{color:var(--muted)}
</style></head><body><main><p><a href="index.html">${escape(topic)} review</a> · <a href="../index.html">All review packs</a></p><p class="label">LOCAL demo only, on this PC</p><h1>Try it: ${escape(topic)}</h1>
<p><a class="button" href="${escape(demo)}/login" target="_blank" rel="noopener">Open ${escape(demo)}/login</a></p>
<p>The local demo at <b>${escape(demo)}</b> runs master, without this change until the merge. The pictures were taken on the review config's own dev server for this candidate (<code>${escape(source.slice(0, 7))}</code>, deck commit <code>${escape(head.slice(0, 7))}</code>), which Playwright started for the run and stopped afterwards. To open the candidate again, in PowerShell: <code>cd ${escape(worktree)}/platform; node scripts/local-test-server.mjs</code> (the local demo stack must be running).</p>
<div class="cards">${cards}</div>
<section class="note"><h2>What the evidence establishes</h2><p>Each step was pictured in Thai and English at 1440×900, 834×1112 and 390×844 (browser emulation, not physical devices), with no sideways scrolling of the page. Sign-ins were live, as the local synthetic student demo.student.ready and the teacher demo.teacher.a@example.test. The student's theme was a browser-only mock of the student_profiles read (nothing saved), and Try again's failed load a browser-only simulation. A guard blocked every write except the sign-ins, token refresh and Sign out, so no app data changed. In every theme the spec reached five controls with Tab and measured each ring's colour and its contrast against what it sits on (the nearest opaque background, or every stop of a gradient behind it).</p>
<p><a href="verification.json">Verification details</a>.</p></section>
<small>Public synthetic local demo accounts, not production credentials. Merging the change remains the Owner's decision.</small></main></body></html>`;
const writeOutput = async (name, content) => { const path = join(packDir, name); await plainFile(path, true); await writeFile(path, content); };
await writeOutput('accounts.html', accounts);
assert(original.includes('<main>'), 'Pack index must contain its main element');
const index = original.replace(/<aside id="auth-handoff"[\s\S]*?<\/aside>/g, '')
  .replace('<main>', '<main><aside id="auth-handoff" style="background:#fff;border:2px solid #663bc4;border-radius:16px;padding:12px 16px;margin:0 0 16px"><p style="margin:0"><b><a href="accounts.html">This candidate: live URL, local demo accounts for every role and what to inspect</a></b> · <a href="verification.json">Verification</a></p></aside>');
await writeOutput('index.html', index);

// The account card on a small phone and a PC: four role cards, no sideways scrolling; the index links it at the top.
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
    await page.goto(pathToFileURL(join(packDir, 'accounts.html')).href);
    await page.evaluate(() => document.fonts.ready);
    const overflow = await page.evaluate(() => Math.max(0, document.documentElement.scrollWidth - innerWidth));
    assert(overflow === 0, 'Account card must have zero horizontal overflow');
    assert((await page.locator('.card').count()) === 4, 'Account card must list all four roles');
    const screenshot = `accounts-${width}.png`;
    await plainFile(join(packDir, screenshot), true);
    await page.screenshot({ path: join(packDir, screenshot), fullPage: true, animations: 'disabled' });
    accountChecks.push({ width, overflow, cards: 4, screenshot });
  }
  await page.goto(pathToFileURL(join(packDir, 'index.html')).href);
  assert(await page.locator('#auth-handoff a[href="accounts.html"]').isVisible(), 'The index must link its account card at the top');
  assert((await page.locator('img').count()) >= manifest.length, 'The index must show every picture');
  await context.close();
} finally { await browser.close(); }

const typecheckExit = flags.has('--typecheck-exit') ? Number(flags.get('--typecheck-exit')) : null;
const verification = {
  schema: 1, pack, topic, generatedAt: new Date().toISOString(),
  source: {
    reviewed: { commit: source },
    deck: { branch: git('rev-parse', '--abbrev-ref', 'HEAD'), commit: head, mergedWithMaster: merged, filesBeyondReviewed: extra.length, specBlob: git('rev-parse', `HEAD:${spec}`), verifierBlob: git('rev-parse', 'HEAD:platform/scripts/review/verify-focus-ring-deck.mjs'), trackedTreeClean: trackedClean },
    reviewedAreas: Object.fromEntries(areas.map(area => [area, { reviewed: tree(source, area), captured: tree(head, area), identical: true }])),
    webTree: { captured: tree(head, 'platform/apps/web') },
  },
  server: { kind: 'Vite dev server started by playwright.review.config.ts (scripts/local-test-server.mjs) from this worktree, stopped after the run', backend: 'local synthetic demo Supabase stack, for sign-in and reads only', localDemo: `${demo}/login` },
  checks: [
    { name: 'typecheck', command: 'pnpm typecheck', exitCode: typecheckExit, result: typecheckExit === 0 ? 'passed' : typecheckExit === null ? 'not reported' : 'failed', reportedBy: 'deck author; not re-run by this verifier' },
    { name: 'capture', command: `$env:REVIEW_TOPIC = '${topic}'; pnpm review ${basename(spec)}`, result: flags.get('--capture') ?? 'not reported', browser: `Microsoft Edge (Playwright channel msedge) ${browserVersion}` },
    { name: 'images', result: 'passed', count: imageChecks.length, steps, rules: 'every step in Thai and English at all three sizes; PNG; exact viewport size; unique files and contents; linked and embedded in index.html' },
    { name: 'evidence', result: 'passed', checks: evidenceChecks, rules: 'in each theme, five controls reached with Tab: the ring is the theme primary at 3:1 or more on what it sits on; Try again likewise; the teacher keeps #663bc4 at 3:1 or more; every run passed' },
    { name: 'account card', result: 'passed', checks: accountChecks },
  ],
  images: imageChecks,
  limits: [
    'The theme is a browser-only mock of the student_profiles read; the failed load is a browser-only simulation (no server or account state changes). Ring contrast is measured against computed background colours and gradient stops, not rendered pixels.',
    'Sign-in is live, as the local synthetic student; a guard blocked every other write.',
    'Browser emulation (desktop 1440x900; mobile emulation at 834x1112 and 390x844), not physical devices; screen readers not tested.',
    'Captured on a Vite dev server, not a built preview: the source identity is app.css and the features/auth and features/shell tree hashes, identical to the reviewed commit.',
  ],
};
await writeOutput('verification.json', `${JSON.stringify(verification, null, 2)}\n`);
console.log(`Verified ${imageChecks.length} pictures (${steps.length} steps), the evidence and the account card for ${pack}`);
