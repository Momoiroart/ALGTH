// Read-only render check (HARBOR-10328): serves harness-dist + apps/web/public through Playwright routes (no server) and
// pictures the banner in default and lesson mode at the desktop (430×180) and phone (358×150) banner sizes.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const { chromium } = await import('@playwright/test');
const here = path.dirname(fileURLToPath(import.meta.url));
const dist = path.join(here, 'harness-dist');
const pub = path.resolve(here, '../../apps/web/public');
const out = path.join(here, 'out');
const types = { '.html': 'text/html', '.js': 'text/javascript', '.glb': 'model/gltf-binary', '.webp': 'image/webp', '.png': 'image/png' };
const browser = await chromium.launch({ channel: 'msedge' });
try {
  const page = await browser.newPage({ viewport: { width: 900, height: 700 } });
  const logs = [];
  page.on('console', m => { if (m.type() !== 'debug') logs.push(`${m.type()}: ${m.text()}`.slice(0, 200)); });
  page.on('pageerror', e => logs.push(`pageerror: ${e.message}`));
  await page.route('http://banner.test/**', async route => {
    const url = new URL(route.request().url());
    const rel = decodeURIComponent(url.pathname === '/' ? '/index.html' : url.pathname);
    const file = [path.join(dist, rel), path.join(pub, rel)].find(f => fs.existsSync(f) && fs.statSync(f).isFile());
    if (!file) return route.fulfill({ status: 404, body: 'missing' });
    await route.fulfill({ status: 200, body: fs.readFileSync(file), headers: { 'content-type': types[path.extname(file)] ?? 'application/octet-stream' } });
  });
  await page.goto('http://banner.test/');
  await page.waitForFunction(() => window.harnessReady);
  const mount = (id, w, h, opts) => page.evaluate(({ id, w, h, opts }) => {
    const box = document.createElement('div'); box.className = 'b'; box.id = id; box.style.width = `${w}px`; box.style.height = `${h}px`;
    document.body.appendChild(box);
    window.banners ??= {};
    window.banners[id] = window.mountBanner(box, opts, { onState: s => { box.dataset.cbstate = s; } });
  }, { id, w, h, opts });
  const ready = id => page.waitForFunction(id => document.getElementById(id)?.dataset.state !== 'loading', id, { timeout: 30000 });
  const shot = async (id, name) => { await page.locator(`#${id}`).screenshot({ path: path.join(out, `${name}.png`) }); };
  const info = id => page.evaluate(id => { const b = document.getElementById(id); const c = b.querySelector('canvas'); return { state: b.dataset.state, tier: b.dataset.tier, canvasTier: c?.dataset.tier, tris: c?.dataset.tris, calls: c?.dataset.calls, renderMs: c?.dataset.renderMs }; }, id);

  await mount('def', 430, 180, { beat: 0, still: false });
  await mount('les', 860, 360, { beat: 1, still: false, scene: { key: 'ck-lantern', lanternSteps: 4 } });
  await mount('phone', 358, 150, { beat: 1, still: true, scene: { key: 'ck-lantern', lanternSteps: 4 } });
  for (const id of ['def', 'les', 'phone']) await ready(id);
  await page.waitForTimeout(2500);
  await shot('def', 'default-430-beat0');
  await shot('les', 'lesson-860-lit0');
  console.log('after ready', JSON.stringify({ def: await info('def'), les: await info('les'), phone: await info('phone') }));
  for (let n = 1; n <= 4; n++) {
    await page.evaluate(n => window.banners.les.lightTo(n), n);
    await page.waitForTimeout(380);
    await shot('les', `lesson-860-step${n}-apex`);
    await page.waitForTimeout(1300);
    await shot('les', `lesson-860-step${n}-settled`);
  }
  await page.evaluate(() => window.banners.phone.lightTo(2));
  await page.waitForTimeout(300);
  await shot('phone', 'lesson-358-still-lit2');
  // Idle drift: two pictures 2.5 s apart.
  await shot('les', 'lesson-860-drift-a');
  await page.waitForTimeout(2500);
  await shot('les', 'lesson-860-drift-b');
  console.log('end', JSON.stringify({ def: await info('def'), les: await info('les'), phone: await info('phone') }));
  console.log('console', JSON.stringify(logs.slice(-12)));
} finally { await browser.close(); }
