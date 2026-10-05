// Root-run QA verifier for the lesson ideas review pack (tests/review/ideas.review.ts), adapted from verify-posn-deck.mjs. No SQL, .env or service-role access: it
// reads the pack, the git objects and the review specs only, and opens the account card it writes in a local browser.
// From platform/, after `pnpm review <spec>` with REVIEW_TOPIC=<topic>, on a clean checkout of the deck commit:
//   node scripts/review/verify-ideas-deck.mjs --pack <YYYY-MM-DD_HHMM_ideas> --source <reviewed commit>
//     [--steps <number of numbered steps>] [--capture <the review run's summary, e.g. "6 passed">]
//     [--merged-with <master commit the deck branch merged>] [--typecheck-exit <exit code of pnpm typecheck>]
// It checks the pictures (every step in Thai and English at PC 1440x900, tablet 834x1112 and phone 390x844; PNG; exact
// viewport, 320x844 for the narrow phone steps; unique; linked and embedded in the pack index), and that the deck commit
// holds the reviewed commit and adds only tests and review scripts beyond master. Then it writes accounts.html (the live URLs, every role's
// local demo account, and what can and cannot be tried live) and verification.json, and links both from the index.
// Run it again after any change: it replaces only its own outputs.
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
const options = ['--pack', '--source', '--steps', '--capture', '--merged-with', '--typecheck-exit'];
const flags = new Map();
for (let i = 2; i < process.argv.length; i += 2) {
  const key = process.argv[i], value = process.argv[i + 1];
  assert(options.includes(key) && value && !value.startsWith('--') && !flags.has(key), `Use each of ${options.join(', ')} at most once, with a value`);
  flags.set(key, value);
}
assert(flags.has('--pack') && flags.has('--source'), '--pack and --source are required');
const packDir = resolve(reviewRoot, flags.get('--pack')), pack = basename(packDir);
const topic = /^\d{4}-\d{2}-\d{2}_\d{4}_(ideas)$/.exec(pack)?.[1];
assert(topic && dirname(packDir) === reviewRoot, 'Target only a dated ideas pack directly inside review/');
const plainDirectory = async path => { const info = await lstat(path); assert(info.isDirectory() && !info.isSymbolicLink(), 'Review directories must not be symlinks or junctions'); };
const plainFile = async (path, missingOkay = false) => {
  try { const info = await lstat(path); assert(info.isFile() && !info.isSymbolicLink() && info.nlink === 1, 'Review files must be ordinary files without redirected links'); }
  catch (error) { if (!missingOkay || error.code !== 'ENOENT') throw error; }
};
await plainDirectory(reviewRoot); await plainDirectory(packDir);
assert(dirname(await realpath(packDir)) === await realpath(reviewRoot), 'Pack must not escape review/ through a link');
for (const name of ['verification.json', 'accounts.html', 'index.html', 'accounts-375.png', 'accounts-1440.png']) await plainFile(join(packDir, name), true);

// Source identity: the deck commit holds the reviewed commit; beyond it and master, only tests and review scripts may change
// (relief/ideas = master + the reviewed commit + Relief's pgTAP, deck spec and this verifier).
const commit = ref => git('rev-parse', '--verify', `${ref}^{commit}`);
const source = commit(flags.get('--source')), head = commit('HEAD');
execFileSync('git', ['merge-base', '--is-ancestor', source, head], { cwd: platform });
const tree = (ref, path) => git('rev-parse', `${ref}:${path}`);
const trackedClean = git('status', '--porcelain', '--untracked-files=no') === '';
assert(trackedClean, 'Run from a clean checkout of the deck commit');
const merged = flags.has('--merged-with') ? commit(flags.get('--merged-with')) : null;
if (merged) execFileSync('git', ['merge-base', '--is-ancestor', merged, head], { cwd: platform });
const extra = git('diff', '--name-only', source, head).split('\n').filter(Boolean);
const outsideMaster = merged ? git('diff', '--name-only', merged, head).split('\n').filter(Boolean).filter(path => !git('diff', '--name-only', merged, source).split('\n').includes(path)) : [];
assert(outsideMaster.every(path => path.startsWith('platform/tests/') || path.startsWith('platform/supabase/tests/') || path.startsWith('platform/scripts/review/')),
  `Beyond the reviewed commit and master, the deck commit may change only tests and review scripts: ${outsideMaster.join(', ')}`);

// The pictures: every step in Thai and English at all three sizes, viewport images only.
const sizes = { desktop: [1440, 900], tablet: [834, 1112], phone: [390, 844] };
// Steps pictured on purpose at 320 px wide, on the phone project only (Draw it on the narrowest phone; 39: its legend).
const narrowSteps = new Set(['09-draw-2566m-q5-320', '11-draw-2563-q3-320', '39-draw-legend-320']);
const sizeOf = (project, id) => (project === 'phone' && narrowSteps.has(id) ? [320, 844] : sizes[project]);
const lines = async name => { await plainFile(join(packDir, name)); return (await readFile(join(packDir, name), 'utf8')).split(/\r?\n/).filter(Boolean).map(line => JSON.parse(line)); };
const manifest = await lines('manifest.jsonl');
const ids = [...new Set(manifest.map(entry => /^(?:desktop|tablet|phone)\/(\d\d[a-z]?-[a-z0-9-]+)-(?:th|en)\.png$/.exec(entry.file)?.[1]))];
assert(ids.every(Boolean), 'Every picture must be named <device>/<NN-step>-<th|en>.png');
if (flags.has('--steps')) assert.equal(ids.length, Number(flags.get('--steps')), 'The pack must have the given number of steps');
const expected = Object.keys(sizes).flatMap(project => ids.filter(id => project === 'phone' || !narrowSteps.has(id)).flatMap(id => ['th', 'en'].map(locale => `${project}/${id}-${locale}.png`)));
assert(new Set(manifest.map(entry => entry.file)).size === manifest.length, 'No picture may be listed twice');
assert.deepEqual(manifest.map(entry => entry.file).sort(), expected.sort(), 'Every step must be pictured in both languages at all three sizes (the 320 px steps on the phone only)');
const original = await readFile(join(packDir, 'index.html'), 'utf8');
const sha256 = bytes => createHash('sha256').update(bytes).digest('hex');
// Steps that are meant to look exactly like an earlier step: after a clean retry My lessons is the same picture as a
// first-try pass (33 = 17), and the 320 px legend step shows the same screen as step 11. Every other picture is unique.
const sameAs = { '33-retry-full-points': '17-scorecard-full', '39-draw-legend-320': '11-draw-2563-q3-320' };
const imageChecks = [], hashes = new Map(), intendedTwins = [];
for (const entry of manifest) {
  const [, project, id, locale] = /^(desktop|tablet|phone)\/(\d\d[a-z]?-[a-z0-9-]+)-(th|en)\.png$/.exec(entry.file);
  assert(project === entry.project && entry.id === `${id}-${locale}`, 'Capture path, project and id must agree');
  assert(entry.fullPage === false, 'Every picture must be a viewport image (fullPage false)');
  for (const part of ['Location:', 'Inspect:', 'Expected:', 'Evidence scope:']) assert(entry.check.includes(part), `Every check must say ${part}`);
  assert(entry.title.includes(locale === 'en' ? '(English)' : '(ไทย)'), 'Every title must name its language');
  assert(original.includes(`href="${entry.file}"`) && original.includes(`src="${entry.file}"`), 'Every picture must be linked and embedded in the pack');
  await plainDirectory(join(packDir, project)); await plainFile(join(packDir, entry.file));
  const bytes = await readFile(join(packDir, entry.file));
  assert(bytes.length > 24 && bytes.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])), 'Every capture must be a nonempty PNG');
  assert.deepEqual([bytes.readUInt32BE(16), bytes.readUInt32BE(20)], sizeOf(project, id), 'Every capture must use its exact viewport');
  const hash = sha256(bytes);
  const twin = hashes.get(hash);
  if (twin !== undefined) {
    assert(twin === `${project}/${sameAs[id]}-${locale}.png`, `No two pictures may be the same image (${entry.file} and ${twin})`);
    intendedTwins.push({ file: entry.file, sameAs: twin });
  } else hashes.set(hash, entry.file);
  imageChecks.push({ file: entry.file, project, locale, viewport: { width: sizeOf(project, id)[0], height: sizeOf(project, id)[1] }, bytes: bytes.length, sha256: hash });
}

// The pack's own account card, linked from the top of its index.
const escape = value => String(value).replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]));
const demo = 'http://127.0.0.1:5179', opsDemo = 'http://127.0.0.1:5175', worktree = resolve(platform, '..').replaceAll('\\', '/'), password = 'LocalDemo!2026';
const roles = [
  { role: 'Student', choice: 'Student', label: 'Username', identifier: 'demo.student.ready',
    inspect: 'Finish a POSN or Luau lesson: the "You did it" card (XP parts, level bar, a new place in My World at 100, 200 and 400 XP). POSN nested-loop lessons (17-36): after a pass, Watch the computer → End → Draw it. POSN after a pass: Show one answer (locked with 0-1 hints, opens with 2), the trap card, Practise again, then My lessons: the practice scorecard and the Trap deck. The clean retry: pass a POSN lesson after Show one answer (My lessons: Completed, half its practice points), then Practise again and pass it without Show one answer: "Full practice points are back" under the score, no new XP, and My lessons shows the star and the full points. Luau lesson 1: watch it build with Skip, Try a change, and Show one answer after the pass. Progress made here stays on this demo learner.' },
  { role: 'Teacher', choice: 'Parent, teacher or admin', label: 'Email', identifier: 'demo.teacher.a@example.test',
    inspect: 'Nothing in this change: the class and lesson-access pages are unchanged.' },
  { role: 'Parent', choice: 'Parent, teacher or admin', label: 'Email', identifier: 'demo.parent.a@example.test',
    inspect: 'Nothing in this change: the family pages are unchanged.' },
  { role: 'Admin', choice: 'Parent, teacher or admin', label: 'Email', identifier: 'demo.admin.a@example.test',
    inspect: 'Nothing in this change: the admin pages are unchanged.' },
];
const cards = roles.map(actor => `<section class="card"><h2>${escape(actor.role)}</h2><p>Choice: <b>${escape(actor.choice)}</b></p><p>${escape(actor.label)}: <strong class="value">${escape(actor.identifier)}</strong></p><p>Password: <strong class="value">${escape(password)}</strong></p><p>${escape(actor.inspect)}</p></section>`).join('\n');
const spec = git('ls-tree', '--full-tree', '--name-only', head, 'platform/tests/review/').split('\n').find(path => path.endsWith(`/${topic}.review.ts`)) ?? `platform/tests/review/${topic}.review.ts`;
const fixture = `platform/tests/review/fixtures/${topic}-student-reads.json`;
const hasFixture = git('ls-tree', '--full-tree', '--name-only', head, fixture) === fixture;
const accounts = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${escape(topic)}: local demo accounts</title><style>
:root{font:16px/1.6 system-ui,"Noto Sans Thai",sans-serif;--ink:#231438;--muted:#6b6180;--line:#e4def0;--soft:#f3effb;--accent:#663bc4;color:var(--ink);background:#faf8fe}*{box-sizing:border-box}body{margin:0}main{max-width:1100px;margin:auto;padding:24px 16px 64px}h1{font-size:clamp(24px,4vw,36px);line-height:1.25}h2{margin:0 0 12px}a{color:var(--accent);overflow-wrap:anywhere}a:focus-visible{outline:3px solid var(--accent);outline-offset:4px}.cards{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,240px),1fr));gap:16px}.card,.note{background:white;border:1px solid var(--line);border-radius:20px;padding:20px;min-width:0}.note{margin:20px 0;background:var(--soft)}.value,code{overflow-wrap:anywhere}.button{display:inline-block;min-height:48px;padding:10px 18px;border-radius:14px;background:var(--accent);color:white;font-weight:700;text-decoration:none}.label{display:inline-block;padding:2px 10px;border-radius:999px;background:#fff1d6;color:#6b4300;font-weight:700;font-size:14px}small{color:var(--muted)}
</style></head><body><main><p><a href="index.html">${escape(topic)} review</a> · <a href="../index.html">All review packs</a></p><p class="label">LOCAL demo only, on this PC</p><h1>Try it: ${escape(topic)}</h1>
<p><a class="button" href="${escape(demo)}/login" target="_blank" rel="noopener">Open ${escape(demo)}/login</a></p>
<p><b>${escape(demo)}</b> serves this candidate (reviewed <code>${escape(source.slice(0, 7))}</code>, deck commit <code>${escape(head.slice(0, 7))}</code>): a built preview on the local synthetic demo database, which has its migrations 20261005130000 and 20261005140000 (the clean retry) installed. <b>${escape(opsDemo)}</b> still serves the separate operations candidate. The pictures were taken on the review config's own dev server for the same commit.</p>
<div class="cards">${cards}</div>
<section class="note"><h2>What the evidence establishes</h2><p>Each step was pictured in Thai and English at 1440×900, 834×1112 and 390×844 (browser emulation, not physical devices), with no sideways scrolling of the page. Everything was live on the local synthetic demo: a fresh synthetic learner per test (XP seeded by SQL to set up each crossing), real lesson writes, then the learner removed after the test. POSN answers were taken from the compiled runs. The 320 px steps (09, 11, 39) are on the phone only, at 320×844 on purpose.</p>
<p><a href="verification.json">Verification details</a>.</p></section>
<small>Public synthetic local demo accounts, not production credentials. Merging the change remains the Owner's decision.</small></main></body></html>`;
const writeOutput = async (name, content) => { const path = join(packDir, name); await plainFile(path, true); await writeFile(path, content); };
await writeOutput('accounts.html', accounts);
assert(original.includes('<main>'), 'Pack index must contain its main element');
const index = original.replace(/<aside id="posn-handoff"[\s\S]*?<\/aside>/g, '')
  .replace('<main>', '<main><aside id="posn-handoff" style="background:#fff;border:2px solid #663bc4;border-radius:16px;padding:12px 16px;margin:0 0 16px"><p style="margin:0"><b><a href="accounts.html">This candidate: live URL, local demo accounts for every role and what to inspect</a></b> · <a href="verification.json">Verification</a></p></aside>');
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
  assert(await page.locator('#posn-handoff a[href="accounts.html"]').isVisible(), 'The index must link its account card at the top');
  assert((await page.locator('img').count()) >= manifest.length, 'The index must show every picture');
  await context.close();
} finally { await browser.close(); }

const typecheckExit = flags.has('--typecheck-exit') ? Number(flags.get('--typecheck-exit')) : null;
const verification = {
  schema: 1, pack, topic, generatedAt: new Date().toISOString(),
  source: {
    reviewed: { commit: source },
    deck: { branch: git('rev-parse', '--abbrev-ref', 'HEAD'), commit: head, mergedWithMaster: merged, filesBeyondReviewed: extra.length, specBlob: git('rev-parse', `HEAD:${spec}`), fixtureBlob: hasFixture ? git('rev-parse', `HEAD:${fixture}`) : null, verifierBlob: git('rev-parse', 'HEAD:platform/scripts/review/verify-posn-deck.mjs'), trackedTreeClean: trackedClean },
    courseTrees: Object.fromEntries(['platform/courses/posn', 'platform/courses/luau', 'platform/apps/web'].map(path => [path, { reviewed: tree(source, path), captured: tree(head, path) }])),
    webTree: { captured: tree(head, 'platform/apps/web') },
  },
  server: { kind: 'Vite dev server started by playwright.review.config.ts (scripts/local-test-server.mjs) from this worktree, stopped after the run', backend: 'local synthetic demo Supabase stack, live reads and writes', liveCandidate: `${demo}/login` },
  checks: [
    { name: 'typecheck', command: 'pnpm typecheck', exitCode: typecheckExit, result: typecheckExit === 0 ? 'passed' : typecheckExit === null ? 'not reported' : 'failed', reportedBy: 'deck author; not re-run by this verifier' },
    { name: 'capture', command: `$env:REVIEW_TOPIC = '${topic}'; pnpm review ${basename(spec)}`, result: flags.get('--capture') ?? 'not reported', browser: `Microsoft Edge (Playwright channel msedge) ${browserVersion}` },
    { name: 'images', result: 'passed', count: imageChecks.length, steps: ids, rules: 'every step in Thai and English at all three sizes (320 px steps on the phone only); PNG; exact viewport size; unique files and contents; linked and embedded in index.html' },
    { name: 'account card', result: 'passed', checks: accountChecks },
  ],
  images: imageChecks,
  intendedTwins,
  limits: [
    'Live reads and writes on the local synthetic demo; each fresh learner is removed after its test (leftover check by Relief).',
    'Browser emulation (desktop 1440x900; mobile emulation at 834x1112, 390x844 and 320x844), not physical devices; screen readers not tested.',
    'Captured on a Vite dev server for the deck commit; the live URL is a built preview of the same commit.',
  ],
};
await writeOutput('verification.json', `${JSON.stringify(verification, null, 2)}\n`);
console.log(`Verified ${imageChecks.length} pictures (${ids.length} steps) and the account card for ${pack}`);
