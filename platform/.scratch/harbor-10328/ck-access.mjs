// HARBOR-10328 CK access check on a running preview (read-only: no lesson is started, nothing is finished).
// Learner A has CK in a class: Lobby lists the CK island; its card's Start goes to the class lesson link.
// Learner B has no class with CK: no CK island on /learn, /learn/courses lists no CK, and a direct CK lesson link is refused.
import { mkdir, writeFile } from 'node:fs/promises';
const { chromium } = await import('playwright').catch(() => import('@playwright/test'));
const base = process.env.BASE ?? 'http://127.0.0.1:5176';
const out = process.env.OUT ?? 'D:/ALGTH-Work/runs/Relief/harbor-10328-go/evidence/ck-access';
await mkdir(out, { recursive: true });
const CK7 = 'f1900000-0000-4000-8000-000000000107';
const browser = await chromium.launch({ channel: 'msedge' });
const results = [];
async function as(username, tag, check) {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, serviceWorkers: 'block' });
  await context.addInitScript(b => { if (location.origin === b) { localStorage.setItem('algorithmics.language', 'en'); localStorage.setItem('algth.tour.done', '1'); } }, base);
  const page = await context.newPage(); const writes = [];
  page.on('request', req => { if (/rpc\/(record_lesson_run|complete_lesson|start_lesson)/.test(req.url())) writes.push(req.url().split('/').pop()); });
  await page.goto(`${base}/login`); await page.waitForTimeout(500);
  await page.getByRole('button', { name: 'Student' }).first().click().catch(() => {});
  await page.locator('input[autocomplete=username], input[name=username]').first().fill(username);
  await page.locator('input[type=password]').first().fill('LocalDemo!2026');
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
  await page.waitForURL(/\/learn/, { timeout: 20000 }).catch(() => {});
  await page.waitForTimeout(2500);
  for (const b of await page.locator('.page-tour button').all()) if (await b.isVisible().catch(() => false)) { await b.click(); break; }
  const r = { tag, username, url: page.url(), ...(await check(page)), writes };
  results.push(r); console.log(JSON.stringify(r));
  await context.close();
}
try {
  await as(process.env.WITH ?? 'qa.all9.5293', 'with-ck', async page => {
    const islands = await page.locator('.harbor-island').evaluateAll(list => list.map(b => b.getAttribute('data-course')));
    await page.locator('.harbor-island[data-course="coding-knight"]').click().catch(() => {});
    await page.waitForTimeout(800);
    const start = await page.locator('a.harbor-start').getAttribute('href').catch(() => null);
    const title = await page.locator('.harbor-dispatch h2').textContent().catch(() => null);
    await page.screenshot({ path: `${out}/with-ck-lobby.png` });
    return { islands, ckListed: islands.includes('coding-knight'), start, title };
  });
  await as(process.env.WITHOUT ?? 'tester.1', 'without-ck', async page => {
    const islands = await page.locator('.harbor-island').evaluateAll(list => list.map(b => b.getAttribute('data-course')));
    await page.screenshot({ path: `${out}/without-ck-lobby.png` });
    await page.goto(`${base}/learn/courses`); await page.waitForTimeout(2500);
    const coursesText = (await page.locator('main').textContent())?.replace(/\s+/g, ' ') ?? '';
    await page.screenshot({ path: `${out}/without-ck-courses.png` });
    await page.goto(`${base}/learn/lesson/${CK7}`); await page.waitForTimeout(3000);
    const lessonText = (await page.locator('main').textContent())?.replace(/\s+/g, ' ').slice(0, 300) ?? '';
    const player = await page.locator('.ck, .kit-move-key').count();
    await page.screenshot({ path: `${out}/without-ck-direct-link.png` });
    return { islands, ckListed: islands.includes('coding-knight'), coursesMentionCK: /Coding Knight|อัศวินนักโค้ด/.test(coursesText), directLink: { player, lessonText } };
  });
} finally { await browser.close(); }
await writeFile(`${out}/results.json`, JSON.stringify(results, null, 1));
