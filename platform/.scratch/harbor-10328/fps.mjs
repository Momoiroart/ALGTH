// HARBOR-10328 30 FPS gate (CLAUDE.md / plan #10321 §9): /learn at 1366x768 with the CPU slowed 4x (CDP), local
// synthetic login. Measures requestAnimationFrame intervals in three windows: idle Lobby (sea + banner ready), choosing
// the Coding Knight island, and Talk x4 (Kit points, lanterns light). Also records load time to scene ready, the tier the
// scenes settled on, and GLB bytes. Read-only: no writes, no app changes.
import { execFileSync } from 'node:child_process';
import { mkdir, writeFile } from 'node:fs/promises';
const { chromium } = await import('playwright').catch(() => import('@playwright/test'));
const short = execFileSync('git', ['rev-parse', '--short=8', 'HEAD'], { encoding: 'utf8' }).trim();
const base = process.env.BASE ?? 'http://127.0.0.1:5176';
const rate = Number(process.env.CPU ?? 4);
const out = process.env.OUT ?? `D:/ALGTH-Work/runs/Relief/harbor-10328-go/evidence/${short}-fps`;
await mkdir(out, { recursive: true });
const browser = await chromium.launch({ channel: 'msedge' });
const context = await browser.newContext({ viewport: { width: 1366, height: 768 }, serviceWorkers: 'block' });
await context.addInitScript(b => { if (location.origin === b) { localStorage.setItem('algorithmics.language', 'en'); localStorage.setItem('algth.tour.done', '1'); } }, base);
const page = await context.newPage();
const glb = []; page.on('response', async res => { if (/\.glb(\?|$)/.test(res.url())) { const len = Number(res.headers()['content-length'] ?? 0); glb.push({ file: res.url().split('/').pop().split('?')[0], status: res.status(), bytes: len }); } });
await page.goto(`${base}/login`); await page.waitForTimeout(600);
await page.getByRole('button', { name: 'Student' }).first().click().catch(() => {});
await page.locator('input[autocomplete=username], input[name=username]').first().fill('demo.student.ready');
await page.locator('input[type=password]').first().fill('LocalDemo!2026');
await page.getByRole('button', { name: 'Sign in', exact: true }).click();
await page.waitForURL(/\/learn/);
const cdp = await context.newCDPSession(page);
await cdp.send('Emulation.setCPUThrottlingRate', { rate });
const t0 = Date.now();
await page.reload();
await page.locator('.harbor-sea').waitFor();
for (const b of await page.locator('.page-tour button').all()) if (await b.isVisible().catch(() => false)) { await b.click(); break; }
await page.waitForFunction(() => document.querySelector('.harbor-sea')?.getAttribute('data-scene') !== 'loading', null, { timeout: 60000 }).catch(() => {});
const seaReadyMs = Date.now() - t0;
const sample = async (label, during, ms = 6000) => {
  await page.evaluate(() => { window.__frames = []; let last = performance.now(); const tick = now => { window.__frames.push(now - last); last = now; window.__raf = requestAnimationFrame(tick); }; window.__raf = requestAnimationFrame(tick); });
  const started = Date.now(); await during?.(); const left = ms - (Date.now() - started); if (left > 0) await page.waitForTimeout(left);
  const frames = await page.evaluate(() => { cancelAnimationFrame(window.__raf); return window.__frames.slice(2); });
  const sorted = [...frames].sort((a, b) => a - b); const sum = frames.reduce((a, b) => a + b, 0);
  const p = q => sorted[Math.min(sorted.length - 1, Math.floor(q * sorted.length))] ?? 0;
  const r = { label, frames: frames.length, avgFps: +(1000 / (sum / frames.length)).toFixed(1), p50ms: +p(0.5).toFixed(1), p95ms: +p(0.95).toFixed(1), maxMs: +p(1).toFixed(1), over33ms: frames.filter(f => f > 33.4).length };
  console.log(JSON.stringify(r)); return r;
};
const windows = [];
windows.push(await sample('idle-lobby', null));
windows.push(await sample('choose-coding-knight', async () => {
  await page.locator('.harbor-island[data-course="coding-knight"]').click();
  await page.waitForFunction(() => document.querySelector('.harbor-dispatch-art')?.getAttribute('data-scene') !== 'loading', null, { timeout: 60000 }).catch(() => {});
}, 8000));
windows.push(await sample('talk-x4', async () => { for (let i = 0; i < 4; i++) { await page.locator('.harbor-talk').click(); await page.waitForTimeout(1400); } }, 7000));
const state = await page.evaluate(() => ({ sea: document.querySelector('.harbor-sea')?.getAttribute('data-scene'), seaTier: document.querySelector('.harbor-canvas')?.getAttribute('data-tier'),
  banner: document.querySelector('.harbor-dispatch-art')?.getAttribute('data-scene'), bannerTier: document.querySelector('.harbor-banner-scene')?.getAttribute('data-tier') ?? document.querySelector('.harbor-banner-canvas')?.getAttribute('data-tier'),
  lanterns: document.querySelector('.harbor-dispatch')?.getAttribute('data-lanterns') }));
await page.screenshot({ path: `${out}/after-talk.png` });
await browser.close();
const gate = windows.every(w => w.avgFps >= 30);
const result = { sha: short, viewport: '1366x768', cpuThrottle: rate, seaReadyMs, state, windows, glb, gate30fps: gate };
await writeFile(`${out}/fps.json`, JSON.stringify(result, null, 1));
console.log(JSON.stringify({ seaReadyMs, state, gate30fps: gate, glbBytes: glb.reduce((a, g) => a + g.bytes, 0) }));
