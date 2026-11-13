// Puts the pictures of one view (language x size x mode) side by side in one sheet, so each view is looked at in one go.
// Input: the s-self-capture.cjs folder (names like en-1440x900-live-2-student.png). Read-only on the app.
const { chromium } = require('D:/prototype1/.worktrees/claude-sleep1109-hkico/platform/node_modules/@playwright/test');
const fs = require('fs');
const path = require('path');
const dir = process.env.IN || 'C:/Users/wee__/AppData/Local/Temp/claude/s-self';
const out = process.env.OUT || path.join(dir, 'sheets');
fs.mkdirSync(out, { recursive: true });
(async () => {
  const browser = await chromium.launch();
  const all = fs.readdirSync(dir).filter(f => /^(en|th)-.+-\d-\w+\.png$/.test(f));
  const views = [...new Set(all.map(f => f.replace(/-\d-\w+\.png$/, '')))].sort();
  for (const view of views) {
    const files = all.filter(f => f.replace(/-\d-\w+\.png$/, '') === view).sort();
    const w = Number(view.split('-')[1].split('x')[0]);
    const narrow = w <= 768;
    const cols = narrow ? files.length : 2;
    const cell = narrow ? 400 : 860;
    const html = `<body style="margin:0;background:#777;display:grid;grid-template-columns:repeat(${cols},${cell}px);gap:6px;font:14px sans-serif">${files.map(f => `<figure style="margin:0;background:#fff"><figcaption>${f}</figcaption><img style="width:${cell}px;display:block" src="data:image/png;base64,${fs.readFileSync(path.join(dir, f)).toString('base64')}"></figure>`).join('')}</body>`;
    const page = await browser.newPage({ viewport: { width: cols * (cell + 6), height: 400 } });
    await page.setContent(html);
    await page.screenshot({ path: path.join(out, `${view}.png`), fullPage: true });
    await page.close();
    console.log(view, files.length);
  }
  await browser.close();
})().catch(e => { console.error(e); process.exit(1); });
