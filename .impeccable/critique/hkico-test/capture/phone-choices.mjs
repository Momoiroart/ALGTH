import { createRequire } from 'node:module';
const require = createRequire('D:/prototype1/platform/package.json');
const { chromium } = require('@playwright/test');
const b = await chromium.launch(); const p = await (await b.newContext({ viewport: { width: 375, height: 812 } })).newPage();
for (const lang of ['th','en']) {
  await p.goto(`http://127.0.0.1:5188/synthetic-hkico-test.html?lang=${lang}`); await p.waitForTimeout(2500);
  for (let i = 1; i < 4; i++) { await p.locator('.lf-dock [data-main-action]').click(); await p.waitForTimeout(500); }
  await p.waitForTimeout(1000);
  const a = p.locator('.lf-answer').first(); await a.scrollIntoViewIfNeeded();
  await a.screenshot({ path: `shots/375x812-${lang}-q4-choices.png` });
  console.log(lang, await p.evaluate(() => [...document.querySelectorAll('.lf-answer .py-option-media')].map(e => Math.round(e.getBoundingClientRect().width)).join(',')));
}
await b.close();
