// Read-only look at P1 while fixing Relief's 14 Nov list: the current step (Fix) and the Guess step (the first, done dot,
// view only) at the given sizes. Never presses Run, Check, Save, Submit, Next or an answer. Tour dismissed with Esc only.
// SIZES=1920x1080,1440x900 LANGS=en,th STEPS=current,guess node look.mjs
import { createRequire } from 'node:module';
import fs from 'node:fs';
const require = createRequire('D:/prototype1/platform/package.json');
const { chromium } = require('@playwright/test');
const OUT = process.env.OUT || 'C:/Users/wee__/AppData/Local/Temp/claude/rescore/P1-fix';
fs.mkdirSync(OUT, { recursive: true });
const BASE = process.env.BASE || 'http://127.0.0.1:5175';
const LESSON = '/learn/lesson/f1600000-0000-4000-8000-000000000101?course=d1000000-0000-4000-8000-000000000006&unit=e1600000-0000-4000-8000-000000000001';
const SIZES = (process.env.SIZES || '1920x1080,1440x900').split(',').map(s => s.split('x').map(Number));
const LANGS = (process.env.LANGS || 'en').split(',');
const STEPS = (process.env.STEPS || 'current,guess').split(',');
const FULL = !!process.env.FULL;
const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
const page = await ctx.newPage();
await page.goto(`${BASE}/login`); await page.waitForTimeout(1500);
const open = page.locator('[data-journey-sign-in]'); if (await open.isVisible().catch(() => false)) await open.click();
const kind = page.locator('.auth-kind button'); if (await kind.count()) await kind.nth(0).click();
await page.locator('#login-identifier').fill('demo.student.ready');
await page.locator('#login-password').fill('LocalDemo!2026');
await page.locator('form .auth-primary').click();
await page.waitForURL('**/learn**', { timeout: 30000 }); await page.waitForTimeout(1500);
for (const lang of LANGS) {
  await page.evaluate((l) => localStorage.setItem('algorithmics.language', l), lang);
  for (const step of STEPS) {
    for (const [w, h] of SIZES) {
      await page.setViewportSize({ width: w, height: h });
      await page.goto(`${BASE}${LESSON}`); await page.waitForTimeout(6500);
      if (await page.locator('section.page-tour').isVisible().catch(() => false)) { await page.keyboard.press('Escape'); await page.waitForTimeout(500); }
      if (step === 'guess') {
        const node = page.locator('.kit-topbar .kit-step-node:visible').first();
        if (!(await node.count())) { console.log(`${lang}-${w}x${h}-guess: no step node in view, skipped`); continue; }
        await node.click(); await page.waitForTimeout(2500);
      }
      const name = `${lang}-${w}x${h}-${step}`;
      await page.screenshot({ path: `${OUT}/${name}.png`, fullPage: FULL });
      const m = await page.evaluate(() => {
        const R = (el) => { if (!el) return null; const r = el.getBoundingClientRect(); return [Math.round(r.left), Math.round(r.top), Math.round(r.width), Math.round(r.height)]; };
        const zones = [...document.querySelectorAll('.kit-workspace-zone')].map(z => { const b = z.querySelector('.kit-zone-body'); return { zone: z.dataset.zone, box: R(z), body: b && { sh: b.scrollHeight, ch: b.clientHeight } }; });
        // Text under the design floor: line height under 1.5 (1.35 for headings) or size under 16 px, visible leaf text only.
        const low = []; const small = []; const tiny = []; const seen = new Set();
        for (const el of document.querySelectorAll('main *, .kit-topbar *')) {
          const own = [...el.childNodes].some(n => n.nodeType === 3 && n.textContent.trim()); if (!own) continue;
          const r = el.getBoundingClientRect(); if (!r.width || !r.height || el.closest('.blocklySvg, svg, [aria-hidden=true]')) continue;
          const cs = getComputedStyle(el); if (cs.visibility === 'hidden' || cs.clipPath === 'inset(50%)') continue;
          const fs = parseFloat(cs.fontSize); const lh = cs.lineHeight === 'normal' ? 1.2 : parseFloat(cs.lineHeight) / fs;
          const head = /^H[1-6]$/.test(el.tagName); const text = el.textContent.trim().slice(0, 24); const key = text + el.className;
          if (seen.has(key)) continue; seen.add(key);
          if (lh < (head ? 1.35 : 1.5) - 0.01) low.push(`${text} ${lh.toFixed(2)}`);
          if (fs < 15.5) small.push(`${text} ${fs}px`);
          for (const b of [el.closest('button, a, [role=tab], summary, select')].filter(Boolean)) { const br = b.getBoundingClientRect(); if (br.height < 47.5 || br.width < 47.5) tiny.push(`${b.textContent.trim().slice(0, 20)} ${Math.round(br.width)}x${Math.round(br.height)}`); }
        }
        return { low, small, tiny: [...new Set(tiny)], canvas: R(document.querySelector('.kit-stage-canvas')), traceFoot: R(document.querySelector('.lf-trace-foot')), replay: R(document.querySelector('.pc-replay, .py-runner-controls')), zones };
      });
      console.log(name, JSON.stringify(m));
    }
  }
}
await browser.close();
