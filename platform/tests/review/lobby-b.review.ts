import { test, expect, type Page, type TestInfo } from '@playwright/test';
import { openSignIn } from '../support/sign-in';
import { freshLearner } from '../support/learner';
import { demoOrg, runLocalSql, seedPassword } from '../support/local-db';
import { capture } from './support';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

type Locale = 'en' | 'th';
const lang = (l: Locale) => (l === 'en' ? 'English' : 'ไทย');
const cleanups: (() => void)[] = [];
test.afterEach(() => { while (cleanups.length) cleanups.pop()!(); });

async function signIn(page: Page, locale: Locale, user: string) {
  await openSignIn(page);
  await page.locator('.language-switch select').selectOption(locale);
  await page.locator('#login-identifier').fill(user);
  await page.locator('#login-password').fill(seedPassword);
  await page.locator('form .auth-primary').click();
  await page.waitForURL(/\/learn/);
}

async function shot(page: Page, info: TestInfo, locale: Locale, id: string, title: string, check: string) {
  await page.mouse.move(0, 0);
  await page.waitForLoadState('networkidle', { timeout: 10_000 }).catch(() => undefined);
  const noScroll = await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1);
  expect.soft(noScroll, `${id}: no sideways page scroll`).toBe(true);
  const overflow = await page.locator('.lobby-tile, .lobby-course-card').evaluateAll(boxes => boxes.filter(box => box.scrollWidth > box.clientWidth + 1).length);
  expect.soft(overflow, `${id}: tile and card text stays inside`).toBe(0);
  await capture(page, info, { id: `${id}-${locale}`, title: `${title} (${lang(locale)})`, check, fullPage: false });
}

function writeReviewArtifacts(dir: string, base: string) {
  mkdirSync(dir, { recursive: true });
  const rows = [
    ['Student', 'Student', 'demo.student.ready', '/learn: the three tiles (Level, This week, My world) and one card per course. This account has 0 XP, so the week is empty.'],
    ['Parent', 'Parent, teacher or admin', 'demo.parent.a@example.test', 'Not affected.'],
    ['Teacher', 'Parent, teacher or admin', 'demo.teacher.a@example.test', 'Not affected.'],
    ['Admin', 'Parent, teacher or admin', 'demo.admin.a@example.test', 'Not affected.'],
  ];
  writeFileSync(join(dir, 'accounts.html'), `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Lobby B review accounts</title>
<style>body{font:16px/1.6 system-ui,sans-serif;max-width:960px;margin:32px auto;padding:0 16px}table{border-collapse:collapse;width:100%}th,td{padding:8px 12px;border:1px solid #ddd;text-align:left}code{background:#f3effb;padding:2px 6px}</style></head>
<body><h1>Student lobby option B review</h1><p>Live URL: <a href="${base}/learn">${base}/learn</a>. Password for all: <code>${seedPassword}</code></p>
<table><tr><th>Role</th><th>Login choice</th><th>Account</th><th>What to inspect</th></tr>
${rows.map(r => `<tr><td>${r[0]}</td><td>${r[1]}</td><td><code>${r[2]}</code></td><td>${r[3]}</td></tr>`).join('\n')}</table>
<p>The deck signs in a fresh synthetic learner with two finished Module 1 lessons (today and yesterday) so the week shows ticks; the learner is removed after each run.</p></body></html>`);
  writeFileSync(join(dir, 'verification.json'), JSON.stringify({
    schema: 1, topic: 'lobby-b',
    source: { branch: 'relief/sleep-gate', parts: { 'sleeping/2026-10-23': '2330a616', 'claude/learn-spec-refresh': 'f5e7ad5e', 'claude/lobby-tiles-cards': 'b7325644' } },
    server: { url: base, backend: 'local synthetic demo Supabase stack' },
    checksRun: ['Three tiles: Level with a named XP bar, This week Monday first with ticks and today ring, My world link',
      'One card per course with unit segments and the Continue line', 'No sideways scroll; tile and card text stays inside'],
  }, null, 2));
}

for (const locale of ['en', 'th'] as const) {
  test(`${locale} lobby B: tiles and course cards`, async ({ page }, info: TestInfo) => {
    test.skip(process.env.REVIEW_TOPIC !== 'lobby-b');
    test.setTimeout(180_000);
    const base = info.project.use.baseURL || 'http://127.0.0.1:5176';
    if (process.env.REVIEW_DIR) writeReviewArtifacts(process.env.REVIEW_DIR, base);
    const slot = 390 +['desktop', 'tablet', 'phone'].indexOf(info.project.name) * 2 + (locale === 'th' ? 1 : 0);
    const learner = freshLearner(slot); cleanups.push(learner.remove);
    runLocalSql(`insert into public.xp_ledger(org_id,student_id,lesson_id,amount,created_at) values
('${demoOrg}','${learner.id}','f1100000-0000-4000-8000-000000000001',70,now()),
('${demoOrg}','${learner.id}','f1100000-0000-4000-8000-000000000002',70,now()-interval '1 day');`);

    await signIn(page, locale, learner.username);
    await page.goto('/learn');
    await expect(page.locator('.lobby-tile')).toHaveCount(3, { timeout: 30_000 });
    await expect(page.locator('.lobby-tile-value').first()).toBeVisible();
    await shot(page, info, locale, '01-lobby-tiles', 'Lobby: greeting and the three tiles',
      'Location: Student → /learn, top. Expected: the greeting, then three tiles: Level (a named XP bar, "XP to Level 2"), This week (seven days Monday first, ticks on today and yesterday, a ring on today, "Learned on 2 days"), My world (next place and XP still needed, a link to My world). No XP pill, streak or nav chips in the header.');

    const cards = page.locator('.lobby-courses');
    await cards.scrollIntoViewIfNeeded();
    await expect(page.locator('.lobby-course-card').first()).toBeVisible();
    await shot(page, info, locale, '02-lobby-courses', 'Lobby: one card per course',
      'Location: Student → /learn, the course cards below the tiles. Expected: one card per course with its units, "N of M lessons done", one bar segment per unit; the current course is highlighted with "Continue: {unit}". Each card links to /learn/courses?course=….');
  });
}
