// Read-only: the replay row at 1440 TH while the run plays (Thai pause label), and its computed layout.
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
await page.evaluate(() => localStorage.setItem('algorithmics.language', 'th'));
await page.goto(`${BASE}${LESSON}`); await page.waitForTimeout(7000);
if (await page.locator('section.page-tour').isVisible().catch(() => false)) { await page.keyboard.press('Escape'); await page.waitForTimeout(500); }
const read = () => page.evaluate(() => {
  const r = document.querySelector('.lf-stage .pc-replay');
  if (!r) return 'no .pc-replay';
  const s = getComputedStyle(r);
  const kids = [...r.children].map((c) => { const b = c.getBoundingClientRect(), cs = getComputedStyle(c); return `${c.tagName}.${[...c.classList].join('.')} "${c.textContent.trim()}" x${Math.round(b.left)} y${Math.round(b.top)} w${Math.round(b.width)} h${Math.round(b.height)} flex:${cs.flex}`; });
  const foot = document.querySelector('.lf-stage .kit-stage-foot');
  return `replay disp:${s.display} wrap:${s.flexWrap} w${Math.round(r.getBoundingClientRect().width)}\n${kids.join('\n')}\nfoot scrollH ${foot?.scrollHeight} clientH ${foot?.clientHeight}`;
});
console.log('--- finished\n' + await read());
const play = page.locator('.lf-stage .pc-replay .trace-btn').nth(1);
await play.click(); await page.waitForTimeout(400);
console.log('--- playing\n' + await read());
await page.screenshot({ path: 'C:/Users/wee__/AppData/Local/Temp/claude/rescore/P1-self/shots/1440x900-th-playing.png' });
await browser.close();
