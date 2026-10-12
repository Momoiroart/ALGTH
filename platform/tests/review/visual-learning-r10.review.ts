import { test, expect, type Page, type TestInfo } from '@playwright/test';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { revealSignIn } from '../support/sign-in';
import { capture } from './support';
import { MODULE5, SCOPE, mockIslandWorld } from './island-world-r7-mocks';

// REVIEW_TOPIC=visual-learning-r10 GATE_URL=http://127.0.0.1:5231 GATE_HEAD=<built SHA> pnpm review visual-learning-r10.review.ts
// No local-db helper, service key, APIRequestContext, fixture writes or genuine authentication are used by this pack.
const BASE = process.env.GATE_URL || 'http://127.0.0.1:5231';
if (!['127.0.0.1', 'localhost', '[::1]'].includes(new URL(BASE).hostname)) throw new Error('Island r7 review is restricted to a loopback preview.');
test.use({ serviceWorkers: 'block' });
const PASSWORD = 'LocalDemo!2026';
const LUAU_COURSE = 'd1000000-0000-4000-8000-000000000001';
const PACK_TITLE = 'Visual course destinations and lesson journey R10';
const POSN_COURSE = 'd1000000-0000-4000-8000-000000000003';
const hash = (bytes: Buffer | string) => createHash('sha256').update(bytes).digest('hex');

async function shot(page: Page, info: TestInfo, locale: string, id: string, title: string, check: string) {
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), `${id}: no page overflow`).toBe(true);
  await capture(page, info, { id: `${id}-${locale}`, title: `${title} · ${locale}`, check: `${check} Evidence: ${SCOPE}`, fullPage: false });
}
function accounts(dir: string) {
  writeFileSync(join(dir, 'accounts.html'), `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${PACK_TITLE} · accounts and limits</title><style>body{font:16px/1.6 system-ui;color:#23352c;background:#f8faf4;margin:0;padding:20px;overflow-wrap:anywhere}main{max-width:800px;margin:auto}article{padding:12px 0;border-bottom:1px solid #bccbb6}h1{font-size:26px}h2{font-size:20px}a{color:#284e88}</style><main><p><a href="index.html">Review pictures</a></p><h1>${PACK_TITLE}</h1><p><a href="${BASE}/login">Live candidate ${BASE}</a>. ${SCOPE} These screenshots require the Playwright mocks. Live login and every role below are <strong>UNVERIFIED</strong>; no account was contacted.</p><p>Only local synthetic identifiers. Password for each role: <strong>${PASSWORD}</strong>.</p>${[
    ['Student → Sign in now', 'demo.student.ready', 'Visual course destinations, course-specific module atlas, selected Module 5 dotted lesson journey and locked explanations. Only mocked student UI is exercised.'],
    ['Parent, teacher or admin → Parent', 'demo.parent.a@example.test', 'Family calendar and linked child; unavailable in this mock pack and unverified.'],
    ['Parent, teacher or admin → Teacher', 'demo.teacher.a@example.test', 'Teaching studio/calendar; unavailable in this mock pack and unverified.'],
    ['Parent, teacher or admin → Admin', 'demo.admin.a@example.test', 'Operations/calendar; unavailable in this mock pack and unverified.'],
  ].map(([role, user, inspect]) => `<article><h2>${role}</h2><p>${user}<br>Password: ${PASSWORD}</p><p>${inspect}</p></article>`).join('')}<p>No shared progress is reset or saved. Browser emulation does not verify physical devices or hosted access rules.</p></main></html>`);
}

for (const locale of ['en', 'th'] as const) test(`visual learning r10 · ${locale} · all backend traffic mocked`, async ({ page, context }, info) => {
  test.skip(!['visual-learning-r10'].includes(process.env.REVIEW_TOPIC || ''));
  test.setTimeout(150000);
  const dir = process.env.REVIEW_DIR!; mkdirSync(dir, { recursive: true }); accounts(dir);
  const mock = await mockIslandWorld(context, locale);
  const errors: string[] = []; page.on('pageerror', error => errors.push(String(error)));
  const loadedAssets: string[] = []; page.on('response', response => { if (/\.(glb|js|css)(?:\?|$)/.test(response.url()) && response.ok()) loadedAssets.push(response.url()); });
  const record: Record<string, unknown> = { base: BASE, head: process.env.GATE_HEAD || 'UNSPECIFIED working tree', locale, project: info.project.name, scope: SCOPE, checks: [], errors, mock, loadedAssets };
  try {
    const entry = await page.goto(`${BASE}/login`);
    record.servedIndexSha256 = entry ? hash(await entry.body()) : null;
    await revealSignIn(page);
    await page.locator('#login-identifier').fill('demo.student.ready');
    await page.locator('#login-password').fill(PASSWORD);
    await page.locator('form .auth-primary').click();
    await expect(page).toHaveURL(/\/learn$/);
    await expect(page.locator('.dock-hero')).toBeVisible();
    await expect(page.locator('.dock-hero')).toHaveAttribute('data-ready', 'true', { timeout: 30000 });
    await page.keyboard.press('Escape');
    const dockBox = await page.locator('.dock-art').boundingBox();
    expect(dockBox!.height, 'scenery supports the compact greeting').toBeLessThanOrEqual(220.1);
    if (info.project.name === 'desktop') expect(dockBox!.width).toBeLessThan(340);
    await shot(page, info, locale, '01-lobby', 'Compact learner lobby', 'Location: synthetic Student → Home. Inspect greeting and learning links first, with smaller island art and the familiar lesson cards below. Expected: island art no taller than 220px (160px on phone), and no invented progress.');

    await page.goto(`${BASE}/learn/courses`);
    const chart = page.locator('.island-chart');
    await expect(page.locator('.course-destination')).toHaveCount(2);
    await expect(chart).toHaveCount(0);
    await expect(page.locator('.lesson-path')).toHaveCount(0);
    await shot(page, info, locale, '02-course-choice', 'Choose a course first', 'Location: Student > Courses. Inspect the two course choices. Expected: no module map or lesson list appears before a course is selected.');
    await page.locator('.course-destination[href*="course=' + LUAU_COURSE + '"]').click();
    await expect(chart).toBeVisible();
    await expect(chart.locator('.island-stop')).toHaveCount(5);
    await expect(chart).not.toHaveAttribute('data-focused', 'true');
    await expect(page.locator('.course-map-unit')).toHaveCount(0);
    await expect(page.locator('.lesson-path')).toHaveCount(0);
    await expect(chart.locator('.island-flat-art').first()).toHaveJSProperty('naturalWidth', 768);
    await expect(chart).toHaveAttribute('data-ready', 'true', { timeout: 30000 });
    await chart.locator('.island-atlas').evaluate(node => node.scrollIntoView({ block: 'center', behavior: 'instant' }));
    await shot(page, info, locale, '02-world', 'Modules for the selected course', 'Location: Student > Courses > Luau. Inspect five named island links and the module selector. Expected: only Luau modules appear; POSN modules are not mixed into this map.');
    await chart.locator(`.island-stop[href*="unit=${MODULE5}"]`).click();
    await expect(page).toHaveURL(new RegExp(`unit=${MODULE5}`));
    await expect(chart).toHaveCount(0);
    await expect(page.locator('#unit-heading')).toBeFocused();
    await expect(page.locator('.lesson-journey')).toBeVisible();
    expect(await page.locator('.trail-caption').evaluate(node => getComputedStyle(node).position)).toBe('static');
    await shot(page, info, locale, '03-module5', 'Module 5 lesson journey', 'Location: Luau > Module 5. Expected: the module opens its own illustrated dotted route immediately, with native lesson destinations and no extra giant island or Explore step.');
    const locked = page.locator('.lesson-path .lesson-lock').first();
    await expect(locked).toBeVisible();
    await locked.scrollIntoViewIfNeeded(); await locked.click();
    await expect(page.locator('.lesson-lock-hint[role="status"]')).toBeVisible();
    await expect(locked.locator('.trail-island > img')).toHaveJSProperty('naturalWidth', 768);
    await shot(page, info, locale, '04-locked-lessons', 'Illustrated locked lessons', 'Location: Module 5 → Explore this island → first locked lesson. Inspect illustration, lesson name and explanation. Expected: pressing a locked lesson explains its state without navigating or attempting to open it. This is a mocked access state, not an access-control test.');
    await page.locator('.course-map-unit > .island-all').click();
    await expect(page).not.toHaveURL(/unit=/);
    await expect(chart).not.toHaveAttribute('data-focused', 'true');
    await expect(page.locator('.lesson-path')).toHaveCount(0);
    await chart.locator('.atlas-toolbar select').selectOption('e1000000-0000-4000-8000-000000000001');
    const open = page.locator('.lesson-path a.lesson-tile').first(); await open.scrollIntoViewIfNeeded();
    await expect(open).toHaveAttribute('href', /\/learn\/lesson\//);
    await expect(open.locator('.trail-island > img')).toHaveJSProperty('naturalWidth', 768);
    await shot(page, info, locale, '05-open-lessons', 'Illustrated open lesson path', 'Location: World overview → select Module 1 → Explore. Inspect open lesson artwork, title, state and action. Expected: genuine lesson links retain the selected class context; returning to overview clears only the unit selection.');

    await page.locator('a.course-all').click();
    await expect(page.locator('.course-destination')).toHaveCount(2);
    await page.locator('.course-destination[href*="course=' + POSN_COURSE + '"]').click();
    await expect(page).not.toHaveURL(/unit=/);
    await expect(chart.locator('.island-stop')).toHaveCount(3);
    await expect(page.locator('.lesson-path')).toHaveCount(0);
    await chart.scrollIntoViewIfNeeded();
    await shot(page, info, locale, '05b-switch-course', 'Choose another visual course destination', 'Location: Choose a course > POSN. Expected: three POSN module islands only; the previous Luau selection is cleared.');
    await page.goBack();
    await expect(page.locator('.course-destination')).toHaveCount(2);
    await page.goBack();
    await expect(page.locator('.lesson-path')).toHaveCount(1);
    await expect(page).toHaveURL(new RegExp('course=' + LUAU_COURSE));

    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto(`${BASE}/learn/courses?unit=${MODULE5}`);
    await expect(page.locator('.lesson-journey')).toBeVisible();
    expect(await page.locator('.trail-caption').evaluate(node => getComputedStyle(node).position)).toBe('static');
    await expect(page.locator('.island-chart canvas')).toHaveCount(0);
    await shot(page, info, locale, '06-reduced-motion', 'Legacy module link and calm lesson map', 'Location: direct Module 5 URL with reduced motion. Expected: the correct course/module trail, all lesson labels and lock actions, without requiring animation or WebGL.');
    const stops = page.locator('.lesson-path .lesson-tile');
    for (const stop of await stops.all()) {
      await stop.scrollIntoViewIfNeeded();
      const box = await stop.boundingBox();
      expect(box!.width).toBeGreaterThanOrEqual(44); expect(box!.height).toBeGreaterThanOrEqual(44);
      expect(await stop.evaluate(node => { const b = node.getBoundingClientRect(); return node.contains(document.elementFromPoint(b.x + b.width / 2, b.y + b.height / 2)); })).toBe(true);
    }
    await stops.last().click();
    await expect(page.locator('.lesson-lock-hint[role="status"]')).toBeVisible();
    await page.locator('.trail-end').scrollIntoViewIfNeeded();
    const safeBottom = info.project.use.viewport!.height - (info.project.name === 'phone' ? 74 : 0);
    for (const node of [stops.last().locator('.lesson-action'), page.locator('.trail-end')]) {
      const box = await node.boundingBox();
      expect(box!.y).toBeGreaterThanOrEqual(0);
      expect(box!.y + box!.height).toBeLessThanOrEqual(safeBottom);
    }
    await shot(page, info, locale, '07-route-end', 'End of the selected module', 'Location: last stop on the lesson trail. Expected: lesson labels and final marker fit, the route ends here rather than promising more unavailable lessons.');
    expect(mock.unexpected, 'every backend request must be explicitly mocked').toEqual([]);
    expect(errors).toEqual([]);
    // The separate account card must remain readable on the same actual review viewport.
    await page.setContent(readFileSync(join(dir, 'accounts.html'), 'utf8'));
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), 'account card fits viewport').toBe(true);
    await expect(page.getByText('demo.admin.a@example.test', { exact: false })).toBeVisible();
    record.checks = ['mock form sign-in', 'illustrated course choices', 'five Luau / three POSN module scopes', 'course switching and browser Back', 'Module 5 direct journey/focus', 'overview return', 'locked explanation', 'open lesson links', '44px touch targets and hit ownership', 'reduced-motion legacy deep link', 'no unknown API requests', 'no page errors'];
    record.passed = true;
  } finally {
    record.passed ??= false;
    const indexPath = 'apps/web/dist/index.html';
    if (existsSync(indexPath)) record.builtIndexSha256 = hash(readFileSync(indexPath));
    writeFileSync(join(dir, `verification-${info.project.name}-${locale}.json`), JSON.stringify(record, null, 2));
    writeFileSync(join(dir, 'verification.json'), JSON.stringify({ base: BASE, head: process.env.GATE_HEAD || 'UNSPECIFIED working tree', scope: SCOPE, records: ['desktop', 'tablet', 'phone'].flatMap(device => ['en', 'th'].map(language => `verification-${device}-${language}.json`)), limits: 'Per-device files report actual pass/failure. Parent must verify served build hashes, inspect pictures and image links; all real roles remain UNVERIFIED.' }, null, 2));
  }
});
