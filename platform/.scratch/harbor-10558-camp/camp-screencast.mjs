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
  await page.evaluate(scene => {
    const host = document.querySelector('#camp');
    host.dataset.lit = '0';
    window.banner = window.mountBanner(host, { beat: 0, still: false, scene }, {
      onState() {},
      onLit(count) { host.dataset.lit = String(count); },
    });
  }, scene);
  await page.waitForFunction(() => document.querySelector('#camp').dataset.state === 'ready', null, { timeout: 25000 });
  const client = await page.context().newCDPSession(page);
  const frames = path.join(output, 'motion-frames');
  fs.mkdirSync(frames, { recursive: true });
  const items = [];
  client.on('Page.screencastFrame', ({ data, metadata, sessionId }) => {
    const file = path.join(frames, 'frame-' + String(items.length).padStart(4, '0') + '.jpeg');
    fs.writeFileSync(file, Buffer.from(data, 'base64'));
    items.push({ file, time: metadata.timestamp });
    void client.send('Page.screencastFrameAck', { sessionId }).catch(() => {});
  });
  await client.send('Page.startScreencast', { format: 'jpeg', quality: 88, everyNthFrame: 1 });
  await page.waitForTimeout(800);
  for (let count = 1; count <= 4; count++) {
    await page.evaluate(count => window.banner.lightTo(count), count);
    await page.waitForFunction(count => document.querySelector('#camp').dataset.lit === String(count), count);
    await page.waitForTimeout(950);
  }
  await page.waitForTimeout(1200);
  await client.send('Page.stopScreencast');
  const durations = items.map((item, index) => Math.max(.04, (items[index+1]?.time ?? item.time + .65) - item.time));
  const list = items.map((item,index) => 'file ' + path.basename(item.file) + '\nduration ' + durations[index]).join('\n');
  fs.writeFileSync(path.join(frames, 'frames.txt'), list + '\nfile ' + path.basename(items.at(-1).file) + '\n');
  fs.writeFileSync(path.join(output, 'screencast-results.json'), JSON.stringify({ frames: items.length, duration: durations.reduce((a,b)=>a+b,0) }, null, 2));
} finally {
  await browser.close();
}
