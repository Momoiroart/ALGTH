// HKICO E4 road-stage harness check. Heavy (Playwright + built harness): run only inside a granted Heavy Slot.
//
//   node platform/.scratch/hkico-e4-road/check.mjs <outDir> [mode]
//   mode = full | lite | reduced | nowebgl      (default full)
//   env HKICO_LOCALE=en   picks English copy; HKICO_GPU=1 uses the real GPU (needed for a graded FPS check)
//
// Asserts and exits non-zero on any failure. Every mode must end with the real cleanup: __status=unmounted,
// __roadStage null, no canvas left, no page errors. The still modes must show Stage25D (data-mode=still).
// The idle FPS >= 30 assertion only runs with HKICO_GPU=1 on a confirmed real GPU; with SwiftShader the number is
// recorded but marked manual, because a software renderer cannot grade the hardware gate.
// The cutscene here is dismissed through __unmount (harness cleanup). The learner's own Skip control is a separate
// interaction that can only be verified after the stage is mounted on the map route.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '../..');
const { chromium } = await import(pathToFileURL(path.join(root, 'node_modules/@playwright/test/index.mjs')));
const out = path.resolve(process.argv[2] ?? path.join(here, 'evidence'));
const mode = process.argv[3] ?? 'full';
const locale = (process.env.HKICO_LOCALE ?? 'th') === 'en' ? 'en' : 'th';
const gpu = process.env.HKICO_GPU === '1';
const dist = path.join(here, 'dist');
const failures = [];
const assert = (ok, message) => { if (!ok) failures.push(message); };

if (!['full', 'lite', 'reduced', 'nowebgl'].includes(mode)) {
  console.error(`unknown mode: ${mode}`);
  process.exit(2);
}
if (!fs.existsSync(path.join(dist, 'index.html'))) {
  console.error('build first: node platform/.scratch/hkico-e4-road/build-harness.mjs');
  process.exit(2);
}

fs.mkdirSync(out, { recursive: true });
const roots = [dist, path.join(root, 'apps/web/public')];
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.glb': 'model/gltf-binary', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2' };
const args = gpu
  ? ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist']
  : ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'];
if (mode === 'nowebgl') args.push('--disable-webgl', '--disable-webgl2');

const browser = await chromium.launch({ channel: 'msedge', args });
const context = await browser.newContext({
  viewport: { width: 1440, height: 900 },
  reducedMotion: mode === 'reduced' ? 'reduce' : 'no-preference',
});
const page = await context.newPage();
const errors = [];
page.on('pageerror', error => errors.push(error.message));

if (mode === 'nowebgl') {
  await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (type) {
      return /webgl/i.test(String(type)) ? null : original.call(this, type);
    };
  });
}
if (mode === 'lite') {
  // The app reads its per-device Graphics choice at module init; set Lite before any app script runs.
  await page.addInitScript(() => {
    try { localStorage.setItem('algth.lite', '1'); } catch { /* kept for this page only */ }
  });
}
await page.route('http://hkico-e4.test/**', async route => {
  const url = new URL(route.request().url());
  const name = url.pathname === '/' ? 'index.html' : url.pathname.slice(1);
  const file = roots
    .map(base => path.resolve(base, name))
    .find((candidate, index) => candidate.startsWith(roots[index] + path.sep) && fs.existsSync(candidate));
  await route.fulfill(file ? { body: fs.readFileSync(file), contentType: types[path.extname(file)] ?? 'application/octet-stream' } : { status: 404, body: 'missing' });
});
const shot = name => page.screenshot({ path: path.join(out, `${mode}-${locale}-${name}.png`) });
const stageState = () => page.evaluate(() => {
  const surface = document.querySelector('[data-testid=scholars-road-stage]');
  return {
    mode: surface ? surface.getAttribute('data-mode') : null,
    still: Boolean(document.querySelector('[data-testid=stage25d]')),
    canvases: document.querySelectorAll('canvas').length,
    status: window.__status ?? null,
  };
});
const cleanup = () => page.evaluate(() => ({
  status: window.__status,
  handleNull: window.__roadStage === null,
  canvases: document.querySelectorAll('canvas').length,
}));

await page.goto(`http://hkico-e4.test/?path=scratch&locale=${locale}`, { waitUntil: 'load' });
const report = { mode, locale, gpu, failures, fps: null, fpsGraded: 'manual', states: [] };

if (mode === 'full') {
  await page.waitForFunction(() => window.__status === 'ready', undefined, { timeout: 40000 });
  await page.waitForTimeout(1200);
  let state = await stageState();
  report.states.push(state);
  assert(state.mode === '3d', 'full: data-mode should be 3d');
  assert(state.canvases === 1, 'full: exactly one stage canvas');
  assert(state.still === false, 'full: Stage25D still must not be shown in 3d mode');
  await shot('gate-0');
  for (let gate = 1; gate < 5; gate++) {
    await page.evaluate(index => window.__roadStage && window.__roadStage.focusGate(index), gate);
    await page.waitForTimeout(450);
    await shot(`gate-${gate}`);
  }
  // Cutscene: capture two beats, then dismiss through the harness cleanup (not the learner Skip control).
  await page.evaluate(() => window.__roadStage && window.__roadStage.playCutscene());
  await page.waitForTimeout(2600);
  await shot('cutscene-arrive');
  await page.waitForTimeout(2800);
  await shot('cutscene-qilin');
  const fps = await page.evaluate(async () => {
    let frames = 0;
    const start = performance.now();
    await new Promise(resolve => {
      const tick = () => {
        frames += 1;
        if (performance.now() - start < 5000) requestAnimationFrame(tick);
        else resolve();
      };
      requestAnimationFrame(tick);
    });
    return frames / ((performance.now() - start) / 1000);
  });
  report.fps = Math.round(fps * 10) / 10;
  report.fpsGraded = gpu ? 'graded' : 'manual';
  if (gpu) assert(fps >= 30, `full: idle FPS ${report.fps} below 30 on the real GPU`);
} else {
  await page.waitForTimeout(2500);
  const state = await stageState();
  report.states.push(state);
  assert(state.mode === 'still', `${mode}: data-mode should be still`);
  assert(state.still === true, `${mode}: Stage25D still should be shown`);
  assert(state.canvases === 0, `${mode}: no canvas in still mode`);
  await shot('stage');
}

await page.evaluate(() => window.__unmount && window.__unmount());
await page.waitForTimeout(250);
const final = await cleanup();
report.final = final;
assert(final.status === 'unmounted', 'cleanup: __status should be unmounted');
assert(final.handleNull === true, 'cleanup: stage handle should be null');
assert(final.canvases === 0, 'cleanup: no canvas should remain');
assert(errors.length === 0, `page errors: ${errors.join(' | ')}`);
report.passed = failures.length === 0;

fs.writeFileSync(path.join(out, `${mode}-${locale}-result.json`), JSON.stringify(report, null, 1));
await browser.close();
console.log(JSON.stringify(report, null, 1));
if (!report.passed) process.exit(1);
