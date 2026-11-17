// P2 round 5 (Relief 14 Nov round 4 #1-2): a Check must not move the game's rows. Plays "Logbook first" in hkico-py5-l3,
// presses Check (wrong on round 1, wrong on locked round 3, then right) and measures the chips, the cards, Pong's line and
// the play scroll in each state. The step check (check_lesson_step) is answered in the browser with the verdict this
// capture asks for, the same shape Relief's p2-gate.cjs uses, so nothing is recorded; every other write is held and logged.
// Usage: node check.mjs <width> <height> <en|th>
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
const verdict = { right: false };
await page.route(/\/rest\/v1\/|\/functions\/v1\//, (route) => {
  const req = route.request();
  const path = new URL(req.url()).pathname;
  if (req.method() === 'GET' || req.method() === 'HEAD' || req.method() === 'OPTIONS') return route.continue();
  if (/\/rpc\/(get_my_course_map|platform_health)$/.test(path)) return route.continue();
  if (/\/rpc\/check_lesson_step$/.test(path)) { blocked.push(`FAKE check ${verdict.right ? 'right' : 'wrong'}`); return route.fulfill({ json: { correct: verdict.right, awarded: 0, tries: verdict.right ? 0 : 1, run: null } }); }
  blocked.push(`${req.method()} ${path}`);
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
const game = page.locator('.kit-game:not([hidden])');
const nodes = page.locator('.kit-step-node');
for (let i = 0, n = await nodes.count(); !(await game.count()) && i < n; i += 1) {
  if (await nodes.nth(i).isVisible().catch(() => false)) { await nodes.nth(i).click(); await page.waitForTimeout(900); }
}
if (!(await game.count())) { console.log('no game'); await browser.close(); process.exit(1); }
await game.scrollIntoViewIfNeeded(); await page.waitForTimeout(800);
const rows = [];
// Tops are relative to the game's own box, so a page scroll does not count as a move.
const measure = async (s, pic) => {
  if (pic) { await page.screenshot({ path: `${OUT}/check-${s}-${w}x${h}-${lang}.png` }); await game.screenshot({ path: `${OUT}/check-${s}-${w}x${h}-${lang}-game.png` }); }
  rows.push([s, await game.evaluate((el) => {
    const top = el.getBoundingClientRect().top;
    const R = (e) => (e ? e.getBoundingClientRect() : null);
    const t = (e) => (e ? Math.round(R(e).top - top) : '-');
    const play = el.querySelector('.kit-game-play') ?? el;
    const line = el.querySelector('.kit-game-line');
    const chips = el.querySelector('.kit-game-chips');
    const cs = chips && getComputedStyle(chips);
    return {
      react: el.dataset.react ?? null,
      say: (el.querySelector('.kit-game-line-say')?.textContent ?? '').slice(0, 40),
      chipsTop: t(chips), chipsH: chips ? Math.round(R(chips).height) : '-', chipsVis: cs ? `${cs.visibility}/${cs.opacity}` : '-',
      cards: [...el.querySelectorAll('.kit-game-card')].map((c) => `${c.dataset.side}@${t(c)}`).join(','),
      yardTop: t(el.querySelector('.kit-game-yard')),
      lineTop: t(line), lineH: line ? Math.round(R(line).height) : '-',
      // Pong walks along his path, so his own top moves on purpose; the yard's bottom (where he stands) must not.
      yardBottom: el.querySelector('.kit-game-yard') ? Math.round(R(el.querySelector('.kit-game-yard')).bottom - top) : '-',
      pongTop: t(el.querySelector('.kit-game-runner')), phase: el.dataset.phase ?? null,
      lineBelow: line ? Math.round(R(line).bottom - R(el).bottom) : '-',
      scroll: play.scrollHeight - play.clientHeight, canvas: el.clientHeight,
    };
  })]);
};
const checkBtn = () => page.locator('main button.lf-btn').filter({ hasText: /Check|ตรวจ/ }).first();
const doCheck = async (pick, right) => {
  const change = page.locator('main button.lf-btn').filter({ hasText: /Change|เปลี่ยน|แก้/ }).first();
  if (await change.isVisible().catch(() => false)) { await change.click(); await page.waitForTimeout(400); }
  await page.locator('main input[type=radio]').nth(pick).check({ force: true });
  verdict.right = right;
  await checkBtn().click();
};
await measure('r1-ask', true);
await doCheck(0, false); await page.waitForTimeout(600); await measure('r1-check-look', true);
await page.waitForTimeout(5200); await measure('r1-after-hold', false);
// P2 round 6 (Relief 15 Nov 01:49 #1): the line keeps one height through the round's own phases too (ask -> walk -> done).
await page.locator('.kit-game-card[data-side=own]').click(); await page.waitForTimeout(250); await measure('r1-walk', true);
await page.waitForTimeout(1400); await measure('r1-done', true);
await page.locator('.kit-game-next').click(); await page.waitForTimeout(500);
await page.locator('.kit-game-card[data-side=own]').click(); await page.waitForTimeout(2600);
await page.locator('.kit-game-next').click(); await page.waitForTimeout(700);
await measure('r3-ask', true);
await doCheck(1, false); await page.waitForTimeout(600); await measure('r3-check-look', true);
await page.waitForTimeout(5200); await measure('r3-after-hold', false);
await doCheck(2, true); await page.waitForTimeout(600); await measure('r3-check-right', true);
// Moves: each state's chip, card and yard tops against the same round's ask state.
const moves = rows.map(([s, m]) => {
  const base = rows.find(([b]) => b === `${s.slice(0, 2)}-ask`)[1];
  const d = (a, b) => (typeof a === 'number' && typeof b === 'number' ? a - b : 0);
  return `${s}: chips ${d(m.chipsTop, base.chipsTop)} yard ${d(m.yardTop, base.yardTop)} cards ${m.cards === base.cards ? 0 : `${base.cards} -> ${m.cards}`} lineH ${d(m.lineH, base.lineH)} lineTop ${d(m.lineTop, base.lineTop)} yardBottom ${d(m.yardBottom, base.yardBottom)} pong ${d(m.pongTop, base.pongTop)}`;
});
console.log(JSON.stringify({ size: `${w}x${h}`, lang, rows }, null, 0));
console.log('moves vs ask:', JSON.stringify(moves));
// Fit: worst play scroll and worst line bottom against the canvas (both must be <= 0), chips always shown.
console.log('fit:', JSON.stringify({ maxScroll: Math.max(...rows.map(([, m]) => m.scroll)), maxLineBelow: Math.max(...rows.map(([, m]) => m.lineBelow)), lineH: rows[0][1].lineH, canvas: rows[0][1].canvas, chipsHidden: rows.filter(([, m]) => m.chipsVis !== 'visible/1').map(([s]) => s) }));
console.log('writes:', JSON.stringify(blocked));
await browser.close();
