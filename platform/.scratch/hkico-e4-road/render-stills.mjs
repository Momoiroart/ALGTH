// Renders one painted still per gate (text-free, 1600x900) from the same 3D scene for the Lite / reduced-motion /
// no-WebGL path. Heavy (Playwright + built harness): run only inside a granted Heavy Slot.
//
//   node platform/.scratch/hkico-e4-road/render-stills.mjs <outDir> [--write]
//   --write also copies the five webp files into apps/web/public/course-wallpaper/ (the names the app expects:
//   hkico-road-still-<gate>.webp). Without --write they stay in <outDir> for review first.
//
// The capture takes the WebGL canvas itself (no title, no harness chrome), waits for the scene to be ready and for one
// frame after each focusGate, and encodes WebP 0.92 through the page's own canvas encoder.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '../..');
const { chromium } = await import(pathToFileURL(path.join(root, 'node_modules/@playwright/test/index.mjs')));
const out = path.resolve(process.argv[2] ?? path.join(here, 'stills'));
const write = process.argv.includes('--write');
const dist = path.join(here, 'dist');
const gates = ['d1-hall', 'd2-academy', 'd3-port-gate', 'd4-cliff-hall', 'd6-qilin'];

if (!fs.existsSync(path.join(dist, 'index.html'))) {
  console.error('build first: node platform/.scratch/hkico-e4-road/build-harness.mjs');
  process.exit(2);
}
fs.mkdirSync(out, { recursive: true });

const roots = [dist, path.join(root, 'apps/web/public')];
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.glb': 'model/gltf-binary', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2' };
const browser = await chromium.launch({ channel: 'msedge', args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
const context = await browser.newContext({ viewport: { width: 1600, height: 900 }, deviceScaleFactor: 1 });
const page = await context.newPage();
const errors = [];
page.on('pageerror', error => errors.push(error.message));
await page.route('http://hkico-e4.test/**', async route => {
  const url = new URL(route.request().url());
  const name = url.pathname === '/' ? 'index.html' : url.pathname.slice(1);
  const file = roots.map(base => path.resolve(base, name)).find((candidate, index) => candidate.startsWith(roots[index] + path.sep) && fs.existsSync(candidate));
  await route.fulfill(file ? { body: fs.readFileSync(file), contentType: types[path.extname(file)] ?? 'application/octet-stream' } : { status: 404, body: 'missing' });
});
await page.goto('http://hkico-e4.test/?path=scratch&locale=th&capture=1', { waitUntil: 'load' });
await page.waitForFunction(() => window.__status === 'ready', undefined, { timeout: 60000 });
const results = [];
for (let index = 0; index < gates.length; index++) {
  await page.evaluate(i => window.__roadStage && window.__roadStage.focusGate(i), index);
  await page.waitForTimeout(900);
  const dataUrl = await page.evaluate(() => {
    const canvas = document.querySelector('#stage canvas');
    return canvas ? canvas.toDataURL('image/webp', 0.92) : null;
  });
  if (!dataUrl || !dataUrl.startsWith('data:image/webp')) { results.push({ gate: gates[index], ok: false }); continue; }
  const bytes = Buffer.from(dataUrl.split(',')[1], 'base64');
  const name = `hkico-road-still-${gates[index]}.webp`;
  fs.writeFileSync(path.join(out, name), bytes);
  if (write) fs.copyFileSync(path.join(out, name), path.join(root, 'apps/web/public/course-wallpaper', name));
  results.push({ gate: gates[index], ok: true, bytes: bytes.length });
}
await browser.close();
fs.writeFileSync(path.join(out, 'stills-result.json'), JSON.stringify({ wroteToPublic: write, results, errors }, null, 1));
console.log(JSON.stringify({ wroteToPublic: write, results, errors }, null, 1));
if (results.some(result => !result.ok) || errors.length) process.exit(1);
