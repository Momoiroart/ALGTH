import { test, expect } from '@playwright/test';
import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { capture } from './support';
import { revealSignIn } from '../support/sign-in';
import { mockIslandWorld, SCOPE } from './island-world-r7-mocks';

const BASE = process.env.GATE_URL || 'http://127.0.0.1:5231';
if (!['127.0.0.1', 'localhost'].includes(new URL(BASE).hostname)) throw new Error('Loopback only');
const LESSON = 'f1300000-0000-4000-8000-000025671008';
const SLUG = 'posn-2567m-q8';
const MAIN = '.trace-game:not([aria-labelledby*="-pin-"])';
const sha = (data: Buffer) => createHash('sha256').update(data).digest('hex');

for (const locale of ['en', 'th'] as const) test(`authored garden late worksheet rows ${locale}`, async ({ page, context }, info) => {
  test.skip(process.env.REVIEW_TOPIC !== 'posn-garden-r12');
  test.setTimeout(100000);
  const dir = process.env.REVIEW_DIR!; mkdirSync(join(dir, info.project.name), { recursive: true });
  const mock = await mockIslandWorld(context, locale), errors: string[] = [];
  page.on('pageerror', error => errors.push(String(error)));
  // An intentionally incorrect, fully written synthetic worksheet, within the real 90-row table cap.
  // This exercises render placement without revealing or substituting the lesson answer.
  const draft = JSON.stringify({ v: 1, answer: '', rows: Array.from({ length: 89 }, () => ['1', '1', '1', '1']), last: null, trap: '', watched: true });
  await context.route('**/rest/v1/lesson_progress?*', async route => {
    if (new URL(route.request().url()).searchParams.get('lesson_id') !== `eq.${LESSON}`) return route.fallback();
    return route.fulfill({ json: { draft_code: draft, hints_used: 0, answer_revealed: false, attempts: 0, status: 'started', content_version: 'posn-2026-09-v1', updated_at: '2026-10-13T00:00:00Z' } });
  });
  const record: Record<string, unknown> = { scope: SCOPE, locale, project: info.project.name, head: process.env.GATE_HEAD, errors, mock, rows: [] };
  try {
    const response = await page.goto(BASE + '/login');
    record.servedIndexSha256 = sha(await response!.body()); record.builtIndexSha256 = sha(readFileSync('apps/web/dist/index.html'));
    expect(record.servedIndexSha256).toBe(record.builtIndexSha256);
    await revealSignIn(page); await page.locator('#login-identifier').fill('demo.student.ready'); await page.locator('#login-password').fill('LocalDemo!2026');
    await page.locator('form .auth-primary').click(); await expect(page).toHaveURL(/\/learn$/);
    await page.goto(`${BASE}/learn/lesson/${LESSON}`); await expect(page.locator('.trace-player')).toBeVisible({ timeout: 30000 });
    await page.locator(MAIN).scrollIntoViewIfNeeded();
    const canvas = page.locator(`${MAIN} canvas.garden-3d`);
    await expect(canvas).toHaveAttribute('data-tier', /low|medium|high/, { timeout: 30000 });
    await page.keyboard.press('Escape');
    await expect(page.locator(`#${SLUG}-r89-c0`)).toHaveValue('1');
    for (const [index, row] of [16, 17, 32, 33, 89, 1].entries()) {
      await page.locator(`#${SLUG}-r${row}-c0`).focus(); await page.waitForTimeout(1400);
      await page.locator(MAIN).scrollIntoViewIfNeeded(); await page.waitForTimeout(200);
      const state = await canvas.evaluate(el => ({ ...(el as HTMLElement).dataset }));
      const stops = await page.locator(`${MAIN} .garden-plot`).evaluateAll(els => els.map(el => Number((el as HTMLElement).dataset.stop)));
      const start = Math.floor((row - 1) / 16) * 16 + 1;
      expect(state.gardenWindow).toBe(String(start - 1));
      expect(stops.length).toBeGreaterThan(0);
      expect(stops.every(value => value >= start && value < start + 16)).toBe(true);
      const currentPlot = page.locator(`${MAIN} .garden-plot[data-stop="${row}"]`);
      await expect(currentPlot).toHaveAttribute('aria-current', 'step');
      await expect(currentPlot).toHaveAttribute('tabindex', '0');
      const hudClear = await page.locator(`${MAIN} .trace-garden`).evaluate(scene => {
        const bottom = Math.max(...Array.from(scene.querySelectorAll(':scope > .garden-packets, :scope > .garden-sum'))
          .map(element => element.getBoundingClientRect().bottom));
        return Array.from(scene.querySelectorAll('.garden-overlay .garden-plot, .garden-overlay .garden-tag, .garden-overlay .garden-stake'))
          .every(element => element.getBoundingClientRect().top >= bottom - 1);
      });
      expect(hudClear, 'Distant plot text must not alter the visible code or variable HUD').toBe(true);
      expect(Number(state.tris)).toBeLessThanOrEqual(state.tier === 'low' ? 60000 : 120000);
      expect(Number(state.calls)).toBeLessThanOrEqual(state.tier === 'low' ? 60 : 90);
      (record.rows as unknown[]).push({ row, start, stops, ...state });
      await capture(page, info, { id: `1${index}-window-${locale}`, title: `Garden worksheet row ${row} (${locale})`, check: `Inspect the authored ground, character, plot labels and current row. This is a browser-mocked incorrect saved worksheet, not a correct answer or progress award. All 89 learner rows remain stored; only the active section is drawn. ${SCOPE}`, fullPage: false });
    }
    await expect(page.locator(`#${SLUG}-r89-c0`)).toHaveValue('1');
    expect(mock.unexpected).toEqual([]); expect(errors).toEqual([]); record.passed = true;
  } finally { writeFileSync(join(dir, info.project.name, `window-${locale}.json`), JSON.stringify(record, null, 2)); }
});
