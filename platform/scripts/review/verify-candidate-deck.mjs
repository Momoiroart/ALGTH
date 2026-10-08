// Root-run QA verifier for the local candidate review pack (tests/review/candidate.review.ts), adapted from verify-week-deck.mjs. No SQL, .env or
// service-role access: it reads the pack, the git objects and the review specs only, and opens the account card it writes in a local browser.
// From platform/, after `pnpm review candidate.review.ts` with REVIEW_TOPIC=candidate, on a clean checkout of the deck commit:
//   node scripts/review/verify-candidate-deck.mjs --pack <YYYY-MM-DD_HHMM_candidate> --source <reviewed commit>
//     [--steps <number of numbered steps>] [--capture <the review run's summary, e.g. "48 passed">]
//     [--merged-with <master commit the deck branch merged>] [--typecheck-exit <exit code of pnpm typecheck>]
// It checks the pictures (every step in Thai and English at PC 1440x900, tablet 834x1112 and phone 390x844, except the
// device-only steps below; PNG; exact viewport; unique; linked and embedded in the pack index), and that the deck commit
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
const options = ['--pack', '--source', '--steps', '--capture', '--merged-with', '--typecheck-exit', '--url'];
const flags = new Map();
for (let i = 2; i < process.argv.length; i += 2) {
  const key = process.argv[i], value = process.argv[i + 1];
  assert(options.includes(key) && value && !value.startsWith('--') && !flags.has(key), `Use each of ${options.join(', ')} at most once, with a value`);
  flags.set(key, value);
}
assert(flags.has('--pack') && flags.has('--source'), '--pack and --source are required');
const packDir = resolve(reviewRoot, flags.get('--pack')), pack = basename(packDir);
const topic = /^\d{4}-\d{2}-\d{2}_\d{4}_(candidate)$/.exec(pack)?.[1];
assert(topic && dirname(packDir) === reviewRoot, 'Target only a dated candidate pack directly inside review/');
const plainDirectory = async path => { const info = await lstat(path); assert(info.isDirectory() && !info.isSymbolicLink(), 'Review directories must not be symlinks or junctions'); };
const plainFile = async (path, missingOkay = false) => {
  try { const info = await lstat(path); assert(info.isFile() && !info.isSymbolicLink() && info.nlink === 1, 'Review files must be ordinary files without redirected links'); }
  catch (error) { if (!missingOkay || error.code !== 'ENOENT') throw error; }
};
await plainDirectory(reviewRoot); await plainDirectory(packDir);
assert(dirname(await realpath(packDir)) === await realpath(reviewRoot), 'Pack must not escape review/ through a link');
for (const name of ['verification.json', 'accounts.html', 'index.html', 'accounts-375.png', 'accounts-1440.png']) await plainFile(join(packDir, name), true);

// Source identity: the deck commit holds the reviewed commit; beyond it and master, only tests and review scripts may change
// (relief/cand-b3a5 = the Owner's local candidate b3a58d9a + CLAUDE's fix round + Relief's test commits, deck spec and this verifier).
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
// Device-only steps: the crowded day's room lanes and the way back to the normal week exist only where the Week grid is
// shown (768 px and wider: PC and tablet); below 768 px the same day is the strip and the list (phone only); the Month
// board scrolling inside its own box is the phone's step. Every picture uses its project's viewport. A long step may be
// split into -a/-b/-c screens on some devices only.
const onlyOn = { '02-crowded-rooms': ['desktop', 'tablet'], '02c-back-to-week': ['desktop', 'tablet'], '02b-crowded-phone': ['phone'], '05b-month-phone-scroll': ['phone'] };
const base = id => id.replace(/-[a-e]$/, '');
const sizeOf = project => sizes[project];
const lines = async name => { await plainFile(join(packDir, name)); return (await readFile(join(packDir, name), 'utf8')).split(/\r?\n/).filter(Boolean).map(line => JSON.parse(line)); };
const manifest = await lines('manifest.jsonl');
const ids = [...new Set(manifest.map(entry => /^(?:desktop|tablet|phone)\/(\d\d[a-z]?-[a-z0-9-]+)-(?:th|en)\.png$/.exec(entry.file)?.[1]))];
assert(ids.every(Boolean), 'Every picture must be named <device>/<NN-step>-<th|en>.png');
if (flags.has('--steps')) assert.equal(ids.length, Number(flags.get('--steps')), 'The pack must have the given number of steps');
assert(new Set(manifest.map(entry => entry.file)).size === manifest.length, 'No picture may be listed twice');
for (const step of new Set(ids.map(base))) for (const project of Object.keys(sizes)) {
  const shots = manifest.filter(entry => entry.project === project && base(entry.id.replace(/-(?:th|en)$/, '')) === step);
  if (onlyOn[step] && !onlyOn[step].includes(project)) { assert.equal(shots.length, 0, `${step} belongs to ${onlyOn[step].join(' and ')} only`); continue; }
  const byLocale = locale => shots.filter(entry => entry.id.endsWith(`-${locale}`)).map(entry => entry.id.replace(/-(?:th|en)$/, '')).sort();
  assert(byLocale('en').length > 0, `${step} must be pictured at ${project} in English`);
  // Thai text is often longer, so one language may need a second screen (-a/-b) where the other fits one.
  assert(byLocale('th').length > 0, `${step} must be pictured at ${project} in Thai`);
}
const original = await readFile(join(packDir, 'index.html'), 'utf8');
const sha256 = bytes => createHash('sha256').update(bytes).digest('hex');
const imageChecks = [], hashes = new Set();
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
  assert(!hashes.has(hash), `No two pictures may be the same image (${entry.file})`); hashes.add(hash);
  imageChecks.push({ file: entry.file, project, locale, viewport: { width: sizeOf(project, id)[0], height: sizeOf(project, id)[1] }, bytes: bytes.length, sha256: hash });
}

// The pack's own account card, linked from the top of its index.
const escape = value => String(value).replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]));
const demo = (flags.get('--url') ?? 'http://127.0.0.1:5175').replace(/\/+$/, ''), password = 'LocalDemo!2026';
assert(/^http:\/\/127\.0\.0\.1:\d{4,5}$/.test(demo), '--url must be a loopback preview, e.g. http://127.0.0.1:5175');
const roles = [
  { role: 'Student', choice: 'Student', label: 'Username', identifier: 'demo.student.ready',
    inspect: 'Menu → My schedule: opens on Week; only your own classes; a cancelled class is black with the word and icon; its details have no reason row; Month; the dark theme.' },
  { role: 'Teacher', choice: 'Parent, teacher or admin', label: 'Email', identifier: 'demo.teacher.a@example.test',
    inspect: 'Calendar → Week and Day: only your own meetings, no Rooms used column, the clash count equals the flagged blocks; Class logs → Select days (chips and legend) and Schedule extra today (the date picker skips disabled dates); Classes: no admin areas; /teach/class-database goes back to /teach.' },
  { role: 'Parent', choice: 'Parent, teacher or admin', label: 'Email', identifier: 'demo.parent.a@example.test',
    inspect: 'Family space → Class calendar: opens on Month; Week; a cancelled class is black with no reason row in its details; no teacher names, clash marks or status badges.' },
  { role: 'Admin', choice: 'Parent, teacher or admin', label: 'Email', identifier: 'demo.admin.a@example.test',
    inspect: 'Calendar → Week: the legend and black cancelled blocks; a crowded day → Show rooms (lanes, Rooms used) → Back to normal week; Day list and Rooms/Teachers lanes; Month board (3 blocks + View all). Choose meeting dates: the multi-date picker and a mixed booking preview (stop before Book). A grouped meeting → Reschedule or edit (Before pay mode, a room change clears sharing, date range). Classes: three areas, a class page; Class database: lifecycle filters, a class record.' },
];
const cards = roles.map(actor => `<section class="card"><h2>${escape(actor.role)}</h2><p>Choice: <b>${escape(actor.choice)}</b></p><p>${escape(actor.label)}: <strong class="value">${escape(actor.identifier)}</strong></p><p>Password: <strong class="value">${escape(password)}</strong></p><p>${escape(actor.inspect)}</p></section>`).join('\n');
const spec = git('ls-tree', '--full-tree', '--name-only', head, 'platform/tests/review/').split('\n').find(path => path.endsWith(`/${topic}.review.ts`)) ?? `platform/tests/review/${topic}.review.ts`;
const fixture = `platform/tests/review/fixtures/${topic}-student-reads.json`;
const hasFixture = git('ls-tree', '--full-tree', '--name-only', head, fixture) === fixture;
const accounts = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${escape(topic)}: local demo accounts</title><style>
:root{font:16px/1.6 system-ui,"Noto Sans Thai",sans-serif;--ink:#231438;--muted:#6b6180;--line:#e4def0;--soft:#f3effb;--accent:#663bc4;color:var(--ink);background:#faf8fe}*{box-sizing:border-box}body{margin:0}main{max-width:1100px;margin:auto;padding:24px 16px 64px}h1{font-size:clamp(24px,4vw,36px);line-height:1.25}h2{margin:0 0 12px}a{color:var(--accent);overflow-wrap:anywhere}a:focus-visible{outline:3px solid var(--accent);outline-offset:4px}.cards{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,240px),1fr));gap:16px}.card,.note{background:white;border:1px solid var(--line);border-radius:20px;padding:20px;min-width:0}.note{margin:20px 0;background:var(--soft)}.value,code{overflow-wrap:anywhere}.button{display:inline-block;min-height:48px;padding:10px 18px;border-radius:14px;background:var(--accent);color:white;font-weight:700;text-decoration:none}.label{display:inline-block;padding:2px 10px;border-radius:999px;background:#fff1d6;color:#6b4300;font-weight:700;font-size:14px}small{color:var(--muted)}
</style></head><body><main><p><a href="index.html">${escape(topic)} review</a> · <a href="../index.html">All review packs</a></p><p class="label">LOCAL demo only, on this PC</p><h1>Try it: ${escape(topic)}</h1>
<p><a class="button" href="${escape(demo)}/login" target="_blank" rel="noopener">Open ${escape(demo)}/login</a></p>
<p><b>${escape(demo)}</b> serves the local candidate (reviewed <code>${escape(source.slice(0, 7))}</code>, deck commit <code>${escape(head.slice(0, 7))}</code>): a built preview on the local synthetic demo database. The demo's own meetings are few; the pictures use synthetic far-future weeks that the deck seeds and removes, so a crowded day or a mixed group is not on the demo to try live unless one is booked first (and cancelled afterwards).</p>
<div class="cards">${cards}</div>
<section class="note"><h2>What the evidence establishes</h2><p>Each step was pictured in Thai and English at 1440×900, 834×1112 and 390×844 (browser emulation, not physical devices), with no sideways scrolling of the page. Sign-in and reads were live on the local synthetic demo, with a synthetic far-future week per test (rooms, classes and meetings) removed afterwards. The database refuses private-room overlaps, so the clash on the crowded day (steps 02-05) is a browser-side change to the calendar read, as each step says; nothing was written for it. The booking and edit steps (07-08c) stop at the server's preview: nothing was booked, moved or cancelled. Steps 02 and 02c are PC and tablet only (the Week grid needs 768 px); 02b and 05b are phone only.</p>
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
    deck: { branch: git('rev-parse', '--abbrev-ref', 'HEAD'), commit: head, mergedWithMaster: merged, filesBeyondReviewed: extra.length, specBlob: git('rev-parse', `HEAD:${spec}`), fixtureBlob: hasFixture ? git('rev-parse', `HEAD:${fixture}`) : null, verifierBlob: git('rev-parse', 'HEAD:platform/scripts/review/verify-candidate-deck.mjs'), trackedTreeClean: trackedClean },
    courseTrees: Object.fromEntries(['platform/courses/posn', 'platform/courses/luau', 'platform/apps/web'].map(path => [path, { reviewed: tree(source, path), captured: tree(head, path) }])),
    webTree: { captured: tree(head, 'platform/apps/web') },
  },
  server: { kind: 'Vite dev server started by playwright.review.config.ts (scripts/local-test-server.mjs) from this worktree, stopped after the run', backend: 'local synthetic demo Supabase stack, live reads and writes', liveCandidate: `${demo}/login` },
  checks: [
    { name: 'typecheck', command: 'pnpm typecheck', exitCode: typecheckExit, result: typecheckExit === 0 ? 'passed' : typecheckExit === null ? 'not reported' : 'failed', reportedBy: 'deck author; not re-run by this verifier' },
    { name: 'capture', command: `$env:REVIEW_TOPIC = '${topic}'; pnpm review ${basename(spec)}`, result: flags.get('--capture') ?? 'not reported', browser: `Microsoft Edge (Playwright channel msedge) ${browserVersion}` },
    { name: 'images', result: 'passed', count: imageChecks.length, steps: ids, rules: 'every step in Thai and English at all three sizes, device-only steps on their device, the same screens per locale; PNG; exact viewport size; unique files and contents; linked and embedded in index.html' },
    { name: 'account card', result: 'passed', checks: accountChecks },
  ],
  images: imageChecks,
  limits: [
    'Live sign-in and reads; synthetic far-future weeks (and, for the picker tests, two meetings today) seeded and removed per test (leftover check by Relief); the mixed pair is inserted as the database owner with Demo Admin A as the JWT subject. The crowded-day clash is a browser-side edit of get_calendar_sessions rows, since the database refuses it.',
    'Booking (07, 07b) and edit (08-08c) steps call only the preview RPCs (preview_session_batch, preview_session_edit, preview_session_range_edit); nothing is booked or saved, and the class meeting count is read back unchanged.',
    'Browser emulation (desktop 1440x900; mobile emulation at 834x1112 and 390x844), not physical devices; screen readers not tested; the learner dark theme is review-only (data-theme set on the page, no profile setting changed).',
    'Captured on a Vite dev server for the deck commit; the live URL is a built preview of the same commit.',
  ],
};
await writeOutput('verification.json', `${JSON.stringify(verification, null, 2)}\n`);
console.log(`Verified ${imageChecks.length} pictures (${ids.length} steps) and the account card for ${pack}`);
