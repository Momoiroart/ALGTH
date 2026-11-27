// Part 2 reproduction: signed-in synthetic student, fresh context per route/look. Records every image that fails to decode.
import { chromium } from '@playwright/test';
import { mkdirSync, writeFileSync } from 'node:fs';
const base = process.env.BASE || 'http://127.0.0.1:5240', out = new URL(`./${process.env.OUT || 'part2-repro'}/`, import.meta.url);
mkdirSync(out, { recursive: true });
const b = await chromium.launch({ channel: 'msedge' }); const rows = [];
async function signIn(page) {
  await page.goto(base + '/login');
  const board = page.locator('.journey-board .journey-primary'); if (await board.isVisible().catch(() => false)) await board.click();
  await page.locator('[data-journey-sign-in]').click();
  await page.locator('#login-identifier').fill('demo.student.ready'); await page.locator('#login-password').fill('LocalDemo!2026');
  await page.locator('form .auth-primary').click(); await page.waitForURL('**/learn', { timeout: 25000 }); await page.locator('.student-home, main').first().waitFor();
}
const cases = [
  ['learn-cel', '/learn', 'cel', false], ['learn-lite', '/learn', 'cel', true], ['learn-classic', '/learn', 'classic', false],
  ['courses-cel', '/learn/courses', 'cel', false], ['courses-lite', '/learn/courses', 'cel', true], ['courses-classic', '/learn/courses', 'classic', false],
];
try {
  for (const [name, path, look, lite] of cases) for (const [w, h] of [[1440, 900], [390, 844]]) {
    const ctx = await b.newContext({ viewport: { width: w, height: h }, isMobile: w < 800, hasTouch: w < 800 });
    await ctx.addInitScript(([l]) => { localStorage.setItem('algorithmics.language', 'en'); if (l) localStorage.setItem('algth.lite', '1'); }, [lite]);
    const page = await ctx.newPage(); const errors = [], failed = [];
    page.on('pageerror', e => errors.push(String(e)));
    page.on('requestfailed', r => failed.push(r.url().replace(base, '')));
    page.on('response', r => { if (r.status() >= 400 && !/\/(auth|rest|functions)\/v1\//.test(r.url())) failed.push(r.status() + ' ' + r.url().replace(base, '')); });
    await signIn(page);
    await page.goto(base + path + `?look=${look}`); await page.waitForLoadState('networkidle').catch(() => {}); await page.waitForTimeout(2500);
    const imgs = await page.evaluate(() => [...document.images].filter(i => i.getBoundingClientRect().width > 0).map(i => ({ src: i.currentSrc.replace(location.origin, '').slice(0, 90), alt: i.alt.slice(0, 40), ok: i.complete && i.naturalWidth > 0, w: Math.round(i.getBoundingClientRect().width) })));
    const bg = await page.evaluate(() => [...document.querySelectorAll('*')].map(e => getComputedStyle(e).backgroundImage).filter(v => v.includes('url(')).map(v => v.slice(0, 100)));
    const file = `${name}-${w}.png`; await page.screenshot({ path: new URL(file, out).pathname.slice(1), fullPage: true });
    const row = { name, w, look, lite, file, broken: imgs.filter(i => !i.ok), images: imgs.length, failed, bgCount: bg.length, errors: errors.length, canvases: await page.locator('canvas').count() };
    rows.push(row); console.log(JSON.stringify({ ...row, broken: row.broken }));
    await ctx.close();
  }
} finally { writeFileSync(new URL('repro.json', out), JSON.stringify(rows, null, 2)); await b.close(); }
