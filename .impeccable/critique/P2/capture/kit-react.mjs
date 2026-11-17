// P2 round 4: the game on the kit page (local dev only) at the stage's 340 px height and at the game's width on a 375 and
// a 360 phone, with a lesson Check played on Pong (the kit's "Check" buttons send what the lesson's Check sends). A render
// only: the kit page has no account and no database. Usage: node kit-react.mjs <en|th>
import { createRequire } from 'node:module';
const require = createRequire('D:/prototype1/platform/package.json');
const { chromium } = require('@playwright/test');
const [lang = 'en'] = process.argv.slice(2);
const OUT = 'D:/prototype1/.worktrees/claude-sleep1109-hkico/.impeccable/critique/P2/capture/shots';
const browser = await chromium.launch();
const page = await (await browser.newContext({ viewport: { width: 1440, height: 1000 } })).newPage();
await page.goto(`http://127.0.0.1:5175/kit.html?lang=${lang}`);
await page.waitForTimeout(2500);
const piece = page.locator('#p2a');
await piece.scrollIntoViewIfNeeded();
const figures = piece.locator('.kp-game-figure');
const sizes = ['stage', 'phone', 'small'];
const button = (n) => piece.locator('.kp-controls button').nth(n);
const facts = [];
const measure = async (state) => {
  for (let i = 0; i < sizes.length; i += 1) {
    const figure = figures.nth(i);
    await figure.screenshot({ path: `${OUT}/kit-${state}-${sizes[i]}-${lang}.png` });
    facts.push([state, sizes[i], await figure.locator('.kit-game').evaluate((el) => {
      const r = (e) => e?.getBoundingClientRect();
      const hit = (a, b) => (a && b && a.width && b.width ? Math.round(Math.max(0, Math.min(a.right, b.right) - Math.max(a.left, b.left)) * Math.max(0, Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top))) : 0);
      const lines = (e) => { if (!e) return 0; const range = document.createRange(); range.selectNodeContents(e); return new Set([...range.getClientRects()].filter((x) => x.width > 1).map((x) => Math.round(x.top))).size; };
      const text = (e) => { const range = document.createRange(); range.selectNodeContents(e); return range.getBoundingClientRect(); };
      // Relief r3 #1: a ghost row's dashed edge past its card's inner edge (px; > 0 = runs over the border), and its text past the row.
      const miss = [...el.querySelectorAll('.kit-game-row[data-state=miss]')].map((row) => {
        const card = r(row.closest('.kit-game-card')); const box = r(row); const val = text(row.querySelector('.kit-game-val'));
        return `over ${Math.round(box.right - (card.right - 2))} text ${Math.round(val.right - (box.right - 2))} lines ${lines(row.querySelector('.kit-game-val'))}`;
      });
      const game = r(el); const line = r(el.querySelector('.kit-game-line'));
      const pong = r(el.querySelector('.kit-game-pong')); const result = r(el.querySelector('.kit-game-result')); const next = r(el.querySelector('.kit-game-next'));
      // The grid's own rows: a chips row squeezed under its 30 px (round 4 self-check: it fell to 0 and the pick tab
      // covered the chips while the scroll still read 0).
      // The grid (and its scroll) is the play box inside the container section.
      const play = el.querySelector('.kit-game-play') ?? el; const cs = getComputedStyle(play);
      const tracks = cs.gridTemplateRows.split(' ').map((v) => Math.round(parseFloat(v))).join('/');
      return [`game ${Math.round(game.width)}x${Math.round(game.height)}`, `scroll ${play.scrollHeight - play.clientHeight}`, `tracks ${tracks}`, `gap ${cs.rowGap} pad ${cs.padding}`,
        `lineBelow ${line ? Math.round(line.bottom - game.bottom) : '-'}`, `lineH ${Math.round(line?.height ?? 0)}`,
        `react ${el.dataset.react ?? '-'}`, `heights chips ${Math.round(r(el.querySelector('.kit-game-chips')).height)} cards ${[...el.querySelectorAll('.kit-game-card')].map((c) => Math.round(r(c).height)).join('/')} yard ${Math.round(r(el.querySelector('.kit-game-yard')).height)}`, `miss [${miss.join('; ')}]`,
        `result/pong ${hit(result, pong)} result/next ${hit(result, next)} line/next ${hit(line, next)} line/pong ${hit(line, pong)}`,
        `resultLines ${lines(el.querySelector('.kit-game-result'))}`,
        `pongX ${pong ? Math.round(pong.left - game.left) : '-'}..${pong ? Math.round(pong.right - game.left) : '-'} of ${Math.round(game.width)}`].join(' ');
    })]);
  }
};
const tap = async (side) => { for (let i = 0; i < sizes.length; i += 1) await figures.nth(i).locator(`.kit-game-card[data-side=${side}]`).click(); };
const next = async () => { for (let i = 0; i < sizes.length; i += 1) await figures.nth(i).locator('.kit-game-next').click(); };
await tap('own'); await page.waitForTimeout(2600);
await measure('1-right');
await next(); await page.waitForTimeout(700);
await tap('own'); await page.waitForTimeout(3000);
await measure('2-wrong');
await button(1).click(); await page.waitForTimeout(900);
await measure('3-check-wrong');
await next(); await page.waitForTimeout(700);
await measure('4-round3');
await button(1).click(); await page.waitForTimeout(900);
await measure('5-round3-check');
await button(2).click(); await page.waitForTimeout(900);
await measure('6-round3-shown');
// Round 3 open (the kit's switch; in a lesson it opens after a right Challenge Check): play all three rounds right.
await button(3).click(); await page.waitForTimeout(900);
await tap('own'); await page.waitForTimeout(2600); await next(); await page.waitForTimeout(700);
await tap('shared'); await page.waitForTimeout(3200); await next(); await page.waitForTimeout(700);
await tap('shared'); await page.waitForTimeout(3200);
await measure('7-round3-open');
for (const f of facts) console.log(f.join(' | '));
await browser.close();
