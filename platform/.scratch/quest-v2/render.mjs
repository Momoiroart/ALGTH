// Quest v2 (Owner #11777 Q4/Q5): renders the CK module banner standalone (harness/main.ts, built by build-harness.mjs into
// ../../../scratch-builds-quest/module-dist). Modes:
//   node render.mjs stills <assetsDir> <ck-m1|ck-m2>   Lite / reduced-motion pictures module-<key>-wide.webp (1200x400) and -mobile (720x420)
//   node render.mjs shots <outDir> <key>               1440 card stills @2x: rest, lean left/right, Talk beats 1 and 2
//   node render.mjs fps <outDir> <key>                 idle 10 s: distinct frames per second (Env WP_GPU=1)
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';
const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '../..');
const { chromium } = await import(pathToFileURL(path.join(root, 'node_modules/@playwright/test/index.mjs')));
const [mode, outArg, key = 'ck-m1'] = process.argv.slice(2);
const out = path.resolve(outArg);
fs.mkdirSync(out, { recursive: true });
const dist = path.join(process.env.HARNESS_OUT || path.resolve(here, '../../../../scratch-builds-quest'), 'module-dist');
const roots = [dist, path.join(root, 'apps/web/public')];
const types = { '.html': 'text/html', '.js': 'text/javascript', '.glb': 'model/gltf-binary', '.webp': 'image/webp', '.png': 'image/png' };
const gpu = process.env.WP_GPU || mode === 'fps';
const browser = await chromium.launch({ channel: 'msedge', args: gpu ? ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] : ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const open = async (w, h, scale) => {
  const context = await browser.newContext({ viewport: { width: w + 20, height: h + 20 }, deviceScaleFactor: scale });
  const page = await context.newPage();
  page.on('pageerror', error => console.error(error.message));
  await page.route('http://banner.test/**', async route => {
    const url = new URL(route.request().url());
    const name = url.pathname === '/' ? 'index.html' : url.pathname.slice(1);
    const file = roots.map(base => path.resolve(base, name)).find((c, i) => c.startsWith(roots[i] + path.sep) && fs.existsSync(c));
    await route.fulfill(file ? { body: fs.readFileSync(file), contentType: types[path.extname(file)] ?? 'application/octet-stream' } : { status: 404, body: 'missing' });
  });
  await page.goto('http://banner.test/');
  await page.waitForFunction(() => window.harnessReady);
  await page.evaluate(([w, h]) => { const host = document.querySelector('#paper'); host.style.width = w + 'px'; host.style.height = h + 'px'; }, [w, h]);
  return { context, page };
};
const mount = async (page, still, beat = 0) => {
  await page.evaluate(([key, still, beat]) => {
    const host = document.querySelector('#paper');
    window.moduleScene?.dispose();
    window.moduleScene = window.mountModuleWallpaper(host, key, { still, beat }, { onState() {} });
  }, [key, still, beat]);
  await page.waitForFunction(() => document.querySelector('#paper').dataset.state !== 'loading', null, { timeout: 30000 });
  const state = await page.locator('#paper').getAttribute('data-state');
  if (state !== 'ready') throw new Error('wallpaper ' + state);
};
try {
  if (mode === 'stills') {
    for (const [size, w, h] of [['wide', 1200, 400], ['mobile', 720, 420]]) {
      const { context, page } = await open(w, h, 1);
      await mount(page, true, 0);
      await page.waitForTimeout(800);
      const png = path.join(out, `module-${key}-${size}.png`);
      await page.locator('#paper').screenshot({ path: png });
      execFileSync('ffmpeg', ['-loglevel', 'error', '-y', '-i', png, '-c:v', 'libwebp', '-quality', '84', path.join(out, `module-${key}-${size}.webp`)]);
      fs.rmSync(png);
      await context.close();
    }
  } else if (mode === 'shots') {
    const [w, h] = [800, 300];
    const { context, page } = await open(w, h, 2);
    await mount(page, false, 0);
    await page.waitForTimeout(1500);
    await page.locator('#paper').screenshot({ path: path.join(out, `${key}-rest.png`) });
    for (const [tag, x] of [['left', 0], ['right', 1]]) {
      await page.mouse.move(x * (w + 19), 10, { steps: 4 });
      await page.waitForTimeout(2500);
      await page.locator('#paper').screenshot({ path: path.join(out, `${key}-lean-${tag}.png`) });
    }
    for (const beat of [1, 2]) {
      await page.evaluate(beat => window.moduleScene.talk(beat), beat);
      await page.waitForTimeout(1300);
      await page.locator('#paper').screenshot({ path: path.join(out, `${key}-talk-${beat}.png`) });
    }
    await context.close();
  } else if (mode === 'fps') {
    const { context, page } = await open(1200, 400, 1);
    await mount(page, false, 0);
    await page.waitForTimeout(4000);
    const fps = await page.evaluate(() => new Promise(done => {
      const host = document.querySelector('#paper'); const seen = new Set(); const start = performance.now();
      const look = () => { seen.add(host.dataset.lean); if (performance.now() - start < 10000) requestAnimationFrame(look); else done(seen.size / 10); };
      requestAnimationFrame(look);
    }));
    const tier = await page.locator('#paper').getAttribute('data-tier');
    fs.writeFileSync(path.join(out, `${key}-fps.json`), JSON.stringify({ key, distinctLeanPerSecond: fps, tier, note: 'idle sway changes the camera every drawn frame, so distinct lean values per second = drawn frames per second' }, null, 2));
    console.log(key, 'fps ~', fps, 'tier', tier);
    await context.close();
  }
  console.log('done', mode, key, out);
} finally { await browser.close(); }
