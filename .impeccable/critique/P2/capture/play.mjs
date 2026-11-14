// Plays "Logbook first" in hkico-py5-l3's stage and takes a picture of each moment. The game keeps its state in the page
// only (no Check, Run, Save or answer is pressed). Every write to the database (any REST call but a GET, any RPC but the
// read-only ones) is blocked and logged, so the capture leaves no data behind.
// demo.student.ready's class has HKICO Python locked, so this uses the synthetic QA account whose class has it open
// (demo.qa.c05; Relief's lanes use demo.qa.all). Usage: node play.mjs <width> <height> <en|th>
import { createRequire } from 'node:module';
const require = createRequire('D:/prototype1/platform/package.json');
const { chromium } = require('@playwright/test');
const [w = '1440', h = '900', lang = 'en'] = process.argv.slice(2);
const OUT = 'D:/prototype1/.worktrees/claude-sleep1109-hkico/.impeccable/critique/P2/capture/shots';
const BASE = 'http://127.0.0.1:5175';
const LESSON = '/learn/lesson/f1500000-0000-4000-8000-000000000503?course=d1000000-0000-4000-8000-000000000005&unit=e1500000-0000-4000-8000-000000000005';
const browser = await chromium.launch();
const page = await (await browser.newContext({ viewport: { width: +w, height: +h }, locale: 'en-US' })).newPage();
const blocked = [];
await page.route('**/rest/v1/**', (route) => {
  const req = route.request();
  if (req.method() === 'GET' || req.method() === 'HEAD') return route.continue();
  // The two read-only RPCs (both `stable` SQL: the course map, the health ping) go through; every other POST is held.
  if (/\/rpc\/(get_my_course_map|platform_health)$/.test(new URL(req.url()).pathname)) return route.continue();
  blocked.push(`${req.method()} ${new URL(req.url()).pathname}`);
  return route.fulfill({ status: 204, body: '' });
});
await page.goto(`${BASE}/login`); await page.waitForTimeout(1500);
const open = page.locator('[data-journey-sign-in]'); if (await open.isVisible().catch(() => false)) await open.click();
const kind = page.locator('.auth-kind button'); if (await kind.count()) await kind.nth(0).click();
await page.locator('#login-identifier').fill('demo.qa.c05');
await page.locator('#login-password').fill('LocalDemo!2026');
await page.locator('form .auth-primary').click();
await page.waitForURL('**/learn**', { timeout: 30000 });
await page.evaluate((l) => localStorage.setItem('algorithmics.language', l), lang);
await page.goto(`${BASE}${LESSON}`); await page.waitForTimeout(7000);
if (await page.locator('section.page-tour').isVisible().catch(() => false)) { await page.keyboard.press('Escape'); await page.waitForTimeout(600); }
const name = (s) => `${OUT}/game-${s}-${w}x${h}-${lang}.png`;
const game = page.locator('.kit-game');
const fits = [];
// Per picture: the canvas, then each card (box height / content height; content > box = a row is cut) and Pong's height.
const shot = async (s) => {
  await page.screenshot({ path: name(s) });
  fits.push([s, await game.evaluate((el) => [`${el.clientHeight}/${el.scrollHeight}`,
    ...[...el.querySelectorAll('.kit-game-card')].map((c) => `${c.dataset.side} ${Math.round(c.getBoundingClientRect().height)}/${Math.round(c.scrollHeight)}`),
    `pong ${Math.round(el.querySelector('.kit-game-pong')?.getBoundingClientRect().height ?? 0)}`].join(' '))]);
};
// The game stands in the stage on the steps without code; walk the step nodes until one shows it.
const nodes = page.locator('.kit-step-node');
for (let i = 0, n = await nodes.count(); !(await game.count()) && i < n; i += 1) {
  if (await nodes.nth(i).isVisible().catch(() => false)) { await nodes.nth(i).click(); await page.waitForTimeout(900); }
}
console.log('game on screen:', await game.count(), 'step nodes:', await nodes.count());
if (!(await game.count())) { await page.screenshot({ path: name('none') }); console.log('blocked writes:', blocked); await browser.close(); process.exit(1); }
await game.scrollIntoViewIfNeeded();
// Pong's line fades in (kit-game-in); a picture taken at once can catch it before it shows (375 EN, 18:58).
await page.waitForTimeout(800);
await shot('1-ask');
await page.locator('.kit-game-card[data-side=own]').click();
await page.waitForTimeout(300); await shot('2-walk');
await page.waitForTimeout(1500); await shot('3-right');
await game.locator('.kit-game-next').click(); await page.waitForTimeout(400);
await page.locator('.kit-game-card[data-side=own]').click();
await page.waitForTimeout(2600); await shot('4-wrong');
await game.locator('.kit-game-next').click(); await page.waitForTimeout(600);
await shot('5-round3');
console.log(await game.evaluate((el) => ({ phase: el.dataset.phase, w: el.clientWidth, h: el.clientHeight, scroll: el.scrollHeight })));
console.log('fit (canvas/content px):', JSON.stringify(fits));
console.log('blocked writes:', blocked);
await browser.close();
