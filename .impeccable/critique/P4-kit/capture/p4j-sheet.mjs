// Sheets for the P4-j self-score: each sheet puts a view's EN and TH pictures side by side at their real size.
import { createRequire } from 'node:module';
import { readdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const { chromium } = createRequire('D:/prototype1/platform/package.json')('@playwright/test');
const DIR = join(dirname(fileURLToPath(import.meta.url)), 'shots-p4j');
const groups = [['1920x1080', '1536x753'], ['1440x900', '1366x657'], ['1366x657z110', '1280x609'], ['768x1024', '1440x900d'], ['390x844', '375x812', '390x844d']];
const b = await chromium.launch(); const page = await b.newPage({ viewport: { width: 1400, height: 800 } });
for (const [i, sizes] of groups.entries()) {
  const cells = sizes.flatMap(s => ['en', 'th'].map(l => `p4j-${s}-${l}.png`)).filter(f => readdirSync(DIR).includes(f));
  const phone = sizes[0].startsWith('390');
  const html = `<body style="margin:0;background:#888;font:14px sans-serif;display:grid;grid-template-columns:repeat(${phone ? 6 : 2},1fr);gap:8px;padding:8px">${cells.map(f => `<figure style="margin:0"><figcaption style="color:#fff">${f}</figcaption><img style="width:100%" src="data:image/png;base64,${readFileSync(join(DIR, f)).toString('base64')}"></figure>`).join('')}</body>`;
  await page.setViewportSize({ width: phone ? 2200 : 2000, height: 800 }); await page.setContent(html); await page.waitForTimeout(200);
  await page.screenshot({ path: join(DIR, `sheet-${i + 1}.png`), fullPage: true });
}
await b.close();
