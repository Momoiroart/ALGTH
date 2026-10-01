// Root-only checker for this 8-step manual/roadmap edition. Gallery rendering plus
// two explicit loopback app-asset GETs; no sign-in, backend, environment or DB access.
// From platform: node scripts/review/verify-launch-manual.mjs YYYY-MM-DD_HHMM_user-manual-update
import assert from 'node:assert/strict';
import { readFile, writeFile, lstat, realpath } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { createRequire } from 'node:module';
import { resolve, dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const platform = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const root = dirname(resolve(execFileSync('git', ['rev-parse', '--path-format=absolute', '--git-common-dir'], { cwd: platform, encoding: 'utf8' }).trim()));
const pack = process.argv[2];
assert(process.argv.length === 3 && /^\d{4}-\d{2}-\d{2}_\d{4}_user-manual-update$/.test(pack), 'Use one dated public manual supplement');
const folder = join(root, 'review', pack), base = `http://127.0.0.1:5181/${pack}/`;
const roadmapSections = ['current-platform', 'milestones', 'learner-roadmap', 'owner-gates'];
const appPack = '2026-10-01_0844_payroll-export';
const appOrigin = 'http://127.0.0.1:5175';
const appAssets = ['/assets/index-CWfpH5Ld.js', '/assets/index-Bh_tLKaI.css'];
const reviewInfo = await lstat(join(root, 'review'));
assert(reviewInfo.isDirectory() && !reviewInfo.isSymbolicLink(), 'Review root must be an ordinary directory');
const info = await lstat(folder);
assert(info.isDirectory() && !info.isSymbolicLink() && dirname(await realpath(folder)) === await realpath(join(root, 'review')), 'Use an ordinary review folder without redirected links');
const ordinaryFile = async path => {
  try { const stat = await lstat(path); assert(stat.isFile() && !stat.isSymbolicLink() && stat.nlink === 1, 'Refuse redirected review output'); }
  catch (error) { if (error.code !== 'ENOENT') throw error; }
};
await ordinaryFile(join(folder, 'build-manifest.json'));
const initial = JSON.parse(await readFile(join(folder, 'build-manifest.json'), 'utf8'));
assert(initial.generator === 'build-launch-manual.py' && initial.newStepCards === 8 && initial.uniqueReviewedImages === 48, 'Use this generated manual edition');
assert.deepEqual(initial.roadmapSections, roadmapSections, 'Use the current adopted-roadmap edition, preserving earlier packs');
for (const file of ['verification.json', 'qa-anchor-phone.png', 'qa-roadmap-phone-th.png', 'qa-roadmap-phone-en.png', 'qa-launch-plan-390.png', 'qa-launch-plan-1440.png', 'qa-print-progress-en.png', 'qa-print-manual-th.png',
  ...[375,390,834,1440].flatMap(width => ['th','en'].flatMap(language => ['guide','progress'].map(view => `qa-${view}-${language}-${width}.png`)))]) await ordinaryFile(join(folder, file));
// Reuse exactly the eight dated actual role checks, only after the current app's
// two immutable asset paths match every prior fingerprint. Never perform sign-ins.
const appFolder = join(root, 'review', appPack), appFile = join(appFolder, 'verification.json');
const appFolderInfo = await lstat(appFolder);
assert(appFolderInfo.isDirectory() && !appFolderInfo.isSymbolicLink() && dirname(await realpath(appFolder)) === await realpath(join(root, 'review')), 'Use the ordinary named app-evidence pack');
await ordinaryFile(appFile);
const appEvidenceBytes = await readFile(appFile);
const appEvidence = JSON.parse(appEvidenceBytes.toString('utf8'));
assert(appEvidence.schema === 1 && appEvidence.pack === appPack && appEvidence.url === appOrigin && appEvidence.asset === appAssets[0], 'Use exact merged 5175 evidence');
assert(appEvidence.live?.status === 'passed' && /^\d{4}-\d{2}-\d{2}T/.test(appEvidence.live.checkedAt) && Number.isFinite(Date.parse(appEvidence.live.checkedAt)), 'Original role proof needs its dated successful record');
const expectedRoleCases = ['admin', 'parent', 'student', 'teacher'].flatMap(role => ['desktop', 'phone'].map(device => `${role}/${device}`)).sort();
assert(Array.isArray(appEvidence.live.checks) && appEvidence.live.checks.length === 8);
assert.deepEqual(appEvidence.live.checks.map(check => `${check.role}/${check.device}`).sort(), expectedRoleCases, 'Exactly four roles on PC/phone');
for (const check of appEvidence.live.checks) {
  assert(check.status === 'verified' && check.blockedOperations === 0 && check.failedReads === 0);
  assert(Array.isArray(check.fingerprints) && check.fingerprints.length === 2);
  assert.deepEqual(check.fingerprints.map(fingerprint => fingerprint.path).sort(), appAssets.slice().sort());
  for (const fingerprint of check.fingerprints) assert(Number.isSafeInteger(fingerprint.bytes) && fingerprint.bytes > 0 && fingerprint.bytes <= 2_000_000 && /^[a-f0-9]{64}$/.test(fingerprint.sha256));
}
const matchedAssets = [];
for (const path of appAssets) {
  const response = await fetch(new URL(path, appOrigin), { method: 'GET', redirect: 'error' });
  assert(response.status === 200, 'Expected current loopback app asset');
  const bytes = Buffer.from(await response.arrayBuffer()), sha256 = createHash('sha256').update(bytes).digest('hex');
  for (const check of appEvidence.live.checks) {
    const fingerprint = check.fingerprints.find(fingerprint => fingerprint.path === path);
    assert(bytes.length === fingerprint.bytes && sha256 === fingerprint.sha256, 'Current app differs from dated actual-role evidence; fresh role verification is required');
  }
  matchedAssets.push({ path, bytes: bytes.length, sha256 });
}
const buildReuse = { status: 'matched-dated-evidence', recheckedAt: new Date().toISOString(), pack: appPack, liveUrl: `${appOrigin}/login`,
  evidenceSHA256: createHash('sha256').update(appEvidenceBytes).digest('hex'), originalCheckedAt: appEvidence.live.checkedAt,
  datedRoleChecksReused: 8, freshSignIns: 0, assets: matchedAssets,
  scope: 'Only current JS/CSS GET hashes were rechecked. Eight prior actual PC/phone role checks remain dated; no new Auth/backend request or hosted/physical/payroll/capacity acceptance.' };
const require = createRequire(join(platform, 'package.json'));
const { chromium, expect } = require('@playwright/test');
const browser = await chromium.launch({ headless: true, channel: 'msedge' });
const results = [], errors = [], imageChecks = [], roadmapChecks = [], links = new Set();
try {
  const context = await browser.newContext({ reducedMotion: 'reduce' });
  await context.route('**/*', async route => {
    const request = route.request(), url = new URL(request.url());
    if (url.origin === 'http://127.0.0.1:5181' && ['GET', 'HEAD'].includes(request.method())) return route.continue();
    errors.push(`blocked ${request.method()} ${url.origin}`); await route.abort();
  });
  const page = await context.newPage();
  page.on('pageerror', error => errors.push(error.message));
  for (const width of [375, 390, 834, 1440]) {
    await page.setViewportSize({ width, height: width < 500 ? 844 : 1112 });
    const response = await page.goto(`${base}index.html`);
    assert(response.status() === 200);
    for (const language of ['th', 'en']) {
      await page.locator(`[data-set-lang=${language}]`).click();
      await expect(page.locator('html')).toHaveAttribute('lang', language);
      for (const view of ['guide', 'progress']) {
        await page.locator(`[data-view=${view}]`).click();
        await expect(page.locator(`[data-panel=${view}]`)).toBeVisible();
        await expect(page.locator(`[data-panel=${view === 'guide' ? 'progress' : 'guide'}]`)).toBeHidden();
        await expect(page.locator('[data-language]:visible')).not.toHaveCount(0);
        assert((await page.locator('[data-language]:visible').evaluateAll(nodes => nodes.every(node => node.lang === document.documentElement.lang))));
        const overflow = await page.evaluate(() => Math.max(0, document.documentElement.scrollWidth - innerWidth));
        assert(overflow === 0, `${width}/${language}/${view} overflow ${overflow}`);
        const text = await page.locator('main').innerText();
        assert(!/[\uFFFD]|\?{3,}/.test(text), 'No corrupt text runs');
        if (view === 'progress') {
          for (const id of roadmapSections) {
            const section = page.locator(`#${id} [data-language=${language}]`);
            await expect(section).toBeVisible();
            assert((await section.innerText()).trim().length > 100, `Complete bilingual roadmap ${id}`);
          }
          await expect(page.locator(`#milestones [data-language=${language}] > ol > li`)).toHaveCount(7);
          await expect(page.locator(`#learner-roadmap [data-language=${language}] > ul > li`)).toHaveCount(5);
          await expect(page.locator(`#owner-gates [data-language=${language}] > ul > li`)).toHaveCount(3);
          const current = await page.locator(`#launch-status [data-language=${language}]`).innerText();
          for (const value of ['14', 'c94939e', '330', '729', '22:00']) assert(current.includes(value));
          assert(current.includes(language === 'en' ? 'merge is approved but not yet performed' : 'อนุมัติการรวมแล้ว แต่ยังไม่รวม'), 'Approval and integration remain distinct');
          const later = await page.locator(`#learner-roadmap [data-language=${language}]`).innerText();
          for (const value of ['PWA', 'Robotics', 'Walnut', 'XP']) assert(later.includes(value));
          assert(later.includes(language === 'en' ? 'PWA — not started' : 'PWA — ยังไม่ได้ทำ'));
          roadmapChecks.push({ width, language, sections: roadmapSections, milestones: 7, futureTracks: 5, ownerGates: 3 });
        }
        await page.evaluate(() => scrollTo(0, 0));
        const screenshot = `qa-${view}-${language}-${width}.png`;
        await page.screenshot({ path: join(folder, screenshot), animations: 'disabled' });
        results.push({ width, language, view, overflow, screenshot });
      }
    }
  }
  await page.locator('[data-view=guide]').click();
  await page.locator('[data-set-lang=en]').click();
  await page.setViewportSize({ width: 390, height: 844 });
  await page.locator('.contents a[href="#payroll-summary"]:visible').click();
  await expect(page.locator('#payroll-summary h2:visible')).toBeInViewport();
  const stickyBottom = await page.locator('.toolbar').evaluate(el => el.getBoundingClientRect().bottom);
  // Hidden-language h2 can have zero geometry; use the visible Playwright locator.
  const headingTop = (await page.locator('#payroll-summary h2:visible').boundingBox()).y;
  assert(headingTop >= stickyBottom, `Anchor heading hidden by toolbar: ${headingTop}/${stickyBottom}`);
  await page.screenshot({ path: join(folder, 'qa-anchor-phone.png'), animations: 'disabled' });
  for (const language of ['th', 'en']) {
    await page.locator(`[data-set-lang=${language}]`).click();
    await page.locator('[data-view=progress]').click();
    await page.locator('.progress-contents a[href="#milestones"]:visible').click();
    const heading = page.locator('#milestones h2:visible');
    await expect(heading).toBeInViewport();
    const box = await heading.boundingBox(), bottom = await page.locator('.toolbar').evaluate(el => el.getBoundingClientRect().bottom);
    assert(box.y >= bottom && box.y + box.height <= 844, 'Roadmap heading is readable below phone toolbar');
    await page.screenshot({ path: join(folder, `qa-roadmap-phone-${language}.png`), animations: 'disabled' });
  }
  const imageRefs = await page.locator('img').evaluateAll(nodes => nodes.map(node => ({ src: node.src, alt: node.alt, width: node.getAttribute('width'), height: node.getAttribute('height') })));
  assert(imageRefs.length === 52 && new Set(imageRefs.map(image => image.src)).size === 48, '48 reused images/52 illustration references');
  assert(imageRefs.every(image => image.alt.trim()), 'Every image needs alt text');
  const verification = JSON.parse(await readFile(join(folder, 'verification.json'), 'utf8'));
  assert.deepEqual(verification.source, initial, 'Bind runtime verification to the exact generation manifest');
  assert(Array.isArray(verification.source.images) && verification.source.images.length === 48, 'Verify every referenced image');
  const imageUrls = verification.source.images.map(record => `http://127.0.0.1:5181/${record.pack}/${record.file}`);
  assert(new Set(imageUrls).size === 48, 'Image verification entries must be unique');
  assert.deepEqual(imageUrls.slice().sort(), [...new Set(imageRefs.map(image => image.src))].sort(), 'Metadata must cover exactly the manual illustration URLs');
  for (const record of verification.source.images) {
    assert(/^\d{4}-\d{2}-\d{2}_\d{4}_(class-browser|payroll-export)$/.test(record.pack) && /^(desktop|tablet|phone)\/[a-z0-9-]+\.png$/.test(record.file), 'Use public review PNG paths only');
    const response = await fetch(`http://127.0.0.1:5181/${record.pack}/${record.file}`);
    const bytes = Buffer.from(await response.arrayBuffer());
    assert(response.status === 200 && bytes.length === record.bytes);
    assert(createHash('sha256').update(bytes).digest('hex') === record.sha256);
    assert(bytes.readUInt32BE(16) === record.width && bytes.readUInt32BE(20) === record.height);
    imageChecks.push({ pack: record.pack, file: record.file, status: 200 });
  }
  const anchors = await page.locator('a[href]').evaluateAll(nodes => nodes.map(node => node.href));
  for (const href of new Set(anchors)) {
    const url = new URL(href);
    if (url.hash) continue;
    if (url.origin === 'http://127.0.0.1:5175') { assert(url.pathname === '/login'); continue; }
    assert(url.origin === 'http://127.0.0.1:5181', `Unexpected manual link ${href}`);
    const response = await fetch(url); assert(response.status === 200, `Broken link ${href}`);
    // Consume link responses too: leaving large HTTP/1.0 bodies unread reproduced
    // Parser.finish assert(!this.paused) with the local gallery on Node 24.18.0.
    assert((await response.arrayBuffer()).byteLength > 0, `Empty linked artifact ${href}`); links.add(href);
  }
  const accountChecks = [];
  for (const width of [375, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    assert((await page.goto(`${base}accounts.html`)).status() === 200);
    for (const language of ['th', 'en']) {
      await page.locator(`[data-set-lang=${language}]`).click();
      await expect(page.locator('.quickstart li:visible')).toHaveCount(4);
      const text = await page.locator('main').innerText();
      for (const value of ['demo.student.ready', 'demo.parent.a@example.test', 'demo.teacher.a@example.test', 'demo.admin.a@example.test', 'LocalDemo!2026']) assert(text.includes(value));
      const overflow = await page.evaluate(() => Math.max(0, document.documentElement.scrollWidth - innerWidth));
      assert(overflow === 0); accountChecks.push({ width, language, overflow });
    }
  }
  const planChecks = [];
  for (const width of [390, 1440]) {
    await page.setViewportSize({ width, height: 1000 });
    assert((await page.goto(`${base}launch-plan.html`)).status() === 200);
    await expect(page.getByRole('heading', { name: 'First launch proposal — 1 October 2026', exact: true })).toBeVisible();
    const historical = await page.locator('[data-historical-proposal]').innerText();
    assert(historical.includes('Historical proposal preserved') && historical.includes('Owner has since adopted the conditional 14 October'), 'Dated proposal must not override current adoption');
    assert(historical.includes('12/13 October') && historical.includes('6 October / 4 October'));
    const overflow = await page.evaluate(() => Math.max(0, document.documentElement.scrollWidth - innerWidth));
    assert(overflow === 0); planChecks.push({ width, overflow });
    await page.screenshot({ path: join(folder, `qa-launch-plan-${width}.png`), animations: 'disabled' });
  }
  await page.goto(`${base}index.html`);
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.locator('[data-set-lang=en]').click();
  await page.locator('[data-view=progress]').click();
  await page.emulateMedia({ media: 'print' });
  await expect(page.locator('.toolbar')).toBeHidden();
  await expect(page.locator('#progress [data-language=en] .progress-contents')).toBeHidden();
  for (const id of roadmapSections) await expect(page.locator(`#${id} [data-language=en]`)).toBeVisible();
  assert(await page.locator('#milestones').evaluate(el => getComputedStyle(el).breakInside === 'auto'), 'Long roadmap can paginate when printed');
  assert(await page.locator('#milestones li').first().evaluate(el => getComputedStyle(el).breakInside === 'avoid'), 'Individual milestones stay together in print');
  await page.screenshot({ path: join(folder, 'qa-print-progress-en.png'), fullPage: true });
  await page.emulateMedia({ media: 'screen' });
  await page.locator('[data-view=guide]').click();
  await page.locator('[data-set-lang=th]').click();
  await page.locator('img').evaluateAll(nodes => nodes.forEach(node => node.loading = 'eager'));
  await page.waitForFunction(() => [...document.querySelectorAll('img')].every(image => image.complete && image.naturalWidth > 0));
  await page.emulateMedia({ media: 'print' });
  await page.screenshot({ path: join(folder, 'qa-print-manual-th.png'), fullPage: true });
  assert(errors.length === 0, errors.join('; '));
  verification.runtime = { status: 'passed', checkedAt: new Date().toISOString(), renderedCases: results, anchorHeadingTop: headingTop,
    verifierSHA256: createHash('sha256').update(await readFile(fileURLToPath(import.meta.url))).digest('hex'),
    stickyBottom, images: imageChecks.length, imageChecks, publicLinks: [...links], accountChecks, planChecks, roadmapChecks, buildReuse,
    printStyles: ['qa-print-progress-en.png', 'qa-print-manual-th.png'], browserErrors: errors,
    scope: 'Public local gallery rendering and two loopback app-asset GET hashes only. Eight dated role checks are reused after hash match; no fresh sign-ins. Emulation/print does not certify real devices, cloud, payroll acceptance or capacity.' };
  await ordinaryFile(join(folder, 'verification.json'));
  await writeFile(join(folder, 'verification.json'), `${JSON.stringify(verification, null, 2)}\n`, 'utf8');
  console.log(JSON.stringify({ status: 'passed', renderedCases: results.length, images: imageChecks.length, links: links.size, accountChecks: accountChecks.length, roadmapChecks: roadmapChecks.length,
    datedRoleChecksReused: 8, freshSignIns: 0, matchedAssets: matchedAssets.length, headingTop, stickyBottom }));
  await context.close();
} finally { await browser.close(); }
