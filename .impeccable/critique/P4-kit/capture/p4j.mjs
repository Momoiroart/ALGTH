// P4-j (SelectField, TimeField, NumberField, MeetingList; GPT REQUEST 19 Nov 21:04) self-score capture on the kit page.
// Usage: node p4j.mjs [port=5191]  (vite dev in platform/apps/web; kit.html needs no sign-in and no database)
// Every view: the P4-j piece picture + facts (target sizes, reading size/leading, overflow, number box states).
// Views: 1920x1080, 1536x753, 1440x900, 1366x657, 1366x657 at 110%, 1280x609, 768x1024, 390x844, 375x812; TH + EN;
// dark at 1440 and 390.
import { createRequire } from 'node:module';
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const { chromium } = createRequire('D:/prototype1/platform/package.json')('@playwright/test');
const port = process.argv[2] || '5191';
const OUT = join(dirname(fileURLToPath(import.meta.url)), 'shots-p4j'); mkdirSync(OUT, { recursive: true });
const views = [[1920, 1080], [1536, 753], [1440, 900], [1366, 657], [1366, 657, 1.1], [1280, 609], [768, 1024], [390, 844], [375, 812], [1440, 900, 1, 'dark'], [390, 844, 1, 'dark']];
const browser = await chromium.launch(); const all = [];
for (const [w, h, z = 1, theme = 'light'] of views) for (const lang of ['en', 'th']) {
  const size = (z === 1 ? `${w}x${h}` : `${w}x${h}z${Math.round(z * 100)}`) + (theme === 'dark' ? 'd' : '');
  const context = await browser.newContext({ viewport: { width: Math.round(w / z), height: Math.round(h / z) }, deviceScaleFactor: z, colorScheme: theme });
  const page = await context.newPage(); const errors = []; page.on('pageerror', e => errors.push(String(e)));
  await page.goto(`http://127.0.0.1:${port}/kit.html?lang=${lang}`, { waitUntil: 'networkidle' });
  if (theme === 'dark') { await page.evaluate(() => { document.documentElement.dataset.theme = 'dark'; }); await page.waitForTimeout(300); }
  await page.evaluate(() => document.fonts.ready);
  const piece = page.locator('#p4j'); await piece.scrollIntoViewIfNeeded(); await page.waitForTimeout(300);
  await piece.screenshot({ path: `${OUT}/p4j-${size}-${lang}.png` });
  const facts = await page.evaluate(() => {
    const root = document.getElementById('p4j'), ours = root.querySelector('.kit-wz-meetings').closest('.kp-stack');
    const box = el => { const r = el.getBoundingClientRect(); return [Math.round(r.width), Math.round(r.height)]; };
    const read = el => { const s = getComputedStyle(el); return [el.className || el.tagName, s.fontSize, +(parseFloat(s.lineHeight) / parseFloat(s.fontSize)).toFixed(2)]; };
    const right = ours.getBoundingClientRect().right;
    return {
      targets: [...ours.querySelectorAll('select,input,button')].map(box),
      reading: [...ours.querySelectorAll('.kit-wz-help,.kit-wz-unit,.kit-wz-meet-line,.kit-wz-meet-more,td,th')].map(read)
        .filter((r, i, a) => a.findIndex(x => x[0] === r[0]) === i),
      outside: [...ours.querySelectorAll('*')].filter(e => e.getBoundingClientRect().right > right + 1).map(e => e.tagName),
    };
  });
  // States: 45 typed (problem shown, + off, plan keeps 12), then 40 (+ off), then − to 39 (both on).
  const input = page.locator('#p4j input[data-number]'), less = page.locator('#p4j .kit-wz-step-btn').nth(0), more = page.locator('#p4j .kit-wz-step-btn').nth(1);
  await input.fill('45'); const error45 = await page.locator('#p4j .kit-wz-field-error').count(), plan45 = await page.locator('#p4j .kit-wz-meet-line').textContent();
  if (size === '390x844' || size === '1440x900') await piece.screenshot({ path: `${OUT}/p4j-${size}-${lang}-error.png` });
  await input.fill('40'); const moreOff40 = await more.isDisabled(); await less.click(); const after = await input.inputValue();
  await page.locator('#p4j select').first().focus();
  if (size === '390x844') await page.locator('#p4j .kit-wz-field').first().screenshot({ path: `${OUT}/p4j-${size}-${lang}-focus.png` });
  const ring = await page.evaluate(() => getComputedStyle(document.activeElement).outlineStyle + ' ' + getComputedStyle(document.activeElement).outlineWidth);
  const row = { size, lang, ...facts, error45, plan45, moreOff40, lessFrom40: after, focusRing: ring, errors };
  all.push(row); console.log(JSON.stringify({ size, lang, minTarget: Math.min(...facts.targets.map(t => t[1])), outside: facts.outside.length, error45, moreOff40, lessFrom40: after, ring, errors: errors.length }));
  await context.close();
}
writeFileSync(`${OUT}/p4j-facts.json`, JSON.stringify(all, null, 1));
await browser.close();
