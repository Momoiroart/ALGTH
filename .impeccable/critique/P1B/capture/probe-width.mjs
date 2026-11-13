// Read-only probe: the P1·B frame against the landed lesson (workspace box, zone heads, titles, icons). Holds the player
// chunk, reads computed boxes, lets go. Never presses anything in the lesson.
import { createRequire } from 'node:module';
const require = createRequire('D:/prototype1/.worktrees/claude-sleep1109-hkico/platform/package.json');
const { chromium } = require('@playwright/test');
const BASE = 'http://127.0.0.1:5175';
const LESSON = '/learn/lesson/f1600000-0000-4000-8000-000000000101?course=d1000000-0000-4000-8000-000000000006&unit=e1600000-0000-4000-8000-000000000001';
const W = Number(process.env.W || 1440), H = Number(process.env.H || 900);
const wait = ms => new Promise(r => setTimeout(r, ms));
const look = () => {
  const R = e => { const r = e.getBoundingClientRect(); return `x${Math.round(r.left)} y${Math.round(r.top)} w${Math.round(r.width)} h${Math.round(r.height)}`; };
  const ws = document.querySelector('.kit-workspace');
  const out = [ws ? `workspace ${R(ws)} cols[${getComputedStyle(ws).gridTemplateColumns}]` : 'no workspace'];
  for (const z of document.querySelectorAll('.kit-zone, .kit-stage')) {
    const head = z.querySelector('header, .kit-zone-head, .kit-stage-head');
    const title = z.querySelector('h2, h3, .kit-zone-title');
    const cs = title ? getComputedStyle(title) : null;
    out.push(`${z.className.split(' ')[0]} ${R(z)} head[${head ? R(head) : '-'}] icon:${!!z.querySelector('.kit-zone-icon')} title:"${title?.textContent?.trim().slice(0, 24)}" ${cs ? cs.fontSize + '/' + cs.fontWeight + ' ' + cs.fontFamily.slice(0, 16) : ''}`);
  }
  const top = document.querySelector('.kit-topbar'); if (top) out.push(`topbar ${R(top)}`);
  return out;
};
const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: W, height: H } });
const page = await ctx.newPage();
await page.goto(`${BASE}/login`); await wait(1500);
const sign = page.locator('[data-journey-sign-in]'); if (await sign.isVisible().catch(() => false)) await sign.click();
const door = page.locator('.auth-kind .kit-door, .auth-kind button'); if (await door.count()) await door.nth(0).click();
await page.locator('#login-identifier').fill('demo.student.ready');
await page.locator('#login-password').fill('LocalDemo!2026');
await page.locator('form .auth-primary').click();
await page.waitForURL('**/learn**', { timeout: 30000 }); await wait(1500);
await ctx.addInitScript(() => {
  window.__shifts = [];
  try { new PerformanceObserver(list => { for (const e of list.getEntries()) if (!e.hadRecentInput) window.__shifts.push({ v: Math.round(e.value * 1000) / 1000, t: Math.round(e.startTime), src: (e.sources || []).map(s => { const n = s.node; const d = n && n.nodeType === 1 ? `${n.tagName.toLowerCase()}.${String(n.className).split(' ').slice(0, 2).join('.')}` : n ? '#text:' + (n.textContent || '').slice(0, 20) : '?'; return `${d} ${s.previousRect.x},${s.previousRect.y},${s.previousRect.width}x${s.previousRect.height} -> ${s.currentRect.x},${s.currentRect.y},${s.currentRect.width}x${s.currentRect.height}`; }) }); }).observe({ type: 'layout-shift', buffered: true }); } catch {}
});
let open = true;
await page.route('**/*', async route => { if (open && /\/players\/trace/.test(route.request().url())) while (open) await wait(100); await route.continue().catch(() => {}); });
await page.evaluate(() => localStorage.setItem('algorithmics.language', 'en'));
await page.goto(`${BASE}${LESSON}`, { waitUntil: 'commit' }); await wait(4000);
console.log('FRAME\n' + (await page.evaluate(look)).join('\n'));
const before = (await page.evaluate(() => window.__shifts.length));
await page.screenshot({ path: 'D:/prototype1/.worktrees/claude-sleep1109-hkico/.impeccable/critique/P1B/capture/shots/probe-frame.png' });
open = false;
for (const at of [600, 1400, 2400, 4000]) { await wait(at - (at === 600 ? 0 : [600, 1400, 2400, 4000][[600, 1400, 2400, 4000].indexOf(at) - 1])); await page.screenshot({ path: `D:/prototype1/.worktrees/claude-sleep1109-hkico/.impeccable/critique/P1B/capture/shots/probe-t${at}.png` }); }
await wait(3000);
if (await page.locator('section.page-tour').isVisible().catch(() => false)) console.log('(tour open)');
console.log('LESSON\n' + (await page.evaluate(look)).join('\n'));
console.log('SHIFTS after release\n' + JSON.stringify((await page.evaluate(() => window.__shifts)).slice(before), null, 1));
await browser.close();
