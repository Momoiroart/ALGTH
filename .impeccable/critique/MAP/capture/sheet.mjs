// MAP kit contact sheets: one page per size + language with every MAP piece picture of that tag.
// Usage: node sheet.mjs <tag>   -> shots/sheet-kit-<size>-<lang>-<tag>.png
import { createRequire } from 'node:module';
import { readdirSync, readFileSync } from 'node:fs';
const { chromium } = createRequire('D:/prototype1/platform/package.json')('@playwright/test');
const DIR = 'D:/prototype1/.worktrees/claude-map-fix/.impeccable/critique/MAP/capture/shots';
const tag = process.argv[2] ?? 'r3';
const groups = {};
for (const name of readdirSync(DIR)) {
  const m = name.match(new RegExp(`^kit-(map[a-f](?:-crowded)?)-(\\d+(?:z\\d+)?d?)-(en|th)-${tag}\\.png$`));
  if (m) (groups[`${m[2]}-${m[3]}`] ??= []).push([m[1], name]);
}
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 2400, height: 1200 } });
for (const [key, list] of Object.entries(groups)) {
  list.sort();
  const cells = list.map(([id, file]) => `<figure><figcaption>${id}</figcaption><img src="data:image/png;base64,${readFileSync(`${DIR}/${file}`).toString('base64')}"></figure>`).join('');
  await page.setContent(`<style>body{margin:12px;font:16px sans-serif;background:#ddd}main{columns:4;column-gap:10px}figure{break-inside:avoid;margin:0 0 10px;background:#fff;padding:6px}
    figcaption{font-weight:700}img{width:100%;display:block}</style><h1>MAP kit ${key} ${tag}</h1><main>${cells}</main>`);
  await page.waitForTimeout(400);
  await page.screenshot({ path: `${DIR}/sheet-kit-${key}-${tag}.png`, fullPage: true });
}
console.log(Object.keys(groups).length, 'sheets');
await browser.close();
