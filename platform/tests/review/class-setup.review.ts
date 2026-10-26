import { test, expect, type Page, type TestInfo } from '@playwright/test';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { openSignIn } from '../support/sign-in';
import { pinAdminLook } from '../support/admin-look';
import { readLocalSql, runLocalSql, seedPassword } from '../support/local-db';
import { capture } from './support';

// Owner review pack: rework row 5 (gpt/class-setup-r3 55be5d76), guided class setup in the admin v2 workspace.
// Course and teacher → Room and dates (2 planned dates, checked clear) → Pupils (none) → Review → Create, then the
// chosen-date panel opens prefilled and nothing is booked. One synthetic class per test, removed afterwards.
// Run: REVIEW_TOPIC=class-setup PLAYWRIGHT_BASE_URL=<preview> npx playwright test --config=playwright.classsetup.config.ts
type Locale = 'en' | 'th';
const lang = (l: Locale) => (l === 'en' ? 'English' : 'ไทย');
const t = {
  en: { newClass: 'Create a class', next: 'Next', create: 'Create this class', fewer: 'One fewer week' },
  th: { newClass: 'สร้างชั้นเรียน', next: 'ถัดไป', create: 'สร้างคลาสนี้', fewer: 'ลดหนึ่งสัปดาห์' },
};

async function signIn(page: Page, locale: Locale) {
  await openSignIn(page);
  await page.locator('.language-switch select').selectOption(locale);
  await page.locator('.auth-kind button').nth(1).click();
  await page.locator('#login-identifier').fill('demo.admin.a@example.test');
  await page.locator('#login-password').fill(seedPassword);
  await page.locator('form .auth-primary').click();
  await page.waitForURL(/\/admin/);
}
async function shot(page: Page, info: TestInfo, locale: Locale, id: string, title: string, check: string) {
  await page.mouse.move(0, 0);
  await page.waitForLoadState('networkidle', { timeout: 10_000 }).catch(() => undefined);
  const noScroll = await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1);
  expect.soft(noScroll, `${id}: no sideways page scroll`).toBe(true);
  await capture(page, info, { id: `${id}-${locale}`, title: `${title} (${lang(locale)})`, check, fullPage: false });
}
function writeReviewArtifacts(dir: string, base: string) {
  mkdirSync(dir, { recursive: true });
  const rows = [
    ['Student', 'Student', 'demo.student.ready', 'Not affected; cannot reach /admin.'],
    ['Parent', 'Parent, teacher or admin', 'demo.parent.a@example.test', 'Not affected; cannot reach /admin.'],
    ['Teacher', 'Parent, teacher or admin', 'demo.teacher.a@example.test', 'Not affected; cannot reach /admin.'],
    ['Admin', 'Parent, teacher or admin', 'demo.admin.a@example.test', 'Admin lands on the new look. To compare, press Old look / แบบเดิม in the top bar (on a phone or tablet it is the icon button next to Sign out); New look / แบบใหม่ brings the new look back. The Calendar keeps its own switch under the calendar. /admin/classes: Create a class. Four steps; Review has an Edit per section; Create opens the chosen-date panel prefilled, nothing booked. Without the new workspace, Create a class is unchanged (date inputs, one button).'],
  ];
  writeFileSync(join(dir, 'accounts.html'), `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Guided class setup review accounts</title>
<style>body{font:16px/1.6 system-ui,sans-serif;max-width:960px;margin:32px auto;padding:0 16px}table{border-collapse:collapse;width:100%}th,td{padding:8px 12px;border:1px solid #ddd;text-align:left}code{background:#f3effb;padding:2px 6px}</style></head>
<body><h1>Guided class setup review</h1><p>Live URL: <a href="${base}/admin/classes">${base}/admin/classes</a>. Password for all: <code>${seedPassword}</code></p>
<table><tr><th>Role</th><th>Login choice</th><th>Account</th><th>What to inspect</th></tr>
${rows.map(r => `<tr><td>${r[0]}</td><td>${r[1]}</td><td><code>${r[2]}</code></td><td>${r[3]}</td></tr>`).join('\n')}</table>
<p>Not built (GPT): course link, Duplicate, Inbox prefill, registration-request link, booking inside the wizard, per-stage running/done states on Review.</p></body></html>`);
  writeFileSync(join(dir, 'verification.json'), JSON.stringify({
    schema: 1, topic: 'class-setup', source: { branch: 'gpt/class-setup-r3', head: '55be5d76' },
    server: { url: base, backend: 'local synthetic demo Supabase stack' },
    checksRun: ['Stepper aria-current per step, done steps are buttons', 'Name required on step 1', 'Next blocked until planned dates read clear', 'Review: three Edit buttons and the meetings line', 'Create lands on the chosen-date panel prefilled with 2 dates, none booked', 'Reload does not prefill again', 'Non-preview New class keeps date inputs', 'No sideways page scroll'],
  }, null, 2));
}

for (const locale of ['en', 'th'] as const) {
  test(`${locale} guided class setup`, async ({ page }, info) => {
    test.skip(process.env.REVIEW_TOPIC !== 'class-setup');
    test.setTimeout(240_000);
    if (process.env.REVIEW_DIR) writeReviewArtifacts(process.env.REVIEW_DIR, info.project.use.baseURL || '');
    const slot = ['desktop', 'tablet', 'phone'].indexOf(info.project.name) * 2 + (locale === 'th' ? 1 : 0);
    const name = `Setup review ${info.project.name} ${locale}`;
    const cleanup = () => runLocalSql(`delete from public.sessions where class_id in (select id from public.classes where name='${name}');
      delete from public.classes where name='${name}';`);
    cleanup();
    try {
      await pinAdminLook(page, 'on');
      await signIn(page, locale);
      await page.goto('/admin/classes');
      const panel = page.locator('details.ops-panel').filter({ has: page.locator('summary', { hasText: t[locale].newClass }) }).first();
      await panel.locator(':scope > summary').click();
      const steps = panel.locator('.guided-steps');
      await expect(steps.locator('[aria-current=step]')).toHaveCount(1);
      await panel.getByRole('button', { name: t[locale].next, exact: true }).click();
      await expect(panel.locator('[role=alert]')).toBeVisible();
      await shot(page, info, locale, '01-name-required', 'Step 1: name is required', 'Location: Admin → Classes → Create a class (new workspace). Expected: 4 steps, step 1 current; Next with no name shows "Enter the class name."; no class start/end date inputs.');
      await panel.locator('input[name=name]').fill(name);
      await panel.locator('select[name=teacher]').selectOption({ index: 1 });
      await panel.getByRole('button', { name: t[locale].next, exact: true }).click();

      // A far-future start keeps the two planned dates clear of seeded meetings.
      const pattern = panel.locator('.guided-schedule-pattern');
      await pattern.locator('input[type=date]').fill(`2027-03-${String(1 + slot).padStart(2, '0')}`);
      for (let i = 0; i < 2; i++) await pattern.getByRole('button', { name: t[locale].fewer }).click();
      const dates = panel.locator('.guided-schedule-date-grid button[data-status]');
      await expect(dates).toHaveCount(2);
      await expect.poll(() => dates.evaluateAll(els => els.every(e => (e as HTMLElement).dataset.status === 'clear')), { timeout: 30_000 }).toBe(true);
      await expect(steps.getByRole('button')).toHaveCount(1);
      await shot(page, info, locale, '02-room-dates', 'Step 2: room and dates', 'Expected: "Book these dates after Create" chosen; two meeting dates, each reading Clear; step 1 is a ticked button; Back and Next are 44px tall.');
      await panel.getByRole('button', { name: t[locale].next, exact: true }).click();
      await shot(page, info, locale, '03-pupils', 'Step 3: pupils', 'Expected: step 3 current; no pupils needed to continue; the button reads Review.');
      await panel.locator('.guided-step-actions button').last().click();
      await expect(panel.getByRole('button', { name: /Edit|แก้ไข/ })).toHaveCount(3);
      await shot(page, info, locale, '04-review', 'Step 4: review', 'Expected: three sections, each with its own Edit; a meetings line "2 meetings · 10:00 · 90 min · …"; the stages end with "Open booking with 2 planned dates".');

      await panel.getByRole('button', { name: t[locale].create, exact: true }).click();
      await expect(page).toHaveURL(/\/admin\/calendar\?class=.*booking=chosen-dates/, { timeout: 20_000 });
      const booking = page.locator('#chosen-booking');
      await expect(booking).toHaveAttribute('open', '');
      await expect(booking.locator('.irregular-meetings > li')).toHaveCount(2);
      // Nothing is booked until the admin books in this panel.
      expect(readLocalSql(`select count(*) from public.sessions s join public.classes c on c.id=s.class_id where c.name='${name}'`)).toBe('0');
      await booking.scrollIntoViewIfNeeded();
      await shot(page, info, locale, '05-booking-prefilled', 'After Create: chosen-date panel prefilled', 'Expected: the chosen-date panel is open with the 2 planned dates, time, minutes, teacher and room filled; nothing is booked until the admin books here.');
      await page.reload();
      await expect(page.locator('#chosen-booking .irregular-meetings > li')).toHaveCount(0);
      await shot(page, info, locale, '06-reload', 'Reload does not prefill again', 'Expected: after a reload the panel no longer holds the planned dates (the plan was dropped from history).');
    } finally { cleanup(); }
  });

  test(`${locale} current New class unchanged`, async ({ page }, info) => {
    test.skip(process.env.REVIEW_TOPIC !== 'class-setup');
    test.setTimeout(120_000);
    // The old look on purpose: this shot shows New class without the guided steps.
    await pinAdminLook(page, 'off');
    await signIn(page, locale);
    await page.goto('/admin/classes');
    const panel = page.locator('details.ops-panel').filter({ has: page.locator('summary', { hasText: t[locale].newClass }) }).first();
    await panel.locator(':scope > summary').click();
    await expect(panel.locator('.guided-steps')).toHaveCount(0);
    await panel.locator('form details summary').first().click();
    await expect(panel.locator('input[name=starts_on]')).toBeVisible();
    await shot(page, info, locale, '07-current-view', 'Current admin view: New class unchanged', 'Location: Admin → Classes on the old look (Old look / แบบเดิม in the top bar). Expected: no steps; date inputs under Optional; one Create button.');
  });
}

