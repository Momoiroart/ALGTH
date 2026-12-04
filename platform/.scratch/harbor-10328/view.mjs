// Lobby motion round: capture the talk flow on the Coding Knight card (open bubble, reply, answer, result) at 390x844
// and 1440x900, TH and EN, Full; plus the map right after choosing an island (sparkle on select). Synthetic login.
import { execFileSync } from 'node:child_process';
import { mkdir } from 'node:fs/promises';
const { chromium } = await import('playwright').catch(() => import('@playwright/test'));
const short = execFileSync('git', ['rev-parse', '--short=8', 'HEAD'], { encoding: 'utf8' }).trim();
const base = process.env.BASE ?? 'http://127.0.0.1:5176';
const out = process.env.OUT ?? `D:/ALGTH-Work/runs/Relief/phase0-r2/01-lobby/evidence/${short}-talk`;
await mkdir(out, { recursive: true });
const browser = await chromium.launch({ channel: 'msedge' });
const notes = []; let failed = 0;
try {
  for (const locale of ['th', 'en']) for (const viewport of [{ width: 390, height: 844 }, { width: 1440, height: 900 }]) {
    const tag = `${locale}-${viewport.width}`; const errors = [];
    const context = await browser.newContext({ viewport, hasTouch: viewport.width < 800, serviceWorkers: 'block' });
    await context.addInitScript(({ base, locale }) => { if (location.origin === base) { localStorage.setItem('algorithmics.language', locale); localStorage.setItem('algth.tour.done', '1'); } }, { base, locale });
    const page = await context.newPage(); page.on('pageerror', e => errors.push(e.message));
    await page.goto(`${base}/login`); await page.waitForTimeout(600);
    await page.getByRole('button', { name: locale === 'en' ? 'Student' : 'นักเรียน' }).first().click().catch(() => {});
    await page.locator('input[autocomplete=username], input[name=username]').first().fill('demo.student.ready');
    await page.locator('input[type=password]').first().fill('LocalDemo!2026');
    await page.getByRole('button', { name: locale === 'en' ? 'Sign in' : 'เข้าสู่ระบบ', exact: true }).click();
    await page.waitForURL(/\/learn/); await page.locator('.harbor-sea').waitFor();
    for (const b of await page.locator('.page-tour button').all()) if (await b.isVisible().catch(() => false)) { await b.click(); break; }
    await page.waitForFunction(() => document.querySelector('.harbor-sea')?.getAttribute('data-scene') !== 'loading', null, { timeout: 25000 }).catch(() => {});
    await page.locator('.harbor-island[data-course="coding-knight"]').click();
    await page.waitForTimeout(250); await page.locator('.harbor-atlas').screenshot({ path: `${out}/${tag}-map-select.png` });
    await page.waitForFunction(() => document.querySelector('.harbor-dispatch-art')?.getAttribute('data-scene') !== 'loading', null, { timeout: 25000 }).catch(() => {});
    await page.waitForTimeout(1200);
    const card = page.locator('.harbor-dispatch');
    await card.screenshot({ path: `${out}/${tag}-0-card.png` });
    await page.locator('.harbor-talk').click(); await page.waitForTimeout(900);
    await card.screenshot({ path: `${out}/${tag}-1-bubble.png` });
    const replies = page.locator('.harbor-talk-reply');
    const r = { tag, replies: await replies.count(), bubble: await page.locator('.harbor-talk-bubble').count() };
    if (r.replies >= 2) { await replies.nth(1).click(); await page.waitForTimeout(900); await card.screenshot({ path: `${out}/${tag}-2-answer.png` }); }
    await page.locator('.harbor-talk-reply').first().click(); await page.waitForTimeout(1200);
    await page.locator('.harbor-talk-reply').first().click().catch(() => {}); await page.waitForTimeout(1600);
    await card.screenshot({ path: `${out}/${tag}-3-result.png` });
    r.beat = await card.getAttribute('data-beat');
    const start = await page.locator('a.harbor-start').boundingBox();
    r.startVisible = !!start && start.y >= 0 && start.y + start.height <= viewport.height;
    r.errors = errors;
    if (!r.bubble || r.replies < 2 || r.beat !== 'result' || errors.length) { failed++; console.log(`FAIL ${tag}`, JSON.stringify(r)); }
    notes.push(r); await context.close();
  }
} finally { await browser.close(); }
console.log(JSON.stringify(notes));
process.exit(failed ? 1 : 0);
