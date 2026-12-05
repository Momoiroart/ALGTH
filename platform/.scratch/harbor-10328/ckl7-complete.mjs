// HARBOR-10328-CKL7-COMPLETION: play every ck-l7 "Castle of keys" task in the real app through the Plan player UI
// (keyboard arrow keys queue one block each, then Play), press Finish, and capture the record_lesson_run and
// complete_lesson calls (request body + status). Then reload: confirm the UI offers no second Finish, and send
// complete_lesson once more from the signed-in page to prove the server gives no second XP.
// Synthetic learner only (demo.student.ready). Edge, 1440x900, EN. Env: BASE, OUT.
import { mkdir, writeFile } from 'node:fs/promises';
const { chromium } = await import('playwright').catch(() => import('@playwright/test'));
const base = process.env.BASE ?? 'http://127.0.0.1:5176';
const out = process.env.OUT ?? 'D:/ALGTH-Work/runs/Relief/harbor-10328-go/evidence/ckl7';
await mkdir(out, { recursive: true });
const LESSON = 'f1900000-0000-4000-8000-000000000107';
const CLASS = process.env.CLASS ?? 'c1000000-0000-4000-8000-000000000002';
const LEARNER = process.env.LEARNER ?? 'demo.student.ready';
// The 12 programs of tasks-castle.ts, unrolled (= each task's `solution`).
const programs = [
  [[6, 'right']], [[8, 'right']], [[8, 'left']],
  [[5, 'right'], [2, 'down']], [[2, 'up'], [4, 'right']], [[3, 'right'], [2, 'down'], [3, 'left']],
  [[8, 'right'], [2, 'down']], [[6, 'right'], [2, 'up'], [6, 'left']], [[2, 'right'], [1, 'down'], [3, 'right'], [1, 'down']],
  [[6, 'right'], [2, 'down']], [[4, 'right'], [2, 'down'], [4, 'left']], [[8, 'right'], [2, 'down']],
];
const arrow = { left: 'ArrowLeft', right: 'ArrowRight', up: 'ArrowUp', down: 'ArrowDown' };
const rpcs = []; const errors = []; const log = [];
const note = s => { log.push(s); console.log(s); };
const browser = await chromium.launch({ channel: 'msedge' });
const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, serviceWorkers: 'block' });
await context.addInitScript(({ base }) => { if (location.origin === base) { localStorage.setItem('algorithmics.language', 'en'); localStorage.setItem('algth.tour.done', '1'); } }, { base });
const page = await context.newPage();
page.on('pageerror', e => errors.push(e.message));
page.on('response', async res => {
  const m = res.url().match(/\/rest\/v1\/rpc\/(record_lesson_run|complete_lesson)/);
  if (!m) return;
  let body = null; try { body = await res.json(); } catch { body = await res.text().catch(() => null); }
  const req = res.request();
  const entry = { fn: m[1], status: res.status(), request: req.postDataJSON?.() ?? req.postData(), response: body, at: new Date().toISOString() };
  // url + publishable apikey kept off the saved JSON (non-enumerable), used only for the server-side second finish.
  Object.defineProperty(entry, 'url', { value: res.url() }); Object.defineProperty(entry, 'apikey', { value: (await req.allHeaders()).apikey });
  rpcs.push(entry);
  note(`RPC ${m[1]} -> ${res.status()}`);
});
const skipTour = async () => { for (const b of await page.locator('.page-tour .page-tour-actions button').all()) if (await b.isVisible().catch(() => false)) { await b.click(); await page.waitForTimeout(300); break; } };
const result = { base, lesson: LESSON, class: CLASS, tasks: [] };
try {
  await page.goto(`${base}/login`); await page.waitForTimeout(600);
  await page.getByRole('button', { name: 'Student' }).first().click().catch(() => {});
  await page.locator('input[autocomplete=username], input[name=username]').first().fill(LEARNER);
  await page.locator('input[type=password]').first().fill('LocalDemo!2026');
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
  await page.waitForURL(/\/learn/);
  await page.goto(`${base}/learn/lesson/${LESSON}?class=${CLASS}`);
  await page.locator('section.ck').waitFor({ timeout: 30000 });
  await page.waitForTimeout(1200); await skipTour();
  result.title = await page.locator('.ck-level').textContent();
  await page.screenshot({ path: `${out}/00-start.png` });
  const play = page.locator('.ck-dock-wrap').getByRole('button', { name: 'Play', exact: true });
  // Resume at the step the saved draft opens on ("Step N of 12").
  const startAt = Number((await page.locator('.ck-chip').textContent())?.match(/Step (\d+) of/)?.[1] ?? 1) - 1;
  result.startAtStep = startAt + 1; note(`opens at step ${startAt + 1}`);
  for (let i = startAt; i < programs.length; i++) {
    await skipTour();
    const chip = (await page.locator('.ck-chip').textContent())?.trim();
    // Focus off any button so the window's arrow-key handler queues blocks.
    await page.evaluate(() => (document.activeElement)?.blur?.());
    let taps = 0;
    for (const [n, dir] of programs[i]) for (let k = 0; k < n; k++) { await page.keyboard.press(arrow[dir]); taps++; await page.waitForTimeout(60); }
    const queued = (await page.locator('.ck-meters li').first().textContent())?.trim();
    await play.click();
    const next = page.locator('.ck-after').getByRole('button', { name: i === programs.length - 1 ? 'Finish' : 'Next step', exact: true });
    await next.waitFor({ timeout: 30000 });
    // The win card shows one step-timer (360 ms) before play() commits the win; pressing Next inside that window lets
    // the pending timer put the old task's won state back (found 5 Dec run 1). Wait until the queue has been emptied.
    // FAST=1 presses Next step at once (checks the 24eceb68 fix: a quick tap no longer carries the old win over).
    if (!process.env.FAST) {
      await page.waitForFunction(() => /^0 queued/.test(document.querySelector('.ck-meters li')?.textContent?.trim() ?? ''), null, { timeout: 10000 });
      await page.waitForTimeout(500);
    }
    const line = (await page.locator('.ck-card').textContent())?.replace(/\s+/g, ' ').slice(0, 160);
    result.tasks.push({ task: i + 1, chip, taps, queued, won: true });
    note(`task ${i + 1} (${chip}) queued "${queued}" taps ${taps}: won`);
    if (i === 0 || i === 6 || i === programs.length - 1) await page.screenshot({ path: `${out}/task-${String(i + 1).padStart(2, '0')}-won.png` });
    if (i < programs.length - 1) { await next.click(); await page.waitForTimeout(process.env.FAST ? 50 : 400); }
    else {
      await page.screenshot({ path: `${out}/12-finish-ready.png` });
      await next.click();
      await page.waitForFunction(() => !document.querySelector('.ck-after button[disabled]'), null, { timeout: 30000 }).catch(() => {});
      await page.waitForTimeout(3500);
      await page.screenshot({ path: `${out}/13-finish-card.png` });
      await page.screenshot({ path: `${out}/13-finish-card-full.png`, fullPage: true });
      result.afterFinishText = (await page.locator('main, body').first().textContent())?.replace(/\s+/g, ' ').slice(0, 600);
    }
  }
  // Second visit: reload. A completed lesson should not offer Finish again.
  await page.reload(); await page.locator('section.ck').waitFor({ timeout: 30000 }); await page.waitForTimeout(1500); await skipTour();
  result.reloadFinishButtons = await page.getByRole('button', { name: 'Finish', exact: true }).count();
  await page.screenshot({ path: `${out}/14-reload.png` });
  // Second finish against the server, from the signed-in page, with the last run's result (UI offers none).
  const lastComplete = rpcs.filter(r => r.fn === 'complete_lesson').at(-1);
  if (lastComplete) {
    result.secondFinish = await page.evaluate(async ({ url, apikey, body }) => {
      const key = Object.keys(localStorage).find(k => /^sb-.*-auth-token$/.test(k));
      const token = key ? JSON.parse(localStorage.getItem(key)).access_token : null;
      const res = await fetch(url, { method: 'POST', headers: { 'content-type': 'application/json', apikey, authorization: `Bearer ${token}` }, body: JSON.stringify(body) });
      return { status: res.status, response: await res.json().catch(() => null) };
    }, { url: lastComplete.url, apikey: lastComplete.apikey, body: lastComplete.request });
    note(`second complete_lesson -> ${JSON.stringify(result.secondFinish)}`);
  }
} catch (e) { result.error = String(e.message).slice(0, 400); note(`ERROR ${result.error}`); await page.screenshot({ path: `${out}/error.png` }).catch(() => {}); }
result.rpcs = rpcs; result.errors = errors;
await writeFile(`${out}/run-${process.env.RUN ?? 1}.json`, JSON.stringify(result, null, 1));
await browser.close();
