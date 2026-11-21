// C2 review 09:41 items 3-4: the lesson dock (task zone foot) at tablet and phone sizes. Read-only (step 4 opened from
// its dot; never presses Run, Check, Save or Next). Usage: node dock.mjs <tag> [sizes]  (BASE env, default 5193)
import { createRequire } from 'node:module';
import fs from 'node:fs';
const { chromium } = createRequire('C:/prototype1/.worktrees/claude-base/platform/package.json')('@playwright/test');
const [tag = 'd0', sizesArg] = process.argv.slice(2);
const OUT = new URL('./shots/dock/', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1');
fs.mkdirSync(OUT, { recursive: true });
const BASE = process.env.BASE || 'http://127.0.0.1:5193';
const LESSON = '/learn/lesson/f1700000-0000-4000-8000-000000000101?course=d1000000-0000-4000-8000-000000000007&unit=e1700000-0000-4000-8000-000000000001';
const SIZES = (sizesArg || '1024x768,768x1024,390x844,375x812').split(',').map(s => s.split('x').map(Number));
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
await page.goto(`${BASE}/login`); await page.waitForTimeout(1500);
const open = page.locator('[data-journey-sign-in]'); if (await open.isVisible().catch(() => false)) await open.click();
const kind = page.locator('.auth-kind button'); if (await kind.count()) await kind.nth(0).click();
await page.locator('#login-identifier').fill('demo.student.ready'); await page.locator('#login-password').fill('LocalDemo!2026');
await page.locator('form .auth-primary').click(); await page.waitForURL('**/learn**', { timeout: 30000 });
const out = {};
for (const [w, h] of SIZES) for (const lang of ['en', 'th']) {
  await page.evaluate(l => localStorage.setItem('algorithmics.language', l), lang);
  await page.setViewportSize({ width: w, height: h });
  await page.goto(`${BASE}${LESSON}`); await page.waitForTimeout(6000);
  if (await page.locator('section.page-tour').isVisible().catch(() => false)) { await page.keyboard.press('Escape'); await page.waitForTimeout(500); }
  await page.locator('.kit-step-node').nth(3).evaluate(b => b.click()); await page.waitForTimeout(2500);
  const name = `${w}x${h}-${lang}-${tag}`;
  out[name] = await page.evaluate(() => {
    const foot = document.querySelector('.kit-workspace-zone[data-zone=task] .kit-zone-foot');
    const R = el => { const r = el.getBoundingClientRect(); return { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height), b: Math.round(r.bottom) }; };
    const buttons = [...foot.querySelectorAll('button, a')].filter(b => b.getBoundingClientRect().width > 0).map(b => ({ t: b.textContent.trim().slice(0, 20), ...R(b) }));
    const rows = new Set(buttons.map(b => b.y)).size;
    const task = foot.querySelector('.lf-dock-task');
    const clipped = task ? task.scrollHeight > task.clientHeight + 1 : null;
    const belowScreen = buttons.filter(b => b.b > innerHeight + 1).map(b => b.t);
    const cutText = [...foot.querySelectorAll('*')].filter(el => el.children.length === 0 && el.textContent.trim() && (el.scrollWidth > el.clientWidth + 1 || el.scrollHeight > el.clientHeight + 1) && getComputedStyle(el).overflow !== 'visible').map(el => el.textContent.trim().slice(0, 30));
    const pill = document.querySelector('[data-zone=trace] .kit-zone-more:not([hidden])');
    return { pill: pill ? R(pill) : null, pillOverDock: pill ? Math.max(0, Math.round(pill.getBoundingClientRect().bottom - foot.getBoundingClientRect().top)) : null, foot: R(foot), buttonRows: rows, buttons, taskClipped: clipped, taskText: task?.textContent.trim(), belowScreen, cutText, small: buttons.filter(b => b.h < 48 || b.w < 48).map(b => b.t) };
  });
  await page.screenshot({ path: `${OUT}${name}.png` });
  console.log(name, JSON.stringify({ pill: out[name].pill, pillOverDock: out[name].pillOverDock, foot: out[name].foot, rows: out[name].buttonRows, clipped: out[name].taskClipped, below: out[name].belowScreen, cut: out[name].cutText, small: out[name].small }));
}
fs.writeFileSync(`${OUT}measure-${tag}.json`, JSON.stringify(out, null, 1));
await browser.close();
