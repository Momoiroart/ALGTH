import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';


const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '../..');
const deps = process.env.HARBOR_RENDER_DEPENDENCIES || root;
const { chromium } = await import(pathToFileURL(path.join(deps, 'node_modules/@playwright/test/index.mjs')));
const output = path.resolve(root, '../../evidence/camp');
fs.mkdirSync(output, { recursive: true });
const roots = [path.join(here, 'harness-dist'), path.join(root, 'apps/web/public')];
const types = { '.html': 'text/html', '.js': 'text/javascript', '.glb': 'model/gltf-binary', '.webp': 'image/webp' };
const browser = await chromium.launch({
  channel: 'msedge',
  args: ['--enable-webgl', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
});

const results = [];
try {
  const page = await browser.newPage({ viewport: { width: 900, height: 450 } });
  page.on('pageerror', error => console.error(error.message));
  await page.route('http://banner.test/**', async route => {
    const url = new URL(route.request().url());
    const fileName = url.pathname === '/' ? 'index.html' : url.pathname.slice(1);
    const file = roots.map(base => path.resolve(base, fileName)).find((candidate, index) => (
      candidate.startsWith(roots[index] + path.sep) && fs.existsSync(candidate)
    ));
    await route.fulfill(file ? { body: fs.readFileSync(file), contentType: types[path.extname(file)] ?? 'application/octet-stream' }
      : { status: 404, body: 'missing' });
  });
  await page.goto('http://banner.test/');
  await page.waitForFunction(() => window.harnessReady);
  const scene = { key: 'ck-lantern', lanternSteps: 4, composition: 'harbor' };
  const box = page.locator('#camp');
  for (const mode of ['still', 'full']) {
    await page.evaluate(({ mode, scene }) => {
      const host = document.querySelector('#camp');
      window.banner?.dispose();
      host.dataset.lit = '0';
      window.banner = window.mountBanner(host, { beat: 0, still: mode === 'still', scene }, {
        onState() {},
        onLit(count) { host.dataset.lit = String(count); },
      });
    }, { mode, scene });
    await page.waitForFunction(() => document.querySelector('#camp').dataset.state !== 'loading', null, { timeout: 25000 });
    const state = await box.getAttribute('data-state');
    if (state !== 'ready') throw new Error(mode + ': ' + state);
    if (mode === 'full') await page.evaluate(() => {
      const canvas = document.querySelector('#camp canvas');
      const recorder = new MediaRecorder(canvas.captureStream(30));
      window.campClip = new Promise(resolve => {
        const chunks = [];
        recorder.ondataavailable = event => chunks.push(event.data);
        recorder.onstop = () => resolve(new Blob(chunks, { type: recorder.mimeType }).arrayBuffer());
      });
      window.campRecorder = recorder;
      recorder.start();
    });
    await box.screenshot({ path: path.join(output, mode + '-0.png') });
    for (let count = 1; count <= 4; count++) {
      await page.evaluate(count => window.banner.lightTo(count), count);
      await page.waitForFunction(count => document.querySelector('#camp').dataset.lit === String(count), count);
      if (mode === 'full') {
        await box.screenshot({ path: path.join(output, mode + '-' + count + '-point.png') });
        await page.waitForTimeout(1000);
      }
      await box.screenshot({ path: path.join(output, mode + '-' + count + '.png') });
    }
    if (mode === 'full') {
      const bytes = await page.evaluate(async () => {
        window.campRecorder.stop();
        const clip = await window.campClip;
        return [...new Uint8Array(clip)];
      });
      fs.writeFileSync(path.join(output, 'camp-full-motion.webm'), Buffer.from(bytes));
    }
    results.push({ mode, state, lit: await box.getAttribute('data-lit'), tier: await box.getAttribute('data-tier') });
  }
  fs.writeFileSync(path.join(output, 'render-results.json'), JSON.stringify(results, null, 2) + '\n');
} finally {
  await browser.close();
}

