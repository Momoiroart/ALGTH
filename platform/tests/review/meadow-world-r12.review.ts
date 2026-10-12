import { test, expect, type Page, type TestInfo } from '@playwright/test';
import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { capture } from './support';
import { revealSignIn } from '../support/sign-in';
import { MEADOW, SCOPE, mockIslandWorld } from './island-world-r7-mocks';

const BASE = process.env.GATE_URL || 'http://127.0.0.1:5231';
if (!['127.0.0.1', 'localhost'].includes(new URL(BASE).hostname)) throw new Error('Loopback only');
const MAIN = '.trace-game:not([aria-labelledby*="-pin-"])';
const sha = (b: Buffer) => createHash('sha256').update(b).digest('hex');
const GARDEN = 'f1300000-0000-4000-8000-000025640003';
test.use({ serviceWorkers: 'block' });
async function shot(page: Page, info: TestInfo, locale: string, id: string, title: string, check: string) {
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
  await capture(page, info, { id: `${id}-${locale}`, title: `${title} / ${locale}`, fullPage: false, check: `${check} ${SCOPE}` });
}
function accounts(dir: string) {
  const rows = [
    ['Student / Sign in now', 'demo.student.ready', 'Compact lobby, authored Meadow, Wun act/react, Garden roots. Mocked student UI only.'],
    ['Parent, teacher or admin / Parent', 'demo.parent.a@example.test', 'Family. Unavailable in this mocked pack.'],
    ['Parent, teacher or admin / Teacher', 'demo.teacher.a@example.test', 'Teaching studio/calendar. Unavailable in this mocked pack.'],
    ['Parent, teacher or admin / Admin', 'demo.admin.a@example.test', 'Operations/calendar. Unavailable in this mocked pack.'],
  ];
  writeFileSync(join(dir, 'accounts.html'), `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Authored Meadow / accounts</title><style>body{font:16px/1.6 system-ui;max-width:800px;margin:auto;padding:20px;overflow-wrap:anywhere}article{padding:12px 0;border-bottom:1px solid #ccc}</style><h1>Authored Meadow and shared scenery</h1><p><a href="index.html">Numbered review</a> / <a href="${BASE}/login">Live candidate ${BASE}</a></p><p>${SCOPE} Actual authentication, all-role data, persistence/RLS, physical and hosted flows UNVERIFIED.</p>${rows.map(([role, user, inspect]) => `<article><h2>${role}</h2><p>${user}<br>Password: LocalDemo!2026</p><p>${inspect}</p></article>`).join('')}`);
}

for (const locale of ['en', 'th'] as const) test(`authored meadow ${locale}`, async ({ page, context }, info) => {
  test.skip(process.env.REVIEW_TOPIC !== 'posn-meadow-r12'); test.setTimeout(120000);
  const dir = process.env.REVIEW_DIR!; mkdirSync(join(dir, info.project.name), { recursive: true }); accounts(dir);
  const mock = await mockIslandWorld(context, locale), errors: string[] = [];
  page.on('pageerror', error => errors.push(String(error)));
  const loaded: string[] = []; page.on('response', response => { if (/\.glb(?:\?|$)/.test(response.url()) && response.ok()) loaded.push(response.url()); });
  const record: Record<string, unknown> = { scope: SCOPE, head: process.env.GATE_HEAD, project: info.project.name, locale, errors, mock, loaded };
  try {
    const response = await page.goto(BASE + '/login'); record.servedIndexSha256 = sha(await response!.body());
    await revealSignIn(page); await page.locator('#login-identifier').fill('demo.student.ready'); await page.locator('#login-password').fill('LocalDemo!2026');
    await page.locator('form .auth-primary').click(); await expect(page).toHaveURL(/\/learn$/);
    await page.waitForTimeout(1800);
    await shot(page, info, locale, '01-lobby', 'Compact lobby with shared authored scenery', 'Inspect the familiar compact welcome and usable lesson links; scenery stays a supporting vignette.');
    await page.goto(`${BASE}/learn/lesson/${MEADOW}`); await expect(page.locator('.trace-player')).toBeVisible({ timeout: 30000 }); await page.keyboard.press('Escape');
    const meadow = page.locator(`${MAIN} .trace-slimes`);
    const wide = await meadow.evaluate(node => node.clientWidth >= 480);
    if (wide) await expect(meadow).toHaveAttribute('data-three', 'true', { timeout: 30000 });
    else await expect(meadow.locator('canvas')).toHaveCount(0);
    record.meadowPresentation = wide ? 'authored 3D' : 'intentional narrow-screen flat fallback';
    if (wide) record.meadowMetrics = await meadow.locator('canvas').evaluate(node => ({ ...node.dataset }));
    await page.locator(MAIN).scrollIntoViewIfNeeded(); await page.waitForTimeout(1200);
    await shot(page, info, locale, '02-meadow-idle', 'Wun and the authored lesson orchard', 'Inspect detailed orchard framing behind Wun, clear slime lanes and readable native value slots. Phone intentionally uses the existing flat accessible scene below 480px.');
    const story = page.locator('.meadow-story'); await story.locator('summary').click(); await story.scrollIntoViewIfNeeded();
    await shot(page, info, locale, '03-meadow-story', 'Wun explains this task', 'Inspect the relevant bilingual Wun mission and variable/value explanation.');
    const firstInput = page.locator('#posn-2560-q1-r1-c0');
    await firstInput.click();
    const inputClearance = await firstInput.evaluate(node => {
      const rect = node.getBoundingClientRect(), scratch = node.closest('.trace-scratch')!.getBoundingClientRect();
      const work = node.closest('.trace-work')!.getBoundingClientRect();
      const headers = [...node.closest('table')!.querySelectorAll('thead th')].map(cell => cell.getBoundingClientRect().bottom);
      return { height: rect.height, top: rect.top, bottom: rect.bottom,
        visibleTop: Math.max(0, scratch.top, work.top, ...headers), visibleBottom: Math.min(innerHeight, scratch.bottom, work.bottom) };
    });
    expect(inputClearance.height).toBeGreaterThanOrEqual(44);
    expect(inputClearance.top).toBeGreaterThanOrEqual(inputClearance.visibleTop - 1);
    expect(inputClearance.bottom).toBeLessThanOrEqual(inputClearance.visibleBottom + 1);
    record.openStoryInputClearance = inputClearance;
    await capture(page, info, { id: `03b-story-input-${locale}`, title: `Typing with the story open / ${locale}`, fullPage: false,
      check: `A complete 44px input remains reachable below the sticky table headings while the story stays open. The center column may scroll; no canvas or navigation covers the input. ${SCOPE}` });
    await story.locator('summary').click();
    // Actual Director states, with explicitly paused browser time for reproducible pictures.
    await page.clock.install({ time: new Date('2026-10-13T00:00:00Z') }); await page.clock.pauseAt(new Date('2026-10-13T00:00:01Z'));
    const x = page.locator('#posn-2560-q1-r1-c0'), y = page.locator('#posn-2560-q1-r1-c1');
    await x.fill('1'); await x.press('Tab'); await page.clock.runFor(1100);
    await y.fill('2'); await y.press('Tab'); await page.clock.runFor(140);
    await expect(meadow).toHaveAttribute('data-beat', 'act'); await expect(meadow.locator('[data-actor]')).toHaveAttribute('data-mood', 'idle');
    await page.locator(MAIN).scrollIntoViewIfNeeded();
    await shot(page, info, locale, '04-meadow-act', 'Neutral value delivery', 'The authored message tag travels during the real act phase; y stays neutral after Tab. Clock paused for phase capture, not evidence of motion smoothness.');
    await page.clock.runFor(380); await expect(meadow).toHaveAttribute('data-beat', 'react'); await expect(meadow.locator('[data-actor]')).toHaveAttribute('data-mood', 'fits');
    await shot(page, info, locale, '05-meadow-react', 'Response follows delivery', 'The correct y=2 response follows the action. Wun, slimes, environment and native controls stay distinct. Clock paused for this real state.');
    await page.clock.runFor(1000); await page.clock.resume();
    await page.goto(`${BASE}/learn/lesson/${GARDEN}`); await expect(page.locator('.trace-player')).toBeVisible({ timeout: 30000 }); await page.keyboard.press('Escape');
    await expect(page.locator(`${MAIN} canvas.garden-3d`)).toHaveAttribute('data-tier', /low|medium|high/, { timeout: 30000 });
    await page.locator(MAIN).scrollIntoViewIfNeeded(); await page.waitForTimeout(1200);
    await shot(page, info, locale, '06-garden-seams', 'Garden trunk and material repair', 'Inspect authored edge trees and calm matte bark with closed roots. This is a surface follow-up; the prior 89-row Garden logic qualification remains separately recorded.');
    expect(errors).toEqual([]); expect(mock.unexpected).toEqual([]);
    await page.setContent(readFileSync(join(dir, 'accounts.html'), 'utf8'));
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
    record.passed = true;
  } finally {
    record.builtIndexSha256 = sha(readFileSync('apps/web/dist/index.html')); record.passed ??= false;
    writeFileSync(join(dir, info.project.name, `verification-${locale}.json`), JSON.stringify(record, null, 2));
  }
});
