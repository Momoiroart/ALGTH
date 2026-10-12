import { test, expect } from '@playwright/test';
import { capture } from './support';
import { mkdirSync, writeFileSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { createHash } from 'node:crypto';

test.use({ video: 'on' });
const trainOnly = process.env.REVIEW_SCOPE === 'train';
const qualityR11 = process.env.REVIEW_TOPIC === 'scene-quality-r11-login';
const base = process.env.GATE_URL || 'http://127.0.0.1:5231';
test('login scene flow r5: actual guest scenes and actions', async ({ page }, info) => {
  test.skip(!['login-scene-flow-r5', 'island-world-r7-login', 'scene-quality-r11-login'].includes(process.env.REVIEW_TOPIC || ''));
  test.setTimeout(240_000);
  const errors: string[] = [];
  const blocked: string[] = [];
  page.on('pageerror', error => errors.push(String(error)));
  page.on('console', message => { if (message.type() === 'error' && message.text() !== 'Failed to load resource: net::ERR_FAILED') errors.push(message.text()); });
  page.on('requestfailed', request => { if (!blocked.includes(request.url())) errors.push(`request: ${request.url()} ${request.failure()?.errorText}`); });
  // Guest pictures must never reach account APIs or touch shared progress.
  await page.route('**/*', route => {
    if (/\/(auth|rest|functions|storage)\/v1\//.test(route.request().url())) { blocked.push(route.request().url()); return route.abort(); }
    return route.continue();
  });
  for (const locale of ['en', 'th']) {
    await page.goto(`${base}/login`);
    await page.locator('.language-switch select').selectOption(locale);
    await page.reload();
    await expect(page.locator('.journey-canvas')).toHaveAttribute('data-assets', 'ready', { timeout: 30_000 });
    const board = page.locator('.journey-board .journey-primary');
    if (await board.isVisible()) await board.click();
    for (const stop of trainOnly ? [3] : [0, 1, 2, 3, 4, 5]) {
      await page.locator('.journey-map button').nth(stop).click();
      if (stop === 3) {
        await page.waitForTimeout(150);
        await capture(page, info, { id: `${locale}-11-transition`, title: 'Garden to Train transition', fullPage: false,
          check: 'Mid-travel frame: no dark band, giant model or missing sky.' });
      }
      await expect(page.locator('.boat-journey')).toHaveAttribute('data-station', String(stop));
      await page.waitForTimeout(1700);
      const captionBox = await page.locator('.journey-caption').boundingBox();
      expect(captionBox?.x, 'closing a demo must not scroll the fixed scene sideways').toBeGreaterThanOrEqual(0);
      await capture(page, info, { id: `${locale}-0${stop + 1}-stop`, title: `Login stop ${stop + 1} · ${locale}`, fullPage: false,
        check: 'Actual feature build, signed out. Inspect full character, clear face and captions, revised train/cart, visible mist at Mok. Inspect the solid purple slimes, current remodeled station and island props and matching friend pictures. This pack verifies guest visuals only, not lesson or signed-in flows.' });
      if (stop === 2) {
        await page.locator('.journey-caption button:not(.journey-primary)').click();
        if (qualityR11) {
          await page.locator('.journey-demo-control').first().click();
          await page.locator('.journey-demo-control').first().click();
        }
        await page.locator('.journey-primary.journey-demo-control').click();
        await page.waitForTimeout(1800);
        await capture(page, info, { id: `${locale}-07-plant-first-bed`, title: 'Tumtum plants in the first bed', fullPage: false,
          check: 'Tumtum has walked from her arrival spot into the field. Inspect feet, pose and bed alignment. This still does not prove smooth motion; inspect the live Run as well.' });
        await page.waitForTimeout(qualityR11 ? 3400 : 7800);
        await capture(page, info, { id: `${locale}-08-plant-second-bed`, title: 'Tumtum moves to the second row', fullPage: false,
          check: 'Seeds remain in the soil; Tumtum changes row. Buttons and code remain readable.' });
        if (qualityR11) {
          await page.waitForTimeout(1600);
          await capture(page, info, { id: `${locale}-17-garden-celebrate`, title: 'Planting completes before celebration', fullPage: false,
            check: 'Two seeds completed. Tumtum recovers from contact, celebrates once, then walks home. Inspect walkthrough.webm for continuous easing, not only this still.' });
          await page.waitForTimeout(2800);
          await capture(page, info, { id: `${locale}-18-garden-rest`, title: 'Return to a quiet resting pose', fullPage: false,
            check: 'Tumtum is back at the introduction position, no repeated celebration or teleport. Run again remains available.' });
          await page.locator('.journey-primary.journey-demo-control').click();
          await page.waitForTimeout(700);
          await page.locator('.journey-demo-actions > button:last-child').click();
          const status = await page.locator('.journey-friend-sheet > p[role="status"]').textContent();
          await page.waitForTimeout(700);
          await expect(page.locator('.journey-friend-sheet > p[role="status"]')).toHaveText(status!);
          await page.locator('.journey-demo-actions > button:last-child').click();
        }
        await page.locator('.journey-close').click();
      }
      if (stop === 4) {
        if (locale === 'th') await expect(page.locator('.journey-caption')).toContainText('หมอก');
        const lantern = page.locator('.journey-character');
        if (await lantern.count()) {
          await lantern.focus(); await page.keyboard.down('Space'); await page.waitForTimeout(1500);
          await capture(page, info, { id: `${locale}-09-fog-cleared`, title: 'Lantern clears local fog', fullPage: false,
            check: 'Compare with stop 5: the mist expands outward and Mok becomes clearer. Release restores mist. Keyboard hold, no account data.' });
          await page.keyboard.up('Space');
        }
      }
      if (stop === 3) {
        await page.locator('.journey-caption button:not(.journey-primary)').click();
        await page.locator('.journey-demo-control').nth(1).click();
        await page.locator('.journey-demo-control').nth(1).click();
        await page.locator('.journey-primary.journey-demo-control').click();
        await page.waitForTimeout(1200);
        await capture(page, info, { id: `${locale}-13-check-first`, title: 'Tao checks carriage zero', fullPage: false,
          check: 'Train stops with carriage zero behind Tao. Compact controls leave the scene visible; code starts collapsed.' });
        const runBox = await page.locator('.journey-primary.journey-demo-control').boundingBox();
        expect(runBox!.y + runBox!.height).toBeLessThan(info.project.use.viewport!.height);
        const sheet = await page.locator('.journey-sheet').boundingBox();
        if (info.project.name !== 'desktop') expect(sheet!.height).toBeLessThan(info.project.use.viewport!.height * .45);
        await page.waitForTimeout(2800);
        await capture(page, info, { id: `${locale}-14-check-next`, title: 'Tao checks the next carriage', fullPage: false,
          check: 'Train advances left. The next carriage stops at the same inspection point. Compare its position and completed counter with the first check.' });
        await page.waitForTimeout(9800);
        await capture(page, info, { id: `${locale}-15-departing`, title: 'Last carriage passes and the train departs', fullPage: false,
          check: 'After the final inspection the connected train moves forward out of the station, not rocking in place.' });
        await page.waitForTimeout(1000);
        await capture(page, info, { id: `${locale}-12-five-carts`, title: 'Five carriages checked and released', fullPage: false,
          check: 'Completed counter is five. Train has left the station; Run again restarts the full inspection. Captain remains at his checkpoint.' });
        await page.locator('.journey-code-details summary').click();
        await expect(page.locator('.journey-code')).toContainText('checkAndPass(car)');
        await capture(page, info, { id: `${locale}-16-code-expanded`, title: 'Optional code explanation', fullPage: false,
          check: 'Code opens inside the compact card. It can scroll without covering the whole scene; close and Run remain keyboard accessible.' });
        await page.locator('.journey-close').click();
      }
    }
    if (!trainOnly) {
    await page.locator('.journey-map button').nth(1).click();
    await expect(page.locator('.boat-journey')).toHaveAttribute('data-station', '1');
    await page.waitForTimeout(1700);
    await capture(page, info, { id: `${locale}-10-return-trip`, title: 'Return to Wun after all six stops', fullPage: false,
      check: 'Character texture returns intact after hidden-stop GPU texture eviction; no black or missing model. Compare to stop 2.' });
    }
  }
  expect(errors).toEqual([]);
  const dir = process.env.REVIEW_DIR!; mkdirSync(dir, { recursive: true });
  const index = readFileSync('apps/web/dist/index.html', 'utf8');
  writeFileSync(join(dir, `verification-${info.project.name}.json`), JSON.stringify({ base, trainOnly, head: process.env.GATE_HEAD || 'working tree', indexSha256: createHash('sha256').update(index).digest('hex'), errors, scope: 'Guest only; no DB access; emulator, not physical device. No role or hosted acceptance.' }, null, 2));
  writeFileSync(join(dir, 'accounts.html'), `<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Local review accounts</title><style>body{font:18px/1.6 system-ui;max-width:900px;margin:32px auto;padding:20px}td,th{padding:12px;border:1px solid #bbb}table{border-collapse:collapse;max-width:100%;overflow-wrap:anywhere}@media(max-width:650px){body{margin:0;padding:16px;font-size:16px}table,tbody,tr,td{display:block}tr{margin:16px 0}th{display:none}td{padding:8px;border:0}}</style><h1>Login scene and prop review</h1><p><a href="${base}/login">Live feature preview</a>. Guest pictures verified; all signed-in flows UNVERIFIED on this feature build. Do not treat this as a release gate.</p><p>Public synthetic password for every role: <strong>LocalDemo!2026</strong></p><table><tr><th>Role / choice</th><th>Username or email</th><th>Inspect later</th></tr><tr><td>Student → Sign in now</td><td>demo.student.ready</td><td>Login journey, learner landing</td></tr><tr><td>Parent, teacher or admin → parent</td><td>demo.parent.a@example.test</td><td>Family</td></tr><tr><td>Parent, teacher or admin → teacher</td><td>demo.teacher.a@example.test</td><td>Studio/calendar</td></tr><tr><td>Parent, teacher or admin → admin</td><td>demo.admin.a@example.test</td><td>Operations/calendar</td></tr></table>`);
  await page.setContent(readFileSync(join(dir, 'accounts.html'), 'utf8'));
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), 'account card fits viewport').toBe(true);
  const video = page.video(); await page.close();
  if (video) await video.saveAs(join(dir, info.project.name, 'walkthrough.webm'));
});
