// 24eceb68 browser check: in Coding Knight Lesson 4 ("Plan then go", first task 'P..F', three Rights), win, then press
// Next step at once (the old bug: the pending last step put the win back on the next task). Replays only: no Finish,
// so nothing is written to the server. Synthetic login.
import { mkdir, writeFile } from 'node:fs/promises';
const { chromium } = await import('playwright').catch(() => import('@playwright/test'));
const base = process.env.BASE ?? 'http://127.0.0.1:5176';
const out = process.env.OUT ?? 'D:/ALGTH-Work/runs/Relief/harbor-10328-go/evidence/next-step-fast';
await mkdir(out, { recursive: true });
const browser = await chromium.launch({ channel: 'msedge' });
const results = [];
try {
  for (let run = 1; run <= 5; run++) {
    const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, serviceWorkers: 'block' });
    await context.addInitScript(b => { if (location.origin === b) { localStorage.setItem('algorithmics.language', 'en'); localStorage.setItem('algth.tour.done', '1'); } }, base);
    const page = await context.newPage();
    const writes = []; page.on('request', req => { if (/rpc\/(record_lesson_run|complete_lesson)/.test(req.url())) writes.push(req.url().split('/').pop()); });
    await page.goto(`${base}/login`); await page.waitForTimeout(500);
    await page.getByRole('button', { name: 'Student' }).first().click().catch(() => {});
    await page.locator('input[autocomplete=username], input[name=username]').first().fill('demo.student.ready');
    await page.locator('input[type=password]').first().fill('LocalDemo!2026');
    await page.getByRole('button', { name: 'Sign in', exact: true }).click();
    await page.waitForURL(/\/learn/);
    await page.goto(`${base}/learn/lesson/f1900000-0000-4000-8000-000000000104?course=d1000000-0000-4000-8000-000000000009&unit=e1900000-0000-4000-8000-000000000001`);
    await page.locator('.kit-move-key[data-key="right"]').first().waitFor({ timeout: 20000 });
    for (const b of await page.locator('.page-tour button').all()) if (await b.isVisible().catch(() => false)) { await b.click(); break; }
    // Go to task 1 if a saved draft opened another one.
    const first = page.locator('.ck-trail button, .ck-trail a').first(); if (await first.count()) await first.click().catch(() => {});
    await page.locator('.ck-after button:not([data-main])').first().click({ timeout: 1500 }).catch(() => {});
    await page.locator('.kit-program-clear, button:has-text("Clear")').first().click({ timeout: 1500 }).catch(() => {});
    for (let i = 0; i < 3; i++) await page.locator('.kit-move-key[data-key="right"]').first().click();
    await page.locator('.kit-program-play').first().click();
    const next = page.locator('.ck-after [data-main]');
    await next.waitFor({ timeout: 15000 });
    await next.click(); // at once
    await page.waitForTimeout(1500);
    const r = { run, winCardGone: !(await page.locator('.ck-after').count()), rightEnabled: await page.locator('.kit-move-key[data-key="right"]').first().isEnabled(),
      step: (await page.locator('.ck-card').first().textContent())?.match(/Step \d+ of \d+/)?.[0], writes };
    await page.screenshot({ path: `${out}/run-${run}.png` });
    results.push(r); console.log(JSON.stringify(r));
    await context.close();
  }
} finally { await browser.close(); }
await writeFile(`${out}/results.json`, JSON.stringify(results, null, 1));
const ok = results.every(r => r.winCardGone && r.rightEnabled && !r.writes.length);
console.log(ok ? 'ALL PASS' : 'FAIL'); process.exit(ok ? 0 : 1);
