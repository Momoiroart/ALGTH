// Part 1c: signed-in login matrix on the guarded local production build. Synthetic accounts only.
import { chromium } from '@playwright/test';
import { mkdirSync, writeFileSync } from 'node:fs';
const base = 'http://127.0.0.1:5235', out = new URL('./part1-matrix/', import.meta.url);
mkdirSync(out, { recursive: true });
const password = 'LocalDemo!2026';
// Student door at Tumtum's garden (stop 2); adult door at Mok's fog (stop 4): both redesigned friends are exercised.
const doors = {
  student: { stop: 2, friend: 'Tumtum', island: 'garden', accounts: ['demo.student.ready'], home: /\/learn$/, ready: '.student-home' },
  adult: { stop: 4, friend: 'Mok', island: 'fog', accounts: ['demo.parent.a@example.test', 'demo.teacher.a@example.test', 'demo.admin.a@example.test'], home: /\/(family|teach|admin)/, ready: 'main' },
};
const modes = (process.env.MODES || 'cold,warm,lite,reduced,failure').split(',');
const browser = await chromium.launch({ channel: 'msedge' });
const results = [];
async function run(door, locale, mode, account) {
  const d = doors[door], label = `${door}-${locale}-${mode}`;
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: mode === 'reduced' ? 'reduce' : 'no-preference' });
  await context.addInitScript(([lang, lite]) => { localStorage.setItem('algorithmics.language', lang); if (lite) localStorage.setItem('algth.lite', '1'); }, [locale, mode === 'lite']);
  const page = await context.newPage(); const errors = [];
  page.on('pageerror', e => errors.push(String(e)));
  page.on('console', m => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errors.push(m.text()); });
  const failRe = new RegExp(`/${d.island}(?:-[^/]+)?\\.glb$`);
  if (mode === 'failure') await page.route('**/*', r => failRe.test(new URL(r.request().url()).pathname) ? r.fulfill({ status: 503, body: 'synthetic failure' }) : r.continue());
  const record = { label, door, locale, mode, account: account.replace(/@.*/, '@…') };
  try {
    if (mode === 'warm') { await page.goto(base + '/login'); await page.waitForLoadState('networkidle'); }
    const t0 = Date.now(); await page.goto(base + '/login');
    const board = page.locator('.journey-board .journey-primary'); if (await board.isVisible().catch(() => false)) await board.click();
    if (mode === 'lite') await page.locator('.journey-lite-cards article').nth(d.stop).locator('button').first().click();
    else await page.locator('.journey-map button').nth(d.stop).click();
    if (mode === 'failure') await page.locator('.journey-canvas[data-stop-status="failed"]').waitFor({ timeout: 30_000 });
    else if (mode === 'reduced') { await page.locator('.journey-still').first().waitFor({ timeout: 30_000 }); record.stillSrc = (await page.locator('.journey-still img, img.journey-still').first().getAttribute('src').catch(() => null)); }
    else if (mode !== 'lite') await page.locator(`.journey-canvas[data-active-stop="${d.stop}"][data-stop-status="ready"]`).waitFor({ timeout: 30_000 });
    record.stopMs = Date.now() - t0;
    if (door === 'student') await page.locator('[data-journey-sign-in]').click();
    else await page.locator('.journey-doors .journey-door:not([data-journey-sign-in])').click();
    record.station = await page.locator('.boat-journey').getAttribute('data-station');
    const sheet = page.locator('.journey-login-place, .journey-signin-island figcaption').first();
    record.sheet = (await sheet.innerText()).replace(/\s+/g, ' ').trim();
    const formReady = await page.locator('#login-identifier').isVisible();
    await page.screenshot({ path: new URL(`${label}-form.png`, out).pathname.slice(1) });
    if (record.station !== String(d.stop)) throw new Error(`lost station ${d.stop} (got ${record.station})`);
    if (!formReady) throw new Error('sign-in form not usable');
    await page.locator('#login-identifier').fill(account); await page.locator('#login-password').fill(password);
    await page.locator('form .auth-primary').click();
    await page.waitForURL(d.home, { timeout: 25_000 }); await page.locator(d.ready).first().waitFor();
    record.landed = new URL(page.url()).pathname;
    await page.reload(); await page.waitForURL(d.home); await page.locator(d.ready).first().waitFor();
    record.afterReload = new URL(page.url()).pathname;
    await page.screenshot({ path: new URL(`${label}-home.png`, out).pathname.slice(1) });
    if (errors.length) throw new Error('browser errors: ' + errors.join(' | '));
    record.pass = true;
  } catch (e) {
    record.pass = false; record.error = String(e.message || e).slice(0, 300);
    await page.screenshot({ path: new URL(`${label}-error.png`, out).pathname.slice(1) }).catch(() => {});
  }
  results.push(record); console.log(JSON.stringify(record)); await context.close();
}
try {
  let adultIndex = 0;
  for (const door of ['student', 'adult']) for (const locale of ['en', 'th']) for (const mode of modes) {
    const d = doors[door]; const account = d.accounts[adultIndex++ % d.accounts.length];
    await run(door, locale, mode, account);
  }
} finally {
  writeFileSync(new URL(process.env.MODES ? 'results-' + process.env.MODES + '.json' : 'results.json', out), JSON.stringify(results, null, 2));
  await browser.close();
  const passed = results.filter(r => r.pass).length; console.log(`MATRIX ${passed}/${results.length}`);
}
