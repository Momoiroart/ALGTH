import { openSignIn } from './support/sign-in';
import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import { expect, test, type Page, type TestInfo } from '@playwright/test';
import { routeKeyset } from './support/keyset-mock';
import { workflowEn } from '../apps/web/src/i18n/workflow.en';
import { workflowTh } from '../apps/web/src/i18n/workflow.th';
import { pinAdminLook } from './support/admin-look';
// The old admin look on purpose: Y3 made the new look the default (admin-default-home.spec.ts covers it).
test.beforeEach(({ page }) => pinAdminLook(page, 'off'));

const org = '11111111-1111-4111-8111-111111111111';
const teacher = '00000000-0000-4000-8000-000000000002';
const student = '00000000-0000-4000-8000-000000000004';
const availableStudent = '00000000-0000-4000-8000-000000000005';
const classId = 'ed230000-0000-4000-8000-000000000001';
const className = 'Synthetic class awaiting review';
const reviewedClassId = 'ed230000-0000-4000-8000-000000000002';
const otherPendingClassId = 'ed230000-0000-4000-8000-000000000003';
const copy = {
  en: { pending: 'Waiting for admin confirmation', confirm: 'Confirm class', confirmed: 'Class confirmed. Teacher password resets, parent invites and lesson access controls are now available.', add: 'Add an existing student', teacherHelp: 'You can view your pupils here. Only admins add, move or remove pupils and create student accounts.' },
  th: { pending: 'รอผู้ดูแลยืนยัน', confirm: 'ยืนยันชั้นเรียน', confirmed: 'ยืนยันชั้นเรียนแล้ว ครูรีเซ็ตรหัสผ่าน เชิญผู้ปกครอง และกำหนดสิทธิ์เข้าบทเรียนได้', add: 'เพิ่มนักเรียนที่มีบัญชีแล้ว', teacherHelp: 'ดูรายชื่อนักเรียนได้ที่นี่ เฉพาะผู้ดูแลเท่านั้นที่เพิ่ม ย้าย นำนักเรียนออก หรือสร้างบัญชีนักเรียนได้' },
} as const;

async function login(page: Page, email: string, locale: 'en' | 'th') {
  await openSignIn(page);
  await page.locator('.language-switch select').selectOption(locale);
  await page.locator('.auth-kind button').nth(1).click();
  await page.locator('#login-identifier').fill(email);
  await page.locator('#login-password').fill('LocalDemo!2026');
  await page.locator('form .auth-primary').click();
  await page.waitForURL(email.includes('admin') ? /\/admin$/ : /\/teach$/);
}

async function interceptOperations(page: Page, state: { pending: boolean; confirmations: number; status?: 'active' | 'paused'; multiple?: boolean }) {
  const profiles = [
    { id: teacher, org_id: org, display_name: 'Synthetic teacher', status: 'active' },
    { id: student, org_id: org, display_name: 'Synthetic pupil', status: 'active' },
    { id: availableStudent, org_id: org, display_name: 'Synthetic new pupil', status: 'active' },
  ];
  const rows: Record<string, Record<string, unknown>[]> = {
    classes: [], profiles, user_roles: [{ user_id: teacher, org_id: org, role: 'teacher' }],
    class_members: [{ org_id: org, class_id: classId, student_id: student, joined_at: '2026-01-01T00:00:00Z' }],
    student_profiles: [{ user_id: student, org_id: org, username: 'synthetic.pupil', must_change_password: false },
      { user_id: availableStudent, org_id: org, username: 'synthetic.new', must_change_password: false }],
    courses: [{ id: 'ed23c000-0000-4000-8000-000000000001', slug: 'synthetic', title: { en: 'Synthetic course', th: 'คอร์สตัวอย่าง' } }],
    course_versions: [], modules: [{ id: 'ed23d000-0000-4000-8000-000000000001', course_id: 'ed23c000-0000-4000-8000-000000000001', sort_order: 1 }],
    lessons: [{ id: 'ed23e000-0000-4000-8000-000000000001', course_id: 'ed23c000-0000-4000-8000-000000000001', module_id: 'ed23d000-0000-4000-8000-000000000001', title: { en: 'Synthetic lesson', th: 'บทเรียนตัวอย่าง' }, sort_order: 1 }],
    class_courses: [{ org_id: org, class_id: classId, course_id: 'ed23c000-0000-4000-8000-000000000001' }],
    class_lesson_access: [], lesson_progress: [], rooms: [], sessions: [], teaching_logs: [],
    attendance: [], pay_rates: [], payouts: [], audit_log: [],
    // Admins also read the pupils' old-system refs; since R9 a failed refs read fails the whole page closed.
    person_refs: [],
    // Since GPT's round 3 admins also read the pay-period locks; a failed read fails the page closed.
    pay_periods: [],
    // Since W1 every operations load also reads the course catalog and its class links; W3's class panel reads
    // its optional details. Empty answers keep the page on its no-course path.
    operational_courses: [], class_operational_courses: [], class_operations_details: [],
  };
  const classRow = () => ({ id: classId, org_id: org, name: className, teacher_id: teacher, status: state.status ?? 'active', needs_admin_review: state.pending });
  const classRows = () => state.multiple ? [
    { ...classRow(), id: reviewedClassId, name: 'Synthetic reviewed class', status: 'active', needs_admin_review: false },
    classRow(),
    { ...classRow(), id: otherPendingClassId, name: 'Another pending class', needs_admin_review: true },
  ] : [classRow()];
  const blocked: string[] = [];
  await page.route('**/functions/v1/**', route => { blocked.push(route.request().method() + ' ' + new URL(route.request().url()).pathname); return route.abort(); });
  await routeKeyset(page, '**/rest/v1/**', async route => {
    const req = route.request();
    const url = new URL(req.url());
    const table = url.pathname.split('/').pop() ?? '';
    if (table === 'get_teaching_context') {
      return route.fulfill({ json: { classes: classRows(), profiles: [], class_members: [] } });
    }
    if (table === 'platform_health' && req.method() === 'POST') return route.continue();
    // W3's round list is a read-only RPC (POST); no meetings in this synthetic class.
    if (table === 'class_round_meetings' && req.method() === 'POST') return route.fulfill({ json: [] });
    // C4's named read-only RPC is a POST too; keep every actual write blocked below.
    if (table === 'staff_password_pending' && req.method() === 'POST') {
      expect(req.postDataJSON()).toEqual({});
      return route.fulfill({ json: [] });
    }
    if (req.method() === 'GET') {
      // AuthProvider's narrow profile/role reads still use the real local demo account.
      if (url.searchParams.get('select') !== '*') return route.continue();
      if (table === 'classes') return route.fulfill({ json: classRows() });
      if (table in rows) return route.fulfill({ json: rows[table] });
      return route.abort();
    }
    if (req.method() === 'PATCH' && table === 'classes') {
      const body = req.postDataJSON();
      expect(body).toEqual({ needs_admin_review: false });
      expect(url.searchParams.get('id')).toBe(`eq.${classId}`);
      expect(url.searchParams.get('org_id')).toBe(`eq.${org}`);
      expect(url.searchParams.get('needs_admin_review')).toBe('eq.true');
      state.confirmations++;
      state.pending = false;
      return route.fulfill({ json: { id: classId }, headers: { 'content-type': 'application/vnd.pgrst.object+json' } });
    }
    // A read-only browser test must never send an accidental account, roster or access write.
    blocked.push(req.method() + ' ' + url.pathname);
    return route.abort();
  });
  return blocked;
}

async function capture(page: Page, info: TestInfo, stage: string, locale: string) {
  const dir = process.env.REVIEW_DIR;
  if (!dir) return;
  await mkdir(dir, { recursive: true });
  await page.screenshot({ path: join(dir, `${stage}-${info.project.name}-${locale}-intercepted.png`), fullPage: true });
}

for (const locale of ['en', 'th'] as const) {
  test(`teacher sees pending class without account or lesson controls (${locale})`, async ({ page }, info) => {
    await login(page, 'demo.teacher.a@example.test', locale);
    const state = { pending: true, confirmations: 0 };
    const blocked = await interceptOperations(page, state);
    await page.goto('/teach/classes');
    await expect(page.getByRole('heading', { name: className })).toBeVisible();
    await expect(page.locator('.ops-badge[data-status="pending-review"]')).toHaveText(copy[locale].pending);
    await expect(page.locator('.ops-badge[data-status="active"]')).toHaveText(locale === 'en' ? 'Active' : 'กำลังเรียน');
    await expect(page.locator('.ops-class-review')).toContainText(locale === 'en' ? 'You can report this class now' : 'ส่งรายงานของชั้นเรียนนี้ได้แล้ว');
    await expect(page.getByRole('link', { name: locale === 'en' ? 'Class reports' : 'รายงานชั้นเรียน' })).toBeVisible();
    await expect(page.getByText(copy[locale].teacherHelp, { exact: true })).toBeVisible();
    await expect(page.getByRole('button', { name: locale === 'en' ? 'Reset password' : 'รีเซ็ตรหัสผ่าน' })).toHaveCount(0);
    await expect(page.locator('.ops-student-actions button')).toHaveCount(0);
    await expect(page.locator('.ops-student-actions')).toHaveCount(0);
    await expect(page.locator('textarea[name="students"]')).toHaveCount(0);
    await expect(page.locator('.ops-lesson-access')).toHaveCount(0);
    await capture(page, info, '31-pending', locale);
    expect(state.confirmations).toBe(0);
    expect(blocked).toEqual([]);
  });

  test(`admin confirms pending class without approving pay (${locale})`, async ({ page }, info) => {
    await login(page, 'demo.admin.a@example.test', locale);
    const state = { pending: true, confirmations: 0 };
    const blocked = await interceptOperations(page, state);
    // Since the class browser (R9) the page opens on the overview; the class link opens this class.
    await page.goto(`/admin/classes?class=${classId}`);
    await expect(page.getByRole('heading', { name: className })).toBeVisible();
    const review = page.locator('.ops-class-review');
    await expect(review).toContainText(copy[locale].pending);
    await expect(review).toContainText(locale === 'en' ? 'does not approve reports or pay' : 'ไม่ได้อนุมัติรายงานหรือค่าจ้าง');
    const confirm = review.getByRole('button', { name: copy[locale].confirm });
    await expect(confirm).toBeEnabled();
    await expect(confirm).toHaveClass('primary');
    await page.locator('details.ops-panel').filter({ has: page.locator(':scope > summary', { hasText: new RegExp(`^${locale === 'en' ? 'Teacher and student assignments' : 'มอบหมายครูและนักเรียน'}$`) }) }).locator(':scope > summary').click();
    await expect(page.getByLabel((locale === 'en' ? workflowEn : workflowTh).addStudent)).toBeVisible();
    await expect(page.locator('textarea[name="students"]')).toHaveCount(1);
    await capture(page, info, '32-admin-confirm', locale);
    await info.attach('pending-class-actions', { body: JSON.stringify({
      actions: await review.getByRole('button').allTextContents(),
      calendar: await page.getByRole('link', { name: locale === 'en' ? 'Class calendar' : 'ปฏิทินชั้นเรียน' }).getAttribute('href'),
    }), contentType: 'application/json' });
    await confirm.click();
    await expect(page.locator('.ops-message')).toHaveText(copy[locale].confirmed);
    await expect(review).toHaveCount(0);
    await expect(page.locator('.ops-badge').filter({ hasText: copy[locale].pending })).toHaveCount(0);
    await capture(page, info, '33-confirmed', locale);
    expect(state.confirmations).toBe(1);
    expect(blocked).toEqual([]);
  });

  test(`reviewed teacher keeps pupil support but never account creation in active or paused classes (${locale})`, async ({ page }, info) => {
    await login(page, 'demo.teacher.a@example.test', locale);
    const state: { pending: boolean; confirmations: number; status: 'active' | 'paused' } = { pending: false, confirmations: 0, status: 'active' };
    const blocked = await interceptOperations(page, state);
    for (const status of ['active', 'paused'] as const) {
      state.status = status;
      await page.goto('/teach/classes');
      await expect(page.getByRole('heading', { name: className })).toBeVisible();
      await expect(page.locator('.ops-badge')).toHaveText(locale === 'en' ? (status === 'active' ? 'Active' : 'Paused') : (status === 'active' ? 'กำลังเรียน' : 'พักชั้นเรียน'));
      await expect(page.getByText(copy[locale].teacherHelp, { exact: true })).toBeVisible();
      await expect(page.getByRole('button', { name: locale === 'en' ? 'Reset password' : 'รีเซ็ตรหัสผ่าน', exact: true })).toBeVisible();
      await expect(page.locator('.ops-student-actions button')).toHaveCount(2);
      // Since W5 the per-lesson controls sit in a collapsed 'individual lessons' section under the bulk panel.
      await page.locator('details:has(.ops-lesson-access) > summary').click();
      await expect(page.locator('.ops-lesson-access')).toBeVisible();
      await expect(page.locator('textarea[name="students"]')).toHaveCount(0);
      await expect(page.getByLabel(copy[locale].add)).toHaveCount(0);
      await expect(page.getByRole('button', { name: copy[locale].confirm, exact: true })).toHaveCount(0);
      await expect(page.locator('.ops-class-review')).toHaveCount(0);
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
      await capture(page, info, `34-reviewed-teacher-${status}`, locale);
    }
    expect(state.confirmations).toBe(0);
    expect(blocked).toEqual([]);
  });

  test(`admin finds pending classes first and keeps the chosen class after confirmation (${locale})`, async ({ page }, info) => {
    await login(page, 'demo.admin.a@example.test', locale);
    const state = { pending: true, confirmations: 0, status: 'paused' as const, multiple: true };
    const blocked = await interceptOperations(page, state);
    await page.goto(`/admin/classes?class=${reviewedClassId}`);
    const back = page.getByRole('button', { name: locale === 'en' ? 'Back to class list' : 'กลับไปที่รายการชั้นเรียน', exact: true });
    await expect(page.getByRole('heading', { name: 'Synthetic reviewed class', exact: true })).toBeVisible();
    await back.click();
    const browser = page.locator('.ops-class-browser');
    const rows = browser.locator('.class-browser-row');
    await expect(rows).toHaveCount(3);
    await expect(rows.nth(0)).toContainText(locale === 'en' ? 'Needs review' : 'รอตรวจสอบ');
    await expect(rows.nth(1)).toContainText(locale === 'en' ? 'Needs review' : 'รอตรวจสอบ');
    await browser.locator(`button[data-class-id="${classId}"]`).click();
    await expect(page.locator('.ops-badge[data-status="paused"]')).toHaveText(locale === 'en' ? 'Paused' : 'พักชั้นเรียน');
    await expect(page.locator('.ops-badge[data-status="pending-review"]')).toHaveText(copy[locale].pending);
    await expect(page.locator('.ops-class-facts')).toContainText(locale === 'en' ? '1 student' : '1 นักเรียน');
    await expect(page.getByRole('link', { name: locale === 'en' ? 'Class calendar' : 'ปฏิทินชั้นเรียน' })).toHaveAttribute('href', `/admin/calendar?class=${classId}`);
    // Native keyboard focus must reveal the whole action above the fixed phone
    // navigation; toBeVisible alone also passes when its lower edge is covered.
    const confirm = page.locator('.ops-class-review').getByRole('button', { name: copy[locale].confirm });
    await back.focus();
    for (let step = 0; step < 12 && !(await confirm.evaluate(el => el === document.activeElement)); step++) {
      await page.keyboard.press('Tab');
    }
    await expect(confirm).toBeFocused();
    if ((page.viewportSize()?.width ?? 0) <= 639) {
      const actionBounds = await confirm.boundingBox();
      const navigationBounds = await page.locator('.app-navigation').boundingBox();
      expect(actionBounds).not.toBeNull();
      expect(navigationBounds).not.toBeNull();
      expect(actionBounds!.y + actionBounds!.height).toBeLessThanOrEqual(navigationBounds!.y);
    }
    await capture(page, info, '35-pending-first', locale);
    await confirm.click();
    await expect(page.locator('.ops-class-review')).toHaveCount(0);
    await expect(page.getByRole('heading', { name: className, exact: true })).toBeVisible();
    await expect(page).toHaveURL(new RegExp(`class=${classId}`));
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
    expect(state.confirmations).toBe(1);
    expect(blocked).toEqual([]);
  });
}
