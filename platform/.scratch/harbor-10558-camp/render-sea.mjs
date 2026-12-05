// Builds the sea harness and saves the Lobby's picture sea (Director #10786 item 1). Usage: node render-sea.mjs <out.png>
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '../..');
const { build } = await import(pathToFileURL(path.join(root, 'node_modules/vite/dist/node/index.js')));
const dist = path.join(here, 'sea-dist');
await build({
  configFile: false, root: path.join(here, 'sea'), base: '/', publicDir: false, logLevel: 'warn',
  resolve: { alias: [{ find: 'three', replacement: path.join(root, 'apps/web/node_modules/three/build/three.module.js') }] },
  build: { outDir: dist, emptyOutDir: true, assetsInlineLimit: 0, sourcemap: false, minify: false },
});
const tokens = fs.readFileSync(path.join(root, 'packages/ui/src/tokens.css'), 'utf8');
const { chromium } = await import(pathToFileURL(path.join(root, 'node_modules/@playwright/test/index.mjs')));
const browser = await chromium.launch({ channel: 'msedge', args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
try {
  const page = await browser.newPage({ viewport: { width: 1600, height: 1000 } });
  page.on('pageerror', error => console.error(error.message));
  await page.route('http://sea.test/**', route => {
    const name = new URL(route.request().url()).pathname.slice(1) || 'index.html';
    const file = path.resolve(dist, name);
    if (name === 'index.html') return route.fulfill({ contentType: 'text/html', body: fs.readFileSync(file, 'utf8').replace('</head>', `<style>${tokens}</style></head>`) });
    return route.fulfill(file.startsWith(dist) && fs.existsSync(file) ? { body: fs.readFileSync(file), contentType: 'text/javascript' } : { status: 404, body: '' });
  });
  await page.goto('http://sea.test/?w=1600&h=1000');
  await page.waitForFunction(() => window.seaReady, null, { timeout: 20000 });
  const data = await page.evaluate(() => document.querySelector('#sea').toDataURL('image/png'));
  fs.writeFileSync(process.argv[2] ?? 'sea.png', Buffer.from(data.split(',')[1], 'base64'));
  console.log('saved');
} finally { await browser.close(); }
