// C2 follow-up: find a code block with the separate Zoom button inside real lessons (read-only: never presses Run,
// Check, Save, Submit or Next; steps are opened from their dots). Usage: node zoom-lesson.mjs [base]
import { createRequire } from 'node:module';
import fs from 'node:fs';
const { chromium } = createRequire('C:/prototype1/.worktrees/claude-base/platform/package.json')('@playwright/test');
const OUT = new URL('./shots/zoom-code/', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1');
fs.mkdirSync(OUT, { recursive: true });
const BASE = process.argv[2] ?? 'http://127.0.0.1:5193';
const LESSONS = (process.env.LESSONS ?? 'f1500000-0000-4000-8000-000000000101').split(',');
const browser = await chromium.launch();
const res = [];
for (const [w, h] of [[1440, 900], [375, 812]]) {
  const p = await browser.newPage({ viewport: { width: w, height: h } });
  const errors = []; p.on('pageerror', e => errors.push(String(e)));
  await p.goto(`${BASE}/login`); await p.waitForTimeout(1500);
  const open = p.locator('[data-journey-sign-in]'); if (await open.isVisible().catch(() => false)) await open.click();
  const kind = p.locator('.auth-kind button'); if (await kind.count()) await kind.nth(0).click();
  await p.locator('#login-identifier').fill('demo.student.ready'); await p.locator('#login-password').fill('LocalDemo!2026');
  await p.locator('form .auth-primary').click(); await p.waitForURL('**/learn**', { timeout: 30000 });
  for (const lesson of LESSONS) {
    await p.goto(`${BASE}/learn/lesson/${lesson}`); await p.waitForTimeout(4000);
    const id = `${lesson.slice(0, 5)}-${w}`;
    await p.screenshot({ path: `${OUT}probe-${id}.png` });
    const dots = await p.locator('.kit-step-node').count();
    let found = null;
    for (let i = 0; i < Math.max(1, dots) && !found; i++) {
      if (i > 0) { await p.locator('.kit-step-node').nth(i).evaluate(x => x.click()); await p.waitForTimeout(1500); }
      if (await p.locator('.kit-zoom-wrap[data-trigger=button]').count()) found = i + 1;
    }
    const r = { w, lesson, url: p.url(), dots, foundAtStep: found };
    if (found) {
      const wrap = p.locator('.kit-zoom-wrap[data-trigger=button]').first();
      await wrap.scrollIntoViewIfNeeded(); await p.waitForTimeout(400);
      r.nested = await p.evaluate(() => [...document.querySelectorAll('button')].filter(x => x.querySelector('[tabindex]:not([tabindex="-1"]),button,a[href],input,textarea,select')).length);
      r.btn = await wrap.locator('.kit-zoom-open').boundingBox();
      r.btnText = await wrap.locator('.kit-zoom-open').innerText();
      await p.screenshot({ path: `${OUT}lesson-${id}.png` });
      await wrap.locator('.kit-zoom-open').focus(); await p.keyboard.press('Enter'); await p.waitForTimeout(700);
      r.dialog = await p.locator('.kit-zoom-backdrop').count();
      await p.screenshot({ path: `${OUT}lesson-${id}-open.png` });
      await p.keyboard.press('Escape'); await p.waitForTimeout(300);
      r.focusBack = await p.evaluate(() => document.activeElement?.className);
    }
    r.errors = errors.slice(0, 3);
    res.push(r);
  }
  await p.close();
}
await browser.close();
fs.writeFileSync(`${OUT}lesson-report.json`, JSON.stringify(res, null, 2));
console.log(JSON.stringify(res, null, 1));
