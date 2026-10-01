// Root-run public artifact QA only; no private input, app browsing, Auth or DB calls.
// From platform/: node scripts/review/verify-r19-preparation-deck.mjs YYYY-MM-DD_HHMM_r19-preparation
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { lstat, open, readFile, readdir } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { platform, git, hash, ordinaryDirectory, ordinaryFile, exists, preparationEvidence, sourceIdentity } from './r19-preparation-evidence.mjs';

const pack = process.argv[2];
assert(process.argv.length === 3 && /^\d{4}-\d{2}-\d{2}_\d{4}_r19-preparation$/.test(pack), 'Use one dated R19 preparation pack');
const date = pack.slice(0, 10), hour = Number(pack.slice(11, 13)), minute = Number(pack.slice(13, 15));
assert(new Date(`${date}T00:00:00.000Z`).toISOString().slice(0, 10) === date && hour < 24 && minute < 60, 'Valid pack date/time required');
const root = dirname(resolve(git('rev-parse', '--path-format=absolute', '--git-common-dir')));
const review = join(root, 'review'), folder = join(review, pack);
const priorName = '2026-10-01_0844_payroll-export', prior = join(review, priorName);
const galleryOrigin = 'http://127.0.0.1:5181', appOrigin = 'http://127.0.0.1:5175', gallery = `${galleryOrigin}/${pack}/`;
for (const directory of [root, review, folder, prior]) ordinaryDirectory(directory);
const outputNames = ['accounts.html', 'accounts-375.png', 'accounts-1440.png', 'verification.json'];
for (const name of outputNames) assert(!exists(join(folder, name)), 'Fresh output files required; never overwrite a delivered or partial R19 verification');
const read = async (base, name) => { const path = join(base, name); ordinaryFile(path); return readFile(path); };
const writeNew = async (name, bytes) => {
  assert(outputNames.includes(name), 'Fixed pack output only'); ordinaryDirectory(folder);
  const path = join(folder, name); assert(!exists(path), 'Never overwrite pack output');
  const file = await open(path, 'wx');
  try {
    ordinaryFile(path); const info = await file.stat(), pathInfo = await lstat(path);
    assert(info.isFile() && info.nlink === 1 && info.dev === pathInfo.dev && info.ino === pathInfo.ino);
    await file.writeFile(bytes);
  }
  finally { await file.close(); }
  ordinaryFile(path);
};
const get = async url => {
  const parsed = new URL(url);
  assert([galleryOrigin, appOrigin].includes(parsed.origin) && !parsed.username && !parsed.password && !parsed.search && !parsed.hash, 'Public fixed loopback GET only');
  const response = await fetch(parsed, { method: 'GET', redirect: 'error', signal: AbortSignal.timeout(15_000) });
  const bytes = Buffer.from(await response.arrayBuffer());
  assert(response.status === 200, 'Required public artifact unavailable');
  return bytes;
};

const evidence = preparationEvidence(), source = sourceIdentity();
assert((await read(folder, 'preparation.json')).equals(evidence.fixtureBytes), 'Capture must supply the exact ordinary fixed fictional fixture copy');
const sourcePaths = ['platform/scripts/review/r19-preparation-evidence.mjs', 'platform/scripts/review/verify-r19-preparation-deck.mjs',
  'platform/tests/review/r19-preparation.review.ts', 'platform/tests/review/fixtures/r19-preparation.json', 'docs/runbooks/r19-acceptance-preparation.md'];
assert.deepEqual(source.tracked, sourcePaths, 'Only the fixed reviewed preparation source may be read');
const sourceFiles = [];
for (const file of sourcePaths) sourceFiles.push({ file, sha256: hash(await read(join(platform, '..'), file)) });
const suffix = `Source ${source.commit}; fixture SHA-256 ${evidence.fixtureSHA256}; worksheet SHA-256 ${evidence.contractSHA256}.`;

const priorBytes = await read(prior, 'verification.json'), old = JSON.parse(priorBytes.toString('utf8'));
const roles = ['student', 'parent', 'teacher', 'admin'], devices = ['desktop', 'phone'];
const identifiers = { student: 'demo.student.ready', parent: 'demo.parent.a@example.test', teacher: 'demo.teacher.a@example.test', admin: 'demo.admin.a@example.test' };
assert(old.pack === priorName && old.live?.status === 'passed' && old.live.checks?.length === 8, 'Require dated actual four-role PC/phone evidence');
assert(typeof old.live.checkedAt === 'string' && new Date(old.live.checkedAt).toISOString() === old.live.checkedAt, 'Dated sign-in timestamp required');
const proofKeys = new Set();
for (const check of old.live.checks) {
  assert(roles.includes(check.role) && devices.includes(check.device) && check.identifier === identifiers[check.role]
    && check.status === 'verified' && check.blockedOperations === 0 && check.failedReads === 0, 'Unverified or unexpected dated role proof');
  const key = `${check.role}/${check.device}`; assert(!proofKeys.has(key), 'Unique role/device proofs required'); proofKeys.add(key);
  assert.deepEqual(check.viewport, check.device === 'desktop' ? { width: 1440, height: 900 } : { width: 390, height: 844 }, 'Dated proof viewport mismatch');
}
const servedAssets = old.live.checks[0].fingerprints?.map(asset => {
  assert(/^\/assets\/index-[A-Za-z0-9_-]+\.(?:js|css)$/.test(asset.path) && /^[a-f0-9]{64}$/.test(asset.sha256)
    && Number.isSafeInteger(asset.bytes) && asset.bytes > 0, 'Valid dated asset fingerprint required');
  assert.deepEqual(Object.keys(asset).sort(), ['bytes', 'path', 'sha256']);
  return { path: asset.path, bytes: asset.bytes, sha256: asset.sha256 };
});
assert(servedAssets?.length === 2 && new Set(servedAssets.map(asset => asset.path)).size === 2
  && servedAssets.filter(asset => asset.path.endsWith('.js')).length === 1 && servedAssets.filter(asset => asset.path.endsWith('.css')).length === 1, 'Require one exact JS/CSS asset pair');
for (const check of old.live.checks) assert.deepEqual(check.fingerprints, servedAssets, 'All eight proofs must identify the exact current pair');
const login = (await get(`${appOrigin}/login`)).toString('utf8');
const currentAssetPaths = [...login.matchAll(/(?:src|href)="(\/assets\/index-[A-Za-z0-9_-]+\.(?:js|css))"/g)].map(match => match[1]);
assert.deepEqual([...new Set(currentAssetPaths)].sort(), servedAssets.map(asset => asset.path).sort(), 'Current built app asset set differs');
for (const asset of servedAssets) {
  const bytes = await get(`${appOrigin}${asset.path}`);
  assert(bytes.length === asset.bytes && hash(bytes) === asset.sha256, 'Current app bytes differ from dated sign-ins');
}

const manifestBytes = await read(folder, 'manifest.jsonl');
const entries = manifestBytes.toString('utf8').trim().split('\n').map(line => JSON.parse(line));
const steps = ['01-r19-scope', '02-r19-matches', '03-r19-blockers', '04-r19-worksheet'];
const projects = { desktop: [1440, 900], tablet: [834, 1112], phone: [390, 844] };
const expectedFiles = [];
for (const project of Object.keys(projects)) for (const step of steps) for (const language of ['th', 'en']) expectedFiles.push(`${project}/${step}-${language}.png`);
assert(entries.length === 24 && new Set(entries.map(entry => entry.file)).size === 24, 'Exactly 24 unique viewport records required');
assert.deepEqual(entries.map(entry => entry.file).sort(), [...expectedFiles].sort(), 'Exact four-step language/device matrix required');
const indexBytes = await read(folder, 'index.html'), index = indexBytes.toString('utf8');
assert.deepEqual([...index.matchAll(/\bsrc="([^"]+)"/g)].map(match => match[1]).sort(), [...expectedFiles].sort(), 'Index must show all and only the 24 viewport images');
for (const project of Object.keys(projects)) {
  const directory = join(folder, project); ordinaryDirectory(directory);
  const files = await readdir(directory);
  assert.deepEqual(files.sort(), expectedFiles.filter(file => file.startsWith(`${project}/`)).map(file => file.slice(project.length + 1)).sort(), 'Unexpected screenshot directory contents');
}
const pngSignature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), images = [];
for (const entry of entries) {
  assert(entry !== null && typeof entry === 'object' && !Array.isArray(entry) && Object.getPrototypeOf(entry) === Object.prototype, 'Plain manifest record required');
  assert(Object.keys(entry).sort().join(',') === 'check,file,fullPage,id,project,title', 'Exact six manifest fields required');
  assert(steps.some(step => entry.id === `${step}-th` || entry.id === `${step}-en`)
    && Object.hasOwn(projects, entry.project) && entry.file === `${entry.project}/${entry.id}.png` && entry.fullPage === false, 'Exact manifest ID/project/path/viewport required');
  assert(typeof entry.title === 'string' && entry.title.trim() && typeof entry.check === 'string' && entry.check.endsWith(suffix), 'Every screenshot must bind source, fixture and worksheet');
  assert(index.includes(`href="${entry.file}"`) && index.includes(`src="${entry.file}"`), 'Missing exact image links');
  const bytes = await read(folder, entry.file), viewport = projects[entry.project];
  assert(bytes.length >= 24 && bytes.subarray(0, 8).equals(pngSignature) && bytes.toString('ascii', 12, 16) === 'IHDR'
    && bytes.readUInt32BE(16) === viewport[0] && bytes.readUInt32BE(20) === viewport[1], 'PNG viewport dimensions mismatch');
  assert(hash(await get(gallery + entry.file)) === hash(bytes), 'Served viewport image differs');
  images.push({ file: entry.file, bytes: bytes.length, sha256: hash(bytes), viewport });
}
assert(hash(await get(gallery + 'index.html')) === hash(indexBytes), 'Initial served gallery index differs');

const oldCard = (await read(prior, 'accounts.html')).toString('utf8');
const replaceOnce = (text, from, to) => { assert(text.split(from).length === 2, 'Expected one fixed historical account marker'); return text.replace(from, to); };
const historicalBlock = /<section class="note"><h2>What the evidence establishes<\/h2>[\s\S]*?<\/section>/g;
assert([...oldCard.matchAll(historicalBlock)].length === 1, 'Expected one historical payroll detail section');
const note = `<section class="note"><h2>R19 fictional preparation / เตรียม R19 ด้วยข้อมูลสมมติ</h2><p>01 scope; 02 fictional matches; 03 blocking cases; 04 blank Owner worksheet. These 24 pictures show review-only preparation panels, not app reconciliation, a private worksheet, a payroll calculation or a hosted test. / 01 ขอบเขต 02 ยอดสมมติที่ตรง 03 ปัญหาที่หยุดตรวจรับ 04 แบบตรวจรับเปล่า ภาพเป็นแผงรีวิว ไม่ใช่การเทียบข้อมูลจริง</p><p>Official-pay readiness stays false; shadow pay and unlocked periods remain. R19 September comparison is separate from R18 post-cutover approval-snapshot export. / ยังไม่พร้อมจ่ายจริง ใช้ยอดเงาและไม่ล็อกงวด แยก R19 กันยายนจากไฟล์ R18 หลังเริ่มระบบ</p><p><a href="preparation.json">Fictional cases / กรณีสมมติ</a> · <a href="verification.json">Artifact verification / ผลตรวจชุดรีวิว</a> · <a href="../${priorName}/index.html">Dated product context / ภาพแอปเดิม</a></p><p>Actual payroll acceptance, hosted accounts, physical devices and concurrent capacity remain unavailable or unverified. No real values, cloud credentials, app state or database fixtures are used here. / ยังไม่ตรวจรับเงินเดือนจริง บัญชี hosted อุปกรณ์จริง หรือความจุพร้อมกัน ไม่ใช้ข้อมูลจริงหรือข้อมูลลับ</p></section>`;
let card = oldCard.replace(historicalBlock, '');
card = replaceOnce(card, '<title>Payroll export candidate — demo accounts</title>', '<title>R19 fictional preparation — local demo accounts</title>');
card = replaceOnce(card, 'Payroll review</a>', 'R19 preparation review / รีวิว R19</a>');
card = replaceOnce(card, '<h1>Try the payroll export build</h1>', '<h1>R19 preparation: unchanged local app</h1>');
card = replaceOnce(card, 'All four shared demo roles passed actual unmocked sign-in and their page checks on PC and phone against this exact built asset. Use a separate browser session when switching roles. These are public synthetic local demo accounts.',
  `Eight actual PC/phone role checks are reused from the dated 08:44 pack (${old.live.checkedAt}) only after both current JS/CSS assets match every proof. Zero new sign-ins are claimed. Use a separate browser session when switching roles. These are public local synthetic demo accounts. / ใช้หลักฐานลงชื่อเข้าใช้เดิม 08:44 แปดครั้งหลังตรวจไฟล์แอปตรงกัน ไม่ได้ลงชื่อใหม่ บัญชีเป็นข้อมูลสมมติในเครื่อง`);
card = replaceOnce(card, 'Pay: teaching-date inputs, one-period guidance, approved count, nonpayable/unpriced counts, stored payable total and CSV. An empty retained dataset may disable download; populated screenshots use browser-only mocks.',
  'Existing Classes/Income &amp; pay and R18 export. Retained reports may be empty. This preparation adds no app reconciliation feature. / คลาส รายได้และค่าสอน และไฟล์ R18 เดิม รายงานอาจว่าง งานนี้ไม่ได้เพิ่มหน้าเทียบยอดจริง');
card = replaceOnce(card, '<div class="cards">', `${note}<div class="cards">`);
assert(!card.includes('What the evidence establishes') && !card.includes('three approved export rows'), 'Old payroll screenshot claims must not be carried into the R19 card');
const caption = '<p class="check">Fictional R19 preparation only / เตรียม R19 ด้วยข้อมูลสมมติเท่านั้น. September reconciliation and R18 post-cutover export are separate; official-pay readiness remains false. <a href="preparation.json">Fictional cases</a> · <a href="verification.json">Verification</a>.</p>';
let updatedIndex = replaceOnce(index, 'href="../accounts.html"', 'href="accounts.html"');
updatedIndex = replaceOnce(updatedIndex, '<p class="meta">', `${caption}<p class="meta">`);
const galleryStyle = '<style data-r19-gallery>.check{overflow-wrap:anywhere}@media(max-width:600px){figure{max-width:100%;min-width:0}figure img{max-width:100%!important;height:auto;box-sizing:border-box}}</style>';
updatedIndex = replaceOnce(updatedIndex, '</head>', `${galleryStyle}</head>`);

// All link targets are fixed public artifacts, not arbitrary input or a cloud URL.
const allowedLinks = new Set([`${galleryOrigin}/index.html`, `${gallery}index.html`, `${gallery}accounts.html`, `${gallery}preparation.json`,
  `${gallery}verification.json`, `${galleryOrigin}/${priorName}/index.html`, `${appOrigin}/login`, ...expectedFiles.map(file => gallery + file)]);
const links = html => [...new Set([...html.matchAll(/\bhref="([^"]+)"/g)].map(match => {
  assert(!match[1].includes('\\'), 'Canonical public links only');
  const url = new URL(match[1], gallery).href; assert(allowedLinks.has(url), 'Unexpected public review link'); return url;
}))];
const indexLinks = links(updatedIndex), cardLinks = links(card);
assert(indexLinks.includes(`${gallery}accounts.html`) && indexLinks.includes(`${gallery}preparation.json`) && indexLinks.includes(`${gallery}verification.json`), 'Pack-specific evidence/account links required');

await writeNew('accounts.html', card);
// Only the capture-generated ordinary index is updated; no other existing artifact is replaced.
ordinaryFile(join(folder, 'index.html'));
const indexHandle = await open(join(folder, 'index.html'), 'r+');
try {
  const handleInfo = await indexHandle.stat(), pathInfo = await lstat(join(folder, 'index.html'));
  assert(handleInfo.isFile() && handleInfo.nlink === 1 && handleInfo.dev === pathInfo.dev && handleInfo.ino === pathInfo.ino, 'Reviewed index file identity required');
  assert((await indexHandle.readFile()).equals(indexBytes), 'Captured index changed before update');
  const bytes = Buffer.from(updatedIndex, 'utf8');
  let offset = 0;
  while (offset < bytes.length) { const result = await indexHandle.write(bytes, offset, bytes.length - offset, offset); assert(result.bytesWritten > 0); offset += result.bytesWritten; }
  await indexHandle.truncate(bytes.length);
} finally { await indexHandle.close(); }
ordinaryFile(join(folder, 'index.html'));
assert(hash(await get(gallery + 'index.html')) === hash(Buffer.from(updatedIndex)), 'Updated served index differs');
assert(hash(await get(gallery + 'preparation.json')) === evidence.fixtureSHA256, 'Served fictional fixture differs');
assert(hash(await get(gallery + 'accounts.html')) === hash(Buffer.from(card)), 'Served account card differs');

const require = createRequire(join(platform, 'package.json')), { chromium } = require('@playwright/test');
const browser = await chromium.launch({ channel: 'msedge' }), accountLayouts = [];
let galleryLayout;
try {
  const context = await browser.newContext({ serviceWorkers: 'block', acceptDownloads: false });
  let blockedRequests = 0;
  const browserURLs = new Set([`${gallery}index.html`, `${gallery}accounts.html`, ...expectedFiles.map(file => gallery + file)]);
  await context.route('**/*', route => {
    const request = route.request();
    if (request.method() === 'GET' && browserURLs.has(request.url()) && !request.redirectedFrom()) return route.continue();
    blockedRequests++; return route.abort();
  });
  const page = await context.newPage();
  await page.setViewportSize({ width: 375, height: 900 });
  const galleryResponse = await page.goto(gallery + 'index.html', { waitUntil: 'domcontentloaded' }); assert(galleryResponse?.status() === 200);
  await page.getByRole('heading', { name: pack, exact: true }).waitFor();
  assert(await page.locator('img').count() === 24, 'All 24 gallery pictures must be present');
  await page.waitForFunction(() => { const image = document.querySelector('img'); return image?.complete && image.naturalWidth > 0; });
  const galleryOverflow = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
  assert(galleryOverflow <= 1, 'Phone gallery horizontal overflow');
  galleryLayout = { width: 375, height: 900, overflow: galleryOverflow, imageCount: 24 };
  for (const width of [375, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    const response = await page.goto(gallery + 'accounts.html', { waitUntil: 'domcontentloaded' }); assert(response?.status() === 200);
    await page.getByRole('heading', { name: 'R19 preparation: unchanged local app', exact: true }).waitFor();
    for (const identifier of Object.values(identifiers)) assert(await page.getByText(identifier, { exact: true }).count() === 1, 'Account missing or duplicated');
    assert(await page.getByText('LocalDemo!2026', { exact: true }).count() === 4, 'All four password cards required');
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth); assert(overflow <= 1, 'Account card horizontal overflow');
    const button = await page.getByRole('link', { name: 'Open local build at 5175', exact: true }).boundingBox();
    assert(button && button.width >= 44 && button.height >= 44, 'Live-app touch target too small');
    const name = `accounts-${width}.png`, bytes = await page.screenshot({ fullPage: true, animations: 'disabled' });
    assert(bytes.subarray(0, 8).equals(pngSignature) && bytes.readUInt32BE(16) === width, 'Account PNG width mismatch');
    await writeNew(name, bytes);
    accountLayouts.push({ width, height: 900, overflow, accounts: 4, passwordCards: 4, file: name, sha256: hash(bytes), bytes: bytes.length });
  }
  assert(blockedRequests === 0, 'Unexpected gallery/account resource request');
  await context.close();
} finally { await browser.close(); }

const linkChecks = [];
for (const url of [...new Set([...indexLinks, ...cardLinks])]) {
  if (url === `${gallery}verification.json`) continue; // Final report is created once, then its self-link is checked below.
  const bytes = await get(url); linkChecks.push({ url, bytes: bytes.length, sha256: hash(bytes) });
}
assert.deepEqual(sourceIdentity(), source, 'Preparation source changed during artifact checks');
const finalEvidence = preparationEvidence();
assert(finalEvidence.fixtureSHA256 === evidence.fixtureSHA256 && finalEvidence.contractSHA256 === evidence.contractSHA256, 'Fixture or worksheet changed during checks');
const verification = {
  schemaVersion: 1, status: 'passed', pack, checkedAt: new Date().toISOString(), evidence: 'fictional-preparation-only', readyForOfficialPay: false,
  source: { commit: source.commit, webTree: source.webTree, files: sourceFiles },
  fixtureSHA256: evidence.fixtureSHA256, worksheetSHA256: evidence.contractSHA256, manifestSHA256: hash(manifestBytes),
  cases: evidence.fixture.cases.length, fictionalRecords: evidence.fixture.cases.reduce((sum, item) => sum + item.input.records.length, 0),
  images, galleryLayout, accountLayouts, linkChecks,
  app: { liveUrl: `${appOrigin}/login`, assets: servedAssets, datedAllRoleChecksReused: 8, reusedPack: priorName,
    originalCheckedAt: old.live.checkedAt, priorVerificationSHA256: hash(priorBytes), freshAllRoleChecks: 0 },
  limitations: ['Review-only fictional examples and an empty Owner worksheet; no real reconciliation or calculation tool.',
    'Exact-zero tolerance and integer-cent inputs are example policy only; real reference precision, rounding, periods and rates need Owner decisions.',
    'September R19 and R18 post-cutover stored-snapshot export are separate tracks.',
    'Eight dated 08:44 role/device checks reused after both exact current asset hashes match; zero new sign-ins.',
    'No private input, Auth request, app browsing, database fixture or cloud command was used by this verifier.',
    'Real payroll acceptance, hosted accounts, physical devices and concurrent capacity remain unverified. Shadow pay and unlocked periods remain.'],
};
const verificationBytes = Buffer.from(JSON.stringify(verification, null, 2) + '\n');
await writeNew('verification.json', verificationBytes);
assert(hash(await get(gallery + 'verification.json')) === hash(verificationBytes), 'Final served verification self-link differs');
console.log(JSON.stringify({ status: 'passed', pack, viewportImages: images.length, cases: verification.cases, fictionalRecords: verification.fictionalRecords,
  appAssetsMatched: servedAssets.length, datedRoleChecksReused: 8, newSignIns: 0, indexLinks: indexLinks.length, cardLinks: cardLinks.length,
  verificationSelfLinkMatched: true, galleryLayout, accountLayouts }, null, 2));
