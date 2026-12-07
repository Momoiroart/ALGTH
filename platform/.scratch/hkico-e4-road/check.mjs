// HKICO E4 road-stage harness check. Heavy (Playwright + built harness): run only inside a granted Heavy Slot.
//
//   node platform/.scratch/hkico-e4-road/check.mjs <outDir> [mode]
//   mode = full | lite | reduced | nowebgl      (default full, locale th)
//   env HKICO_LOCALE=en  picks English copy; HKICO_GPU=1 uses the real GPU (needed for FPS)
//
// Expected evidence per mode (see README.md):
//   full    TH and EN: data-mode=3d, __status=ready, screenshots at each gate via __roadStage.focusGate(0..n-1),
//           one cutscene frame during playCutscene and one after skip; idle FPS sampled over 5 s (>= 30 required).
//   lite    data-mode=still, Stage25D present, no canvas; screenshot TH/EN.
//   reduced reduced-motion context: data-mode=still (ScholarsRoadStage falls back), screenshot TH/EN.
//   nowebgl getContext('webgl') forced null: data-mode=still after the scene fails, no page errors uncaught.
//   every mode ends with __unmount(): __roadStage=null, __status=unmounted, no canvas left, no page errors.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '../..');
const { chromium } = await import(pathToFileURL(path.join(root, 'node_modules/@playwright/test/index.mjs')));
const out = path.resolve(process.argv[2] ?? path.join(here, 'evidence'));
const mode = process.argv[3] ?? 'full';
const locale = (process.env.HKICO_LOCALE ?? 'th') === 'en' ? 'en' : 'th';
const dist = path.join(here, 'dist');
fs.mkdirSync(out, { recursive: true });
if (!fs.existsSync(path.join(dist, 'index.html'))) { console.error('build first: build-harness.mjs'); process.exit(2); }
const roots = [dist, path.join(root, 'apps/web/public')];
const types = { '.html': 'text/html', '.js': 'text/javascript', '.glb': 'model/gltf-binary', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.png': 'image/png' };
const gpu = process.env.HKICO_GPU === '1' || mode === 'full';
const args = gpu ? ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] : ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'];
if (mode === 'nowebgl') args.push('--disable-webgl', '--disable-webgl2');
const browser = await chromium.launch({ channel: 'msedge', args });
const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: mode === 'reduced' ? 'reduce' : 'no-preference' });
const page = await context.newPage();
const errors = [];
page.on('pageerror', error => errors.push(error.message));
if (mode === 'nowebgl') await page.addInitScript(() => {
  const original = HTMLCanvasElement.prototype.getContext;
  HTMLCanvasElement.prototype.getContext = function (type: string, ...rest: unknown[]) {
    return /webgl/i.test(type) ? null : original.call(this, type as '2d', ...(rest as []));
  } as typeof HTMLCanvasElement.prototype.getContext;
});
await page.route('http://hkico-e4.test/**', async route => {
  const url = new URL(route.request().url());
  const name = url.pathname === '/' ? 'index.html' : url.pathname.slice(1);
  const file = roots.map(base => path.resolve(base, name)).find((candidate, index) => candidate.startsWith(roots[index] + path.sep) && fs.existsSync(candidate));
  await route.fulfill(file ? { body: fs.readFileSync(file), contentType: types[path.extname(file)] ?? 'application/octet-stream' } : { status: 404, body: 'missing' });
});
const shot = async (name: string) => page.screenshot({ path: path.join(out, `${mode}-${locale}-${name}.png`) });
await page.goto(`http://hkico-e4.test/?path=scratch&locale=${locale}`, { waitUntil: 'load' });
if (mode === 'full') {
  await page.waitForFunction(() => window.__status === 'ready', undefined, { timeout: 40000 });
  await page.waitForTimeout(1200);
  await shot('gate-0');
  for (let gate = 1; gate < 5; gate++) {
    await page.evaluate(index => window.__roadStage?.focusGate(index), gate);
    await page.waitForTimeout(450);
    await shot(`gate-${gate}`);
  }
  await page.evaluate(() => window.__roadStage?.playCutscene());
  await page.waitForTimeout(2600);
  await shot('cutscene-arrive');
  await page.waitForTimeout(2800);
  await shot('cutscene-qilin');
  // Measure idle FPS for 5 s on the last gate.
  const fps = await page.evaluate(async () => {
    let frames = 0;
    const start = performance.now();
    await new Promise<void>(resolve => {
      const tick = () => { frames++; if (performance.now() - start < 5000) requestAnimationFrame(tick); else resolve(); };
      requestAnimationFrame(tick);
    });
    return frames / ((performance.now() - start) / 1000);
  });
  fs.writeFileSync(path.join(out, `${mode}-${locale}-fps.json`), JSON.stringify({ fps, errors }, null, 1));
} else {
  await page.waitForTimeout(2500);
  await shot('stage');
}
await page.evaluate(() => window.__unmount?.());
await page.waitForTimeout(250);
const final = await page.evaluate(() => ({ status: window.__status, stage: window.__roadStage === null, canvases: document.querySelectorAll('canvas').length, mode: document.querySelector('[data-testid=scholars-road-stage]')?.getAttribute('data-mode') ?? null }));
fs.writeFileSync(path.join(out, `${mode}-${locale}-result.json`), JSON.stringify({ mode, locale, final, errors }, null, 1));
await browser.close();
console.log(JSON.stringify({ mode, locale, final, errors }, null, 1));
