// Contact sheets for the D9 closed-state and R1 bar views (round 11): EN | TH side by side per size.
import { createRequire } from 'node:module';
import { readFileSync, readdirSync } from 'node:fs';
const { chromium } = createRequire('D:/prototype1/platform/package.json')('@playwright/test');
const DIR = new URL('./shots-r11', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1');
const tag = process.argv[2] || 'closed-after';
const groups = (process.argv[3] || '2560x1440,1920x1080;1600x1000,1440x900;1366x768,768x1024;390x844,375x812,360x800').split(';');
const b = await chromium.launch(); const page = await b.newPage({ viewport: { width: 2400, height: 800 } });
for (const [i, g] of groups.entries()) {
  const files = g.split(',').flatMap(s => ['en', 'th'].map(l => `${s}-${l}-${tag}.png`)).filter(f => readdirSync(DIR).includes(f));
  const cols = g.startsWith('3') ? 6 : 2;
  await page.setContent(`<body style="margin:0;padding:8px;background:#777;font:14px sans-serif;display:grid;gap:8px;grid-template-columns:repeat(${cols},1fr)">${files.map(f => `<figure style="margin:0"><figcaption style="color:#fff">${f}</figcaption><img style="width:100%" src="data:image/png;base64,${readFileSync(`${DIR}/${f}`).toString('base64')}"></figure>`).join('')}</body>`);
  await page.waitForTimeout(200); await page.screenshot({ path: `${DIR}/sheet-${tag}-${i + 1}.png`, fullPage: true });
}
await b.close();
