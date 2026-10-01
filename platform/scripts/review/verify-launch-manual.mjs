// Root-only checker for this 8-step manual edition; gallery only, never the app or a DB.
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
for (const file of ['verification.json', 'qa-anchor-phone.png', 'qa-launch-plan-390.png', 'qa-launch-plan-1440.png', 'qa-print-progress-en.png', 'qa-print-manual-th.png',
  ...[375,390,834,1440].flatMap(width => ['th','en'].flatMap(language => ['guide','progress'].map(view => `qa-${view}-${language}-${width}.png`)))]) await ordinaryFile(join(folder, file));
const require = createRequire(join(platform, 'package.json'));
const { chromium, expect } = require('@playwright/test');
const browser = await chromium.launch({ headless: true, channel: 'msedge' });
const results = [], errors = [], imageChecks = [], links = new Set();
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
  const imageRefs = await page.locator('img').evaluateAll(nodes => nodes.map(node => ({ src: node.src, alt: node.alt, width: node.getAttribute('width'), height: node.getAttribute('height') })));
  assert(imageRefs.length === 52 && new Set(imageRefs.map(image => image.src)).size === 48, '48 reused images/52 illustration references');
  assert(imageRefs.every(image => image.alt.trim()), 'Every image needs alt text');
  const verification = JSON.parse(await readFile(join(folder, 'verification.json'), 'utf8'));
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
    stickyBottom, images: imageChecks.length, imageChecks, publicLinks: [...links], accountChecks, planChecks,
    printStyles: ['qa-print-progress-en.png', 'qa-print-manual-th.png'], browserErrors: errors,
    scope: 'Public local gallery rendering only; merged app role checks are recorded in the separate payroll verification. Emulation/print does not certify real devices, cloud, payroll acceptance or capacity.' };
  await writeFile(join(folder, 'verification.json'), `${JSON.stringify(verification, null, 2)}\n`, 'utf8');
  console.log(JSON.stringify({ status: 'passed', renderedCases: results.length, images: imageChecks.length, links: links.size, accountChecks: accountChecks.length, headingTop, stickyBottom }));
  await context.close();
} finally { await browser.close(); }
