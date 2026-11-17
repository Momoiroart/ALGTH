// One score-sheet picture per view: the full lesson page during the round 1 wrong Check, and under it the game in the five
// Check states (r1 ask, r1 look, r3 ask, r3 look, r3 right) at their real size, so a row that moved shows side by side.
// Usage: node sheet.mjs <width> <height> <en|th>   (after check.mjs at the same size)
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
const require = createRequire('D:/prototype1/platform/package.json');
const { chromium } = require('@playwright/test');
const [w, h, lang] = process.argv.slice(2);
const SHOTS = 'D:/prototype1/.worktrees/claude-sleep1109-hkico/.impeccable/critique/P2/capture/shots';
const v = `${w}x${h}-${lang}`;
// Round 6 adds r1-walk and r1-done (Relief 15 Nov 01:49 #1: one line height from ask to done).
const states = ['r1-ask', 'r1-check-look', 'r1-walk', 'r1-done', 'r3-ask', 'r3-check-look', 'r3-check-right'];
// Inlined as data URLs: a page set with setContent (about:blank) may not load file:// pictures.
const src = (f) => `data:image/png;base64,${readFileSync(`${SHOTS}/${f}`).toString('base64')}`;
const html = `<body style="margin:0;padding:12px;background:#fff;font:14px sans-serif">
<div>${v}: full page, round 1 wrong Check</div><img src="${src(`check-r1-check-look-${v}.png`)}" style="width:1200px;border:1px solid #888">
<div style="display:flex;flex-wrap:wrap;gap:10px;margin-top:10px;align-items:flex-start">${states.map((s) => `<figure style="margin:0"><figcaption>${s}</figcaption><img src="${src(`check-${s}-${v}-game.png`)}" style="border:1px solid #888"></figure>`).join('')}</div></body>`;
const browser = await chromium.launch();
const page = await (await browser.newContext({ viewport: { width: 1240, height: 400 } })).newPage();
await page.setContent(html, { waitUntil: 'load' });
await page.screenshot({ path: `${SHOTS}/sheet-check-${v}.png`, fullPage: true });
await browser.close();
console.log(`sheet-check-${v}.png`);
