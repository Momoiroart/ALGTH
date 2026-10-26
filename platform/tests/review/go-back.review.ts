import { test, expect, type Page, type TestInfo } from '@playwright/test';
import { openSignIn } from '../support/sign-in';
import { freshLearner } from '../support/learner';
import { seedPassword } from '../support/local-db';
import { capture } from './support';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

type Locale = 'en' | 'th';
const lang = (l: Locale) => (l === 'en' ? 'English' : 'ไทย');
const luauCourse = 'd1000000-0000-4000-8000-000000000001';
const luauModule1 = 'e1000000-0000-4000-8000-000000000001';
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
  await capture(page, info, { id: `${id}-${locale}`, title: `${title} (${lang(locale)})`, check, fullPage: false });
}

// The one back control: exactly one, in view without scrolling, no old links.
async function backControl(page: Page, href: RegExp) {
  const back = page.locator('.course-back');
  await expect(back).toHaveCount(1);
  await expect(back).toHaveAttribute('href', href);
  await expect(back).toBeInViewport();
  await expect(page.locator('a.course-all, .island-all')).toHaveCount(0);
  return back;
}

function writeReviewArtifacts(dir: string, base: string) {
  mkdirSync(dir, { recursive: true });
  const rows = [
    ['Student', 'Student', 'demo.student.ready', '/learn/courses: open a course, then a unit. One back pill per level: "Back to the island map" inside a unit, "Back to courses" on the island map.'],
    ['Parent', 'Parent, teacher or admin', 'demo.parent.a@example.test', 'Not affected.'],
    ['Teacher', 'Parent, teacher or admin', 'demo.teacher.a@example.test', 'Not affected.'],
    ['Admin', 'Parent, teacher or admin', 'demo.admin.a@example.test', 'Not affected.'],
  ];
  writeFileSync(join(dir, 'accounts.html'), `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Go-back review accounts</title>
<style>body{font:16px/1.6 system-ui,sans-serif;max-width:960px;margin:32px auto;padding:0 16px}table{border-collapse:collapse;width:100%}th,td{padding:8px 12px;border:1px solid #ddd;text-align:left}code{background:#f3effb;padding:2px 6px}</style></head>
<body><h1>Course page go-back control review</h1><p>Live URL: <a href="${base}/learn/courses">${base}/learn/courses</a>. Password for all: <code>${seedPassword}</code></p>
<table><tr><th>Role</th><th>Login choice</th><th>Account</th><th>What to inspect</th></tr>
${rows.map(r => `<tr><td>${r[0]}</td><td>${r[1]}</td><td><code>${r[2]}</code></td><td>${r[3]}</td></tr>`).join('\n')}</table>
<p>The deck signs in a fresh synthetic learner (Luau, Module 1 open), removed after each run.</p></body></html>`);
  writeFileSync(join(dir, 'verification.json'), JSON.stringify({
    schema: 1, topic: 'go-back',
    source: { branch: 'relief/sleep-gate2b', parts: { 'sleeping/2026-10-23': '0ae42944', 'claude/learn-go-back': '674a514d' } },
    server: { url: base, backend: 'local synthetic demo Supabase stack' },
    checksRun: ['Unit level: one .course-back to the island map, in view, no old links', 'Map level: one .course-back to /learn/courses',
      'Each click goes up exactly one level', 'Short PC 1024x768: the control stays in view (desktop project)'],
  }, null, 2));
}

for (const locale of ['en', 'th'] as const) {
  test(`${locale} course page: one back control, one level up`, async ({ page }, info: TestInfo) => {
    test.skip(process.env.REVIEW_TOPIC !== 'go-back');
    test.setTimeout(180_000);
    const base = info.project.use.baseURL || 'http://127.0.0.1:5176';
    if (process.env.REVIEW_DIR) writeReviewArtifacts(process.env.REVIEW_DIR, base);
    const learner = freshLearner(370 + ['desktop', 'tablet', 'phone'].indexOf(info.project.name) * 2 + (locale === 'th' ? 1 : 0));
    cleanups.push(learner.remove);
    await signIn(page, locale, learner.username);

    await page.goto(`/learn/courses?course=${luauCourse}&unit=${luauModule1}`);
    const unitBack = await backControl(page, new RegExp(`course=${luauCourse}(?!.*unit=)`));
    await shot(page, info, locale, '01-unit-back', 'Inside a unit: back to the island map',
      'Location: Student → My lessons → Luau → Module 1. Expected: one pill with a left chevron, "Back to the island map" / "กลับไปแผนที่หมู่เกาะ", with the course name beside it. No "← เลือกคอร์ส" or "← แผนที่หมู่เกาะ" text links.');

    await unitBack.click();
    await expect(page).toHaveURL(new RegExp(`course=${luauCourse}`));
    await expect(page).not.toHaveURL(/unit=/);
    const mapBack = await backControl(page, /\/learn\/courses$/);
    await shot(page, info, locale, '02-map-back', 'Island map: back to courses',
      'Location: after pressing the pill. Expected: the Luau island map; the pill now reads "Back to courses" / "กลับไปเลือกคอร์ส".');

    await mapBack.click();
    await expect(page).toHaveURL(/\/learn\/courses$/);
    await shot(page, info, locale, '03-courses', 'Course chart after going back',
      'Location: after pressing the pill again. Expected: the course chart (choose a course).');

    if (info.project.name === 'desktop') {
      await page.setViewportSize({ width: 1024, height: 768 });
      await page.goto(`/learn/courses?course=${luauCourse}&unit=${luauModule1}`);
      await backControl(page, new RegExp(`course=${luauCourse}`));
      await shot(page, info, locale, '04-short-pc', 'Short PC screen (1024×768): the control stays',
        'Location: Module 1 on a 1024×768 screen. Expected: the back pill is visible without scrolling (it used to be hidden at this size).');
    }
  });
}
