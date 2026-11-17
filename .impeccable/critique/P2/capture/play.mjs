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
// The game stays mounted (hidden) on code steps; only the shown one counts.
const game = page.locator('.kit-game:not([hidden])');
const fits = [];
// Per picture: the canvas, then each card (box height / content height; content > box = a row is cut) and Pong's height.
const shot = async (s) => {
  await page.screenshot({ path: name(s) });
  // Round 4: the play grid (and its scroll) is .kit-game-play inside the container section.
  fits.push([s, await game.evaluate((el) => [`${el.clientHeight}/${(el.querySelector('.kit-game-play') ?? el).scrollHeight}`,
    ...[...el.querySelectorAll('.kit-game-card')].map((c) => `${c.dataset.side} ${Math.round(c.getBoundingClientRect().height)}/${Math.round(c.scrollHeight)}`),
    `pong ${Math.round(el.querySelector('.kit-game-pong')?.getBoundingClientRect().height ?? 0)}`,
    // Clearance (px) between each row's value and the row's 2 px inner edge, smallest of all rows; < 2 = touching or cut.
    `clear ${Math.min(...[...el.querySelectorAll('.kit-game-row')].map((r) => {
      const v = r.querySelector('.kit-game-val'); if (!v) return 99;
      const range = document.createRange(); range.selectNodeContents(v);
      return Math.round(r.getBoundingClientRect().right - 2 - range.getBoundingClientRect().right);
    }), 99)}`].join(' '))]);
  // Relief P2 r2 #1, #2, #4, #6: overlaps (px² of the two boxes' common area; 0 = clear) and text that wrapped (lines > 1).
  fits.push([`${s} cover`, await game.evaluate((el) => {
    const r = (e) => { const b = e?.getBoundingClientRect(); return b && b.width ? b : null; };
    const hit = (a, b) => (a && b ? Math.round(Math.max(0, Math.min(a.right, b.right) - Math.max(a.left, b.left)) * Math.max(0, Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top))) : 0);
    const lines = (e) => { if (!e) return 0; const range = document.createRange(); range.selectNodeContents(e); return new Set([...range.getClientRects()].filter((x) => x.width > 1).map((x) => Math.round(x.top))).size; };
    const line = r(el.querySelector('.kit-game-line'));
    const next = r(el.querySelector('.kit-game-next'));
    const pong = r(el.querySelector('.kit-game-pong'));
    const result = r(el.querySelector('.kit-game-result'));
    const pick = el.querySelector('.kit-game-pick');
    const title = pick && r(pick.closest('.kit-game-card')?.querySelector('.kit-game-card-title'));
    const say = el.querySelector('.kit-game-line-say');
    const coin = r(el.querySelector('.kit-game-coin'));
    const chipsRow = r(el.querySelector('.kit-game-chips'));
    return [
      `line/next ${hit(line, next)}`, `line/pong ${hit(line, pong)}`, `line/result ${hit(line, result)}`,
      `result/pong ${hit(result, pong)}`, `result/next ${hit(result, next)}`, `pick/title ${hit(r(pick), title)}`,
      `coin/card ${Math.max(0, ...[...el.querySelectorAll('.kit-game-card')].map((c) => hit(coin, r(c))))}`, `coin/pong ${hit(coin, r(el.querySelector('.kit-game-pong')))}`,
      `coin/next ${hit(coin, next)}`, `coin/result ${hit(coin, result)}`, `coin/line ${hit(coin, line)}`,
      // A chip taller than its row = the row was squeezed and cuts it (375 TH, round 3 self-score).
      `chipsCut ${Math.max(0, ...[...el.querySelectorAll('.kit-game-chip')].map((c) => Math.round(c.getBoundingClientRect().height - (chipsRow?.height ?? 0))))}`,
      `titleLines ${Math.max(0, ...[...el.querySelectorAll('.kit-game-card-title')].map(lines))}`,
      `pickGap ${pick && title ? Math.round(title.top - r(pick).bottom) : '-'}`,
      `resultLines ${lines(el.querySelector('.kit-game-result'))}`,
      `valLines ${Math.max(0, ...[...el.querySelectorAll('.kit-game-val')].map(lines))}`,
      `sayLines ${lines(say)}`, `scroll ${((p) => p.scrollHeight - p.clientHeight)(el.querySelector('.kit-game-play') ?? el)}`,
      `yard ${Math.round(r(el.querySelector('.kit-game-yard'))?.width ?? 0)}x${Math.round(r(el.querySelector('.kit-game-yard'))?.height ?? 0)}`,
      `widths result ${Math.round(result?.width ?? 0)} pong ${Math.round(pong?.width ?? 0)} next ${Math.round(next?.width ?? 0)}`,
      `lineH ${Math.round(line?.height ?? 0)}`,
    ].join(' ');
  })]);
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
// A tap within 400 ms of Next round is held as a double tap (lookupSwapGuard), so wait past it.
await game.locator('.kit-game-next').click(); await page.waitForTimeout(700);
await page.locator('.kit-game-card[data-side=own]').click();
await page.waitForTimeout(2600); await shot('4-wrong');
await game.locator('.kit-game-next').click(); await page.waitForTimeout(600);
await shot('5-round3');
console.log(await game.evaluate((el) => ({ phase: el.dataset.phase, w: el.clientWidth, h: el.clientHeight, scroll: el.scrollHeight })));
// Relief P2 #6: go to a step where the game steps aside (a code step) and back; the round and coins must still be there.
const chips = async () => page.locator('.kit-game .kit-game-chip').allTextContents();
const before = await chips();
let away = -1;
for (let i = (await nodes.count()) - 1; i >= 0 && away < 0; i -= 1) {
  if (!(await nodes.nth(i).isVisible().catch(() => false))) continue;
  await nodes.nth(i).click(); await page.waitForTimeout(900);
  if (!(await game.count())) away = i;
}
console.log('step nodes:', JSON.stringify(await nodes.evaluateAll((all) => all.map((n) => `${n.textContent?.trim()}|${n.getAttribute('aria-disabled') ?? n.hasAttribute('disabled')}|${n.getAttribute('aria-current') ?? ''}`))));
// The phone stepper hides the nodes (375): nothing to click there.
if (await nodes.first().isVisible().catch(() => false)) { await nodes.first().click(); await page.waitForTimeout(900); }
console.log('state kept across a step away:', JSON.stringify({ away, before, after: await chips() }));
console.log('fit (canvas/content px):', JSON.stringify(fits));
console.log('blocked writes:', blocked);
await browser.close();
