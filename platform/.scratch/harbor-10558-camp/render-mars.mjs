// Builds the Mars harness and saves the canvas as a transparent PNG (Owner #10624 Lite / no-WebGL picture).
// Usage: node render-mars.mjs <out.png>
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '../..');
const { build } = await import(pathToFileURL(path.join(root, 'node_modules/vite/dist/node/index.js')));
const dist = path.join(here, 'mars-dist');
await build({
  configFile: false, root: path.join(here, 'mars'), base: '/', publicDir: false, logLevel: 'warn',
  resolve: { alias: [{ find: 'three', replacement: path.join(root, 'apps/web/node_modules/three/build/three.module.js') }] },
  build: { outDir: dist, emptyOutDir: true, assetsInlineLimit: 0, sourcemap: false, minify: false },
});
const { chromium } = await import(pathToFileURL(path.join(root, 'node_modules/@playwright/test/index.mjs')));
const browser = await chromium.launch({ channel: 'msedge', args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
try {
  const page = await browser.newPage({ viewport: { width: 512, height: 512 } });
  page.on('pageerror', error => console.error(error.message));
  await page.route('http://mars.test/**', route => {
    const name = new URL(route.request().url()).pathname.slice(1) || 'index.html';
    const file = path.resolve(dist, name);
    return route.fulfill(file.startsWith(dist) && fs.existsSync(file)
      ? { body: fs.readFileSync(file), contentType: name.endsWith('.js') ? 'text/javascript' : 'text/html' } : { status: 404, body: '' });
  });
  await page.goto('http://mars.test/');
  await page.waitForFunction(() => window.marsReady, null, { timeout: 20000 });
  const data = await page.evaluate(() => document.querySelector('#mars').toDataURL('image/png'));
  fs.writeFileSync(process.argv[2] ?? 'mars.png', Buffer.from(data.split(',')[1], 'base64'));
  console.log('saved');
} finally { await browser.close(); }
