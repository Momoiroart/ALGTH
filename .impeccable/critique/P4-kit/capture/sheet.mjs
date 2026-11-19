// One contact sheet per size x language: every P4 kit picture of that run side by side, so the scorer can open them all.
// Usage: node sheet.mjs <tag>   -> shots/sheet-<w>x<h>-<lang>-<tag>.png
import { createRequire } from 'node:module';
import { readdirSync, readFileSync } from 'node:fs';
const require = createRequire('D:/prototype1/platform/package.json');
const { chromium } = require('@playwright/test');
const tag = process.argv[2] ?? 'r4';
const DIR = new URL('./shots', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1'); // this worktree's own shots folder
const groups = {};
for (const name of readdirSync(DIR)) {
  const m = name.match(new RegExp(`^kit-(.+)-(\\d+x\\d+(?:z\\d+)?d?)-(en|th)-${tag}\\.png$`));
  if (m) (groups[`${m[2]}-${m[3]}`] ??= []).push({ id: m[1], file: `${DIR}/${name}` });
}
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 2400, height: 1200 } });
for (const [key, shots] of Object.entries(groups)) {
  shots.sort((a, b) => a.id.localeCompare(b.id));
  // Inline the pictures (a blank page may not load file:// ones). Columns from the picture width (PNG header bytes 16-19):
  // phone pictures sit near their own size, wide ones three across so each stays readable.
  const bytes = shots.map(s => readFileSync(s.file));
  const widest = Math.max(...bytes.map(b => b.readUInt32BE(16)));
  const cols = Math.min(8, Math.max(3, Math.floor(2400 / (widest + 24))));
  const cells = shots.map((s, i) => `<figure><figcaption>${s.id}</figcaption><img src="data:image/png;base64,${bytes[i].toString('base64')}"></figure>`).join('');
  await page.setContent(`<style>body{margin:0;padding:12px;background:#ddd;font:600 18px sans-serif}
    main{columns:${cols};column-gap:12px}figure{margin:0 0 12px;background:#fff;padding:6px;break-inside:avoid}
    img{width:100%;display:block}</style><h1>${key} ${tag}</h1><main>${cells}</main>`);
  await page.waitForLoadState('load');
  await page.screenshot({ path: `${DIR}/sheet-${key}-${tag}.png`, fullPage: true });
}
console.log(Object.keys(groups).length, 'sheets');
await browser.close();
