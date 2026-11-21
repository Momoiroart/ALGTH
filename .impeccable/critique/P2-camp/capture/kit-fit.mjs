// P2 camp games: fit probe on the kit page (P2-b), every game x round (exam round opened) x box (stage 520 / phone 333 /
// small 318, all 340 px high) x TH/EN. Measures whether the board's content runs into the foot (Pong's line) or past the
// game, and shoots each round's ask and end state. Rounds are moved on with DOM clicks (dispatchEvent), so an overlap
// never stops the walk. Usage: node kit-fit.mjs <en|th> <tag>   env PORT (5197, vite dev of apps/web)
import { createRequire } from 'node:module';
import { mkdirSync, writeFileSync } from 'node:fs';
const { chromium } = createRequire('D:/prototype1/platform/package.json')('@playwright/test');
const [lang, tag] = process.argv.slice(2); const PORT = process.env.PORT || '5197';
const OUT = new URL('./shots/', import.meta.url).pathname.replace(/^\/(\w:)/, '$1'); mkdirSync(OUT, { recursive: true });
const b = await chromium.launch(); const page = await (await b.newContext({ viewport: { width: 1600, height: 1000 } })).newPage();
await page.goto(`http://127.0.0.1:${PORT}/kit.html?lang=${lang}`); await page.waitForTimeout(3000); await page.evaluate(() => document.fonts.ready);
const piece = page.locator('#p2b');
await piece.scrollIntoViewIfNeeded();
const controls = piece.locator('.kp-controls');
const games = await controls.first().locator('button').allTextContents();
// The last control button toggles the exam round open.
await controls.last().locator('button').last().click(); await page.waitForTimeout(300);
const facts = {};
const fit = (box) => box.evaluate(el => {
  const g = el.querySelector('.kit-play'); const gb = g.getBoundingClientRect();
  // Overlap = a board part's box crossing Pong's or his line's box (both axes), in px of height.
  const feet = [...g.querySelectorAll('.kit-play-line, .kit-play-pong')].map(e => e.getBoundingClientRect());
  const foot = { bottom: Math.max(...[...g.querySelectorAll('.kit-play-line, .kit-play-pong, .kit-play-act')].map(e => e.getBoundingClientRect().bottom)) };
  const parts = [...g.querySelectorAll('.kit-play-board > *, .kit-play-tiles > *, .kit-play-key, .kit-play-scene')].map(e => e.getBoundingClientRect()).filter(r => r.height);
  const top = Math.min(...parts.map(r => r.top));
  const chips = { bottom: Math.max(...[...g.querySelectorAll('.kit-game-chips, .kit-play-act')].map(e => e.getBoundingClientRect()).filter(r => r.top < gb.top + 70).map(r => r.bottom)) };
  const into = Math.max(0, ...parts.flatMap(r => feet.map(f => (r.right > f.left + 1 && r.left < f.right - 1) ? Math.min(r.bottom, f.bottom) - Math.max(r.top, f.top) : 0)));
  return { into: Math.round(into), overChips: Math.round(chips.bottom - top), past: Math.round(foot.bottom - gb.bottom) };
});
for (let gi = 0; gi < games.length; gi++) {
  await controls.first().locator('button').nth(gi).click(); await page.waitForTimeout(250);
  for (let bi = 0; bi < 3; bi++) {
    const box = piece.locator('.kp-game-box').nth(bi); const size = ['stage', 'phone', 'small'][bi];
    for (let r = 1; r <= 3; r++) {
      facts[`${games[gi]}/${size}/r${r}`] = await fit(box);
      if (bi && r === 3 || !bi) await box.screenshot({ path: `${OUT}/kit-${gi}-${size}-${lang}-r${r}-${tag}.png` });
      // Play the round: pick the first bin for each item, or the first tile (twice for a row), then Go.
      await box.evaluate(el => {
        const g = el.querySelector('.kit-play'); const mode = g.dataset.mode;
        const click = e => e && e.dispatchEvent(new MouseEvent('click', { bubbles: true }));
        if (mode === 'sort') g.querySelectorAll('.kit-play-item').forEach(i => click(i.querySelector('.kit-play-bin')));
        else click(g.querySelector('.kit-play-tile'));
      });
      await page.waitForTimeout(450);
      await box.evaluate(el => { const go = el.querySelector('.kit-play-act[data-go]'); go && go.dispatchEvent(new MouseEvent('click', { bubbles: true })); });
      await page.waitForTimeout(1700);
      const end = await fit(box); facts[`${games[gi]}/${size}/r${r}-end`] = end;
      if (!bi) await box.screenshot({ path: `${OUT}/kit-${gi}-${size}-${lang}-r${r}end-${tag}.png` });
      await box.evaluate(el => { const n = el.querySelector('.kit-game-next'); n && n.dispatchEvent(new MouseEvent('click', { bubbles: true })); });
      await page.waitForTimeout(600);
    }
  }
}
writeFileSync(`${OUT}/kitfit-${lang}-${tag}.json`, JSON.stringify(facts, null, 1));
const bad = Object.entries(facts).filter(([, v]) => v.into > 0 || v.overChips > 0 || v.past > 0);
console.log(lang, 'views', Object.keys(facts).length, 'bad', bad.length, JSON.stringify(bad.map(([k, v]) => `${k} into${v.into} chips${v.overChips} past${v.past}`)));
await b.close();
