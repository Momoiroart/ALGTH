// Builds one contact sheet per React Bits component from the official preview clips in the study clone,
// and measures each clip (length, size, how many of 4 sampled frames differ).
// Usage: node reactbits-clips.mjs --platform <platform dir with node_modules>
// Local files only: no network request is made. The clips are loaded as media, nothing from the clone is executed.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';

const args = process.argv.slice(2);
const arg = (name) => {
  const i = args.indexOf(`--${name}`);
  return i === -1 ? undefined : args[i + 1];
};
const platformDir = arg('platform');
if (!platformDir) {
  console.error('Missing --platform <platform dir>');
  process.exit(2);
}
const require = createRequire(path.join(platformDir, 'package.json'));
const { chromium } = require('@playwright/test');

const here = path.dirname(fileURLToPath(import.meta.url));
const clone = path.join(here, 'raw', 'reactbits-src');
const videoDir = path.join(clone, 'public', 'assets', 'video');
const sheetDir = path.join(here, 'raw', 'rb-sheets');
const inventory = JSON.parse(fs.readFileSync(path.join(here, 'reactbits-inventory.json'), 'utf8'));

const FRACTIONS = [0.12, 0.38, 0.64, 0.9];
const lower = (s) => s.toLowerCase().replace(/[^a-z0-9]/g, '');
const lcFirst = (s) => s.charAt(0).toLowerCase() + s.slice(1);
const exists = (p) => fs.existsSync(p);
// ShapeGrid's clip still carries the component's older name. It is the only clip with no component of its own name.
const CLIP_ALIAS = { ShapeGrid: 'squares' };

// The page lives in a temp folder of its own, outside the clone.
const pageDir = fs.mkdtempSync(path.join(os.tmpdir(), 'rb-sheet-page-'));
const pagePath = path.join(pageDir, 'sheet.html');
fs.writeFileSync(
  pagePath,
  `<!doctype html><meta charset="utf-8"><style>
  body{margin:0;background:#111;color:#eee;font:14px system-ui}
  h1{font-size:18px;margin:10px 12px}
  #grid{display:grid;grid-template-columns:1fr 1fr;gap:6px;padding:0 12px 12px}
  figure{margin:0;position:relative}
  video{width:100%;display:block;background:#000}
  figcaption{position:absolute;left:6px;top:6px;background:#000a;padding:2px 6px;border-radius:4px}
  </style><h1 id="t"></h1><div id="grid"></div>`
);

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1296, height: 900 } });
await page.goto(pathToFileURL(pagePath).href);

const items = [];
let done = 0;
for (const it of inventory.items) {
  const base = CLIP_ALIAS[it.name] || lower(it.name);
  const dark = path.join(videoDir, `${base}.webm`);
  const light = path.join(videoDir, `${base}-light.webm`);
  const row = {
    category: it.category,
    name: it.name,
    clip: exists(dark) ? `public/assets/video/${base}.webm` : null,
    lightClip: exists(light),
    poster: exists(path.join(videoDir, `${base}.webp`)),
    usageCode: exists(path.join(clone, 'src', 'constants', 'code', it.category, `${lcFirst(it.name)}Code.js`)),
    demo: exists(path.join(clone, 'src', 'demo', it.category, `${it.name}Demo.jsx`))
  };
  if (row.clip) {
    try {
      const meta = await page.evaluate(
        async ({ src, title, fractions }) => {
          document.getElementById('t').textContent = title;
          const grid = document.getElementById('grid');
          grid.innerHTML = '';
          const one = (fraction) =>
            new Promise((resolve, reject) => {
              const fig = document.createElement('figure');
              const v = document.createElement('video');
              const cap = document.createElement('figcaption');
              v.muted = true;
              v.preload = 'auto';
              v.src = src;
              fig.append(v, cap);
              grid.append(fig);
              const timer = setTimeout(() => reject(new Error('clip did not load')), 15000);
              v.addEventListener('error', () => reject(new Error('clip error')));
              v.addEventListener('loadedmetadata', () => {
                const t = Math.min(Math.max(v.duration * fraction, 0), Math.max(v.duration - 0.05, 0));
                cap.textContent = `${t.toFixed(2)} s of ${v.duration.toFixed(2)} s`;
                v.addEventListener('seeked', () => {
                  clearTimeout(timer);
                  resolve({ duration: v.duration, width: v.videoWidth, height: v.videoHeight });
                });
                v.currentTime = t;
              });
            });
          const metas = [];
          for (const f of fractions) metas.push(await one(f));
          return metas[0];
        },
        { src: pathToFileURL(dark).href, title: `${it.category} / ${it.name}`, fractions: FRACTIONS }
      );
      await page.waitForTimeout(120);
      const frames = [];
      for (const v of await page.locator('video').all()) frames.push(await v.screenshot());
      const distinct = frames.filter((f, i) => frames.findIndex((g) => g.equals(f)) === i).length;
      const outDir = path.join(sheetDir, it.category);
      fs.mkdirSync(outDir, { recursive: true });
      await page.screenshot({ path: path.join(outDir, `${it.name}.png`), fullPage: true });
      Object.assign(row, {
        seconds: Math.round(meta.duration * 100) / 100,
        width: meta.width,
        height: meta.height,
        distinctFrames: distinct,
        sheet: true
      });
    } catch (error) {
      row.sheet = false;
      row.error = String(error.message || error).slice(0, 160);
    }
  }
  items.push(row);
  done += 1;
  if (done % 40 === 0) console.log(`${done}/${inventory.items.length}`);
}
await browser.close();
fs.rmSync(pageDir, { recursive: true, force: true });

const count = (fn) => items.filter(fn).length;
const out = {
  note: 'Facts measured from the official React Bits preview clips in the local study clone. Names and numbers only. Sheets and clips are local and untracked (raw/).',
  source: inventory.source,
  head: inventory.head,
  framesSampledAt: FRACTIONS,
  summary: {
    total: items.length,
    withClip: count((r) => r.clip),
    withLightClip: count((r) => r.lightClip),
    withSheet: count((r) => r.sheet),
    withUsageCode: count((r) => r.usageCode),
    withDemo: count((r) => r.demo),
    clipShowsMotion: count((r) => (r.distinctFrames || 0) >= 2),
    clipLooksStill: count((r) => r.sheet && r.distinctFrames < 2)
  },
  items
};
fs.writeFileSync(path.join(here, 'reactbits-clips.json'), `${JSON.stringify(out, null, 1)}\n`);
console.log(JSON.stringify(out.summary));
console.log('no clip:', items.filter((r) => !r.clip).map((r) => r.name).join(', ') || 'none');
console.log('no usage code:', items.filter((r) => !r.usageCode).map((r) => r.name).join(', ') || 'none');
console.log('no demo:', items.filter((r) => !r.demo).map((r) => r.name).join(', ') || 'none');
console.log('sheet failed:', items.filter((r) => r.clip && !r.sheet).map((r) => `${r.name} (${r.error})`).join(', ') || 'none');
console.log('still clip:', items.filter((r) => r.sheet && r.distinctFrames < 2).map((r) => r.name).join(', ') || 'none');
