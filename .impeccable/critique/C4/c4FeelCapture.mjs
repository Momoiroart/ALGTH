// Coding Knight L1-L3 Game-Feel Capture: captures living background, Kit action clips, and cavern theme.
import { createRequire } from 'node:module';
import fs from 'node:fs';
const { chromium } = createRequire('C:/prototype1/.worktrees/claude-ck-template/platform/package.json')('@playwright/test');
const BASE = process.argv[2] ?? 'http://127.0.0.1:5194';
const OUT = new URL('./shots/feel/', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1');
fs.mkdirSync(OUT, { recursive: true });

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
const report = [];

for (const lang of ['en', 'th']) {
  for (const [w, h] of [[1440, 900], [375, 812]]) {
    await page.setViewportSize({ width: w, height: h });

    // 1. Level 2: test plant action beat
    await page.goto(`${BASE}/kit.html?p=c4a&lang=${lang}`);
    await page.waitForTimeout(2000);
    const l2 = page.locator('.ck', { hasText: /Level 2|ด่านที่ 2/ });
    if (await l2.count()) {
      await l2.scrollIntoViewIfNeeded();
      await page.waitForTimeout(500);
      // Tap right twice to stand on the seed bed at (2,0)
      const rBtn = l2.locator('.kit-move-key[data-key="right"]');
      await rBtn.click(); await page.waitForTimeout(250);
      await rBtn.click(); await page.waitForTimeout(250);
      // Press Plant button!
      const pBtn = l2.locator('.kit-move-key[data-key="plant"]');
      await pBtn.click();
      await page.waitForTimeout(800); // action contact (667ms) + sprout frame
      const nameL2 = `feel-l2-sprout-${lang}-${w}x${h}`;
      await l2.screenshot({ path: `${OUT}${nameL2}.png` });
      await page.waitForTimeout(450); // sprout resolves to full palm/flower/well
      await l2.screenshot({ path: `${OUT}feel-l2-grown-${lang}-${w}x${h}.png` });
      console.log(nameL2, 'captured');
    }

    // 2. Level 3: test cave theme and torch action beat
    await page.goto(`${BASE}/kit.html?p=c4b&lang=${lang}`);
    await page.waitForTimeout(2000);
    const l3 = page.locator('.ck', { hasText: /Level 3|ด่านที่ 3/ });
    if (await l3.count()) {
      await l3.scrollIntoViewIfNeeded();
      await page.waitForTimeout(500);
      // Tap right once to stand adjacent to crab at (2,0)
      const rBtn = l3.locator('.kit-move-key[data-key="right"]');
      await rBtn.click(); await page.waitForTimeout(250);
      // Press Torch button!
      const tBtn = l3.locator('.kit-move-key[data-key="torch"]');
      await tBtn.click();
      await page.waitForTimeout(150); // capture during torch animation!
      const nameL3 = `feel-l3-torch-${lang}-${w}x${h}`;
      await l3.screenshot({ path: `${OUT}${nameL3}.png` });
      console.log(nameL3, 'captured');
    }
  }
}

await browser.close();
console.log('Game-feel capture complete.');
