// One-off diagnosis: which elements cross the viewport edge on the Coding Knight lesson at 375x812. Read-only.
import { createRequire } from 'node:module';
const { chromium } = createRequire('C:/prototype1/.worktrees/claude-ck-template/platform/package.json')('@playwright/test');
const BASE = process.argv[2] ?? 'http://127.0.0.1:5194';
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 375, height: 812 } });
await page.goto(`${BASE}/login`); await page.waitForTimeout(1500);
const open = page.locator('[data-journey-sign-in]'); if (await open.isVisible().catch(() => false)) await open.click();
const kind = page.locator('.auth-kind button'); if (await kind.count()) await kind.nth(0).click();
await page.locator('#login-identifier').fill('demo.student.ready'); await page.locator('#login-password').fill('LocalDemo!2026');
await page.locator('form .auth-primary').click(); await page.waitForURL('**/learn**', { timeout: 30000 });
await page.goto(`${BASE}/learn/lesson/f1900000-0000-4000-8000-000000000101`); await page.waitForTimeout(5000);
if (await page.locator('section.page-tour').isVisible().catch(() => false)) { await page.keyboard.press('Escape'); await page.waitForTimeout(500); }
console.log(JSON.stringify(await page.evaluate(() => [...document.querySelectorAll('button, a, p, h1, h2, h3, li')]
  .filter(el => { const r = el.getBoundingClientRect(); return r.width > 0 && (r.right > innerWidth + 1 || r.left < -1); })
  .map(el => ({ tag: el.tagName, cls: el.className.toString().slice(0, 40), text: el.textContent.trim().slice(0, 20), left: Math.round(el.getBoundingClientRect().left), right: Math.round(el.getBoundingClientRect().right), inScroller: !!el.closest('.kit-trail') })))));
await browser.close();
