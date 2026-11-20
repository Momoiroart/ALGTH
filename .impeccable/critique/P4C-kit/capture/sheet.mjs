// Contact sheet per size x language: the five P4·C kit pictures side by side (phones/tablet) or stacked (PC).
// Usage: node sheet.mjs <tag>
import { createRequire } from 'node:module';
import { mkdirSync, readFileSync } from 'node:fs';
const require = createRequire('C:/prototype1/.worktrees/claude-p4c-kit/platform/package.json');
const { chromium } = require('@playwright/test');
const tag = process.argv[2] ?? 'k2';
const dir = new URL('.', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1');
mkdirSync(`${dir}sheets`, { recursive: true });
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1400, height: 800 } });
for (const size of ['1440x900', '768x1024', '390x844']) for (const lang of ['en', 'th']) {
  const imgs = ['p4k', 'p4l', 'p4m', 'p4n', 'p4o'].map(p => `data:image/png;base64,${readFileSync(`${dir}shots/kit-${p}-${size}-${lang}-${tag}.png`).toString('base64')}`);
  const row = size !== '1440x900';
  await page.setContent(`<body style="margin:0;background:#bbb;display:flex;${row ? '' : 'flex-direction:column;'}gap:8px;align-items:flex-start;width:max-content">
    ${imgs.map(s => `<img src="${s}" style="display:block">`).join('')}</body>`);
  await page.waitForTimeout(200);
  await page.screenshot({ path: `${dir}sheets/sheet-${size}-${lang}-${tag}.png`, fullPage: true });
}
await browser.close();
console.log('ok');
