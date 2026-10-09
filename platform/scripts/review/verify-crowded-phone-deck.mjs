// Root-run QA verifier for the crowded-day-on-phones review pack (tests/review/crowded-phone.review.ts), in the style of
// verify-candidate-deck.mjs. No SQL, .env or service-role access: it reads the pack, the git objects and the review spec
// only, and opens the account card it writes in a local browser.
// From platform/, after `pnpm review crowded-phone.review.ts` with REVIEW_TOPIC=crowded-phone, on a clean checkout of the deck commit:
//   node scripts/review/verify-crowded-phone-deck.mjs --pack <YYYY-MM-DD_HHMM_crowded-phone> --source <reviewed commit>
//     [--capture <the review run's summary, e.g. "6 passed, 6 skipped">] [--merged-with <master commit the deck branch merged>]
//     [--typecheck-exit <exit code of pnpm typecheck>] [--url <live preview, default http://127.0.0.1:5185>]
// It checks the pictures: every step in Thai and English, on its devices only (the phone steps at 390x844; the PC and
// tablet steps at 1440x900 and 834x1112, where the same day must look as before); PNG; exact viewport; unique; linked and
// embedded in the pack index; every check text with Location, Inspect, Expected and Evidence scope; and exactly the
// expected numbered steps. It checks that the deck commit holds the reviewed commit and adds only tests and review
// scripts beyond master. Then it writes accounts.html (the live URL, every role's local demo account, what can and cannot
// be tried live) and verification.json, and links both from the index. Run it again after any change: it replaces only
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
const options = ['--pack', '--source', '--capture', '--merged-with', '--typecheck-exit', '--url'];
const flags = new Map();
for (let i = 2; i < process.argv.length; i += 2) {
  const key = process.argv[i], value = process.argv[i + 1];
  assert(options.includes(key) && value && !value.startsWith('--') && !flags.has(key), `Use each of ${options.join(', ')} at most once, with a value`);
  flags.set(key, value);
}
assert(flags.has('--pack') && flags.has('--source'), '--pack and --source are required');
const packDir = resolve(reviewRoot, flags.get('--pack')), pack = basename(packDir);
const topic = /^\d{4}-\d{2}-\d{2}_\d{4}_(crowded-phone)$/.exec(pack)?.[1];
assert(topic && dirname(packDir) === reviewRoot, 'Target only a dated crowded-phone pack directly inside review/');
const plainDirectory = async path => { const info = await lstat(path); assert(info.isDirectory() && !info.isSymbolicLink(), 'Review directories must not be symlinks or junctions'); };
const plainFile = async (path, missingOkay = false) => {
  try { const info = await lstat(path); assert(info.isFile() && !info.isSymbolicLink() && info.nlink === 1, 'Review files must be ordinary files without redirected links'); }
  catch (error) { if (!missingOkay || error.code !== 'ENOENT') throw error; }
};
await plainDirectory(reviewRoot); await plainDirectory(packDir);
assert(dirname(await realpath(packDir)) === await realpath(reviewRoot), 'Pack must not escape review/ through a link');
for (const name of ['verification.json', 'accounts.html', 'index.html', 'accounts-375.png', 'accounts-1440.png']) await plainFile(join(packDir, name), true);

// Source identity: the deck commit holds the reviewed commit; beyond it and master, only tests and review scripts may change.
const commit = ref => git('rev-parse', '--verify', `${ref}^{commit}`);
const source = commit(flags.get('--source')), head = commit('HEAD');
execFileSync('git', ['merge-base', '--is-ancestor', source, head], { cwd: platform });
const tree = (ref, path) => git('rev-parse', `${ref}:${path}`);
const trackedClean = git('status', '--porcelain', '--untracked-files=no') === '';
assert(trackedClean, 'Run from a clean checkout of the deck commit');
const merged = flags.has('--merged-with') ? commit(flags.get('--merged-with')) : null;
if (merged) execFileSync('git', ['merge-base', '--is-ancestor', merged, head], { cwd: platform });
const extra = git('diff', '--name-only', source, head).split('\n').filter(Boolean);
const reviewedChanges = merged ? git('diff', '--name-only', merged, source).split('\n') : [];
const outsideMaster = merged ? git('diff', '--name-only', merged, head).split('\n').filter(Boolean).filter(path => !reviewedChanges.includes(path)) : [];
assert(outsideMaster.every(path => path.startsWith('platform/tests/') || path.startsWith('platform/supabase/tests/') || path.startsWith('platform/scripts/review/')),
  `Beyond the reviewed commit and master, the deck commit may change only tests and review scripts: ${outsideMaster.join(', ')}`);
// Beyond the reviewed commit itself, the deck commit may change only tests and review scripts, so the web app pictured is the reviewed one.
const testOnly = path => /^platform\/(tests|supabase\/tests|scripts\/review)\//.test(path);
assert(extra.every(testOnly), `Beyond the reviewed commit, the deck commit may change only tests and review scripts: ${extra.filter(path => !testOnly(path)).join(', ')}`);

// The pictures. Phone (below 768 px) is the device of this feature; PC and tablet show the same day unchanged (step 07).
const sizes = { desktop: [1440, 900], tablet: [834, 1112], phone: [390, 844] };
const phoneSteps = ['01-day-list-links', '02-partner-focus', '03-same-time', '04-day-rooms', '04b-day-teachers', '05-week-open-day', '06-teacher-day', '06b-teacher-week', '06c-teacher-same-time', '08-no-sideways'];
const wideSteps = ['07-wide-day', '07b-wide-week', '07c-wide-rooms'];
const onlyOn = Object.fromEntries([...phoneSteps.map(step => [step, ['phone']]), ...wideSteps.map(step => [step, ['desktop', 'tablet']])]);
// A long step is split by the shared shot helper into -a, -b, ... screens on some devices or in one language only.
const base = id => id.replace(/-[a-z]$/, '');
const lines = async name => { await plainFile(join(packDir, name)); return (await readFile(join(packDir, name), 'utf8')).split(/\r?\n/).filter(Boolean).map(line => JSON.parse(line)); };
const manifest = await lines('manifest.jsonl');
const ids = [...new Set(manifest.map(entry => /^(?:desktop|tablet|phone)\/(\d\d[a-z]?-[a-z0-9-]+)-(?:th|en)\.png$/.exec(entry.file)?.[1]))];
assert(ids.every(Boolean), 'Every picture must be named <device>/<NN-step>-<th|en>.png');
const steps = [...new Set(ids.map(base))].sort();
assert.deepEqual(steps, Object.keys(onlyOn).sort(), 'The pack must hold exactly the numbered steps of crowded-phone.review.ts');
assert(new Set(manifest.map(entry => entry.file)).size === manifest.length, 'No picture may be listed twice');
for (const step of steps) for (const project of Object.keys(sizes)) {
  const shots = manifest.filter(entry => entry.project === project && base(entry.id.replace(/-(?:th|en)$/, '')) === step);
  if (!onlyOn[step].includes(project)) { assert.equal(shots.length, 0, `${step} belongs to ${onlyOn[step].join(' and ')} only`); continue; }
  for (const locale of ['en', 'th']) assert(shots.some(entry => entry.id.endsWith(`-${locale}`)), `${step} must be pictured at ${project} in ${locale === 'en' ? 'English' : 'Thai'}`);
}
const original = await readFile(join(packDir, 'index.html'), 'utf8');
const sha256 = bytes => createHash('sha256').update(bytes).digest('hex');
const imageChecks = [], hashes = new Set();
for (const entry of manifest) {
  const [, project, id, locale] = /^(desktop|tablet|phone)\/(\d\d[a-z]?-[a-z0-9-]+)-(th|en)\.png$/.exec(entry.file);
  assert(project === entry.project && entry.id === `${id}-${locale}`, 'Capture path, project and id must agree');
  assert(entry.fullPage === false, 'Every picture must be a viewport image (fullPage false)');
  for (const part of ['Location:', 'Inspect:', 'Expected:', 'Evidence scope:']) assert(entry.check.includes(part), `Every check must say ${part} (${entry.file})`);
  assert(entry.title.includes(locale === 'en' ? '(English)' : '(ไทย)'), `Every title must name its language (${entry.file})`);
  assert(original.includes(`href="${entry.file}"`) && original.includes(`src="${entry.file}"`), `Every picture must be linked and embedded in the pack (${entry.file})`);
  await plainDirectory(join(packDir, project)); await plainFile(join(packDir, entry.file));
  const bytes = await readFile(join(packDir, entry.file));
  assert(bytes.length > 24 && bytes.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])), `Every capture must be a nonempty PNG (${entry.file})`);
  assert.deepEqual([bytes.readUInt32BE(16), bytes.readUInt32BE(20)], sizes[project], `Every capture must use its exact viewport (${entry.file})`);
  const hash = sha256(bytes);
  assert(!hashes.has(hash), `No two pictures may be the same image (${entry.file})`); hashes.add(hash);
  imageChecks.push({ file: entry.file, project, locale, viewport: { width: sizes[project][0], height: sizes[project][1] }, bytes: bytes.length, sha256: hash });
}

// The pack's own account card, linked from the top of its index.
const escape = value => String(value).replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]));
const demo = (flags.get('--url') ?? 'http://127.0.0.1:5185').replace(/\/+$/, ''), password = 'LocalDemo!2026';
assert(/^http:\/\/127\.0\.0\.1:\d{4,5}$/.test(demo), '--url must be a loopback preview, e.g. http://127.0.0.1:5185');
const roles = [
  { role: 'Admin', choice: 'Parent, teacher or admin', label: 'Email', identifier: 'demo.admin.a@example.test', deck: 'phone, PC and tablet (steps 01-05, 07, 08)',
    inspect: 'On a phone (or a browser narrower than 768 px): Calendar → Week → a busy day: under a meeting with a clash or a link, "Linked meetings" names the other classes (room or teacher overlap, branch travel, mixed with its pay, shared room); no card counts the meetings at the same time; "Open Day view" in the list header. Day → List: the crowded callout ("Crowded: 4 meetings at once at 10:00.") when 4 or more scheduled meetings run at once, with "See meetings running at the same time"; a tap on a named class jumps to its card; Day → Same time (each group heading counts every meeting running at its time, such as "10:00 · 4 meetings running", then "10:00–12:00 · 3 start here, 1 from 09:00–10:30"), Rooms, Teachers. On a PC or tablet, or past 768 px, Same time goes back to List and the day looks as before.' },
  { role: 'Teacher', choice: 'Parent, teacher or admin', label: 'Email', identifier: 'demo.teacher.a@example.test', deck: 'phone (step 06)',
    inspect: 'On a phone: Calendar → Week list and Day: Linked meetings name only your own meetings; clashes with other teachers\' meetings show as one "Other meetings not in this calendar" row per kind, only where the clash flag shows, with no code, time, room or branch, and they are not counted in Same time.' },
  { role: 'Parent', choice: 'Parent, teacher or admin', label: 'Email', identifier: 'demo.parent.a@example.test', deck: 'not used: no staff calendar',
    inspect: 'Not part of this change: parents have no staff calendar and no Linked meetings. Family space → Class calendar is unchanged (not re-checked by this deck).' },
  { role: 'Student', choice: 'Student', label: 'Username', identifier: 'demo.student.ready', deck: 'not used: no staff calendar',
    inspect: 'Not part of this change: learners have no staff calendar and no Linked meetings. My schedule is unchanged (not re-checked by this deck); preserve shared progress.' },
];
const cards = roles.map(actor => `<section class="card"><h2>${escape(actor.role)}</h2><p>Choice: <b>${escape(actor.choice)}</b></p><p>${escape(actor.label)}: <strong class="value">${escape(actor.identifier)}</strong></p><p>Password: <strong class="value">${escape(password)}</strong></p><p>${escape(actor.inspect)}</p><p><small>In this deck: ${escape(actor.deck)}</small></p></section>`).join('\n');
const spec = `platform/tests/review/${topic}.review.ts`;
assert.equal(git('ls-tree', '--full-tree', '--name-only', head, spec), spec, 'The deck commit must hold the review spec');
const accounts = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${escape(topic)}: local demo accounts</title><style>
:root{font:16px/1.6 system-ui,"Noto Sans Thai",sans-serif;--ink:#231438;--muted:#6b6180;--line:#e4def0;--soft:#f3effb;--accent:#663bc4;color:var(--ink);background:#faf8fe}*{box-sizing:border-box}body{margin:0}main{max-width:1100px;margin:auto;padding:24px 16px 64px}h1{font-size:clamp(24px,4vw,36px);line-height:1.25}h2{margin:0 0 12px}a{color:var(--accent);overflow-wrap:anywhere}a:focus-visible{outline:3px solid var(--accent);outline-offset:4px}.cards{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,240px),1fr));gap:16px}.card,.note{background:white;border:1px solid var(--line);border-radius:20px;padding:20px;min-width:0}.note{margin:20px 0;background:var(--soft)}.value,code{overflow-wrap:anywhere}.button{display:inline-block;min-height:48px;padding:10px 18px;border-radius:14px;background:var(--accent);color:white;font-weight:700;text-decoration:none}.label{display:inline-block;padding:2px 10px;border-radius:999px;background:#fff1d6;color:#6b4300;font-weight:700;font-size:14px}small{color:var(--muted)}
</style></head><body><main><p><a href="index.html">${escape(topic)} review</a> · <a href="../index.html">All review packs</a></p><p class="label">LOCAL demo only, on this PC</p><h1>Try it: crowded day on phones</h1>
<p><a class="button" href="${escape(demo)}/login" target="_blank" rel="noopener">Open ${escape(demo)}/login</a></p>
<p><b>${escape(demo)}</b> serves the local candidate (reviewed <code>${escape(source.slice(0, 7))}</code>, deck commit <code>${escape(head.slice(0, 7))}</code>): a built preview on the local synthetic demo database. Use a phone, or narrow the browser below 768 px; at 768 px and wider nothing changes. The demo's own days are not crowded: the pictures use a synthetic far-future Wednesday that the deck seeds and removes, so a crowded day is not on the demo to try live unless meetings are booked first (and cancelled afterwards).</p>
<div class="cards">${cards}</div>
<section class="note"><h2>What the evidence establishes</h2><p>Phone steps (01-06, 08) were pictured in Thai and English at 390×844; the PC and tablet step (07) at 1440×900 and 834×1112 (browser emulation, not physical devices). Sign-in and reads were live on the local synthetic demo as Demo Admin A and Demo Teacher A, with a synthetic far-future day per test (rooms, classes and meetings) removed afterwards. The database refuses private-room and teacher overlaps, so the room clash and the teacher clash are a browser-side change to the calendar read, as each step says; nothing was written for them. No meeting was booked, edited or cancelled. Parent and learner accounts were not used: neither has a staff calendar.</p>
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
    deck: { branch: git('rev-parse', '--abbrev-ref', 'HEAD'), commit: head, mergedWithMaster: merged, filesBeyondReviewed: extra, specBlob: git('rev-parse', `HEAD:${spec}`), verifierBlob: git('rev-parse', 'HEAD:platform/scripts/review/verify-crowded-phone-deck.mjs'), trackedTreeClean: trackedClean },
    webTree: { reviewed: tree(source, 'platform/apps/web'), captured: tree(head, 'platform/apps/web') },
  },
  server: { kind: 'Vite dev server started by playwright.review.config.ts (scripts/local-test-server.mjs) from this worktree, stopped after the run', backend: 'local synthetic demo Supabase stack, live reads; fixture rows written and removed by the test as the database owner', liveCandidate: `${demo}/login` },
  checks: [
    { name: 'typecheck', command: 'pnpm typecheck', exitCode: typecheckExit, result: typecheckExit === 0 ? 'passed' : typecheckExit === null ? 'not reported' : 'failed', reportedBy: 'deck runner; not re-run by this verifier' },
    { name: 'capture', command: `$env:REVIEW_TOPIC = '${topic}'; pnpm review ${basename(spec)}`, result: flags.get('--capture') ?? 'not reported', browser: `Microsoft Edge (Playwright channel msedge) ${browserVersion}` },
    { name: 'images', result: 'passed', count: imageChecks.length, steps, rules: 'exactly the spec\'s steps; phone steps at 390x844 only, step 07 at 1440x900 and 834x1112 only; Thai and English for each; PNG; exact viewport size; unique files and contents; linked and embedded in index.html; check texts with Location, Inspect, Expected and Evidence scope' },
    { name: 'account card', result: 'passed', checks: accountChecks },
  ],
  roles: roles.map(({ role, identifier, deck }) => ({ role, identifier, usedByDeck: deck })),
  images: imageChecks,
  limits: [
    'Live sign-in and reads as Demo Admin A and Demo Teacher A; a synthetic far-future Wednesday (6 rooms, 8 classes, 8 meetings) seeded and removed per test; the mixed pair is inserted as the database owner with Demo Admin A as the JWT subject. The room clash (P3 into P1\'s room) and the teacher clash (X given to Demo Admin A) are browser-side edits of get_calendar_sessions rows, since the database refuses both.',
    'Nothing is booked, edited or cancelled; the meeting dialog is not opened. A partner hidden by filters is checked by its label only (it would open the meeting dialog).',
    'Browser emulation (desktop 1440x900; mobile emulation at 834x1112 and 390x844) with reduced motion on the phone tests, not physical devices; screen readers not tested; the 1.5 s ring after a partner tap is checked right after the tap and may have faded in the picture.',
    'Parent and learner accounts are listed for completeness only: neither has a staff calendar, and this deck does not sign in as them.',
    'Captured on a Vite dev server for the deck commit; the live URL is a built preview of the same commit, not exercised by this verifier.',
  ],
};
await writeOutput('verification.json', `${JSON.stringify(verification, null, 2)}\n`);
console.log(`Verified ${imageChecks.length} pictures (${steps.length} steps) and the account card for ${pack}`);
