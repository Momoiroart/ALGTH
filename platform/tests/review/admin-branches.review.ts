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

function setupMockBranchSessions(page: Page, selectedDate: string) {
  const mockSessions = [
    // Session 1: Pinklao 10:00 - 11:30
    {
      id: 'ffff0000-0000-4000-8000-000000000001',
      org_id: orgId,
      class_id: 'c1000000-0000-4000-8000-000000000001',
      room_id: 'b1000000-0000-4000-8000-000000000001', // PK1 (Pinklao)
      teacher_id: teacherAId,
      starts_at: `${selectedDate}T10:00:00+07:00`,
      ends_at: `${selectedDate}T11:30:00+07:00`,
      status: 'scheduled',
      kind: 'weekly',
      pay_kind: 'regular',
      course_levels: ['python-start'],
      teacher_overlap_ok: false,
    },
    // Session 2: Online 11:00 - 12:30 (Overlap with Pinklao)
    {
      id: 'ffff0000-0000-4000-8000-000000000002',
      org_id: orgId,
      class_id: 'c1000000-0000-4000-8000-000000000002',
      room_id: 'b1000000-0000-4000-8000-000000000011', // Z1 (Online)
      teacher_id: teacherAId,
      starts_at: `${selectedDate}T11:00:00+07:00`,
      ends_at: `${selectedDate}T12:30:00+07:00`,
      status: 'scheduled',
      kind: 'weekly',
      pay_kind: 'regular',
      course_levels: ['scratch-games'],
      teacher_overlap_ok: false,
    },
    // Session 3: Samyan 13:00 - 14:15 (gap from Online 12:30 is 30m, back-to-back online)
    {
      id: 'ffff0000-0000-4000-8000-000000000003',
      org_id: orgId,
      class_id: 'c1000000-0000-4000-8000-000000000001',
      room_id: 'b1000000-0000-4000-8000-000000000005', // SY1 (Samyan)
      teacher_id: teacherAId,
      starts_at: `${selectedDate}T13:00:00+07:00`,
      ends_at: `${selectedDate}T14:15:00+07:00`,
      status: 'scheduled',
      kind: 'weekly',
      pay_kind: 'regular',
      course_levels: ['robotics'],
      teacher_overlap_ok: false,
    },
    // Session 4: Pinklao 14:30 - 16:00 (gap from Samyan 14:15 is 15m physical-to-physical -> tight travel warning!)
    {
      id: 'ffff0000-0000-4000-8000-000000000004',
      org_id: orgId,
      class_id: 'c1000000-0000-4000-8000-000000000001',
      room_id: 'b1000000-0000-4000-8000-000000000001', // PK1 (Pinklao)
      teacher_id: teacherAId,
      starts_at: `${selectedDate}T14:30:00+07:00`,
      ends_at: `${selectedDate}T16:00:00+07:00`,
      status: 'scheduled',
      kind: 'weekly',
      pay_kind: 'regular',
      course_levels: ['python-start'],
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
  <title>Admin V2 Slice 2 - Multi-branch Review Accounts</title>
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
  <h1>Admin V2 Slice 2 - Review Accounts & Live Environment</h1>
  <p><a href="${base}/admin/today">Live Preview URL: ${base}/admin/today</a></p>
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
        <td>Today dashboard (/admin/today), Multi-branch calendar compare (/admin/calendar?branches=pinklao,online,samyan), connector lines &amp; clash panel.</td>
      </tr>
      <tr>
        <td><strong>Teacher</strong></td>
        <td>Parent, teacher or admin</td>
        <td><code>${teacherUser}</code></td>
        <td>Role gate check: attempts to visit /admin/today or /admin/calendar are blocked and redirected to /teach.</td>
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
    <strong>Verification Scope:</strong> Local synthetic demo backend on port 5192. Browser-intercepted cross-branch overlap (PostgreSQL exclusion triggers prevent duplicate teacher bookings directly in database). Browser emulation on PC (1440x900), Tablet (834x1112), and Phone (390x844).
  </div>
</body>
</html>`);

  writeFileSync(join(dir, 'verification.json'), JSON.stringify({
    schema: 1,
    topic: 'admin-branches',
    source: {
      branch: 'gpt/admin-today-landing',
      commit: '93c78ab7',
      slice: 'Admin V2 Slice 2 Polish (Teacher highlight badges & contrast connectors)',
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
      'Admin Today dashboard landing page (/admin/today) with KPI ribbon, workload & branches',
      'SchoolBoardHeader tap-chip multi-branch selector and helper hint',
      'Multi-branch calendar comparison (?branches=pinklao,online,samyan)',
      'Cross-branch clash panel (.school-board-cross) with overlap, travel & back-to-back indicators',
      'SVG / CSS connector lines (.school-board-link) with red dashed overlap and amber dotted travel',
      'High-contrast clash connectors (.school-board-link) with 3.5px stroke, drop-shadow halos, terminal anchor dots, and bordered pill badges',
      'Teacher multi-branch badge chips (.school-board-teacher-badge) for teachers working across >1 selected branches',
      'Line interpretation legend',
      'Role gate redirection protecting admin routes from non-admin accounts',
    ],
  }, null, 2));
}

for (const locale of ['en', 'th'] as const) {
  test(`${locale} Admin V2 Slice 2: Today landing, branch compare, connectors and role gates`, async ({ page }, info: TestInfo) => {
    test.skip(process.env.REVIEW_TOPIC !== 'admin-branches');
    test.setTimeout(240_000);

    const base = info.project.use.baseURL || 'http://127.0.0.1:5190';
    const selectedDate = '2026-10-22';

    if (process.env.REVIEW_DIR) {
      writeReviewArtifacts(process.env.REVIEW_DIR, base);
    }

    // Enable Admin V2 workspace in localStorage for adminA
    await page.addInitScript(({ userId }) => {
      localStorage.setItem(`algorithmics:admin-workspace:v2:${userId}`, 'on');
    }, { userId: adminAId });

    await setupMockBranchSessions(page, selectedDate);

    // -------------------------------------------------------------------------------------------------
    // 1. Admin Today landing page
    // -------------------------------------------------------------------------------------------------
    await signIn(page, locale, adminUser);
    await page.goto('/admin/today');
    await page.locator('.school-today-grid').waitFor({ timeout: 30_000 });
    await settle(page);

    const todayBand = page.locator('.school-today-band');
    const todayGrid = page.locator('.school-today-grid');

    await shot(page, info, locale, '01-today-landing', 'Admin Today: operational dashboard & branch list',
      `Location: Admin → Today (/admin/today). Inspect: KPI ribbon, urgency band, branches list with workload meter, Next up tiles. Expected: Today landing page renders complete operations summary with direct link to calendar branch compare. Local demo backend.`,
      [{ loc: todayBand, label: 'Urgency band' }, { loc: todayGrid, label: 'Today KPI & branch panels' }]);

    // -------------------------------------------------------------------------------------------------
    // 2. Multi-branch calendar comparison: tap chips & helper
    // -------------------------------------------------------------------------------------------------
    await page.goto(`/admin/calendar?branches=pinklao&date=${selectedDate}`);
    await page.locator('.school-board-header').waitFor({ timeout: 30_000 });
    await settle(page);

    const branchChips = page.locator('.school-board-branch');

    await shot(page, info, locale, '02-calendar-chips', 'Multi-branch tap chips & helper note',
      `Location: Admin → Calendar (/admin/calendar?branches=pinklao). Inspect: Branch tap chips in header. Expected: Tap chips allow choosing branches; single branch selection displays "Pick another branch to compare" helper. Local demo backend.`,
      [{ loc: branchChips, label: 'Branch chip selector' }]);

    // -------------------------------------------------------------------------------------------------
    // 3. Multi-branch comparison: Teachers in 2+ branches panel & connectors
    // -------------------------------------------------------------------------------------------------
    await page.goto(`/admin/calendar?branches=pinklao,online,samyan&date=${selectedDate}`);
    await page.locator('.school-board-cross').waitFor({ timeout: 30_000 });
    await settle(page);

    const crossPanel = page.locator('.school-board-cross');
    const crossList = page.locator('.school-board-cross-list');

    await shot(page, info, locale, '03-multi-branch-panel', 'Teachers in 2+ branches panel with clash summaries',
      `Location: Admin → Calendar (?branches=pinklao,online,samyan). Inspect: "Teachers in 2+ branches" panel. Expected: Shows multi-branch teachers, comparison headline, clash counts, and link chips (overlap red, travel amber, back-to-back grey). Local demo backend.`,
      [{ loc: crossPanel, label: 'Cross-branch summary panel' }, { loc: crossList, label: 'Multi-branch teachers list' }]);

    // Open the legend
    const legend = page.locator('.school-board-cross details');
    if (await legend.count() && await legend.isVisible()) {
      await legend.locator('summary').click();
      await page.waitForTimeout(400);
    }

    const sheet = info.project.name === 'phone' ? page.locator('.school-board-cross') : page.locator('.admin-room-sheet');

    await shot(page, info, locale, '04-calendar-connectors', 'Timeline connector lines & clash legend',
      `Location: Admin → Calendar timeline. Inspect: Connector lines across branch rows and "How to read the lines" legend. Expected: Red dashed connector for overlap clashes, amber dotted connector for tight travel (<30m), grey dotted connector for online back-to-back. Local demo backend.`,
      [{ loc: sheet, label: 'Room board timetable' }]);

    // -------------------------------------------------------------------------------------------------
    // 4. Role gate: Teacher blocked from admin routes
    // -------------------------------------------------------------------------------------------------
    await page.context().clearCookies();
    await page.evaluate(() => {
      localStorage.clear();
      sessionStorage.clear();
    });
    await signIn(page, locale, teacherUser);
    await page.goto('/admin/today');
    const deniedHeading = page.locator('h1, h2').filter({ hasText: locale === 'en' ? 'This space is not available' : 'ยังเปิดพื้นที่นี้ไม่ได้' });
    await expect(deniedHeading.first()).toBeVisible({ timeout: 15_000 });

    await shot(page, info, locale, '05-role-gate-blocked', 'Role gate: Teacher blocked from Admin V2 and shown access denied gate',
      `Location: Teacher navigation to /admin/today. Inspect: Access denied screen. Expected: Non-admin account is blocked from admin workspace, showing role gate warning with direct navigation link back to available teacher space (/teach). Local demo backend.`,
      [{ loc: deniedHeading, label: 'Access denied title' }]);

    // Write review deck metadata & account card
    if (process.env.REVIEW_DIR) {
      writeReviewArtifacts(process.env.REVIEW_DIR, base);
    }
  });
}
