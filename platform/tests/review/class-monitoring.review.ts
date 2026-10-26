import { test, expect, type Page, type TestInfo } from '@playwright/test';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { openSignIn } from '../support/sign-in';
import { demoOrg, fixtureId, readLocalSql, runLocalSql, seedPassword } from '../support/local-db';
import { capture } from './support';
import { pinAdminLook } from '../support/admin-look';
// The old admin look on purpose: Y3 made the new look the default (admin-default-home.spec.ts covers it).
test.beforeEach(({ page }) => pinAdminLook(page, 'off'));

// Owner review pack: rework row 4 (gpt/class-monitoring 348eb4e2). One synthetic class with one ended meeting yesterday:
// the teacher submits, the admin sends it back with the inline form, the teacher replies and resends, the admin sees
// round 2 (earlier reason, reply, what changed), and the class monitor's cell opens that report. Real local DB rows,
// removed after each test. Run: REVIEW_TOPIC=class-monitoring PLAYWRIGHT_BASE_URL=<preview> npx playwright test --config=playwright.monitor.config.ts
type Locale = 'en' | 'th';
const lang = (l: Locale) => (l === 'en' ? 'English' : 'ไทย');
const teacher = '00000000-0000-4000-8000-000000000002';

async function signIn(page: Page, locale: Locale, user: string) {
  await openSignIn(page);
  await page.locator('.language-switch select').selectOption(locale);
  await page.locator('.auth-kind button').nth(1).click();
  await page.locator('#login-identifier').fill(user);
  await page.locator('#login-password').fill(seedPassword);
  await page.locator('form .auth-primary').click();
  await page.waitForURL(/\/(teach|admin)$/);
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
    ['Student', 'Student', 'demo.student.ready', 'Not affected.'],
    ['Parent', 'Parent, teacher or admin', 'demo.parent.a@example.test', 'Not affected.'],
    ['Teacher', 'Parent, teacher or admin', 'demo.teacher.a@example.test', '/teach/logs: a sent-back report shows the reason and an optional reply box; resend it.'],
    ['Admin', 'Parent, teacher or admin', 'demo.admin.a@example.test', '/admin/logs: Send back opens an inline form (quick reasons); a resent report shows round 2, the earlier reason, the reply and what changed; the class monitor cell opens the report.'],
  ];
  writeFileSync(join(dir, 'accounts.html'), `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Class monitoring review accounts</title>
<style>body{font:16px/1.6 system-ui,sans-serif;max-width:960px;margin:32px auto;padding:0 16px}table{border-collapse:collapse;width:100%}th,td{padding:8px 12px;border:1px solid #ddd;text-align:left}code{background:#f3effb;padding:2px 6px}</style></head>
<body><h1>Class monitoring and send-back review</h1><p>Live URL: <a href="${base}/admin/logs">${base}/admin/logs</a>. Password for all: <code>${seedPassword}</code></p>
<table><tr><th>Role</th><th>Login choice</th><th>Account</th><th>What to inspect</th></tr>
${rows.map(r => `<tr><td>${r[0]}</td><td>${r[1]}</td><td><code>${r[2]}</code></td><td>${r[3]}</td></tr>`).join('\n')}</table>
<p>The deck adds one synthetic class and meeting per run and removes them afterwards.</p></body></html>`);
  writeFileSync(join(dir, 'verification.json'), JSON.stringify({
    schema: 1, topic: 'class-monitoring', source: { branch: 'gpt/class-monitoring', head: '4ee80877', migration: '20261024090000_teaching_log_reviews (forward-only, applied locally)' },
    server: { url: base, backend: 'local synthetic demo Supabase stack' },
    checksRun: ['Inline send-back form with quick reasons', 'Teacher reply saved with the resend', 'Admin card: resent round 2, earlier reason, reply, what changed', 'Monitor cell links to ?report= and opens that report', 'No sideways page scroll'],
  }, null, 2));
}

for (const locale of ['en', 'th'] as const) {
  test(`${locale} send back, reply, round 2, monitor link`, async ({ page }, info) => {
    test.skip(process.env.REVIEW_TOPIC !== 'class-monitoring');
    test.setTimeout(240_000);
    const base = info.project.use.baseURL || '';
    if (process.env.REVIEW_DIR) writeReviewArtifacts(process.env.REVIEW_DIR, base);
    const slot = ['desktop', 'tablet', 'phone'].indexOf(info.project.name) * 2 + (locale === 'th' ? 1 : 0);
    const c = fixtureId('ca7b0000', 960 + slot);
    const title = `Monitor review ${info.project.name} ${locale}`;
    // Yesterday in Bangkok, an evening slot per test so teacher A's meetings never overlap.
    const day = new Date(Date.now() + 7 * 3600_000 - 86_400_000).toISOString().slice(0, 10);
    const start = `${day}T${String(19 + Math.floor(slot / 3)).padStart(2, '0')}:${String((slot % 3) * 20).padStart(2, '0')}:00+07:00`;
    const cleanup = () => runLocalSql(`
      delete from public.teaching_logs where session_id in (select id from public.sessions where class_id='${c}');
      delete from public.sessions where class_id='${c}'; delete from public.classes where id='${c}';`);
    cleanup();
    try {
      runLocalSql(`insert into public.classes(id,org_id,name,teacher_id) values ('${c}','${demoOrg}','${title}','${teacher}');
        insert into public.sessions(org_id,class_id,teacher_id,starts_at,ends_at) values ('${demoOrg}','${c}','${teacher}','${start}',(timestamptz '${start}' + interval '15 minutes'));`);
      await signIn(page, locale, 'demo.teacher.a@example.test');
      await page.goto(`/teach/logs?class=${c}`);
      let form = page.locator('details.ops-panel[data-session-id]').first();
      await form.locator('textarea[name=note]').fill('First report');
      await form.locator('button[value=submit]').click();
      await expect(page.locator('.ops-message')).toBeVisible();
      await page.locator('.account-signout').click();

      await signIn(page, locale, 'demo.admin.a@example.test');
      await page.goto('/admin/logs');
      let card = page.locator('.ops-review').filter({ hasText: title });
      await card.locator('button[aria-expanded]').click();
      await card.locator('.report-quick-reasons button').nth(1).click();
      await card.locator('.report-send-back').scrollIntoViewIfNeeded();
      await shot(page, info, locale, '01-send-back', 'Admin: send back inline', 'Location: Admin → Logs, the synthetic report. Expected: the reason box opens under the card (no browser pop-up), three quick reasons, the picked one fills the box; Send back to teacher / Cancel.');
      await card.locator('.report-send-back button[type=submit]').click();
      await expect(page.locator('.ops-message')).toBeVisible();
      await page.locator('.account-signout').click();

      await signIn(page, locale, 'demo.teacher.a@example.test');
      await page.goto(`/teach/logs?class=${c}`);
      form = page.locator('details.ops-panel[data-session-id]').first();
      await form.locator('textarea[name=reply]').fill('Added the missing lesson.');
      await form.locator('textarea[name=note]').fill('Fixed report');
      await form.locator('textarea[name=reply]').scrollIntoViewIfNeeded();
      await shot(page, info, locale, '02-teacher-reply', 'Teacher: sent-back report with a reply', 'Location: Teacher → Class logs. Expected: the report says it was returned, with the admin\'s reason; an optional "Reply to the admin" box holds the reply; the note is changed.');
      await form.locator('button[value=submit]').click();
      await expect(page.locator('.ops-message')).toBeVisible();
      await page.locator('.account-signout').click();

      await signIn(page, locale, 'demo.admin.a@example.test');
      await page.goto('/admin/logs');
      card = page.locator('.ops-review').filter({ hasText: title });
      await expect(card.locator('.report-resent')).toContainText('2');
      await expect(card.locator('.report-resent')).toContainText('Added the missing lesson.');
      await card.locator('.report-resent').scrollIntoViewIfNeeded();
      await shot(page, info, locale, '03-round-2', 'Admin: resent report, round 2', 'Expected: "Resent · round 2", the earlier reason, the teacher\'s reply, and What changed: Note: First report → Fixed report.');

      const logId = readLocalSql(`select l.id from public.teaching_logs l join public.sessions s on s.id=l.session_id where s.class_id='${c}'`);
      const link = page.locator(`a[href*="/admin/logs?report=${logId}"]`);
      await link.scrollIntoViewIfNeeded();
      await shot(page, info, locale, '04-monitor', 'Admin: class monitor', 'Location: the class monitor on Admin → Logs. Expected: this month\'s meetings per class with each report\'s state; a written report\'s cell is a link.');
      const href = await link.getAttribute('href');
      await link.click();
      await expect(page).toHaveURL(/report=/);
      await shot(page, info, locale, '05-monitor-opens', 'Admin: the monitor link opens the report', `Expected: after pressing the cell (${href}), the matching report is shown, not a dead link.`);
    } finally { cleanup(); }
  });
}
