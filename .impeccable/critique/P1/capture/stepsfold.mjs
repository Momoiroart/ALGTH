// Read-only probe (Relief 14 Nov P1 #1): opens "Show the steps" in the task brief and pictures it, EN and TH, so the
// button names there can be checked against the dock. Presses nothing but the login and the fold.
import { createRequire } from 'node:module';
const require = createRequire('D:/prototype1/platform/package.json');
const { chromium } = require('@playwright/test');
const BASE = process.env.BASE || 'http://127.0.0.1:5175';
const OUT = process.env.OUT || 'D:/prototype1/.worktrees/claude-sleep1109-hkico/.impeccable/critique/P1/capture/shots/fix1';
const LESSON = '/learn/lesson/f1600000-0000-4000-8000-000000000101?course=d1000000-0000-4000-8000-000000000006&unit=e1600000-0000-4000-8000-000000000001';
const browser = await chromium.launch();
const page = await (await browser.newContext({ viewport: { width: 1440, height: 900 } })).newPage();
await page.goto(`${BASE}/login`); await page.waitForTimeout(1500);
const open = page.locator('[data-journey-sign-in]'); if (await open.isVisible().catch(() => false)) await open.click();
const kind = page.locator('.auth-kind button'); if (await kind.count()) await kind.nth(0).click();
await page.locator('#login-identifier').fill('demo.student.ready');
await page.locator('#login-password').fill('LocalDemo!2026');
await page.locator('form .auth-primary').click();
await page.waitForURL('**/learn**', { timeout: 30000 }); await page.waitForTimeout(1500);
for (const lang of ['en', 'th']) {
  await page.evaluate(l => localStorage.setItem('algorithmics.language', l), lang);
  await page.goto(`${BASE}${LESSON}`); await page.waitForTimeout(7000);
  if (await page.locator('section.page-tour').isVisible().catch(() => false)) { await page.keyboard.press('Escape'); await page.waitForTimeout(600); }
  const fold = page.locator('.lf-brief-steps');
  if (!(await fold.count())) { console.log(lang, 'no steps fold on this step'); continue; }
  await fold.locator('summary').click(); await page.waitForTimeout(500);
  await fold.scrollIntoViewIfNeeded();
  const steps = await fold.locator('li').allInnerTexts();
  const keys = await fold.locator('.py-key').allInnerTexts(); const doneLine = await fold.locator('.lf-brief-done').allInnerTexts(); const howCheck = await page.locator('.lf-brief, [class*=brief]').first().innerText().catch(() => '');
  const dock = await page.locator('button:visible').allInnerTexts();
  console.log(lang, JSON.stringify({ steps, keys, doneLine, howCheck: howCheck.slice(0, 600), dock: dock.map(s => s.replace(/\s+/g, ' ').trim()).filter(Boolean).slice(-6) }));
  if (doneLine.length) await fold.locator('.lf-brief-done').scrollIntoViewIfNeeded();
  // Scroll the card's own scroller (not the page) so the line under the steps is in view.
  await page.evaluate(() => { const d = document.querySelector('.lf-brief-done') ?? document.querySelector('.lf-brief-steps li:last-child'); let el = d?.parentElement; while (el && !(el.scrollHeight > el.clientHeight + 2 && /auto|scroll/.test(getComputedStyle(el).overflowY))) el = el.parentElement; if (el && d) el.scrollTop += d.getBoundingClientRect().bottom - el.getBoundingClientRect().bottom + 80; });
  await page.waitForTimeout(400); await page.screenshot({ path: `${OUT}/steps-1440-${lang}.png` });
}
await browser.close();



