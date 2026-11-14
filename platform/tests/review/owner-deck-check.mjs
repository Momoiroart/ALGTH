// Quick self-check of the owner deck: sideways overflow, page errors, pictures, clips, in-page links.
// Run from platform/: node tests/review/owner-deck-check.mjs [url] [shotDir]
import { chromium } from '@playwright/test';
const URL = process.argv[2] || 'http://127.0.0.1:5191/2026-10-30_owner-tonight/';
const SHOTS = process.argv[3] || '';
const browser = await chromium.launch();
for (const [w, h] of [[390, 844], [834, 1112], [1366, 768], [1920, 1080]]) {
  const page = await browser.newPage({ viewport: { width: w, height: h } });
  const errs = [];
  page.on('pageerror', e => errs.push(e.message));
  page.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await page.goto(URL, { waitUntil: 'load' });
  await page.waitForTimeout(800);
  const r = await page.evaluate(async () => {
    const imgs = [...document.querySelectorAll('img[data-img]')];
    const noSrc = imgs.filter(i => !i.getAttribute('src')).length;
    await Promise.all(imgs.map(i => i.decode().catch(() => null)));
    const broken = imgs.filter(i => i.getAttribute('src') && !i.naturalWidth).length;
    const ids = new Set([...document.querySelectorAll('[id]')].map(e => e.id));
    const deadLinks = [...new Set([...document.querySelectorAll('a[href^="#"]')].map(a => a.getAttribute('href').slice(1)).filter(id => id && !ids.has(id)))];
    const wide = [...document.querySelectorAll('main *')].filter(e => e.getBoundingClientRect().right > innerWidth + 1 && !e.closest('.tablewrap,.table-wrap,dialog')).slice(0, 5).map(e => e.tagName + '.' + e.className);
    return { scrollW: document.documentElement.scrollWidth, innerW: innerWidth, imgs: imgs.length, noSrc, broken, deadLinks, wide, videos: document.querySelectorAll('video[data-vid]').length };
  });
  // the first clip: scroll to it, it should load and play
  const v = page.locator('video[data-vid]').first();
  await v.scrollIntoViewIfNeeded();
  await page.waitForTimeout(1500);
  const vs = await v.evaluate(el => ({ src: !!el.src, readyState: el.readyState, paused: el.paused, t: el.currentTime }));
  // a swipe: drag to 100 and check the clip
  const sw = await page.evaluate(() => { const s = document.querySelector('[data-swipe]'); const i = s.querySelector('input'); i.value = 80; i.dispatchEvent(new Event('input')); return getComputedStyle(s).getPropertyValue('--p').trim(); });
  console.log(JSON.stringify({ size: `${w}x${h}`, ...r, firstClip: vs, swipeP: sw, errors: errs }));
  if (SHOTS) {
    for (const id of ['how', 'decisions', 'step-layouts', 'step-c0', 'step-desert', 'step-tracka']) {
      await page.locator('#' + id).scrollIntoViewIfNeeded();
      await page.evaluate(id => document.getElementById(id).scrollIntoView({ block: 'start' }), id);
      await page.waitForTimeout(400);
      await page.screenshot({ path: `${SHOTS}/${w}-${id}.png` });
    }
  }
  await page.close();
}
await browser.close();
