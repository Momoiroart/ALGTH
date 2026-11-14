// Read-only probe (Relief 14 Nov P1 #7): the lesson top bar's parts and the stepper at a size, on a step opened from
// its dot (STEP, 0 = the step the student is on). Presses only sign-in, Esc (tour) and a step dot. OUT saves the bar.
import { createRequire } from 'node:module';
const require = createRequire('D:/prototype1/platform/package.json');
const { chromium } = require('@playwright/test');
const BASE = process.env.BASE || 'http://127.0.0.1:5175';
const OUT = process.env.OUT;
const LESSON = '/learn/lesson/f1600000-0000-4000-8000-000000000101?course=d1000000-0000-4000-8000-000000000006&unit=e1600000-0000-4000-8000-000000000001';
const [W, H] = (process.env.SIZE || '1366x768').split('x').map(Number);
const browser = await chromium.launch();
const page = await (await browser.newContext({ viewport: { width: W, height: H } })).newPage();
await page.goto(`${BASE}/login`); await page.waitForTimeout(1500);
const open = page.locator('[data-journey-sign-in]'); if (await open.isVisible().catch(() => false)) await open.click();
const kind = page.locator('.auth-kind button'); if (await kind.count()) await kind.nth(0).click();
await page.locator('#login-identifier').fill('demo.student.ready');
await page.locator('#login-password').fill('LocalDemo!2026');
await page.locator('form .auth-primary').click();
await page.waitForURL('**/learn**', { timeout: 30000 }); await page.waitForTimeout(1500);
const step = Number(process.env.STEP ?? 1);
for (const lang of (process.env.LANGS || 'en,th').split(',')) {
  await page.evaluate(l => localStorage.setItem('algorithmics.language', l), lang);
  await page.goto(`${BASE}${LESSON}`); await page.waitForTimeout(7000);
  if (await page.locator('section.page-tour').isVisible().catch(() => false)) { await page.keyboard.press('Escape'); await page.waitForTimeout(600); }
  if (step > 0) { await page.locator('.kit-step-node').nth(step - 1).click(); await page.waitForTimeout(2500); }
  const info = await page.evaluate(() => {
    const r = e => { const b = e.getBoundingClientRect(); return `${Math.round(b.width)}x${Math.round(b.height)}@${Math.round(b.left)}`; };
    const top = document.querySelector('header.app-topbar'); if (!top) return null;
    const head = top.querySelector('.lesson-header') || top;
    const parts = [...head.children].map(c => `${c.tagName.toLowerCase()}.${String(c.className).split(' ').slice(0, 2).join('.')} ${r(c)} "${(c.innerText || '').replace(/\s+/g, ' ').trim().slice(0, 40)}"`);
    const deep = [...head.querySelectorAll('.kit-topbar-steps, .kit-stepper, .kit-stepper-list, h1, h2, .kit-topbar-title, .kit-save, [class*=save]')].map(c => `${c.tagName.toLowerCase()}.${String(c.className).split(' ').slice(0, 2).join('.')} ${r(c)}`);
    const now = document.querySelector('.kit-step[data-state=now] .kit-step-label');
    return { bar: r(top), parts, deep, nowLabel: now ? `${now.textContent} ${r(now)} clip:${getComputedStyle(now).clipPath}` : null, dots: [...document.querySelectorAll('.kit-step-node')].map(r), labels: [...document.querySelectorAll('.kit-step-label')].map(e => `${e.textContent} ${r(e)}`).join(' | ') };
  });
  console.log(lang, JSON.stringify(info, null, 1));
  if (OUT) await page.screenshot({ path: `${OUT}/barsteps-${W}-${lang}-s${step}.png`, clip: { x: 0, y: 0, width: W, height: W < 1024 ? 180 : 120 } });
}
await browser.close();
