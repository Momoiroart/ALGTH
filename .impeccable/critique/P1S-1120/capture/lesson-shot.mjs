// P1/S probe: a lesson as demo.student.ready sees it on open (tour skipped). Writes held 204. Geometry + picture.
// Usage: node lesson-shot.mjs <w> <h> <en|th> <tag> [scale]   env LESSON, PORT
import { createRequire } from 'node:module';
const { chromium } = createRequire('D:/prototype1/platform/package.json')('@playwright/test');
const [w, h, lang, tag, scale = '1'] = process.argv.slice(2); const z = +scale;
const PORT = process.env.PORT || '5195', LESSON = process.env.LESSON || '/learn/lesson/f1600000-0000-4000-8000-000000000101';
const OUT = 'C:/Users/wee__/AppData/Local/Temp/claude-probe/p1s/shots'; (await import('node:fs')).mkdirSync(OUT, { recursive: true });
const b = await chromium.launch({ args: ['--enable-gpu', '--ignore-gpu-blocklist', '--use-angle=d3d11'] });
const ctx = await b.newContext({ viewport: { width: Math.round(+w / z), height: Math.round(+h / z) }, deviceScaleFactor: z });
const page = await ctx.newPage(); const blocked = [];
await page.route(/\/rest\/v1\/|\/functions\/v1\//, r => { const q = r.request(); if (['GET', 'HEAD', 'OPTIONS'].includes(q.method()) || /rpc\/(get_|platform_health)/.test(q.url())) return r.continue(); blocked.push(new URL(q.url()).pathname); return r.fulfill({ status: 204, body: '' }); });
await page.addInitScript(() => { try { for (const k of Object.keys(localStorage)) if (/tour/i.test(k)) localStorage.removeItem(k); } catch {} });
await page.goto(`http://127.0.0.1:${PORT}/login`); await page.waitForTimeout(1500);
const open = page.locator('[data-journey-sign-in]'); if (await open.isVisible().catch(() => false)) await open.click();
const kind = page.locator('.auth-kind button'); if (await kind.count()) await kind.nth(0).click();
await page.locator('#login-identifier').fill('demo.student.ready'); await page.locator('#login-password').fill('LocalDemo!2026');
await page.locator('form .auth-primary').click(); await page.waitForURL('**/learn**', { timeout: 30000 });
await page.evaluate(l => localStorage.setItem('algorithmics.language', l), lang);
await page.goto(`http://127.0.0.1:${PORT}${LESSON}`); await page.waitForTimeout(6000); await page.evaluate(() => document.fonts.ready);
for (let i = 0; i < 3; i++) { if (await page.locator('section.page-tour').isVisible().catch(() => false)) { await page.keyboard.press('Escape'); await page.waitForTimeout(500); } }
const zones = await page.evaluate(() => [...document.querySelectorAll('section, aside, .kit-zone, [class*=zone]')].filter(e => { const b = e.getBoundingClientRect(); return b.width > 200 && b.height > 200; }).slice(0, 12).map(e => { const b = e.getBoundingClientRect(); const s = getComputedStyle(e); return `${e.tagName}.${e.className.toString().split(' ').slice(0,3).join('.')} [${Math.round(b.left)},${Math.round(b.top)} ${Math.round(b.width)}x${Math.round(b.height)}] sh${e.scrollHeight} ov${s.overflowY}`; }));
if (process.env.ZONES) console.log(zones.join(String.fromCharCode(10)));
if (process.env.ZONES) console.log(await page.evaluate(() => { const p = document.querySelector('.py-player'); const w = document.querySelector('.kit-workspace'); return JSON.stringify({ player: p ? [...p.attributes].map(a => a.name + '=' + a.value).join(' ') : null, inPlayer: !!(p && w && p.contains(w)), ws: w ? [...w.attributes].map(a => a.name).join(' ') : null, html: document.documentElement.getAttribute('data-lesson-layout') }); }));
if (process.env.DOCK) console.log(await page.evaluate(() => { const d = document.querySelector('.kit-zone-foot > .lf-dock'); if (!d) return 'no dock'; const cs = getComputedStyle(d); return cs.display + ' | ' + cs.gridTemplateColumns + ' | ' + [...d.children].map(c => c.className + ':' + getComputedStyle(c).display + ':' + getComputedStyle(c).gridColumnStart + '/' + getComputedStyle(c).gridRowStart).join(' ; '); }));
if (process.env.CHAIN) console.log(await page.evaluate(() => { const b = [...document.querySelectorAll('button')].find(x => /ตรวจคำตอบ|Check/.test(x.textContent)); const out = []; for (let e = b; e && out.length < 9; e = e.parentElement) { const r = e.getBoundingClientRect(); out.push(e.tagName + '.' + e.className.toString().split(' ').join('.') + ' ' + Math.round(r.height)); } return out.join(String.fromCharCode(10)); }));
const facts = await page.evaluate(() => {
  const r = s => { const e = document.querySelector(s); if (!e) return null; const b = e.getBoundingClientRect(); return [Math.round(b.left), Math.round(b.top), Math.round(b.width), Math.round(b.height)]; };
  const task = document.querySelector('.lf-task, .py-task, [data-tour="answer"]');
  const sc = el => { for (let e = el; e; e = e.parentElement) { const s = getComputedStyle(e); if (/auto|scroll/.test(s.overflowY) && e.scrollHeight > e.clientHeight + 2) return { cls: e.className.toString().slice(0, 40), sh: e.scrollHeight, ch: e.clientHeight }; } return null; };
  return { story: r('.lf-story, .py-story'), todo: r('.lf-do, .kit-task-do, [data-part=do]'), task: r('.lf-task, .py-task'), zone1: r('.py-code, .lf-trace, [data-tour="code"]'), zone2: r('[data-tour="table"], .lf-task'), innerScroll: task ? sc(task) : null,
    overflowX: document.documentElement.scrollWidth - innerWidth };
});
await page.screenshot({ path: `${OUT}/lesson-${w}x${h}${z !== 1 ? 'z' + z * 100 : ''}-${lang}-${tag}.png` });
console.log(JSON.stringify({ size: `${w}x${h}`, lang, facts, blocked: blocked.length }));
await b.close();
