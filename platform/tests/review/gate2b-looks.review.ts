import { test, expect, type Page, type TestInfo } from '@playwright/test';
import { openSignIn } from '../support/sign-in';
import { seedPassword } from '../support/local-db';
import { capture } from './support';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

// Gate2b visual checks: family weekly/month, admin class table + day cards + week detail, phone nav labels at 320/360/390.
type Locale = 'en' | 'th';
const lang = (l: Locale) => (l === 'en' ? 'English' : 'ไทย');
const accounts = { student: 'demo.student.ready', parent: 'demo.parent.a@example.test', admin: 'demo.admin.a@example.test' };

async function signIn(page: Page, locale: Locale, role: keyof typeof accounts) {
  await openSignIn(page);
  await page.locator('.language-switch select').selectOption(locale);
  if (role !== 'student') await page.locator('.auth-kind button').nth(1).click();
  await page.locator('#login-identifier').fill(accounts[role]);
  await page.locator('#login-password').fill(seedPassword);
  await page.locator('form .auth-primary').click();
  await page.waitForURL(/\/(teach|admin|family|learn)/);
}

async function shot(page: Page, info: TestInfo, locale: Locale, id: string, title: string, check: string) {
  await page.mouse.move(0, 0);
  await page.waitForLoadState('networkidle', { timeout: 10_000 }).catch(() => undefined);
  const noScroll = await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1);
  expect.soft(noScroll, `${id}: no sideways page scroll`).toBe(true);
  await capture(page, info, { id: `${id}-${locale}`, title: `${title} (${lang(locale)})`, check, fullPage: false });
}

// No control may appear twice: inside each nav landmark, every visible link/button label is unique.
async function noDuplicateNav(page: Page, id: string) {
  for (const nav of await page.locator('nav:visible').all()) {
    const labels = await nav.locator('a:visible, button:visible').evaluateAll(els => els.map(e => (e.getAttribute('aria-label') || e.textContent || '').trim()).filter(Boolean));
    expect.soft(new Set(labels).size, `${id}: nav labels unique (${labels.join(' | ')})`).toBe(labels.length);
  }
}

function writeReviewArtifacts(dir: string, base: string) {
  mkdirSync(dir, { recursive: true });
  const rows = [
    ['Student', 'Student', accounts.student, 'Phone: bottom nav labels readable (13px) at 320/360/390, nothing cut off.'],
    ['Parent', 'Parent, teacher or admin', accounts.parent, '/family: the weekly row sits in the grid; phone month shows class blocks.'],
    ['Teacher', 'Parent, teacher or admin', 'demo.teacher.a@example.test', 'Not changed in this gate.'],
    ['Admin', 'Parent, teacher or admin', accounts.admin, '/admin/classes: 13px table labels. /admin/calendar: day cards have a frame (no side stripe); on tablet/phone the week detail sits below the grid.'],
  ];
  writeFileSync(join(dir, 'accounts.html'), `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Gate2b looks accounts</title>
<style>body{font:16px/1.6 system-ui,sans-serif;max-width:960px;margin:32px auto;padding:0 16px}table{border-collapse:collapse;width:100%}th,td{padding:8px 12px;border:1px solid #ddd;text-align:left}code{background:#f3effb;padding:2px 6px}</style></head>
<body><h1>Gate2b visual checks</h1><p>Live URL: <a href="${base}/">${base}/</a>. Password for all: <code>${seedPassword}</code></p>
<table><tr><th>Role</th><th>Login choice</th><th>Account</th><th>What to inspect</th></tr>
${rows.map(r => `<tr><td>${r[0]}</td><td>${r[1]}</td><td><code>${r[2]}</code></td><td>${r[3]}</td></tr>`).join('\n')}</table></body></html>`);
  writeFileSync(join(dir, 'verification.json'), JSON.stringify({
    schema: 1, topic: 'gate2b-looks', source: { branch: 'relief/sleep-gate2b', head: '96c218f5' },
    server: { url: base, backend: 'local synthetic demo Supabase stack' },
    checksRun: ['No sideways page scroll on every shot', 'Nav labels unique (no control shown twice)', 'Phone nav at 320/360/390 (phone project)'],
  }, null, 2));
}

for (const locale of ['en', 'th'] as const) {
  test(`${locale} family page`, async ({ page }, info) => {
    test.skip(process.env.REVIEW_TOPIC !== 'gate2b-looks');
    test.setTimeout(120_000);
    if (process.env.REVIEW_DIR) writeReviewArtifacts(process.env.REVIEW_DIR, info.project.use.baseURL || '');
    await signIn(page, locale, 'parent');
    await page.goto('/family');
    await noDuplicateNav(page, '01-family');
    await shot(page, info, locale, '01-family', 'Family calendar', 'Location: Parent → Family. Expected: the week row is part of the calendar grid; on phone the month shows class blocks, not dots. No control twice.');
  });

  test(`${locale} admin tables and calendar`, async ({ page }, info) => {
    test.skip(process.env.REVIEW_TOPIC !== 'gate2b-looks');
    test.setTimeout(120_000);
    // The class table and period board are the admin v2 workspace (stored per admin, as AdminToday's switch writes it).
    await page.addInitScript(() => localStorage.setItem('algorithmics:admin-workspace:v2:00000000-0000-4000-8000-000000000001', 'on'));
    await signIn(page, locale, 'admin');
    await page.goto('/admin/classes');
    await expect(page.locator('.admin-class-table').first()).toBeVisible({ timeout: 15_000 });
    await noDuplicateNav(page, '02-classes');
    await shot(page, info, locale, '02-admin-classes', 'Admin class table', 'Location: Admin → Classes. Expected: table labels 13px and readable; no sideways scroll.');
    await page.goto('/admin/calendar');
    // The period board is the v2 week/month view (Day keeps the room timetable).
    await page.getByRole('group', { name: locale === 'en' ? 'Calendar view' : 'มุมมองตารางเรียน' }).getByRole('button', { name: locale === 'en' ? 'Week' : 'สัปดาห์', exact: true }).click();
    await expect(page.locator('.admin-period-board')).toBeVisible({ timeout: 15_000 });
    await noDuplicateNav(page, '03-calendar');
    await shot(page, info, locale, '03-admin-calendar', 'Admin calendar day cards', 'Location: Admin → Calendar. Expected: day cards show a frame, not a coloured side stripe; on tablet/phone the week detail is below the grid.');
  });

  test(`${locale} phone nav widths`, async ({ page }, info) => {
    test.skip(process.env.REVIEW_TOPIC !== 'gate2b-looks' || info.project.name !== 'phone');
    test.setTimeout(120_000);
    await signIn(page, locale, 'student');
    for (const width of [320, 360, 390]) {
      await page.setViewportSize({ width, height: 780 });
      await page.goto('/learn');
      await noDuplicateNav(page, `04-nav-${width}`);
      await shot(page, info, locale, `04-nav-${width}`, `Phone nav at ${width}px`, `Location: Student home on a ${width}px phone. Expected: every bottom nav label fully visible at 13px, none clipped or overlapping.`);
    }
  });
}
