// Coding Knight L1 self-score capture. Signs in as demo.student.ready, opens ck-l1 and plays it.
// The lesson's seed rows are not loaded yet (they wait for Relief's DB window), so the capture answers two reads in the
// browser: GET lessons for ck-l1 (its seed row) and GET lesson_progress for ck-l1 (empty, or a draft with tasks 1-6 done
// for the big-board shots). Every write is held (204); nothing reaches the database.
// Usage: node ck-shot.mjs <w> <h> <en|th> <tag> [scale]   env PORT (5198)
import { createRequire } from 'node:module';
import { mkdirSync, writeFileSync } from 'node:fs';
const { chromium } = createRequire('D:/prototype1/platform/package.json')('@playwright/test');
const [w, h, lang, tag, scale = '1'] = process.argv.slice(2); const z = +scale;
const PORT = process.env.PORT || '5198';
const OUT = new URL('./shots/', import.meta.url).pathname.replace(/^\/(\w:)/, '$1'); mkdirSync(OUT, { recursive: true });
const size = `${w}x${h}${z !== 1 ? 'z' + z * 100 : ''}`;
const LESSON = 'f1900000-0000-4000-8000-000000000101';
const row = { id: LESSON, slug: 'ck-l1', kind: 'grid', content_version: 'ck-l1-2026-11-v1', xp_reward: 50 };
let draft = null;
const b = await chromium.launch({ args: ['--enable-gpu', '--ignore-gpu-blocklist', '--use-angle=d3d11'] });
const ctx = await b.newContext({ viewport: { width: Math.round(+w / z), height: Math.round(+h / z) }, deviceScaleFactor: z });
const page = await ctx.newPage(); const blocked = []; page.setDefaultNavigationTimeout(240000); page.setDefaultTimeout(90000);
await page.route(/\/rest\/v1\/|\/functions\/v1\//, r => {
  const q = r.request(); const url = q.url();
  if (q.method() === 'GET' && url.includes('/rest/v1/lessons?') && url.includes(LESSON)) {
    const one = /pgrst\.object/.test(q.headers().accept || '');
    return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(one ? row : [row]) });
  }
  if (q.method() === 'GET' && url.includes('/rest/v1/lesson_progress?') && url.includes(LESSON)) {
    const one = /pgrst\.object/.test(q.headers().accept || '');
    const p = draft && { draft_code: draft, hints_used: 0, answer_revealed: false, attempts: 6, status: 'started', content_version: row.content_version, updated_at: new Date().toISOString(), clean_retry_at: null, retry_started_at: null };
    return r.fulfill({ status: one && !p ? 406 : 200, contentType: 'application/json', body: JSON.stringify(one ? (p ?? { message: 'none' }) : (p ? [p] : [])) });
  }
  if (['GET', 'HEAD', 'OPTIONS'].includes(q.method()) || /rpc\/(get_|platform_health)/.test(url)) return r.continue();
  blocked.push(new URL(url).pathname); return r.fulfill({ status: 204, body: '' });
});
await page.addInitScript(() => { try { for (const k of Object.keys(localStorage)) if (/tour|draft|ck-l1/i.test(k)) localStorage.removeItem(k); } catch {} });
await page.goto(`http://127.0.0.1:${PORT}/login`); await page.waitForTimeout(2500);
const open = page.locator('[data-journey-sign-in]'); if (await open.isVisible().catch(() => false)) await open.click();
const kind = page.locator('.auth-kind button'); if (await kind.count()) await kind.nth(0).click();
await page.locator('#login-identifier').fill('demo.student.ready'); await page.locator('#login-password').fill('LocalDemo!2026');
await page.locator('form .auth-primary').click(); await page.waitForURL('**/learn**', { timeout: 60000 });
await page.evaluate(l => localStorage.setItem('algorithmics.language', l), lang);
const facts = {};
const measure = () => page.evaluate(() => {
  const ck = document.querySelector('.ck'); if (!ck) return { ck: false };
  const r = s => { const e = document.querySelector(s); if (!e) return null; const b = e.getBoundingClientRect(); return [Math.round(b.left), Math.round(b.top), Math.round(b.width), Math.round(b.height)]; };
  const small = [...ck.querySelectorAll('*')].filter(e => [...e.childNodes].some(n => n.nodeType === 3 && n.textContent.trim()) && parseFloat(getComputedStyle(e).fontSize) < 14 && e.getBoundingClientRect().width > 0).length;
  const under = [...document.querySelectorAll('.lesson-page button, .lesson-page a, .kit-topbar button, .kit-topbar a, .kit-topbar summary')].filter(e => { const b = e.getBoundingClientRect(); return b.width > 0 && (b.width < 47.5 || b.height < 47.5); }).length;
  const dock = document.querySelector('.kit-move-dock, .ck-after')?.getBoundingClientRect();
  return { ck: true, board: r('.kit-grid'), tile: r('.kit-grid-tile'), dock: r('.kit-move-dock'), say: r('.ck-say'), card: r('.ck-card'),
    dockInView: dock ? dock.bottom <= innerHeight : null, boardInView: (document.querySelector('.kit-grid')?.getBoundingClientRect().top ?? 9999) < innerHeight,
    overX: document.documentElement.scrollWidth - innerWidth, small, under48: under };
});
const shot = async (name) => { await page.waitForTimeout(500); await page.screenshot({ path: `${OUT}/ck-${size}-${lang}-${name}-${tag}.png` }); facts[name] = await measure(); };
const tap = async (key) => { await page.locator(`.kit-move-key[data-key=${key}]`).click(); await page.waitForTimeout(260); };
const go = async () => {
  await page.goto(`http://127.0.0.1:${PORT}/learn/lesson/${LESSON}`); await page.waitForTimeout(5000); await page.evaluate(() => document.fonts.ready);
  for (let i = 0; i < 3; i++) if (await page.locator('section.page-tour').isVisible().catch(() => false)) { await page.keyboard.press('Escape'); await page.waitForTimeout(400); }
  await page.evaluate(() => window.scrollTo(0, 0));
};
await go();
await shot('1-open');
for (let i = 0; i < 6; i++) await tap('right');   // stage 1: six rights to the flag, 3 stars
await page.waitForTimeout(1200);
await shot('2-won');
// Stage 2 (left + right): a right tap from the start hits the edge, so Pong looks again.
await page.locator('.ck-after .ck-btn[data-main]').click(); await page.waitForTimeout(400);
await tap('right');
await shot('3-bump');
// The big boards: stages 1-11 done, so the level opens on stage 12 (choose the lanterns that build the bridge).
draft = JSON.stringify({ v: 2, stars: Object.fromEntries(Array.from({ length: 11 }, (_, i) => [`ck-t${i + 1}`, 1 + (i % 3)])) });
await go();
await shot('4-stage12');
// Stage 6: walk to the first lantern and light it, so the hidden path shows.
await page.locator('.kit-trail-stop').nth(5).click(); await page.waitForTimeout(400);
for (const k of ['right', 'down', 'down', 'right', 'right', 'light']) await tap(k);
await page.waitForTimeout(600);
await shot('5-lit');
writeFileSync(`${OUT}/facts-${size}-${lang}-${tag}.json`, JSON.stringify({ facts, blocked }, null, 1));
console.log(size, lang, 'writes held', blocked.length, JSON.stringify(Object.fromEntries(Object.entries(facts).map(([k, v]) => [k, v.ck ? `board ${v.board} tile ${v.tile?.[2]} dockIn ${v.dockInView} x${v.overX} sm${v.small} t${v.under48}` : 'NO PLAYER']))));
await b.close();
