import fs from 'node:fs'; import path from 'node:path'; import { pathToFileURL } from 'node:url';
const root = process.cwd();
const { chromium } = await import(pathToFileURL(path.join(root, 'node_modules/@playwright/test/index.mjs')));
const dist = 'C:/ALGTH-Work/active/ALGTH-Student-UX/scratch-builds-quest/module-dist'; const roots = [dist, path.join(root, 'apps/web/public')];
const types = { '.html': 'text/html', '.js': 'text/javascript', '.glb': 'model/gltf-binary', '.webp': 'image/webp' };
const browser = await chromium.launch({ channel: 'msedge', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const page = await (await browser.newContext({ viewport: { width: 820, height: 320 } })).newPage();
page.on('console', m => console.log('console', m.text().slice(0, 200)));
await page.route('http://banner.test/**', async route => { const u = new URL(route.request().url()); const name = u.pathname === '/' ? 'index.html' : u.pathname.slice(1); const file = roots.map(b => path.resolve(b, name)).find(f => fs.existsSync(f)); await route.fulfill(file ? { body: fs.readFileSync(file), contentType: types[path.extname(file)] ?? 'application/octet-stream' } : { status: 404, body: '' }); });
await page.goto('http://banner.test/'); await page.waitForFunction(() => window.harnessReady);
await page.evaluate(() => { const host = document.querySelector('#paper'); host.style.width = '800px'; host.style.height = '300px'; window.moduleScene = window.mountModuleWallpaper(host, 'ck-m1', { still: false }, { onState(s) { console.log('state', s); } }); });
for (let i = 0; i < 8; i++) { await page.waitForTimeout(1000); console.log(i, JSON.stringify(await page.evaluate(() => { const h = document.querySelector('#paper'); return { ...h.dataset, canvas: !!h.querySelector('canvas') }; }))); }
await browser.close();
