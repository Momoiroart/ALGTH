// HKICO nine papers, end to end on the LOCAL stack (real sign-in, real Edge restricted-lesson, real RPCs): the synthetic
// student demo.student.ready (no class holds the papers) opens papers from the course list and a direct link, answers,
// checks, gets a server score, reloads; a paused set saves without a score; SET 6 stays class-only. Synthetic keys are
// installed locally by D:/ALGTH-Work/runs/Relief/hkico-install/install-local.mjs (never the real key). Writes go to the
// local DB only; the probe deletes this student's paper rounds before and after.
// Build with VITE_SUPABASE_URL=http://127.0.0.1:54321 and the local publishable key.
import { execFileSync } from 'node:child_process';
import { mkdir, writeFile } from 'node:fs/promises';
import { chromium } from 'playwright';
import { preview } from 'vite';
const sha = execFileSync('git', ['rev-parse', 'HEAD'], { encoding: 'utf8' }).trim();
const out = `D:/ALGTH-Work/runs/Relief/hkico-papers/${process.env.TAG ?? sha.slice(0, 8)}`; await mkdir(out, { recursive: true });
const psql = sql => execFileSync('docker', ['exec', '-i', 'supabase_db_algorithmics-thailand', 'psql', '-U', 'postgres', '-d', 'postgres', '-tAq'], { input: sql, encoding: 'utf8' }).trim();
const student = '00000000-0000-4000-8000-000000000005';
const clean = () => psql(`delete from public.restricted_test_answers where student_id='${student}' and lesson_id::text like 'f1810000-%'; delete from public.restricted_test_rounds where student_id='${student}' and lesson_id::text like 'f1810000-%'; delete from public.lesson_progress where student_id='${student}' and lesson_id::text like 'f1810000-%';`);
clean();
const server = await preview({ root: 'apps/web', preview: { host: '127.0.0.1', port: 5176, strictPort: true } });
const base = 'http://127.0.0.1:5176';
const results = [];
let browser;
try {
  browser = await chromium.launch({ channel: 'msedge' });
  for (const [locale, viewport] of [['th', { width: 390, height: 844 }], ['en', { width: 1440, height: 900 }]]) {
    clean();
    const tag = `${locale}-${viewport.width}`; const r = { tag }; const errors = [];
    const context = await browser.newContext({ viewport, hasTouch: viewport.width < 800, serviceWorkers: 'block' });
    await context.addInitScript(({ base, locale }) => { if (location.origin === base) { localStorage.setItem('algorithmics.language', locale); localStorage.setItem('algth.tour.done', '1'); } }, { base, locale });
    const page = await context.newPage();
    page.on('pageerror', e => errors.push(e.message));
    try {
      await page.goto(`${base}/login`); await page.waitForTimeout(800);
      await page.getByRole('button', { name: locale === 'en' ? 'Student' : 'นักเรียน' }).first().click().catch(() => {});
      await page.locator('input[autocomplete=username], input[name=username]').first().fill('demo.student.ready');
      await page.locator('input[type=password]').first().fill('LocalDemo!2026');
      await page.getByRole('button', { name: locale === 'en' ? 'Sign in' : 'เข้าสู่ระบบ', exact: true }).click();
      await page.waitForURL(/\/learn/, { timeout: 20000 });
      await page.goto(`${base}/learn/courses?course=d1000000-0000-4000-8000-000000000031`); await page.waitForTimeout(2500);
      await page.screenshot({ path: `${out}/${tag}-1-list.png` });
      r.listed = await page.evaluate(() => [...new Set([...document.querySelectorAll('a[href*="/learn/lesson/f1810000-"]')].map(a => a.getAttribute('href').split('/').pop().split('?')[0]))].length);
      // Direct link: Blockly 4 (marked, synthetic key all 'a').
      await page.goto(`${base}/learn/lesson/f1810000-0000-4000-8000-000000002004`); await page.locator('[data-testid=choice-a], .restricted-card:not([data-state=loading])').first().waitFor({ timeout: 25000 }).catch(() => {}); await page.waitForTimeout(800);
      await page.screenshot({ path: `${out}/${tag}-2-blockly4-open.png` });
      r.blockly4 = { card: await page.locator('.restricted-card').getAttribute('data-state').catch(() => null), next: await page.locator('[data-testid=hkico-next-task]').count() };
      // Scratch 4: pick A on question 1 and Check (synthetic key: every answer 'a'), then the server says right.
      await page.goto(`${base}/learn/lesson/f1810000-0000-4000-8000-000000001004`); await page.locator('[data-testid=choice-a], .restricted-card:not([data-state=loading])').first().waitFor({ timeout: 25000 }).catch(() => {}); await page.waitForTimeout(800);
      await page.locator('[data-testid=choice-a]').first().check({ force: true }).catch(() => page.locator('[data-testid=choice-a]').first().click({ force: true }));
      await page.locator('[data-testid=question-check]').first().click(); await page.waitForTimeout(1500);
      r.scratch4 = { mark: await page.locator('.py-test-mark').first().getAttribute('data-mark').catch(() => null) };
      await page.screenshot({ path: `${out}/${tag}-2b-scratch4-right.png` });
      // Python 7 (paused): opens with the not-scored line.
      await page.goto(`${base}/learn/lesson/f1810000-0000-4000-8000-000000003007`); await page.locator('[data-testid=choice-a], .restricted-card:not([data-state=loading])').first().waitFor({ timeout: 25000 }).catch(() => {}); await page.waitForTimeout(800);
      await page.locator('[data-testid=choice-b]').first().check({ force: true }).catch(() => page.locator('[data-testid=choice-b]').first().click({ force: true }));
      await page.locator('[data-testid=question-check]').first().click(); await page.waitForTimeout(1500);
      // Engineer2 14:41: walk to the last question and press "Save my answers" on a paused set; the server must not be asked to score.
      for (let i = 0; i < 19; i++) { await page.locator('[data-testid=hkico-next-task]').click(); await page.waitForTimeout(250); }
      const saveAll = page.getByRole('button', { name: locale === 'en' ? 'Save my answers' : 'บันทึกคำตอบทั้งชุด' }).first();
      r.python7Save = await saveAll.count(); if (r.python7Save) { await saveAll.click(); await page.waitForTimeout(2000); }
      r.python7Alert = await page.locator('[role=alert]').allInnerTexts().catch(() => []);
      r.python7Rounds = psql(`select coalesce(string_agg(round||':'||coalesce(finished_at::text,'open')||':'||coalesce(score::text,'null'),' '),'none') from public.restricted_test_rounds where student_id='${student}' and lesson_id='f1810000-0000-4000-8000-000000003007';`);
      await page.screenshot({ path: `${out}/${tag}-3b-python7-saved.png` });
      r.python7 = { unscored: await page.locator('.restricted-unscored').innerText().catch(() => null), mark: await page.locator('.py-test-mark').first().getAttribute('data-mark').catch(() => null), markAll: await page.getByText(locale === 'en' ? 'Mark my test' : 'ตรวจข้อสอบทั้งชุด').count() };
      await page.screenshot({ path: `${out}/${tag}-3-python7-paused.png` });
      // Scratch 8: first option label on question 4 (Director 12:21).
      await page.goto(`${base}/learn/lesson/f1810000-0000-4000-8000-000000001008`); await page.locator('[data-testid=choice-a], .restricted-card:not([data-state=loading])').first().waitFor({ timeout: 25000 }).catch(() => {}); await page.waitForTimeout(800);
      await page.screenshot({ path: `${out}/${tag}-4-scratch8-open.png` });
      r.scratch8 = { card: await page.locator('.restricted-card').getAttribute('data-state').catch(() => null) };
      // SET 6 with no class in the link stays as before (class path).
      await page.goto(`${base}/learn/lesson/f1800000-0000-4000-8000-000000000006`); await page.locator('[data-testid=choice-a], .restricted-card:not([data-state=loading])').first().waitFor({ timeout: 25000 }).catch(() => {}); await page.waitForTimeout(800);
      r.set6 = { card: await page.locator('.restricted-card').getAttribute('data-state').catch(() => null) };
      await page.screenshot({ path: `${out}/${tag}-5-set6.png` });
    } catch (e) { r.fail = String(e.message).slice(0, 300); await page.screenshot({ path: `${out}/${tag}-fail.png` }).catch(() => {}); }
    r.db = psql(`select string_agg(right(lesson_id::text,4)||':'||step||':'||choice||':'||coalesce(correct::text,'null'),' ' order by lesson_id,step) from public.restricted_test_answers where student_id='${student}' and lesson_id::text like 'f1810000-%';`);
    if (errors.length) r.errors = errors.slice(0, 5);
    results.push(r); console.log(JSON.stringify(r));
    await context.close();
  }
} finally { await browser?.close(); await new Promise(resolve => server.httpServer.close(resolve)); clean(); }
await writeFile(`${out}/hkico-papers.json`, JSON.stringify({ sha, results }, null, 1));
