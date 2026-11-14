// Read-only capture of the Owner 14 Nov oasis glimpse: the lesson opens part way down the trail (task 7 of 8), the
// desert shows the share of the oasis earned so far, and the camera peeks at it once, then comes back to Pong.
// Presses nothing but Esc on the tour. Frames every 400 ms once the stage loading has gone.
import { createRequire } from 'node:module';
import fs from 'node:fs';
const require = createRequire('D:/prototype1/platform/package.json');
const { chromium } = require('@playwright/test');
const OUT = process.env.OUT || 'D:/prototype1/.worktrees/claude-sleep1109-hkico/.impeccable/critique/P1/capture/shots/peek';
fs.mkdirSync(OUT, { recursive: true });
const BASE = process.env.BASE || 'http://127.0.0.1:5175';
const LESSON = '/learn/lesson/f1600000-0000-4000-8000-000000000101?course=d1000000-0000-4000-8000-000000000006&unit=e1600000-0000-4000-8000-000000000001';
const [W, H] = (process.env.SIZE || '1920x1080').split('x').map(Number);
const LANG = process.env.LANGX || 'en';
const browser = await chromium.launch({ args: (process.env.GPU || '--enable-gpu --ignore-gpu-blocklist --use-angle=d3d11').split(' ') });
const page = await (await browser.newContext({ viewport: { width: 1440, height: 900 } })).newPage();
page.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') console.log('console', m.type(), m.text().slice(0, 300)); });
page.on('pageerror', (e) => console.log('pageerror', String(e).slice(0, 400)));
await page.goto(`${BASE}/login`);
await page.waitForTimeout(1500);
const open = page.locator('[data-journey-sign-in]');
if (await open.isVisible().catch(() => false)) await open.click();
const kind = page.locator('.auth-kind button');
if (await kind.count()) await kind.nth(0).click();
await page.locator('#login-identifier').fill('demo.student.ready');
await page.locator('#login-password').fill('LocalDemo!2026');
await page.locator('form .auth-primary').click();
await page.waitForURL('**/learn**', { timeout: 30000 });
await page.evaluate((l) => localStorage.setItem('algorithmics.language', l), LANG);
await page.setViewportSize({ width: W, height: H });
await page.goto(`${BASE}${LESSON}`);
const t0 = Date.now();
await page.waitForSelector('.trek-wait[data-done]', { state: 'attached', timeout: 40000 }).catch(() => console.log('no data-done'));
console.log('dressed after', Date.now() - t0, 'ms', 'trail', await page.locator('.trek').getAttribute('data-trail').catch(() => null));
if (!process.env.NOESC && await page.locator('section.page-tour').isVisible().catch(() => false)) await page.keyboard.press('Escape');
const stage = page.locator('.kit-stage').first();
for (let i = 0; i < 20; i++) {
  await stage.screenshot({ path: `${OUT}/${W}x${H}-${LANG}-${String(i).padStart(2, '0')}.png` });
  console.log(i, await page.evaluate(() => { const t = document.querySelector('.trek'); return [t?.getAttribute('data-trail'), t?.clientHeight, !!document.querySelector('section.page-tour'), !!document.querySelector('.trek-3d canvas')]; }));
  await page.waitForTimeout(Number(process.env.STEP || 250));
}
await page.screenshot({ path: `${OUT}/${W}x${H}-${LANG}-full.png` });
console.log('card', await page.locator('.trek-card').innerText().catch(() => 'none'));
await browser.close();
