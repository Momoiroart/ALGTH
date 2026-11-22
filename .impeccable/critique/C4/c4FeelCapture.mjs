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
    const candidatesL2 = page.locator('main .ck').filter({ hasText: /Level 2|ด่านที่ 2/ });
    const l2 = candidatesL2.last();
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
    const candidatesL3 = page.locator('main .ck').filter({ hasText: /Level 3|ด่านที่ 3/ });
    const l3 = candidatesL3.last();
    if (await l3.count()) {
      await l3.scrollIntoViewIfNeeded();
      await page.waitForTimeout(500);
      // Finish stage 1 using the actual controls so stage 2 unlocks; P.X..F takes R, Torch, R, R, R.
      const firstRight = l3.locator('.kit-move-key[data-key="right"]');
      await firstRight.click();
      await l3.locator('.kit-move-key[data-key="torch"]').click();
      await firstRight.click(); await firstRight.click(); await firstRight.click(); await firstRight.click();
      await page.waitForTimeout(300);
      await l3.locator('.ck-after button[data-main]').click();
      await page.waitForTimeout(300);
      // Stage 2: F...X...P. Kit starts at x=8; walk left three cells to x=5, adjacent to the crab at x=4.
      const stage2 = l3.locator('.kit-trail-stop').nth(1);
      await stage2.click(); await page.waitForTimeout(250);
      const lBtn = l3.locator('.kit-move-key[data-key="left"]');
      await lBtn.click(); await lBtn.click(); await lBtn.click();
      // Torch wind-up, exact contact frame, full 24-frame end.
      const tBtn = l3.locator('.kit-move-key[data-key="torch"]');
      await tBtn.click();
      const nameL3 = `feel-l3-torch-${lang}-${w}x${h}`;
      await page.waitForTimeout(250); // wind-up frame
      await l3.screenshot({ path: `${OUT}timeline-torch-${lang}-${w}x${h}-250ms.png` });
      await page.waitForTimeout(833 - 250); // torch contact frame 10/12fps
      await l3.screenshot({ path: `${OUT}timeline-torch-${lang}-${w}x${h}-contact.png` });
      await page.waitForTimeout(2000 - 833); // 24-frame strip ends
      console.log(nameL3, 'captured');
    }
  }
}

await browser.close();
console.log('Game-feel capture complete.');
