// Renders the Lobby wallpaper banner standalone (harness/main.ts) at the card's wide and phone sizes for tuning, plus
// optional parallax extremes. Usage: node render-wallpaper.mjs <outDir> [lit] ; env WP_GPU=1 uses the real GPU.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '../..');
const { chromium } = await import(pathToFileURL(path.join(root, 'node_modules/@playwright/test/index.mjs')));
const out = path.resolve(process.argv[2] ?? path.join(root, '../../temp/wp'));
const lit = Number(process.argv[3] ?? 0);
fs.mkdirSync(out, { recursive: true });
const roots = [path.join(here, 'harness-dist'), path.join(root, 'apps/web/public')];
const types = { '.html': 'text/html', '.js': 'text/javascript', '.glb': 'model/gltf-binary', '.webp': 'image/webp', '.png': 'image/png' };
const browser = await chromium.launch({ channel: 'msedge', args: process.env.WP_GPU ? ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] : ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
// WP_STILLS=<assetsDir>: the Lite / reduced-motion pictures from this same scene and camera, one per lantern count,
// written as camp-wide-N.webp (860×400) and camp-mobile-N.webp (430×200) for HarborDispatch.
if (process.env.WP_STILLS) {
  const { execFileSync } = await import('node:child_process');
  try {
    for (const [size, w, h] of [['wide', 860, 400], ['mobile', 430, 200]]) {
      const page = await browser.newPage({ viewport: { width: w + 20, height: h + 20 }, deviceScaleFactor: 1 });
      page.on('pageerror', error => console.error(error.message));
      await page.route('http://banner.test/**', async route => {
        const url = new URL(route.request().url());
        const fileName = url.pathname === '/' ? 'index.html' : url.pathname.slice(1);
        const file = roots.map(base => path.resolve(base, fileName)).find((c, i) => c.startsWith(roots[i] + path.sep) && fs.existsSync(c));
        await route.fulfill(file ? { body: fs.readFileSync(file), contentType: types[path.extname(file)] ?? 'application/octet-stream' } : { status: 404, body: 'missing' });
      });
      await page.goto('http://banner.test/');
      await page.waitForFunction(() => window.harnessReady);
      await page.evaluate(([w, h]) => { const host = document.querySelector('#camp'); host.style.width = w + 'px'; host.style.height = h + 'px'; }, [w, h]);
      for (let count = 0; count <= 4; count++) {
        await page.evaluate(count => {
          const host = document.querySelector('#camp');
          window.banner?.dispose();
          window.banner = window.mountBanner(host, { beat: 0, still: true, scene: { key: 'ck-lantern', lanternSteps: 4, composition: 'harbor' } }, { onState() {}, onLit() {} });
          if (count) window.banner.lightTo(count);
        }, count);
        await page.waitForFunction(() => document.querySelector('#camp').dataset.state === 'ready', null, { timeout: 30000 });
        await page.waitForTimeout(600);
        const png = path.join(out, `camp-${size}-${count}.png`);
        await page.locator('#camp').screenshot({ path: png });
        execFileSync('ffmpeg', ['-loglevel', 'error', '-y', '-i', png, '-c:v', 'libwebp', '-quality', '86', path.join(process.env.WP_STILLS, `camp-${size}-${count}.webp`)]);
      }
      await page.close();
    }
    console.log('stills', process.env.WP_STILLS);
  } finally { await browser.close(); }
  process.exit(0);
}
try {
  for (const [name, w, h] of [['wide', 457, 212], ['phone', 350, 163]]) {
    const page = await browser.newPage({ viewport: { width: w + 20, height: h + 20 }, deviceScaleFactor: 2 });
    page.on('pageerror', error => console.error(error.message));
    page.on('console', msg => { if (msg.type() === 'error') console.error(msg.text().slice(0, 300)); });
    await page.route('http://banner.test/**', async route => {
      const url = new URL(route.request().url());
      const fileName = url.pathname === '/' ? 'index.html' : url.pathname.slice(1);
      const file = roots.map(base => path.resolve(base, fileName)).find((c, i) => c.startsWith(roots[i] + path.sep) && fs.existsSync(c));
      await route.fulfill(file ? { body: fs.readFileSync(file), contentType: types[path.extname(file)] ?? 'application/octet-stream' } : { status: 404, body: 'missing' });
    });
    await page.goto('http://banner.test/');
    await page.waitForFunction(() => window.harnessReady);
    await page.evaluate(([w, h]) => { const host = document.querySelector('#camp'); host.style.width = w + 'px'; host.style.height = h + 'px'; }, [w, h]);
    await page.evaluate(lit => {
      const host = document.querySelector('#camp');
      window.banner = window.mountBanner(host, { beat: 0, still: !!window.stillMode, scene: { key: 'ck-lantern', lanternSteps: 4, composition: 'harbor' } }, {
        onState() {}, onLit(count) { host.dataset.lit = String(count); } });
      if (lit) window.banner.lightTo(lit);
    }, lit);
    await page.waitForFunction(() => document.querySelector('#camp').dataset.state !== 'loading', null, { timeout: 30000 });
    if ((await page.locator('#camp').getAttribute('data-state')) !== 'ready') throw new Error('banner ' + await page.locator('#camp').getAttribute('data-state'));
    await page.waitForTimeout(lit ? 4500 : 1500);
    await page.locator('#camp').screenshot({ path: path.join(out, `${name}${lit ? '-lit' + lit : ''}.png`) });
    const probe = () => page.evaluate(() => { const c = document.querySelector('#camp canvas'); return `lean=${document.querySelector('#camp').dataset.lean} tier=${document.querySelector('#camp').dataset.tier} canvasTier=${c?.dataset.tier} ms=${c?.dataset.renderMs} fps=${c?.dataset.fps}`; });
    console.log(name, await probe());
    if (name === 'wide' && process.env.WP_LEAN) {
      for (const [tag, x] of [['left', 0], ['right', 1]]) {
        await page.mouse.move(x * (w + 19), 10, { steps: 4 });
        await page.waitForTimeout(2500);
        await page.locator('#camp').screenshot({ path: path.join(out, `wide-lean-${tag}.png`) });
        console.log(tag, await probe());
      }
    }
    await page.close();
  }
  console.log('rendered', out);
} finally { await browser.close(); }
