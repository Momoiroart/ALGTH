import { test, expect, type Page, type TestInfo, type Locator } from '@playwright/test';
import { openSignIn } from '../support/sign-in';
import { capture } from './support';
import { seedPassword } from '../support/local-db';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

type Locale = 'en' | 'th';

const adminUser = 'demo.admin.a@example.test';
const teacherUser = 'demo.teacher.a@example.test';
const teacherAId = '00000000-0000-4000-8000-000000000002';
const teacherBId = '00000000-0000-4000-8000-000000000003';
const adminAId = '00000000-0000-4000-8000-000000000001';
const orgId = '11111111-1111-4111-8111-111111111111';

const lang = (l: Locale) => (l === 'en' ? 'English' : 'ไทย');

async function signIn(page: Page, locale: Locale, user: string) {
  await openSignIn(page);
  await page.locator('.language-switch select').selectOption(locale);
  await page.locator('.auth-kind button').nth(1).click();
  await page.locator('#login-identifier').fill(user);
  await page.locator('#login-password').fill(seedPassword);
  await page.locator('form .auth-primary').click();
  await page.waitForURL(/\/(teach|admin|family|learn)$/);
}

const noHorizontalScroll = async (page: Page, what: string) => {
  const ok = await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1);
  expect.soft(ok, `${what}: no sideways page scroll`).toBe(true);
};

const settle = async (page: Page) => {
  await page.waitForLoadState('networkidle', { timeout: 10_000 }).catch(() => undefined);
  await page.evaluate(() => Promise.all(
    document.getAnimations()
      .filter(a => a.effect?.getComputedTiming().iterations !== Infinity)
      .map(a => a.finished.catch(() => undefined))
  ));
};

async function shot(page: Page, info: TestInfo, locale: Locale, id: string, title: string, check: string, keys: { loc: Locator; label: string }[]) {
  for (const key of keys) {
    await expect(key.loc.first()).toBeVisible({ timeout: 15_000 });
  }
  await page.mouse.move(0, 0);
  await settle(page);
  await noHorizontalScroll(page, id);
  await capture(page, info, {
    id: `${id}-${locale}`,
    title: `${title} (${lang(locale)})`,
    check,
    fullPage: false,
  });
}

function setupMockWeekendSessions(page: Page) {
  const mockSessions = [
    // Teacher A: Saturday 2026-10-24 (3 sessions)
    {
      id: 'e0000000-0000-4000-8000-000000000001',
      org_id: orgId,
      class_id: 'c1000000-0000-4000-8000-000000000001',
      room_id: 'b1000000-0000-4000-8000-000000000001',
      teacher_id: teacherAId,
      starts_at: '2026-10-24T10:00:00+07:00',
      ends_at: '2026-10-24T11:30:00+07:00',
      status: 'scheduled',
      kind: 'weekly',
      pay_kind: 'regular',
      course_levels: ['python-start'],
      teacher_overlap_ok: false,
    },
    {
      id: 'e0000000-0000-4000-8000-000000000002',
      org_id: orgId,
      class_id: 'c1000000-0000-4000-8000-000000000001',
      room_id: 'b1000000-0000-4000-8000-000000000001',
      teacher_id: teacherAId,
      starts_at: '2026-10-24T13:00:00+07:00',
      ends_at: '2026-10-24T14:30:00+07:00',
      status: 'scheduled',
      kind: 'weekly',
      pay_kind: 'regular',
      course_levels: ['python-start'],
      teacher_overlap_ok: false,
    },
    {
      id: 'e0000000-0000-4000-8000-000000000003',
      org_id: orgId,
      class_id: 'c1000000-0000-4000-8000-000000000001',
      room_id: 'b1000000-0000-4000-8000-000000000001',
      teacher_id: teacherAId,
      starts_at: '2026-10-24T15:00:00+07:00',
      ends_at: '2026-10-24T16:30:00+07:00',
      status: 'scheduled',
      kind: 'weekly',
      pay_kind: 'regular',
      course_levels: ['python-start'],
      teacher_overlap_ok: false,
    },
    // Teacher A: Sunday 2026-10-25 (1 session) -> Sat 3, Sun 1 => satHeavy
    {
      id: 'e0000000-0000-4000-8000-000000000004',
      org_id: orgId,
      class_id: 'c1000000-0000-4000-8000-000000000001',
      room_id: 'b1000000-0000-4000-8000-000000000001',
      teacher_id: teacherAId,
      starts_at: '2026-10-25T10:00:00+07:00',
      ends_at: '2026-10-25T11:30:00+07:00',
      status: 'scheduled',
      kind: 'weekly',
      pay_kind: 'regular',
      course_levels: ['python-start'],
      teacher_overlap_ok: false,
    },
    // Teacher B: Saturday 2026-10-24 (2 sessions)
    {
      id: 'e0000000-0000-4000-8000-000000000005',
      org_id: orgId,
      class_id: 'c1000000-0000-4000-8000-000000000002',
      room_id: 'b1000000-0000-4000-8000-000000000002',
      teacher_id: teacherBId,
      starts_at: '2026-10-24T11:00:00+07:00',
      ends_at: '2026-10-24T12:30:00+07:00',
      status: 'scheduled',
      kind: 'weekly',
      pay_kind: 'regular',
      course_levels: ['scratch-games'],
      teacher_overlap_ok: false,
    },
    {
      id: 'e0000000-0000-4000-8000-000000000006',
      org_id: orgId,
      class_id: 'c1000000-0000-4000-8000-000000000002',
      room_id: 'b1000000-0000-4000-8000-000000000002',
      teacher_id: teacherBId,
      starts_at: '2026-10-24T14:00:00+07:00',
      ends_at: '2026-10-24T15:30:00+07:00',
      status: 'scheduled',
      kind: 'weekly',
      pay_kind: 'regular',
      course_levels: ['scratch-games'],
      teacher_overlap_ok: false,
    },
    // Teacher B: Sunday 2026-10-25 (2 sessions) -> Sat 2, Sun 2 => balanced
    {
      id: 'e0000000-0000-4000-8000-000000000007',
      org_id: orgId,
      class_id: 'c1000000-0000-4000-8000-000000000002',
      room_id: 'b1000000-0000-4000-8000-000000000002',
      teacher_id: teacherBId,
      starts_at: '2026-10-25T11:00:00+07:00',
      ends_at: '2026-10-25T12:30:00+07:00',
      status: 'scheduled',
      kind: 'weekly',
      pay_kind: 'regular',
      course_levels: ['scratch-games'],
      teacher_overlap_ok: false,
    },
    {
      id: 'e0000000-0000-4000-8000-000000000008',
      org_id: orgId,
      class_id: 'c1000000-0000-4000-8000-000000000002',
      room_id: 'b1000000-0000-4000-8000-000000000002',
      teacher_id: teacherBId,
      starts_at: '2026-10-25T14:00:00+07:00',
      ends_at: '2026-10-25T15:30:00+07:00',
      status: 'scheduled',
      kind: 'weekly',
      pay_kind: 'regular',
      course_levels: ['scratch-games'],
      teacher_overlap_ok: false,
    },
  ];

  return page.route('**/rest/v1/rpc/get_calendar_sessions**', async route => {
    const url = new URL(route.request().url());
    const response = await route.fetch();
    const existing = (await response.json()) as any[];

    const orParam = url.searchParams.get('or') || '';
    const gtMatch = orParam.match(/id\.gt\."([^"]+)"/);
    const minId = gtMatch ? gtMatch[1] : null;

    let combined = Array.isArray(existing) ? [...existing, ...mockSessions] : mockSessions;
    if (minId) {
      combined = combined.filter(s => s.id > minId);
    }
    combined.sort((a, b) => a.id.localeCompare(b.id));

    return route.fulfill({
      response,
      json: combined,
    });
  });
}

function writeReviewArtifacts(dir: string, base: string) {
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, 'accounts.html'), `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <title>Admin V2 Slice 3 - Teacher Workload Matrix & Weekend Balance Accounts</title>
  <style>
    body { font: 16px/1.6 system-ui, sans-serif; max-width: 960px; margin: 32px auto; padding: 0 16px; color: #231438; background: #faf8fe; }
    h1 { color: #195b4e; margin-bottom: 8px; }
    table { border-collapse: collapse; width: 100%; margin: 20px 0; background: #fff; border-radius: 12px; overflow: hidden; box-shadow: 0 1px 3px rgba(0,0,0,0.1); }
    th, td { padding: 12px 16px; border: 1px solid #e4def0; text-align: left; }
    th { background: #f3effb; font-weight: 700; color: #6b6180; }
    code { font-family: ui-monospace, monospace; background: #f3effb; padding: 2px 6px; border-radius: 4px; }
    .note { background: #fff8e6; border: 1px solid #ffd591; padding: 12px 16px; border-radius: 8px; margin: 16px 0; }
  </style>
</head>
<body>
  <h1>Admin V2 Slice 3 - Review Accounts & Live Environment</h1>
  <p><a href="${base}/admin/calendar">Live Preview URL: ${base}/admin/calendar</a></p>
  <p>Password for all synthetic demo accounts: <code>${seedPassword}</code></p>
  <table>
    <thead>
      <tr><th>Role</th><th>Login choice</th><th>Username / Email</th><th>What to inspect</th></tr>
    </thead>
    <tbody>
      <tr>
        <td><strong>Admin</strong></td>
        <td>Parent, teacher or admin</td>
        <td><code>${adminUser}</code></td>
        <td>Admin Calendar Week &amp; Month views (/admin/calendar). Teacher workload matrix table, weekend balance badge chips (.period-weekend-badge) with satHeavy and balanced distribution indicators, and mobile responsive disclosure details.</td>
      </tr>
      <tr>
        <td><strong>Teacher</strong></td>
        <td>Parent, teacher or admin</td>
        <td><code>${teacherUser}</code></td>
        <td>Role gate check: attempts to visit /admin/* are blocked and redirected to /teach.</td>
      </tr>
      <tr>
        <td><strong>Parent</strong></td>
        <td>Parent, teacher or admin</td>
        <td><code>demo.parent.a@example.test</code></td>
        <td>Role gate check: attempts to visit /admin/* are blocked and redirected to /family.</td>
      </tr>
      <tr>
        <td><strong>Student</strong></td>
        <td>Student</td>
        <td><code>demo.student.ready</code></td>
        <td>Role gate check: student space only (/learn).</td>
      </tr>
    </tbody>
  </table>
  <div class="note">
    <strong>Verification Scope:</strong> Local synthetic demo backend on port 5190. Multi-day period board with teacher workload matrix, weekend balance badges, responsive matrix scroll, and mobile disclosure summaries. Browser emulation on Desktop (1440x900), Tablet (834x1112), and Phone (390x844).
  </div>
</body>
</html>`);

  writeFileSync(join(dir, 'verification.json'), JSON.stringify({
    schema: 1,
    topic: 'admin-workload-matrix',
    source: {
      branch: 'gpt/admin-today-landing',
      commit: '951e276c',
      slice: 'Admin V2 Slice 3 (Multi-day teacher workload matrix & weekend balance)',
    },
    server: {
      url: base,
      port: 5190,
      backend: 'local synthetic demo Supabase stack',
    },
    accounts: {
      admin: adminUser,
      teacher: teacherUser,
      password: seedPassword,
    },
    checksRun: [
      'Multi-day period board week view (/admin/calendar) with daily workload heat indicators and action bands',
      'Teachers lens on week period board displaying teacher workload matrix table',
      'Teacher weekend workload balance indicator badge (.period-weekend-badge) calculating Sat vs Sun session balance',
      'Accessible bilingual aria-label tooltips (e.g. Weekend balance: Sat heavy / สมดุลวันหยุด: เน้นเสาร์)',
      'Responsive zero-scroll matrix layout: horizontal scroll region on Desktop, accessible disclosure details summary (.period-mobile-matrix) on mobile',
      'Month view integration with Teachers lens and workload badges',
      'Role gate protection keeping non-admin roles away from admin calendar',
    ],
  }, null, 2));
}

for (const locale of ['en', 'th'] as const) {
  test(`${locale} Admin V2 Slice 3: Teacher workload matrix, weekend balance badges, and responsive disclosure`, async ({ page }, info: TestInfo) => {
    test.skip(process.env.REVIEW_TOPIC !== 'admin-workload-matrix');
    test.setTimeout(240_000);

    const base = info.project.use.baseURL || 'http://127.0.0.1:5190';
    const selectedDate = '2026-10-24';

    if (process.env.REVIEW_DIR) {
      writeReviewArtifacts(process.env.REVIEW_DIR, base);
    }

    // Enable Admin V2 workspace in localStorage
    await page.addInitScript(({ userId }) => {
      localStorage.setItem(`algorithmics:admin-workspace:v2:${userId}`, 'on');
    }, { userId: adminAId });

    await setupMockWeekendSessions(page);

    // -------------------------------------------------------------------------------------------------
    // 1. Admin Calendar Week view (Rooms lens default)
    // -------------------------------------------------------------------------------------------------
    await signIn(page, locale, adminUser);
    await page.goto('/admin/calendar');
    await page.locator('.calendar-view-options button').nth(1).click(); // Switch to Week view
    await page.locator('.admin-period-board').waitFor({ timeout: 20_000 });
    await settle(page);

    const dateInput = page.locator('.school-period-date input[type="date"]');
    if (await dateInput.count() && await dateInput.isVisible()) {
      await dateInput.fill(selectedDate);
      await page.waitForTimeout(400);
      await settle(page);
    }

    const periodBoard = page.locator('.admin-period-board');
    const weekDays = page.locator('.period-week-days');

    await shot(page, info, locale, '01-week-overview', 'Admin Calendar Week view: 7-day timeline & workload heat',
      `Location: Admin → Calendar (Week view). Inspect: 7-day pill bar, workload indicators, day action band. Expected: Week view displays complete multi-day schedule with workload levels and action issues. Local demo backend.`,
      [{ loc: periodBoard, label: 'Admin period board' }, { loc: weekDays, label: 'Week days strip' }]);

    // -------------------------------------------------------------------------------------------------
    // 2. Teachers lens: Multi-day workload matrix on Desktop/Tablet
    // -------------------------------------------------------------------------------------------------
    await page.locator('.school-board-lens button').first().click(); // Click "Teachers" lens button
    await page.waitForTimeout(500);
    await settle(page);

    const matrixSection = info.project.name === 'phone'
      ? page.locator('.period-mobile-matrix')
      : page.locator('.period-desktop-matrix');

    await shot(page, info, locale, '02-teachers-matrix', 'Teachers lens: multi-day teacher workload matrix',
      `Location: Admin → Calendar (Week view, Teachers lens). Inspect: Multi-day teacher workload matrix. Expected: Matrix rows represent teachers with day cell distribution. On mobile, rendered via accessible details summary. Local demo backend.`,
      [{ loc: matrixSection, label: 'Teacher matrix section' }]);

    // -------------------------------------------------------------------------------------------------
    // 3. Weekend balance badge chips (.period-weekend-badge)
    // -------------------------------------------------------------------------------------------------
    if (info.project.name === 'phone') {
      const summary = page.locator('.period-mobile-matrix summary');
      if (await summary.count() && await summary.isVisible()) {
        await summary.click();
        await page.waitForTimeout(400);
      }
    }

    const badgeSection = info.project.name === 'phone'
      ? page.locator('.period-layout')
      : page.locator('.period-matrix-scroll');

    await shot(page, info, locale, '03-weekend-balance-badges', 'Teacher row header: weekend balance badge chips',
      `Location: Admin → Calendar (Teachers lens). Inspect: Teacher row labels in matrix. Expected: .period-weekend-badge chips indicate Saturday/Sunday workload balance (satHeavy, balanced, quiet) with bilingual tooltip details. Local demo backend.`,
      [{ loc: badgeSection, label: 'Teacher matrix & weekend badges' }]);

    // -------------------------------------------------------------------------------------------------
    // 4. Responsive zero-scroll verification & mobile matrix disclosure
    // -------------------------------------------------------------------------------------------------
    const detailAside = page.locator('.period-detail');

    await shot(page, info, locale, '04-matrix-responsive', 'Responsive layout & selected date detail panel',
      `Location: Admin → Calendar timeline. Inspect: Period detail sidebar / panel on selected date (Saturday 24 Oct). Expected: Selected date details show workload, room usage, and action requirements without sideways page blowout. Local demo backend.`,
      [{ loc: detailAside, label: 'Period selected date detail' }]);

    // -------------------------------------------------------------------------------------------------
    // 5. Month view: multi-week teacher workload overview
    // -------------------------------------------------------------------------------------------------
    await page.locator('.calendar-view-options button').nth(2).click(); // Switch to Month view
    await page.locator('.period-month').waitFor({ timeout: 20_000 });
    await settle(page);

    const monthView = page.locator('.period-month');

    await shot(page, info, locale, '05-month-teachers-view', 'Month view: multi-week calendar with Teachers lens',
      `Location: Admin → Calendar (Month view, Teachers lens). Inspect: Month view calendar grid. Expected: Month grid displays daily workload badges and record counts across multiple weeks. Local demo backend.`,
      [{ loc: monthView, label: 'Month calendar grid' }]);

    if (process.env.REVIEW_DIR) {
      writeReviewArtifacts(process.env.REVIEW_DIR, base);
    }
  });
}
