import { test, expect } from '@playwright/test';
import { appendFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { signIn, settle } from './calendar-review-helpers';

// Relief C10 (10 Nov): the true Old for Claude's N1 C10 desert island-map mock (6bfc193a): today's student maps for the
// three HKICO courses (module islands) and the all-courses chart, EN and TH, 1440 and 390. Pictures only; no data change.
// Run from platform/: $env:REVIEW_TOPIC='sleep1109-c10-oldmap'; $env:REVIEW_DIR='<pack>'; $env:PW_PORT='5180';
//   npx playwright test -c playwright.sleep1109.config.ts tests/review/sleep1109-c10-oldmap.review.ts --project=desktop --workers=1

const COURSES = [['python', 'd1000000-0000-4000-8000-000000000005'], ['blockly', 'd1000000-0000-4000-8000-000000000006'], ['scratch', 'd1000000-0000-4000-8000-000000000007']] as const;
const SIZES = [[1440, 900], [390, 844]] as const;

for (const locale of ['en', 'th'] as const) {
  test(`C10 old maps ${locale}`, async ({ browser }, info) => {
    test.skip(process.env.REVIEW_TOPIC !== 'sleep1109-c10-oldmap');
    test.skip(info.project.name !== 'desktop', 'one project: this spec sets its own sizes');
    test.setTimeout(10 * 60_000);
    const dir = process.env.REVIEW_DIR!;
    mkdirSync(join(dir, 'desktop'), { recursive: true });
    const context = await browser.newContext({ baseURL: info.project.use.baseURL, locale: locale === 'th' ? 'th-TH' : 'en-GB' });
    const page = await context.newPage();
    const errors: string[] = [];
    page.on('pageerror', e => errors.push(String(e.message).slice(0, 200)));
    await page.setViewportSize({ width: 1440, height: 900 });
    await signIn(page, locale, 'demo.qa.all');
    let n = locale === 'en' ? 0 : 20;
    // A course's module map lives at /learn/courses?course=<id> (chart scope.test.ts); /learn?course= is not a map route.
    const pages = [['all courses', '/learn/courses'], ...COURSES.map(([name, id]) => [`hkico-${name} map`, `/learn/courses?course=${id}`])] as const;
    for (const [what, url] of pages) {
      for (const [w, h] of SIZES) {
        await page.setViewportSize({ width: w, height: h });
        await page.goto(url, { timeout: 60_000 });
        await expect(page.locator('#main-content')).toBeVisible();
        await settle(page).catch(() => undefined);
        for (let i = 0; i < 3 && await page.locator('.page-tour').count().catch(() => 0); i++) { await page.keyboard.press('Escape'); await page.waitForTimeout(250); }
        await page.waitForTimeout(3500);
        const islands = await page.locator('.module-island-choice').allTextContents().catch(() => [] as string[]);
        const mode = await page.locator('.module-voyage').first().getAttribute('data-mode').catch(() => null);
        n += 1;
        const nn = String(n).padStart(2, '0');
        const file = `desktop/${locale}-${nn}-${what.replace(/[^a-z0-9]+/gi, '-')}-${w}.png`;
        await page.screenshot({ path: join(dir, file), timeout: 30_000 }).catch(e => errors.push(`screenshot: ${String(e).slice(0, 120)}`));
        // the map itself sits below the heading: a second picture of just the map box
        const map = page.locator('.module-voyage, .island-chart').first();
        if (await map.count().catch(() => 0)) {
          await map.scrollIntoViewIfNeeded({ timeout: 10_000 }).catch(() => undefined);
          await page.waitForTimeout(1500);
          await map.screenshot({ path: join(dir, file.replace(/\.png$/, '-map.png')), timeout: 30_000 }).catch(e => errors.push(`map shot: ${String(e).slice(0, 120)}`));
        }
        appendFileSync(join(dir, 'manifest.jsonl'), `${JSON.stringify({ id: `${locale}-${nn}`, title: `${nn} · Old · ${what} · ${w}x${h} · ${locale === 'en' ? 'English' : 'ไทย'}`, check: `Today's map (Old for C10). Mode ${mode}; islands: ${islands.map(s => s.trim().replace(/\s+/g, ' ')).join(' | ') || 'none listed'}${errors.length ? `; PROBLEM page errors: ${errors.join(' | ')}` : ''}`, project: 'desktop', file })}\n`);
        errors.length = 0;
      }
    }
    await context.close();
  });
}
