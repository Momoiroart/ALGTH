// Read-only probe: the code-task box (lf-answer lf-code) while the editor chunk is held (Skeleton fallback) and after it lands,
// at the widths in env WS (default 375,768,1440). Never presses anything in the lesson.
import { createRequire } from 'node:module';
const require = createRequire('D:/prototype1/.worktrees/claude-sleep1109-hkico/platform/package.json');
const { chromium } = require('@playwright/test');
const BASE = 'http://127.0.0.1:5175';
const LESSON = '/learn/lesson/f1600000-0000-4000-8000-000000000101?course=d1000000-0000-4000-8000-000000000006&unit=e1600000-0000-4000-8000-000000000001';
const wait = ms => new Promise(r => setTimeout(r, ms));
const look = () => {
  const R = e => { const r = e.getBoundingClientRect(); return `y${Math.round(r.top)} h${Math.round(r.height)}`; };
  const box = document.querySelector('.lf-answer.lf-code');
  if (!box) return ['no code box'];
  const out = [`box ${R(box)} html[layout=${document.documentElement.dataset.lessonLayout}]`];
  for (const c of box.children) out.push(`  ${c.tagName.toLowerCase()}.${String(c.className).split(' ').slice(0, 3).join('.')} ${R(c)}`);
  const ed = document.querySelector('.block-editor'); if (ed) out.push(`block-editor ${R(ed)} min-height ${getComputedStyle(ed).minHeight}`);
  const z = document.querySelector('.kit-zone'); if (z) out.push(`zone1 ${R(z)}`);
  return out;
};
const browser = await chromium.launch();
for (const w of (process.env.WS || '375,768,1440').split(',').map(Number)) {
  const h = w === 375 ? 812 : w === 768 ? 1024 : 900;
  const ctx = await browser.newContext({ viewport: { width: w, height: h } });
  const page = await ctx.newPage();
  await page.goto(`${BASE}/login`); await wait(1500);
  const sign = page.locator('[data-journey-sign-in]'); if (await sign.isVisible().catch(() => false)) await sign.click();
  const door = page.locator('.auth-kind .kit-door, .auth-kind button'); if (await door.count()) await door.nth(0).click();
  await page.locator('#login-identifier').fill('demo.student.ready');
  await page.locator('#login-password').fill('LocalDemo!2026');
  await page.locator('form .auth-primary').click();
  await page.waitForURL('**/learn**', { timeout: 30000 }); await wait(1000);
  await page.evaluate(() => localStorage.setItem('algorithmics.language', 'en'));
  let open = true;
  await page.route('**/*', async route => { if (open && /\/blocks\/engine\.tsx/.test(route.request().url())) while (open) await wait(100); await route.continue().catch(() => {}); });
  await page.goto(`${BASE}${LESSON}`); await wait(6000);
  console.log(`== ${w} HELD\n` + (await page.evaluate(look)).join('\n'));
  open = false; await wait(5000);
  console.log(`== ${w} LANDED\n` + (await page.evaluate(look)).join('\n'));
  await ctx.close();
}
await browser.close();
