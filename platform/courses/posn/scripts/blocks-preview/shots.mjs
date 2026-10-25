// Pictures of the block preview page (served on :5181) at PC, tablet and phone width, plus a check that no picture
// is wider than its box. Usage: node courses/posn/scripts/blocks-preview/shots.mjs <out dir>
import { chromium } from 'playwright';
import { mkdirSync } from 'node:fs';

const out = process.argv[2] ?? 'blocks-preview-shots';
mkdirSync(out, { recursive: true });
const browser = await chromium.launch();
for (const [name, width, height] of [['pc', 1440, 900], ['tablet', 820, 1180], ['phone', 360, 800]]) {
  const page = await browser.newPage({ viewport: { width, height } });
  await page.goto('http://127.0.0.1:5181/');
  await page.waitForSelector('.block-view svg.blocklySvg');
  const report = await page.evaluate(() => ({
    sideways: document.documentElement.scrollWidth > innerWidth,
    pictures: [...document.querySelectorAll('.block-view-picture')].map(box => {
      const svg = box.querySelector('.blocklyBlockCanvas').getBoundingClientRect(); const own = box.getBoundingClientRect();
      return { look: box.parentElement.dataset.look, fits: svg.left >= own.left - 1 && svg.right <= own.right + 1 && svg.bottom <= own.bottom + 1, height: Math.round(own.height) };
    }),
    caption: document.querySelector('.block-view figcaption').textContent,
    stages: [...document.querySelectorAll('.sprite-stage svg')].map(svg => { const own = svg.getBoundingClientRect(); return { fits: own.right <= innerWidth, width: Math.round(own.width) }; }),
  }));
  console.log(name, JSON.stringify(report));
  await page.screenshot({ path: `${out}/${name}.png`, fullPage: true });
  await page.close();
}
await browser.close();
