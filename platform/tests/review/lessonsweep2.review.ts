import { test, expect } from '@playwright/test';
import { mkdirSync, appendFileSync, readFileSync } from 'node:fs';
import { openSignIn } from '../support/sign-in';
// Relief all-lesson sweep (Owner 24 Oct order (b)); from Claude's game check (Owner 22 Oct 07:03 "you have to check on your own now ... we need the game part on all lesson
// guess - pratice to work"). Extends Relief's lessonsweep: every size, a scene timeline sampled every 200 ms (3D on/lost,
// flat swaps, size jumps), the actor beats a Run acts out, and whether the step's actions sit inside the screen.
// Writes are browser-mocked (first check of a step wrong, then right); nothing reaches the database.
const out = process.env.SWEEP_OUT ?? 'D:/prototype1/review/2026-10-24_lesson-sweep';
const lessons = (process.env.SWEEP_LESSONS ?? '').split(',').filter(Boolean).map(x => x.split('='));
const writes = ['save_lesson_draft', 'save_notebook', 'record_learning_time', 'use_lesson_hint', 'record_prediction', 'record_lesson_run', 'reveal_lesson_step', 'check_code_cases', 'complete_lesson', 'start_lesson_retry'];
for (const [slug, id] of lessons) test(slug, async ({ page }, info) => {
  mkdirSync(out, { recursive: true });
  const p = info.project.name, lang = (info.project.metadata as { lang?: string }).lang ?? 'en';
  const rows: any[] = [], errors: string[] = [], consoleErrors: string[] = [], blocked: string[] = [];
  const tries: Record<string, number> = {};
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', m => { if (m.type() === 'error') consoleErrors.push(m.text().slice(0, 200)); });
  await page.context().route('**/rest/v1/**', async route => {
    const r = route.request(), n = new URL(r.url()).pathname.split('/').pop()!;
    if (r.method() === 'POST' && n === 'check_lesson_step') { const step = JSON.parse(r.postData() || '{}').p_step; tries[step] = (tries[step] ?? 0) + 1; const ok = tries[step] > 1; return route.fulfill({ json: { correct: ok, awarded: 0, tries: ok ? 0 : 1, run: null } }); }
    if (r.method() === 'POST' && n === 'check_code_cases') return route.fulfill({ json: { correct: true, passed: 1, total: 1, cases: [] } });
    // complete_lesson answers the Award shape (LessonCelebration), or the page shows its save-failed retry.
    if (r.method() === 'POST' && writes.includes(n)) return route.fulfill({ json: n === 'record_lesson_run' ? { attempts: 1 } : n === 'complete_lesson' ? { completed: true, alreadyCompleted: false, xpAwarded: 0, totalXp: 0, level: 1 } : null });
    if (['GET', 'HEAD', 'OPTIONS'].includes(r.method()) || ['get_my_course_map', 'platform_health', 'get_lesson_case_inputs'].includes(n)) return route.fallback();
    blocked.push(n); return route.abort('blockedbyclient');
  });
  await page.context().route('**/rest/v1/lesson_progress*', route => route.request().method() === 'GET' ? route.fulfill({ json: route.request().headers().accept?.includes('vnd.pgrst.object') ? null : [] }) : route.fallback());
  // The demo class keeps most lessons locked (RLS hides the lessons row); answer this lesson's row in the browser instead
  // of opening access in the shared database. SWEEP_ROWS: { [id]: { id, slug, kind, content_version } } from public.lessons.
  if (process.env.SWEEP_ROWS) {
    const row = JSON.parse(readFileSync(process.env.SWEEP_ROWS, 'utf8'))[id];
    await page.context().route('**/rest/v1/lessons?*', route => route.request().method() === 'GET' && new URL(route.request().url()).searchParams.get('id') === `eq.${id}` ? route.fulfill({ json: row }) : route.fallback());
  }
  await page.addInitScript(() => {
    localStorage.setItem('algth.sound', '0');
    // The scene timeline: one entry per change of the scene's 3D/flat state, size or actor beat.
    const w = window as any; w.__tl = []; let last = '';
    setInterval(() => {
      const sc = document.querySelector('.py-scene') as HTMLElement | null; if (!sc) return;
      const r = sc.getBoundingClientRect(), cv = sc.querySelector('canvas') as HTMLCanvasElement | null;
      const s = { want3d: sc.dataset.want3d ?? '', three: sc.dataset.three ?? '', flat: sc.querySelector('.py-scene-flat') ? 1 : 0, cv: cv ? `${cv.width}x${cv.height}` : '', h: Math.round(r.height), w: Math.round(r.width), beat: sc.dataset.actorBeat ?? '', kind: document.querySelector('.py-player')?.getAttribute('data-kind') ?? '' };
      const key = JSON.stringify(s); if (key !== last) { last = key; w.__tl.push({ t: Math.round(performance.now()), ...s }); }
    }, 200);
  });
  await openSignIn(page); const sel = page.locator('.language-switch select'); if (await sel.count()) await sel.selectOption(lang);
  const kindBtn = page.locator('.auth-kind button'); if (await kindBtn.count()) await kindBtn.nth(0).click();
  await page.locator('#login-identifier').fill('demo.student.ready'); await page.locator('#login-password').fill('LocalDemo!2026');
  await page.locator('button.auth-primary').first().click(); await page.waitForURL(/\/learn/, { timeout: 60000 });
  await page.goto(`/learn/lesson/${id}`);
  const loaded = await page.locator('.py-player').waitFor({ timeout: 90000 }).then(() => true, () => false);
  await page.waitForTimeout(4000);
  const skip = page.locator('button', { hasText: /Skip tour|ข้ามคำแนะนำ/ }).first(); if (await skip.count() && await skip.isVisible()) await skip.click();
  const state = async (label: string) => {
    const s = await page.evaluate(() => {
      const sc = document.querySelector('.py-scene') as HTMLElement | null, r = sc?.getBoundingClientRect();
      const vis = (b: Element) => { const q = b.getBoundingClientRect(); return q.width > 0 && q.height > 0; };
      // Actions the child needs, against the screen as it is now (below 1024px the bar is sticky, so page offsets mislead).
      const acts = [...document.querySelectorAll('.py-actions button, .pc-actions button')].filter(vis).map(b => { const q = b.getBoundingClientRect(); return { t: b.textContent?.trim(), top: Math.round(q.top), bottom: Math.round(q.bottom) }; });
      return {
        kind: document.querySelector('.py-player')?.getAttribute('data-kind'), phase: document.querySelector('.py-step')?.getAttribute('data-phase'),
        scene: sc ? { w: Math.round(r!.width), h: Math.round(r!.height), top: Math.round(r!.top + scrollY), three: sc.dataset.three ?? null, want3d: sc.dataset.want3d ?? null, flat: !!sc.querySelector('.py-scene-flat'), beat: sc.dataset.actorBeat } : null,
        tray: document.querySelector('.py-tray')?.getAttribute('data-verdict') ?? null, vh: innerHeight, doc: document.documentElement.scrollHeight, sideways: document.documentElement.scrollWidth > innerWidth,
        acts, below: acts.filter(a => a.bottom > innerHeight || a.top < 0).map(a => a.t),
        alert: [...document.querySelectorAll('[role=alert]')].map(e => e.textContent?.trim()).filter(Boolean)
      };
    });
    rows.push({ label, ...s }); await page.screenshot({ path: `${out}/${p}-${slug}-${String(rows.length).padStart(2, '0')}-${label}.png` }); return s;
  };
  const finish = async (extra: object) => {
    const tl = await page.evaluate(() => (window as any).__tl ?? []);
    appendFileSync(`${out}/sweep.jsonl`, JSON.stringify({ p, lang, slug, id, loaded, errors, consoleErrors, blocked, ...extra, rows, tl }) + '\n');
  };
  if (!loaded) { await state('no-player'); await finish({}); expect(loaded, `${slug}: lesson player never appeared`).toBe(true); return; }
  await state('arrival');
  const choose = async (label: string) => {
    const inputs = page.locator('.py-choice input');
    const typed = page.locator('.py-step textarea, .py-step input[type=text]');
    if (await inputs.count()) await inputs.nth(0).check({ force: true });
    else if (await typed.count()) await typed.first().fill('1');
    else return false;
    const check = page.locator('.py-actions button.primary').first();
    if (!(await check.count()) || await check.isDisabled()) return false;
    await check.click(); await page.locator('.py-tray[data-verdict]').waitFor({ timeout: 30000 }).catch(() => {}); await page.waitForTimeout(1200);
    await state(`${label}-wrong`);
    await page.locator('.py-actions button', { hasText: /Try again|ลองอีกครั้ง|ตอบใหม่/ }).first().click({ timeout: 5000 }).catch(() => {});
    if (await inputs.count()) await inputs.nth(Math.min(1, (await inputs.count()) - 1)).check({ force: true });
    await page.locator('.py-actions button.primary').first().click({ timeout: 5000 }).catch(() => {});
    await page.locator('.py-tray[data-verdict=right]').waitFor({ timeout: 30000 }).catch(() => {}); await page.waitForTimeout(2500);
    await state(`${label}-right`); return true;
  };
  let reachedCode = false;
  for (let i = 0; i < 10; i++) {
    if (await page.locator('.py-player').getAttribute('data-kind') === 'code') { reachedCode = true; break; }
    const see = page.locator('.py-see-run'); if (await see.count()) { await see.click().catch(() => {}); await page.waitForTimeout(3000); }
    const runAll = page.locator('.py-program button', { hasText: /^(Run to the end|รันจนจบ)/ }).first(); if (await runAll.count() && await runAll.isEnabled()) { await runAll.click(); await page.waitForTimeout(6000); await state(`s${i + 1}-ran`); }
    if (!(await choose(`s${i + 1}`))) { await state(`s${i + 1}-stuck`); break; }
    const next = page.locator('.py-actions button.primary').first();
    if (!(await next.count())) { await state(`s${i + 1}-no-next`); break; }
    await next.click(); await page.waitForTimeout(2500);
  }
  let runBeats: string[] = [];
  if (reachedCode) {
    await page.waitForTimeout(3000); await state('code-arrival');
    const run = page.locator('.pc-actions button').first();
    if (await run.count()) {
      const t0 = await page.evaluate(() => performance.now());
      await run.click(); await page.waitForTimeout(9000); await state('code-ran');
      runBeats = await page.evaluate(t => [...new Set(((window as any).__tl as any[]).filter(e => e.t >= t).map(e => e.beat))], t0);
    } else await state('code-no-run');
  }
  await finish({ reachedCode, runBeats });
  expect.soft(errors, `${slug}: page errors`).toEqual([]);
  expect.soft(reachedCode, `${slug}: never reached a code (practise) step`).toBe(true);
});
