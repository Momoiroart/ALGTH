// Coding Knight Level 3 "The crab cave" capture.
// Read-only on the kit demo: captures the full Level 2 player with seed beds and Plant action.
// Usage: node c4aCapture.mjs [base]   -> shots/*.png + report.json
import { createRequire } from 'node:module';
import fs from 'node:fs';
const { chromium } = createRequire('C:/prototype1/.worktrees/claude-ck-template/platform/package.json')('@playwright/test');
const BASE = process.argv[2] ?? 'http://127.0.0.1:5194';
const OUT = new URL('./shots/c4b/', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1');
fs.mkdirSync(OUT, { recursive: true });
const SIZES = [[1440, 900], [1366, 768], [390, 844], [375, 812]];
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
const report = [];

for (const [w, h] of SIZES) {
  for (const lang of ['en', 'th']) {
    await page.setViewportSize({ width: w, height: h });
    await page.goto(`${BASE}/kit.html?p=c4b&lang=${lang}`);
    await page.waitForTimeout(3000);
    const target = page.locator('.ck', { hasText: /Level 3|ด่านที่ 3/ });
    if (await target.count()) {
      await target.scrollIntoViewIfNeeded();
      await page.waitForTimeout(800);
    }
    await page.evaluate(l => { try { localStorage.setItem('algorithmics.language', l); } catch {} }, lang);

    const m = await page.evaluate(() => {
      const box = el => { if (!el) return null; const r = el.getBoundingClientRect(); return { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height) }; };
      const root = [...document.querySelectorAll('.ck')].find(el => /Level 3|ด่านที่ 3/.test(el.textContent)); const q = s => root?.querySelector(s); const zone = q('.kit-gamezone');
      const scene = q('.kit-gamezone-scene');
      const slot = q('.kit-gamezone-board-slot');
      const grid = q('.kit-grid');
      const dock = q('.kit-move-dock');
      const plantKey = q('.kit-move-key[data-key="torch"]');
      const bed = q('.kit-grid-tile[data-kind="crab"]');
      const stops = (root?.querySelectorAll('.kit-trail-stop') ?? []);
      const s = box(slot), g = box(grid);
      const gridInsideSlot = !!(s && g && g.x >= s.x && g.y >= s.y && (g.x + g.w) <= (s.x + s.w) && (g.y + g.h) <= (s.y + s.h));
      return {
        hasZone: !!zone,
        stopsCount: stops.length,
        hasTorchKey: !!plantKey,
        hasCrabTile: !!bed,
        gridInsideSlot,
        pageOverflowX: document.documentElement.scrollWidth - document.documentElement.clientWidth,
        scene: box(scene),
        dock: box(dock)
      };
    });

    const tag = `ck3-${lang}-${w}x${h}`;
    await page.screenshot({ path: `${OUT}${tag}.png` });
    report.push({ tag, ...m });
    console.log(tag, JSON.stringify(m));
  }
}

fs.writeFileSync(`${OUT}report.json`, JSON.stringify(report, null, 2));
await browser.close();
