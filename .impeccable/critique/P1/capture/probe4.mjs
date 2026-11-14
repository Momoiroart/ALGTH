// Read-only: the stage foot's children at 1440 TH and 1920 EN (sizes, text), to find the empty band above the Boxes.
import { createRequire } from 'node:module';
const require = createRequire('D:/prototype1/platform/package.json');
const { chromium } = require('@playwright/test');
const BASE = 'http://127.0.0.1:5175';
const LESSON = '/learn/lesson/f1600000-0000-4000-8000-000000000101?course=d1000000-0000-4000-8000-000000000006&unit=e1600000-0000-4000-8000-000000000001';
const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
const page = await ctx.newPage();
await page.goto(`${BASE}/login`); await page.waitForTimeout(1500);
const open = page.locator('[data-journey-sign-in]'); if (await open.isVisible().catch(() => false)) await open.click();
const kind = page.locator('.auth-kind button'); if (await kind.count()) await kind.nth(0).click();
await page.locator('#login-identifier').fill('demo.student.ready');
await page.locator('#login-password').fill('LocalDemo!2026');
await page.locator('form .auth-primary').click();
await page.waitForURL('**/learn**', { timeout: 30000 }); await page.waitForTimeout(1500);
for (const [w, h, lang] of [[1440, 900, 'th'], [1920, 1080, 'en']]) {
  await page.evaluate((l) => localStorage.setItem('algorithmics.language', l), lang);
  await page.setViewportSize({ width: w, height: h });
  await page.goto(`${BASE}${LESSON}`); await page.waitForTimeout(7000);
  if (await page.locator('section.page-tour').isVisible().catch(() => false)) { await page.keyboard.press('Escape'); await page.waitForTimeout(500); }
  const out = await page.evaluate(() => {
    const foot = document.querySelector('.lf-stage .kit-stage-foot');
    const lines = [];
    const walk = (x, depth) => {
      if (depth > 6) return;
      const r = x.getBoundingClientRect(), s = getComputedStyle(x);
      lines.push(`${'  '.repeat(depth)}${x.tagName.toLowerCase()}.${[...x.classList].join('.')} y${Math.round(r.top)}-${Math.round(r.bottom)} h${Math.round(r.height)} disp:${s.display} op:${s.opacity} vis:${s.visibility} minH:${s.minHeight} "${(x.textContent || '').trim().slice(0, 40)}"`);
      for (const c of x.children) walk(c, depth + 1);
    };
    if (foot) { const s = getComputedStyle(foot); lines.unshift(`foot maxH:${s.maxHeight} ovY:${s.overflowY} scrollH:${foot.scrollHeight} clientH:${foot.clientHeight}`); walk(foot, 0); }
    return lines.join('\n');
  });
  console.log(`=== ${w}x${h} ${lang}\n${out}`);
}
await browser.close();
