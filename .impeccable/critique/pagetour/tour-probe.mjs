// PageTour geometry probe (Relief REVIEW 18 Nov 17:30, rebuilt from TEAM_CHAT 83030-83035). Geometry only: no answers typed,
// every write to the API (anything but GET/HEAD/OPTIONS on rest/functions) is answered 204 here and never reaches the DB.
// Cases per size x language: wheel (the page must not move after the wheel settles, no late tour), still (auto tour, no
// scroll), touch (… then ? opens the tour, 48 px), keyboard (Next has focus, Enter steps, Escape closes).
import { createRequire } from 'node:module';
import fs from 'node:fs';
const { chromium } = createRequire('D:/prototype1/platform/package.json')('@playwright/test');
const BASE = process.env.BASE || 'http://127.0.0.1:5176';
const LESSON = process.env.LESSON; // e.g. /learn/lesson/<id>
const OUT = process.env.OUT; if (OUT) fs.mkdirSync(OUT, { recursive: true });
const SIZES = (process.env.SIZES || '768x1024,390x844').split(',');
const LANGS = (process.env.LANGS || 'th,en').split(',');
const CASES = (process.env.CASES || 'wheel,still,touch,keys').split(',');
const blocked = [];
const b = await chromium.launch();
async function signIn(ctx, lang) {
  const page = await ctx.newPage();
  await page.route(/\/rest\/v1\/|\/functions\/v1\//, route => {
    const req = route.request();
    if (['GET', 'HEAD', 'OPTIONS'].includes(req.method())) return route.continue();
    if (/\/rpc\/(get_|platform_health)/.test(new URL(req.url()).pathname)) return route.continue();
    blocked.push(`${req.method()} ${new URL(req.url()).pathname}`); return route.fulfill({ status: 204, body: '' });
  });
  await page.goto(`${BASE}/login`); await page.waitForTimeout(1500);
  const open = page.locator('[data-journey-sign-in]'); if (await open.isVisible().catch(() => false)) await open.click();
  const kind = page.locator('.auth-kind button'); if (await kind.count()) await kind.nth(0).click();
  await page.locator('#login-identifier').fill('demo.student.ready');
  await page.locator('#login-password').fill('LocalDemo!2026');
  await page.locator('form .auth-primary').click();
  await page.waitForURL('**/learn**', { timeout: 30000 });
  await page.evaluate(l => localStorage.setItem('algorithmics.language', l), lang);
  return page;
}
const tourState = page => page.evaluate(() => {
  const card = document.querySelector('section.page-tour');
  return { open: !!card, count: card?.querySelector('.page-tour-count')?.textContent ?? null, y: Math.round(scrollY),
    active: document.activeElement?.textContent?.trim().slice(0, 24) ?? null,
    busy: [...document.querySelectorAll('[aria-busy="true"]')].map(n => Math.round(n.getBoundingClientRect().top)) };
});
const rows = [];
for (const size of SIZES) for (const lang of LANGS) {
  const [w, h] = size.split('x').map(Number);
  for (const kase of CASES) {
    if (kase === 'touch' && w > 1024) continue;
    const touch = kase === 'touch';
    const dsf = Number(process.env.DSF || 1); const ctx = await b.newContext({ viewport: { width: Math.round(w / dsf), height: Math.round(h / dsf) }, deviceScaleFactor: dsf, hasTouch: touch, isMobile: touch && w < 1024 });
    const page = await signIn(ctx, lang);
    await page.goto(`${BASE}${LESSON}`); await page.waitForTimeout(1500);
    const row = { size, lang, case: kase };
    if (kase === 'wheel') {
      await page.mouse.move(w / 2, h / 2); await page.mouse.wheel(0, 480); await page.waitForTimeout(900);
      const asked = await tourState(page); await page.waitForTimeout(9000); const late = await tourState(page);
      Object.assign(row, { tourAtWheel: asked.open, yAfterWheel: asked.y, yLater: late.y, moved: late.y !== asked.y, tourLater: late.open, openedLate: late.open && !asked.open, busy: late.busy });
    } else if (kase === 'still') {
      await page.waitForTimeout(9000); const s = await tourState(page);
      Object.assign(row, { tour: s.open, count: s.count, y: s.y, busy: s.busy });
      if (OUT) await page.screenshot({ path: `${OUT}/${size}${process.env.DSF ? "z" + process.env.DSF * 100 : ""}-${lang}-tour-auto.png` });
    } else if (kase === 'touch') {
      await page.waitForTimeout(6000);
      const before = await tourState(page);
      if (before.open) await page.locator('section.page-tour button').first().tap();
      const more = page.locator('.lesson-more > summary').first();
      if (await more.isVisible().catch(() => false)) await more.tap();
      const help = page.locator('.page-tour-help').first(); const box = await help.boundingBox().catch(() => null);
      if (box) await help.tap(); await page.waitForTimeout(800);
      const s = await tourState(page);
      Object.assign(row, { autoBefore: before.open, help: box && `${Math.round(box.width)}x${Math.round(box.height)}`, tour: s.open, count: s.count });
      if (OUT && s.open) await page.screenshot({ path: `${OUT}/${size}-${lang}-tour-help.png` });
    } else if (kase === 'keys') {
      await page.waitForTimeout(9000); const s = await tourState(page);
      row.auto = s.open; row.focus = s.active;
      if (!s.open) { // open from the ? help with the keyboard: … summary, then ?
        await page.locator('.lesson-more > summary').first().focus().catch(() => undefined); await page.keyboard.press('Enter');
        await page.locator('.page-tour-help').first().focus().catch(() => undefined); await page.keyboard.press('Enter'); await page.waitForTimeout(600);
        const o = await tourState(page); row.opened = o.open; row.focus = o.active;
      }
      await page.keyboard.press('Enter'); await page.waitForTimeout(400); row.afterEnter = (await tourState(page)).count;
      await page.keyboard.press('Escape'); await page.waitForTimeout(500); const e = await tourState(page);
      row.afterEscape = e.open; row.focusAfter = e.active;
    }
    rows.push(row); console.log(JSON.stringify(row));
    await ctx.close();
  }
}
console.log('blocked writes (answered 204, never sent):', blocked.length, [...new Set(blocked)].join(' '));
if (OUT) fs.writeFileSync(`${OUT}/tour-probe.json`, JSON.stringify(rows, null, 2));
await b.close();
