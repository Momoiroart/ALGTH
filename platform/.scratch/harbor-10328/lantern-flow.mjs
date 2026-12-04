// HARBOR-10328 CK slice: the real /learn flow on a running preview (BASE, OUT). Login (synthetic) → Lobby → choose the
// Coding Knight island → Talk 4 times (Kit points, lanterns light A-D) → check Start/Continue opens ck-l1 with its class.
// Modes: full (default), lite (algth.lite=1), reduced (reducedMotion). Viewports 390x844 and 1440x900, TH and EN.
// Also holds the banner 4 s after ready and records whether it stays 3D (the old ready->fallback drop).
import { execFileSync } from 'node:child_process';
import { mkdir, writeFile } from 'node:fs/promises';
const { chromium } = await import('playwright').catch(() => import('@playwright/test'));
const short = execFileSync('git', ['rev-parse', '--short=8', 'HEAD'], { encoding: 'utf8' }).trim();
const base = process.env.BASE ?? 'http://127.0.0.1:5176';
const out = process.env.OUT ?? `D:/ALGTH-Work/runs/Relief/harbor-10328-go/evidence/${short}-lantern`;
await mkdir(out, { recursive: true });
const CK_LESSON = 'f1900000-0000-4000-8000-000000000101';
const browser = await chromium.launch({ channel: 'msedge' });
const results = []; const fails = [];
const fail = (tag, why) => { fails.push(`${tag}: ${why}`); console.log(`FAIL ${tag}: ${why}`); };
try {
  for (const mode of ['full', 'lite', 'reduced']) for (const locale of ['th', 'en']) for (const viewport of [{ width: 390, height: 844 }, { width: 1440, height: 900 }]) {
    const tag = `${mode}-${locale}-${viewport.width}`; const r = { tag }; const errors = [], glb = [];
    const context = await browser.newContext({ viewport, hasTouch: viewport.width < 800, serviceWorkers: 'block', reducedMotion: mode === 'reduced' ? 'reduce' : 'no-preference' });
    await context.addInitScript(({ base, locale, lite }) => { if (location.origin === base) { localStorage.setItem('algorithmics.language', locale); localStorage.setItem('algth.tour.done', '1'); if (lite) localStorage.setItem('algth.lite', '1'); } }, { base, locale, lite: mode === 'lite' });
    const page = await context.newPage();
    page.on('pageerror', e => errors.push(e.message));
    page.on('response', res => { if (/\.glb(\?|$)/.test(res.url())) glb.push(`${res.status()} ${res.url().split('/').pop()}`); if (res.status() >= 400 && res.url().startsWith(base)) errors.push(`HTTP ${res.status()} ${res.url()}`); });
    try {
      await page.goto(`${base}/login`); await page.waitForTimeout(600);
      await page.getByRole('button', { name: locale === 'en' ? 'Student' : 'นักเรียน' }).first().click().catch(() => {});
      await page.locator('input[autocomplete=username], input[name=username]').first().fill('demo.student.ready');
      await page.locator('input[type=password]').first().fill('LocalDemo!2026');
      await page.getByRole('button', { name: locale === 'en' ? 'Sign in' : 'เข้าสู่ระบบ', exact: true }).click();
      await page.waitForURL(/\/learn/); await page.locator('.harbor-sea').waitFor();
      for (const b of await page.locator('.page-tour button').all()) if (await b.isVisible().catch(() => false)) { await b.click(); break; }
      await page.waitForFunction(() => document.querySelector('.harbor-sea')?.getAttribute('data-scene') !== 'loading', null, { timeout: 25000 }).catch(() => {});
      await page.locator('.harbor-island[data-course="coding-knight"]').click();
      const art = page.locator('.harbor-dispatch-art');
      await page.waitForFunction(() => document.querySelector('.harbor-dispatch-art')?.getAttribute('data-scene') !== 'loading', null, { timeout: 25000 }).catch(() => {});
      r.bannerAtReady = await art.getAttribute('data-scene');
      await page.waitForTimeout(4000);
      r.bannerAfter4s = await art.getAttribute('data-scene');
      r.bannerCanvas = await page.locator('.harbor-dispatch-art canvas').count();
      const card = page.locator('.harbor-dispatch');
      await card.screenshot({ path: `${out}/${tag}-0.png` });
      const startBefore = await page.locator('a.harbor-start').getAttribute('href');
      const talk = page.locator('.harbor-talk');
      for (let i = 1; i <= 4; i++) { await talk.click(); await page.waitForTimeout(mode === 'full' ? 1300 : 300); if (i === 2 || i === 4) await card.screenshot({ path: `${out}/${tag}-${i}.png` }); }
      r.lines = await page.locator('.harbor-dispatch').evaluate(node => node.textContent?.replace(/\s+/g, ' ').slice(0, 400));
      r.focusOnTalk = await page.evaluate(() => document.activeElement?.classList.contains('harbor-talk'));
      r.startHref = await page.locator('a.harbor-start').getAttribute('href');
      r.startUnchanged = r.startHref === startBefore;
      const box = await page.locator('a.harbor-start').boundingBox();
      r.startInView = !!box && box.y >= 0 && box.y + box.height <= viewport.height;
      await page.locator('a.harbor-start').click();
      await page.waitForURL(/\/learn\/lesson\//, { timeout: 15000 });
      r.opened = new URL(page.url()).pathname + new URL(page.url()).search;
      await page.waitForTimeout(1500);
      await page.screenshot({ path: `${out}/${tag}-lesson.png` });
      if (!r.opened.includes(CK_LESSON)) fail(tag, `Start opened ${r.opened}`);
      if (!r.startUnchanged) fail(tag, 'Start href changed after Talk');
      if (mode === 'full' && (r.bannerAfter4s !== 'ready' || !r.bannerCanvas)) fail(tag, `banner ${r.bannerAtReady} -> ${r.bannerAfter4s}, canvas ${r.bannerCanvas}`);
      if (mode === 'lite' && r.bannerCanvas) fail(tag, 'Lite drew a banner canvas');
    } catch (e) { r.error = String(e.message).slice(0, 300); fail(tag, r.error); await page.screenshot({ path: `${out}/${tag}-fail.png` }).catch(() => {}); }
    r.glb = glb; r.errors = errors; if (errors.length) fail(tag, `errors ${errors.slice(0, 3).join(' | ')}`);
    results.push(r); console.log(JSON.stringify({ tag, banner: [r.bannerAtReady, r.bannerAfter4s, r.bannerCanvas], opened: r.opened, startInView: r.startInView, focusOnTalk: r.focusOnTalk, glb: glb.length }));
    await context.close();
  }
} finally { await browser.close(); }
await writeFile(`${out}/results.json`, JSON.stringify({ sha: short, results, fails }, null, 1));
console.log(fails.length ? `FAILED ${fails.length}` : 'ALL PASS');
process.exit(fails.length ? 1 : 0);
