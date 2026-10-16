import { test, expect, type Page, type TestInfo } from '@playwright/test';
import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { capture } from './support';
import { revealSignIn } from '../support/sign-in';
import { TRAIN, SCOPE, mockIslandWorld } from './island-world-r7-mocks';

const BASE = process.env.GATE_URL || 'http://127.0.0.1:5231';
if (!['127.0.0.1', 'localhost'].includes(new URL(BASE).hostname)) throw new Error('Loopback only');
const MAIN = '.trace-game:not([aria-labelledby*="-pin-"])';
const sha = (b: Buffer) => createHash('sha256').update(b).digest('hex');
test.use({ serviceWorkers: 'block' });
async function trainClearance(page: Page) {
  const geometry = await page.locator('canvas.train-3d').evaluate(canvas => {
    const rect = (node: Element) => { const r = node.getBoundingClientRect(); return { top: r.top, bottom: r.bottom, left: r.left, right: r.right, width: r.width, height: r.height }; };
    const scene = canvas.closest('.trace-train')!;
    return { canvas: rect(canvas), tags: [...scene.querySelectorAll('.trace-garden-tag')].map(rect),
      bubbles: [...scene.querySelectorAll('.trace-game-bubble')].filter(node => node.getBoundingClientRect().height > 0).map(rect),
      labels: [...scene.querySelectorAll('.train-label')].map(rect), pinned: !!scene.closest('.trace-game-pin') };
  });
  // 228px strip minus 2px frame border, 8px padding, 44px tags and 8px gap = 166px canvas.
  expect(geometry.canvas.height).toBeGreaterThanOrEqual(geometry.pinned ? 166 : 149);
  for (const tag of geometry.tags) {
    expect(tag.height).toBeGreaterThanOrEqual(44); expect(tag.width).toBeGreaterThanOrEqual(44);
    expect(tag.bottom).toBeLessThanOrEqual(geometry.canvas.top - 7);
  }
  for (const bubble of geometry.bubbles) expect(bubble.bottom).toBeLessThanOrEqual(geometry.canvas.top - 7);
  // Car labels may move out of view during departure, but cannot rise into the control row.
  for (const label of geometry.labels) expect(label.top).toBeGreaterThanOrEqual(geometry.canvas.top);
  return geometry;
}
async function shot(page: Page, info: TestInfo, locale: string, id: string, title: string, check: string, keepPosition = false) {
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
  if (!keepPosition) await page.locator(MAIN).scrollIntoViewIfNeeded();
  await capture(page, info, { id: `${id}-${locale}`, title: `${title} / ${locale}`, fullPage: false, check: `${check} ${SCOPE}` });
}
function accounts(dir: string) {
  const roles = [['Student / Sign in now', 'demo.student.ready', 'Authored Train, inspector, four cars, recovery and departure. Mocked student UI.'],
    ['Parent, teacher or admin / Parent', 'demo.parent.a@example.test', 'Family: UNVERIFIED.'],
    ['Parent, teacher or admin / Teacher', 'demo.teacher.a@example.test', 'Studio/calendar: UNVERIFIED.'],
    ['Parent, teacher or admin / Admin', 'demo.admin.a@example.test', 'Operations: UNVERIFIED.']];
  writeFileSync(join(dir, 'accounts.html'), `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Authored Train / accounts</title><style>body{font:16px/1.6 system-ui;max-width:800px;margin:auto;padding:20px;overflow-wrap:anywhere}article{padding:12px 0;border-bottom:1px solid #ccc}</style><h1>Authored Lantern Station</h1><p><a href="index.html">Numbered review</a> / <a href="${BASE}/login">Live ${BASE}</a></p><p>${SCOPE} Actual authentication, adult flows, persistence/RLS, physical and hosted use UNVERIFIED.</p>${roles.map(([role, user, inspect]) => `<article><h2>${role}</h2><p>${user}<br>Password: LocalDemo!2026</p><p>${inspect}</p></article>`).join('')}`);
}
for (const locale of ['en', 'th'] as const) test(`authored train ${locale}`, async ({ page, context }, info) => {
  test.skip(process.env.REVIEW_TOPIC !== 'posn-train-r12'); test.setTimeout(120000);
  const dir = process.env.REVIEW_DIR!; mkdirSync(join(dir, info.project.name), { recursive: true }); accounts(dir);
  const mock = await mockIslandWorld(context, locale), errors: string[] = [], responses: { url: string; sha256: string }[] = [];
  const pending: Promise<void>[] = [];
  page.on('pageerror', error => errors.push(String(error)));
  // Only the asset under review: unrelated guest GLBs may be cancelled on sign-in.
  page.on('response', response => { if (/train-environment-r12-[^/]+\.glb(?:\?|$)/.test(response.url()) && response.ok()) pending.push(response.body().then(bytes => { responses.push({ url: response.url(), sha256: sha(bytes) }); })); });
  const record: Record<string, unknown> = { scope: SCOPE, head: process.env.GATE_HEAD, project: info.project.name, locale, errors, mock, responses };
  try {
    const response = await page.goto(BASE + '/login'); record.servedIndexSha256 = sha(await response!.body());
    await revealSignIn(page); await page.locator('#login-identifier').fill('demo.student.ready'); await page.locator('#login-password').fill('LocalDemo!2026');
    await page.locator('form .auth-primary').click(); await expect(page).toHaveURL(/\/learn$/);
    await page.goto(`${BASE}/learn/lesson/${TRAIN}`); await expect(page.locator('.trace-player')).toBeVisible({ timeout: 30000 }); await page.keyboard.press('Escape');
    // Typing below the scene transfers ownership to the responsive pinned copy.
    // Follow the single active renderer without scrolling and remounting it mid-departure.
    const canvas = page.locator('canvas.train-3d');
    await page.locator(MAIN).scrollIntoViewIfNeeded();
    await expect(canvas).toHaveAttribute('data-tier', /low|medium|high/, { timeout: 30000 });
    await page.waitForTimeout(1400);
    record.initialMetrics = await canvas.evaluate(node => ({ ...node.dataset }));
    record.stationClearance = await trainClearance(page);
    await shot(page, info, locale, '01-station', 'Tao and the authored station', 'Inspect supported tracks, clear inspector opening and repaired roof. Train remains separate from the static shore and platform.');
    await page.clock.install({ time: new Date('2026-10-13T00:00:00Z') }); await page.clock.pauseAt(new Date('2026-10-13T00:00:01Z'));
    const cell = (col: number) => page.locator(`#posn-2564-q2-r1-c${col}`);
    await cell(0).fill('1'); await cell(0).press('Tab'); await page.clock.runFor(140);
    await expect(canvas).toHaveAttribute('data-detector', 'scan');
    await shot(page, info, locale, '02-scan', 'A neutral inspection', 'Tao loads the learner’s y=1 while the detector scans amber. Real Director state with clock paused for reproducibility; not motion timing evidence.');
    record.scanClearance = await trainClearance(page);
    await page.clock.runFor(1100);
    // The y column is checkable from the prior row; i references x outside this
    // worksheet and can truthfully be saved without a correctness verdict.
    await cell(0).fill('99'); await cell(0).press('Tab'); await page.clock.runFor(140);
    await expect(canvas).toHaveAttribute('data-detector', 'scan'); await page.clock.runFor(500);
    await expect(canvas).toHaveAttribute('data-looks', /0/);
    await shot(page, info, locale, '03-recover', 'A calm correction', 'A deliberately incorrect y=99 produces a coral response and Tao checks the timetable. Cargo remains the learner’s own text. Clock paused.');
    await page.clock.runFor(1100);
    await cell(0).fill('1'); await cell(0).press('Tab'); await page.clock.runFor(1100);
    await expect(canvas).toHaveAttribute('data-looks', '');
    await shot(page, info, locale, '04-repaired', 'Correct the same carriage', 'Changing y to1 clears its correction state and updates the learner’s cargo. Clock paused.');
    await page.clock.resume();
    await cell(1).fill('2'); await cell(1).press('Tab'); await page.waitForTimeout(1600);
    await cell(2).fill('5'); await cell(2).press('Tab'); await page.waitForTimeout(1600);
    await cell(3).fill('7'); await cell(3).press('Tab');
    // React briefly holds the entering canvas before the old effect releases it.
    await expect(canvas).toHaveCount(1);
    await expect(canvas).toHaveAttribute('data-pull', '1', { timeout: 10000 });
    record.departureObserved = true;
    record.departureClearance = await trainClearance(page);
    record.departurePresentation = await canvas.evaluate(node => ({ pinned: !!node.closest('.trace-game')?.getAttribute('aria-labelledby')?.includes('-pin-'), rendererCount: document.querySelectorAll('canvas.train-3d').length }));
    await shot(page, info, locale, '05-departure', 'The checked train departs', 'Normal browser time: after the four values are complete, the train moves forward through the fixed station. Exact screenshot position varies; inspect the accompanying video.', true);
    await expect(canvas).toHaveAttribute('data-pull', '0'); await page.waitForTimeout(500);
    await expect(canvas).toHaveAttribute('data-crates', ',,,');
    record.arrivalClearance = await trainClearance(page);
    const focused = page.locator('.trace-table input:focus');
    await expect(focused).toHaveCount(1);
    record.typingClearance = await focused.evaluate(input => {
      const box = input.getBoundingClientRect(), work = input.closest('.trace-work')!, viewport = work.getBoundingClientRect();
      const pin = work.hasAttribute('data-pinned') ? work.querySelector('.trace-game-pin>.trace-game')?.getBoundingClientRect() : null;
      const headings = [...work.querySelectorAll('.trace-table thead')].map(node => node.getBoundingClientRect().bottom);
      return { top: box.top, bottom: box.bottom, height: box.height, safeTop: Math.max(0, viewport.top, pin?.bottom ?? 0, ...headings), safeBottom: Math.min(innerHeight, viewport.bottom) };
    });
    const typing = record.typingClearance as { top: number; bottom: number; height: number; safeTop: number; safeBottom: number };
    expect(typing.height).toBeGreaterThanOrEqual(44);
    expect(typing.top).toBeGreaterThanOrEqual(typing.safeTop - 1);
    expect(typing.bottom).toBeLessThanOrEqual(typing.safeBottom + 1);
    await shot(page, info, locale, '06-arrival', 'A fresh train is ready', 'The departed cargo and result lamps clear; the next train enters with four empty cars. Normal browser time.', true);
    record.finalMetrics = await canvas.evaluate(node => ({ ...node.dataset }));
    await Promise.all(pending);
    const asset = 'courses/posn/src/components/scenes/island-assets/train-environment-r12.glb';
    record.environmentSha256 = sha(readFileSync(asset));
    expect(responses.some(row => row.sha256 === record.environmentSha256)).toBe(true);
    expect(errors).toEqual([]); expect(mock.unexpected).toEqual([]);
    await page.setContent(readFileSync(join(dir, 'accounts.html'), 'utf8'));
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
    await page.screenshot({ path: join(dir, `accounts-${info.project.name}-${locale}.png`), fullPage: true });
    record.passed = true;
  } finally {
    record.builtIndexSha256 = sha(readFileSync('apps/web/dist/index.html')); record.passed ??= false;
    writeFileSync(join(dir, info.project.name, `verification-${locale}.json`), JSON.stringify(record, null, 2));
    const video = page.video(); await page.close(); if (video) await video.saveAs(join(dir, info.project.name, `walkthrough-${locale}.webm`));
  }
});
