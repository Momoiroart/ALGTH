import { createRequire } from 'node:module';
const { chromium } = createRequire('C:/prototype1/.worktrees/claude-ck-template/platform/package.json')('@playwright/test');
import fs from 'node:fs';

const OUT = '.impeccable/critique/C4/shots/final-gate';
if (!fs.existsSync(OUT)) fs.mkdirSync(OUT, { recursive: true });

const BASE = 'http://127.0.0.1:5198/kit.html';
const LESSONS = ['c4l1', 'c4a', 'c4b', 'c4c', 'c4d']; // L1, L2, L3, L4, L5
const VIEWPORTS = [
  { name: 'desktop', width: 1440, height: 900 },
  { name: 'phone', width: 390, height: 844 },
  { name: '2k', width: 2560, height: 1440 }
];
const LANGS = ['en', 'th'];

const browser = await chromium.launch();

for (const lang of LANGS) {
  for (const vp of VIEWPORTS) {
    const page = await browser.newPage({ viewport: { width: vp.width, height: vp.height } });
    for (const slug of LESSONS) {
      await page.goto(`${BASE}?p=${slug}&lang=${lang}`);
      const article = page.locator(`article#${slug}`);
      await article.locator('.ck-level').waitFor();
      // Wait for any animations to settle
      await page.waitForTimeout(1000);

      const tag = `${slug}-${lang}-${vp.name}`;
      await article.screenshot({ path: `${OUT}/${tag}.png` });
      console.log(`Captured ${tag}`);
    }
    await page.close();
  }
}

// Special check for Space key in L4 and L5
for (const [slug, lang] of [['c4c', 'en'], ['c4d', 'th']]) {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  await page.goto(`${BASE}?p=${slug}&lang=${lang}`);
  const article = page.locator(`article#${slug}`);
  await article.locator('.ck-level').waitFor();

  // Press space
  await page.keyboard.press(' ');
  await page.waitForTimeout(500);

  const tag = `space-check-${slug}-${lang}`;
  await article.screenshot({ path: `${OUT}/${tag}.png` });

  // Get queued program steps to verify
  const steps = await article.locator('.kit-program-strip li span').allInnerTexts();
  console.log(`Space check ${slug} [${lang}]: [${steps.join(', ')}]`);

  await page.close();
}

await browser.close();
