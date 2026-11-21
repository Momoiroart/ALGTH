// P2 camp games self-score capture: each module-1 lesson (hkico-py1-l1..l5) as demo.student.ready opens it, then its game
// played: round 1 asked, round 1 played right, round 2 played wrong, round 3 (locked: the Challenge is not answered).
// Writes held 204 (nothing reaches the database). One login per size and language.
// Usage: node camp-shot.mjs <w> <h> <en|th> <tag> [scale]   env PORT (5196)
import { createRequire } from 'node:module';
import { mkdirSync, writeFileSync } from 'node:fs';
const { chromium } = createRequire('C:/prototype1/.worktrees/gpt-g4/platform/package.json')('@playwright/test');
const [w, h, lang, tag, scale = '1'] = process.argv.slice(2); const z = +scale;
const PORT = process.env.PORT || '5196';
const OUT = new URL('./shots/', import.meta.url).pathname.replace(/^\/(\w:)/, '$1'); mkdirSync(OUT, { recursive: true });
const size = `${w}x${h}${z !== 1 ? 'z' + z * 100 : ''}`;
// Per game: the lesson, round 1 played right and round 2 played wrong, as clicks on [tile index] or ['bin', item, bin].
const games = {
  jugs: { id: 101, r1: [['bin', 0, 1], ['bin', 1, 0], ['bin', 2, 0], 'go'], r2: [['bin', 0, 0], ['bin', 1, 0], ['bin', 2, 0], 'go'] },
  lantern: { id: 102, r1: [0, 1, 'go'], r2: [0, 'go'] },
  lamps: { id: 103, r1: [2, 3, 'go'], r2: ['go'] },
  sign: { id: 104, r1: [0, 0, 0, 1, 'go'], r2: [1, 0, 1, 'go'] },
  flags: { id: 105, r1: [3, 4, 5, 'go'], r2: [0, 1, 2, 'go'] },
};
const b = await chromium.launch({ args: ['--enable-gpu', '--ignore-gpu-blocklist', '--use-angle=d3d11'] });
const ctx = await b.newContext({ viewport: { width: Math.round(+w / z), height: Math.round(+h / z) }, deviceScaleFactor: z });
const page = await ctx.newPage(); const blocked = [];
await page.route(/\/rest\/v1\/|\/functions\/v1\//, r => { const q = r.request(); if (['GET', 'HEAD', 'OPTIONS'].includes(q.method()) || /rpc\/(get_|platform_health)/.test(q.url())) return r.continue(); blocked.push(new URL(q.url()).pathname); return r.fulfill({ status: 204, body: '' }); });
// Synthetic browser fixture for all five lesson access reads, not proof of real class access. The shared demo access
// can change during Relief's gate. Do not open lessons in the DB: answer the lesson READ with its seed row here.
// Progress is explicitly empty in this browser fixture, so every capture starts on step 1 with the exam game locked.
const seed = n => ({ id: `f1500000-0000-4000-8000-00000000010${n}`, slug: `hkico-py1-l${n}`, kind: 'trace', content_version: 'posn-2026-09-v1', xp_reward: 50 });
await page.route(/\/rest\/v1\/lessons\?.*id=eq\.f1500000-0000-4000-8000-00000000010[1-5]/, r => {
  if (r.request().method() !== 'GET' || !/select=id%2Cslug%2Ckind|select=id,slug,kind/.test(r.request().url())) return r.continue();
  const row = seed(r.request().url().match(/10([1-5])/)[1]);
  const one = /pgrst\.object/.test(r.request().headers().accept || '');
  return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(one ? row : [row]) });
});
await page.route(/\/rest\/v1\/lesson_progress\?.*lesson_id=eq\.f1500000-0000-4000-8000-00000000010[1-5]/, r => {
  if (r.request().method() !== 'GET') return r.fulfill({ status: 204, body: '' });
  return r.fulfill({ status: 200, contentType: 'application/json', json: [] });
});
await page.addInitScript(() => { try { for (const k of Object.keys(localStorage)) if (/tour/i.test(k)) localStorage.removeItem(k); } catch {} });
await page.goto(`http://127.0.0.1:${PORT}/login`); await page.waitForTimeout(1500);
const open = page.locator('[data-journey-sign-in]'); if (await open.isVisible().catch(() => false)) await open.click();
const kind = page.locator('.auth-kind button'); if (await kind.count()) await kind.nth(0).click();
await page.locator('#login-identifier').fill('demo.student.ready'); await page.locator('#login-password').fill('LocalDemo!2026');
await page.locator('form .auth-primary').click(); await page.waitForURL('**/learn**', { timeout: 30000 });
await page.evaluate(l => localStorage.setItem('algorithmics.language', l), lang);
const facts = {};
const measure = () => page.evaluate(() => {
  const g = document.querySelector('.kit-play:not([hidden])'); if (!g) return { game: false };
  const grid = g.querySelector('.kit-play-grid'); const gb = g.getBoundingClientRect();
  const small = [...g.querySelectorAll('*')].filter(e => e.childNodes.length && [...e.childNodes].some(n => n.nodeType === 3 && n.textContent.trim()) && parseFloat(getComputedStyle(e).fontSize) < 14 && e.getBoundingClientRect().width > 0).length;
  const targets = [...g.querySelectorAll('button')].filter(e => { const r = e.getBoundingClientRect(); return r.width > 0 && (r.width < 47.5 || r.height < 47.5); }).map(e => e.className + ' ' + Math.round(e.getBoundingClientRect().width) + 'x' + Math.round(e.getBoundingClientRect().height));
  const out = [...g.querySelectorAll('.kit-play-board *, .kit-play-line, .kit-play-pong, .kit-play-act')].filter(e => { const r = e.getBoundingClientRect(); return r.width > 0 && (r.right > gb.right + 1 || r.left < gb.left - 1 || r.bottom > gb.bottom + 1); }).length;
  return { game: true, phase: g.dataset.phase, right: g.dataset.right ?? null, locked: g.hasAttribute('data-locked'), box: [Math.round(gb.width), Math.round(gb.height)], gridOver: grid.scrollHeight - grid.clientHeight, outside: out, small, under48: targets, pageOverX: document.documentElement.scrollWidth - innerWidth };
});
const act = async (step) => {
  const g = page.locator('.kit-play:not([hidden])');
  if (step === 'go') await g.locator('.kit-play-act[data-go]').click();
  else if (Array.isArray(step)) await g.locator('.kit-play-item').nth(step[1]).locator('.kit-play-bin').nth(step[2]).click();
  else await g.locator('.kit-play-tile').nth(step).click();
  await page.waitForTimeout(120);
};
const shoot = async (game, state) => {
  const stage = page.locator('.kit-stage:has(.kit-play:not([hidden]))').first();
  await stage.scrollIntoViewIfNeeded().catch(() => {});
  await stage.screenshot({ path: `${OUT}/stage-${game}-${size}-${lang}-${state}-${tag}.png` });
  facts[`${game}/${state}`] = await measure();
};
for (const [game, plan] of Object.entries(games)) {
  await page.goto(`http://127.0.0.1:${PORT}/learn/lesson/f1500000-0000-4000-8000-000000000${plan.id}`); await page.waitForTimeout(5000);
  await page.evaluate(() => document.fonts.ready);
  for (let i = 0; i < 3; i++) if (await page.locator('section.page-tour').isVisible().catch(() => false)) { await page.keyboard.press('Escape'); await page.waitForTimeout(400); }
  // demo.student.ready has finished these lessons: the lesson opens on its Done card. Step 1 (the stepper, or Look back on
  // a phone, where the step nodes are hidden) opens the first step, where the game plays. The Challenge is answered, so
  // round 3 (the exam) is open: it is played too (the locked state is on the kit page and in camp.test.ts).
  if (!(await page.locator('.kit-play:not([hidden])').count())) {
    const node = page.locator('button.kit-step-node:visible').first();
    const back = page.getByRole('button', { name: /Look back|ย้อนดู|ดูย้อน/ }).first();
    if (await node.count()) await node.click(); else if (await back.count()) await back.click();
    await page.waitForTimeout(1200);
  }
  if (!(await page.locator('.kit-play:not([hidden])').count())) { facts[game] = { game: false }; await page.screenshot({ path: `${OUT}/page-${game}-${size}-${lang}-nogame-${tag}.png` }); continue; }
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.screenshot({ path: `${OUT}/page-${game}-${size}-${lang}-${tag}.png` });
  await shoot(game, '1-ask');
  for (const s of plan.r1) await act(s);
  await page.locator('.kit-play:not([hidden])[data-phase="done"][data-right="yes"]').waitFor({ timeout: 10000 });
  await shoot(game, '2-right');
  await page.locator('.kit-play:not([hidden]) .kit-play-act').click(); await page.waitForTimeout(500);
  await shoot(game, '3-ask2');
  for (const s of plan.r2) await act(s);
  await page.locator('.kit-play:not([hidden])[data-phase="done"][data-right="no"]').waitFor({ timeout: 10000 });
  await shoot(game, '4-wrong');
  await page.locator('.kit-play:not([hidden]) .kit-play-act').click(); await page.waitForTimeout(500);
  await page.locator('.kit-play:not([hidden])[data-locked]').waitFor({ timeout: 10000 });
  await shoot(game, '5-exam');
}
writeFileSync(`${OUT}/facts-${size}-${lang}-${tag}.json`, JSON.stringify({ facts, blocked }, null, 1));
console.log(size, lang, 'blocked', blocked.length, JSON.stringify(Object.fromEntries(Object.entries(facts).map(([k, v]) => [k, v.game === false ? 'NO GAME' : `${v.box} over${v.gridOver} out${v.outside} sm${v.small} t${v.under48.length} x${v.pageOverX}`]))));
await b.close();
