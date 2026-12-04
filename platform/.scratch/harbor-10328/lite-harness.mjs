// Read-only: the fixed banner under 20x CPU throttle (the probe measures Lite) must stay ready with its canvas.
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const { chromium } = await import('@playwright/test');
const here = path.dirname(fileURLToPath(import.meta.url));
const dist = path.join(here, 'harness-dist'), pub = path.resolve(here, '../../apps/web/public');
const types = { '.html': 'text/html', '.js': 'text/javascript', '.glb': 'model/gltf-binary', '.webp': 'image/webp', '.png': 'image/png' };
const browser = await chromium.launch({ channel: 'msedge' });
try {
  const page = await browser.newPage({ viewport: { width: 900, height: 500 } });
  await page.route('http://banner.test/**', async route => {
    const rel = decodeURIComponent(new URL(route.request().url()).pathname.replace(/^\/$/, '/index.html'));
    const file = [path.join(dist, rel), path.join(pub, rel)].find(f => fs.existsSync(f) && fs.statSync(f).isFile());
    if (!file) return route.fulfill({ status: 404, body: '' });
    await route.fulfill({ status: 200, body: fs.readFileSync(file), headers: { 'content-type': types[path.extname(file)] ?? 'application/octet-stream' } });
  });
  await page.goto('http://banner.test/'); await page.waitForFunction(() => window.harnessReady);
  const cdp = await page.context().newCDPSession(page); await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 });
  await page.evaluate(() => {
    window.__log = []; const t0 = performance.now();
    const box = document.createElement('div'); box.style.cssText = 'position:relative;width:430px;height:180px'; box.id = 'b'; document.body.appendChild(box);
    new MutationObserver(list => { for (const m of list) if (m.type === 'attributes') window.__log.push(`${Math.round(performance.now() - t0)} ${m.target.tagName} ${m.attributeName}=${m.target.getAttribute(m.attributeName)}`); else for (const n of m.removedNodes) window.__log.push(`${Math.round(performance.now() - t0)} removed ${n.tagName}`); })
      .observe(box, { subtree: true, childList: true, attributes: true, attributeFilter: ['data-state', 'data-tier'] });
    window.mountBanner(box, { beat: 0, still: false }, { onState() {} });
    // Synthetic slow device: every frame busy-waits 120 ms until the banner has measured.
    const hog = () => { if (document.querySelector('#b canvas')?.dataset.tier === 'lite' || window.__stopHog) return; const end = performance.now() + 120; while (performance.now() < end); requestAnimationFrame(hog); };
    requestAnimationFrame(hog);
  });
  await page.waitForFunction(() => document.getElementById('b').dataset.state !== 'loading', null, { timeout: 120000 });
  await page.waitForFunction(() => document.querySelector('#b canvas')?.dataset.tier === 'lite' || !document.querySelector('#b canvas'), null, { timeout: 150000 }).catch(() => {});
  await page.waitForTimeout(3000);
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 }); await page.evaluate(() => { window.__stopHog = true; });
  const before = await page.evaluate(() => document.querySelector('#b canvas')?.dataset.renderMs);
  await page.waitForTimeout(1500);
  console.log(JSON.stringify(await page.evaluate(() => ({ state: document.getElementById('b').dataset.state, hostTier: document.getElementById('b').dataset.tier,
    canvas: !!document.querySelector('#b canvas'), canvasTier: document.querySelector('#b canvas')?.dataset.tier, px: document.querySelector('#b canvas')?.width, log: window.__log }))), 'renderMs', before);
  await page.locator('#b').screenshot({ path: path.join(here, 'out', 'lite-default-430.png') });
} finally { await browser.close(); }
