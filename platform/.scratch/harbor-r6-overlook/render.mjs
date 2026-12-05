// Director r5: renders the Mars / HKICO course wallpaper standalone (harness/main.ts, built by build-harness.mjs into
// ../../../scratch-builds-r6/overlook-dist). Modes:
//   node render.mjs shots <outDir> <mars|hkico>   card stills at 1440 (457x212 @2x) and 390 (350x163 @2x), left/right lean, after Talk
//   node render.mjs stills <assetsDir> <key>      Lite / reduced-motion pictures course-<key>-wide.webp (860x400) and -mobile (430x200)
//   node render.mjs clips <outDir> <key>          idle 30 s and mouse parallax clips (WebM, converted to MP4 with ffmpeg), plus idle fps
// Env WP_GPU=1 uses the real GPU (needed for clips and fps).
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';
const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '../..');
const { chromium } = await import(pathToFileURL(path.join(root, 'node_modules/@playwright/test/index.mjs')));
const [mode, outArg, key = 'mars'] = process.argv.slice(2);
const out = path.resolve(outArg);
fs.mkdirSync(out, { recursive: true });
const dist = path.resolve(here, '../../../../scratch-builds-r6/overlook-dist');
const roots = [dist, path.join(root, 'apps/web/public')];
const types = { '.html': 'text/html', '.js': 'text/javascript', '.glb': 'model/gltf-binary', '.webp': 'image/webp', '.png': 'image/png' };
const gpu = process.env.WP_GPU || mode === 'clips';
const browser = await chromium.launch({ channel: 'msedge', args: gpu ? ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] : ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const open = async (w, h, scale, video) => {
  const context = await browser.newContext({ viewport: { width: w + 20, height: h + 20 }, deviceScaleFactor: scale, ...(video ? { recordVideo: { dir: video, size: { width: w + 20, height: h + 20 } } } : {}) });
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
const mount = async (page, still) => {
  await page.evaluate(([key, still]) => {
    const host = document.querySelector('#paper');
    window.courseScene?.dispose();
    window.courseScene = window.mountCkOverlook(host, { still }, { onState() {} });
  }, [key, still]);
  await page.waitForFunction(() => document.querySelector('#paper').dataset.state !== 'loading', null, { timeout: 30000 });
  const state = await page.locator('#paper').getAttribute('data-state');
  if (state !== 'ready') throw new Error('wallpaper ' + state);
};
const info = page => page.evaluate(() => { const c = document.querySelector('#paper canvas'); return `stops=${document.querySelector('#paper').dataset.trailStops} lean=${document.querySelector('#paper').dataset.lean} tier=${c?.dataset.tier} ms=${c?.dataset.renderMs} idleFps=${c?.dataset.idleFps} tris=${c?.dataset.tris} calls=${c?.dataset.calls}`; });
try {
  if (mode === 'stills') {
    for (const [size, w, h] of [['wide', 860, 400], ['mobile', 430, 200]]) {
      const { context, page } = await open(w, h, 1);
      await mount(page, true);
      await page.waitForTimeout(800);
      const png = path.join(out, `course-${key}-${size}.png`);
      await page.locator('#paper').screenshot({ path: png });
      execFileSync('ffmpeg', ['-loglevel', 'error', '-y', '-i', png, '-c:v', 'libwebp', '-quality', '84', path.join(out, `course-${key}-${size}.webp`)]);
      fs.rmSync(png);
      await context.close();
    }
  } else if (mode === 'shots') {
    for (const [name, w, h] of [['1440', 457, 212], ['390', 350, 163]]) {
      const { context, page } = await open(w, h, 2);
      await mount(page, false);
      await page.waitForTimeout(1500);
      await page.locator('#paper').screenshot({ path: path.join(out, `${key}-${name}.png`) });
      console.log(name, await info(page));
      if (name === '1440') {
        for (const [tag, x] of [['left', 0], ['right', 1]]) {
          await page.mouse.move(x * (w + 19), 10, { steps: 4 });
          await page.waitForTimeout(2500);
          await page.locator('#paper').screenshot({ path: path.join(out, `${key}-${name}-lean-${tag}.png`) });
        }
        await page.evaluate(n => window.courseScene.talk(n), Number(process.env.TALK_TO ?? 1));
        await page.waitForTimeout(3500);
        await page.locator('#paper').screenshot({ path: path.join(out, `${key}-${name}-talk.png`) });
      }
      await context.close();
    }
  } else if (mode === 'clips') {
    const [w, h] = [860, 400];
    for (const clip of ['idle', 'parallax']) {
      const dir = path.join(out, `${key}-${clip}-raw`);
      const { context, page } = await open(w, h, 1, dir);
      await mount(page, false);
      if (clip === 'idle') {
        await page.waitForTimeout(31000);
        const fps = await page.evaluate(() => new Promise(done => {
          // Counts drawn frames over 3 s from the renderer's frame counter.
          const c = document.querySelector('#paper canvas'); const first = Number(c.dataset.renderMs ? 0 : 0);
          let frames = 0; const seen = new Set(); const start = performance.now();
          const look = () => { const stamp = c.dataset.renderMs + '|' + document.querySelector('#paper').dataset.lean; if (!seen.has(stamp)) { seen.add(stamp); frames++; } if (performance.now() - start < 3000) requestAnimationFrame(look); else done(frames / 3); };
          void first; requestAnimationFrame(look);
        }));
        console.log(key, 'idle', await info(page), 'distinct frames/s ~', fps.toFixed(1));
      } else {
        await page.waitForTimeout(1500);
        for (const [x, y] of [[0, 210], [879, 210], [440, 0], [440, 419], [0, 0], [879, 419], [440, 210]]) {
          await page.mouse.move(x, y, { steps: 40 });
          await page.waitForTimeout(1700);
        }
        console.log(key, 'parallax', await info(page));
      }
      const video = page.video();
      await context.close();
      const webm = await video.path();
      execFileSync('ffmpeg', ['-loglevel', 'error', '-y', '-i', webm, '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-r', '30', path.join(out, `Harbor-Banner-r6b-${key}-${clip}.mp4`)]);
      fs.rmSync(dir, { recursive: true, force: true });
    }
  }
  console.log('done', mode, key, out);
} finally { await browser.close(); }


