// Puts the pictures of one view side by side in one image, so each view can be looked at in one go.
const { chromium } = require('D:/prototype1/.worktrees/claude-sleep1109-hkico/platform/node_modules/@playwright/test');
const fs = require('fs');
const dir = 'C:/Users/wee__/AppData/Local/Temp/claude/s-shots';
const out = 'C:/Users/wee__/AppData/Local/Temp/claude/s-montage';
fs.mkdirSync(out, { recursive: true });
(async () => {
  const browser = await chromium.launch();
  const names = [...new Set(fs.readdirSync(dir).filter(f => f.endsWith('.png')).map(f => f.replace(/-\d-\w+\.png$/, '')))];
  for (const name of names) {
    const files = fs.readdirSync(dir).filter(f => f.startsWith(name + '-') && /^\D*-\d+-\w+-\d-\w+\.png$/.test(f.replace(name, 'x-0-y'))).sort();
    const w = Number(name.split('-')[1]);
    const cols = files.length;
    const cell = w <= 768 ? 420 : 900;
    const html = `<body style="margin:0;background:#888;display:grid;grid-template-columns:repeat(${w <= 768 ? cols : 2},${cell}px);gap:6px;font:14px sans-serif">${files.map(f => `<figure style="margin:0;background:#fff"><figcaption>${f}</figcaption><img style="width:${cell}px;display:block" src="data:image/png;base64,${fs.readFileSync(`${dir}/${f}`).toString('base64')}"></figure>`).join('')}</body>`;
    const page = await browser.newPage({ viewport: { width: (w <= 768 ? cols : 2) * (cell + 6), height: 400 } });
    await page.setContent(html);
    await page.screenshot({ path: `${out}/${name}.png`, fullPage: true });
    await page.close();
    console.log(name, files.length);
  }
  await browser.close();
})().catch(e => { console.error(e); process.exit(1); });
