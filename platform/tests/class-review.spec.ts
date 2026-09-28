import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import { expect, test, type Page, type TestInfo } from '@playwright/test';

const org = '11111111-1111-4111-8111-111111111111';
const teacher = '00000000-0000-4000-8000-000000000002';
const student = '00000000-0000-4000-8000-000000000004';
const availableStudent = '00000000-0000-4000-8000-000000000005';
const classId = 'ed230000-0000-4000-8000-000000000001';
const className = 'Synthetic class awaiting review';
const copy = {
  en: { pending: 'Waiting for admin review', confirm: 'Confirm class', confirmed: 'Class confirmed. Teacher password resets, parent invites and lesson access controls are now available.', add: 'Add an existing student', teacherHelp: 'You can view your pupils here. Only admins add, move or remove pupils and create student accounts.' },
  th: { pending: 'รอผู้ดูแลตรวจสอบ', confirm: 'ยืนยันชั้นเรียน', confirmed: 'ยืนยันชั้นเรียนแล้ว ครูรีเซ็ตรหัสผ่าน เชิญผู้ปกครอง และกำหนดสิทธิ์เข้าบทเรียนได้', add: 'เพิ่มนักเรียนที่มีบัญชีแล้ว', teacherHelp: 'ดูรายชื่อนักเรียนได้ที่นี่ เฉพาะผู้ดูแลเท่านั้นที่เพิ่ม ย้าย นำนักเรียนออก หรือสร้างบัญชีนักเรียนได้' },
} as const;

async function login(page: Page, email: string, locale: 'en' | 'th') {
  await page.goto('/login');
  await page.locator('.language-switch select').selectOption(locale);
  await page.locator('.auth-kind button').nth(1).click();
  await page.locator('#login-identifier').fill(email);
  await page.locator('#login-password').fill('LocalDemo!2026');
  await page.locator('form .auth-primary').click();
  await page.waitForURL(email.includes('admin') ? /\/admin$/ : /\/teach$/);
}

async function interceptOperations(page: Page, state: { pending: boolean; confirmations: number; status?: 'active' | 'paused' }) {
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
    courses: [{ id: 'course', slug: 'synthetic', title: { en: 'Synthetic course', th: 'คอร์สตัวอย่าง' } }],
    course_versions: [], modules: [{ id: 'module', course_id: 'course', sort_order: 1 }],
    lessons: [{ id: 'lesson', course_id: 'course', module_id: 'module', title: { en: 'Synthetic lesson', th: 'บทเรียนตัวอย่าง' }, sort_order: 1 }],
    class_courses: [{ org_id: org, class_id: classId, course_id: 'course' }],
    class_lesson_access: [], lesson_progress: [], rooms: [], sessions: [], teaching_logs: [],
    attendance: [], pay_rates: [], payouts: [], audit_log: [],
  };
  const classRow = () => ({ id: classId, org_id: org, name: className, teacher_id: teacher, status: state.status ?? 'active', needs_admin_review: state.pending });
  await page.route('**/functions/v1/**', route => route.abort());
  await page.route('**/rest/v1/**', async route => {
    const req = route.request();
    const url = new URL(req.url());
    const table = url.pathname.split('/').pop() ?? '';
    if (table === 'get_teaching_context') {
      return route.fulfill({ json: { classes: [classRow()], profiles: [], class_members: [] } });
    }
    if (req.method() === 'GET') {
      // AuthProvider's narrow profile/role reads still use the real local demo account.
      if (url.searchParams.get('select') !== '*') return route.continue();
      if (table === 'classes') return route.fulfill({ json: [classRow()] });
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
    return route.abort();
  });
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
    await interceptOperations(page, state);
    await page.goto('/teach/classes');
    await expect(page.getByRole('heading', { name: className })).toBeVisible();
    await expect(page.getByText(copy[locale].pending).first()).toBeVisible();
    await expect(page.locator('.ops-class-review')).toContainText(locale === 'en' ? 'You can report this class now' : 'ส่งรายงานของชั้นเรียนนี้ได้แล้ว');
    await expect(page.getByRole('link', { name: locale === 'en' ? 'Class reports' : 'รายงานชั้นเรียน' })).toBeVisible();
    await expect(page.getByText(copy[locale].teacherHelp, { exact: true })).toBeVisible();
    await expect(page.getByRole('button', { name: locale === 'en' ? 'Reset password' : 'รีเซ็ตรหัสผ่าน' })).toHaveCount(0);
    await expect(page.locator('.ops-student-actions button')).toHaveCount(0);
    await expect(page.locator('textarea[name="students"]')).toHaveCount(0);
    await expect(page.locator('.ops-lesson-access')).toHaveCount(0);
    await capture(page, info, '31-pending', locale);
    expect(state.confirmations).toBe(0);
  });

  test(`admin confirms pending class without approving pay (${locale})`, async ({ page }, info) => {
    await login(page, 'demo.admin.a@example.test', locale);
    const state = { pending: true, confirmations: 0 };
    await interceptOperations(page, state);
    await page.goto('/admin/classes');
    await expect(page.getByRole('heading', { name: className })).toBeVisible();
    const review = page.locator('.ops-class-review');
    await expect(review).toContainText(copy[locale].pending);
    await expect(review).toContainText(locale === 'en' ? 'does not approve reports or pay' : 'ไม่ได้อนุมัติรายงานหรือค่าจ้าง');
    const confirm = review.getByRole('button', { name: copy[locale].confirm });
    await expect(confirm).toBeEnabled();
    await page.locator('details.ops-panel').filter({ hasText: locale === 'en' ? 'Teacher and student assignments' : 'มอบหมายครูและนักเรียน' }).locator('summary').click();
    await expect(page.getByLabel(copy[locale].add)).toBeVisible();
    await expect(page.locator('textarea[name="students"]')).toHaveCount(1);
    await capture(page, info, '32-admin-confirm', locale);
    await confirm.click();
    await expect(page.locator('.ops-message')).toHaveText(copy[locale].confirmed);
    await expect(review).toHaveCount(0);
    await expect(page.locator('.ops-badge')).not.toContainText(copy[locale].pending);
    await capture(page, info, '33-confirmed', locale);
    expect(state.confirmations).toBe(1);
  });

  test(`reviewed teacher keeps pupil support but never account creation in active or paused classes (${locale})`, async ({ page }, info) => {
    await login(page, 'demo.teacher.a@example.test', locale);
    const state: { pending: boolean; confirmations: number; status: 'active' | 'paused' } = { pending: false, confirmations: 0, status: 'active' };
    await interceptOperations(page, state);
    for (const status of ['active', 'paused'] as const) {
      state.status = status;
      await page.goto('/teach/classes');
      await expect(page.getByRole('heading', { name: className })).toBeVisible();
      await expect(page.locator('.ops-badge')).toHaveText(locale === 'en' ? (status === 'active' ? 'Active' : 'Paused') : (status === 'active' ? 'กำลังเรียน' : 'พักชั้นเรียน'));
      await expect(page.getByText(copy[locale].teacherHelp, { exact: true })).toBeVisible();
      await expect(page.getByRole('button', { name: locale === 'en' ? 'Reset password' : 'รีเซ็ตรหัสผ่าน', exact: true })).toBeVisible();
      await expect(page.locator('.ops-student-actions button')).toHaveCount(2);
      await expect(page.locator('.ops-lesson-access')).toBeVisible();
      await expect(page.locator('textarea[name="students"]')).toHaveCount(0);
      await expect(page.getByLabel(copy[locale].add)).toHaveCount(0);
      await expect(page.getByRole('button', { name: copy[locale].confirm, exact: true })).toHaveCount(0);
      await expect(page.locator('.ops-class-review')).toHaveCount(0);
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
      await capture(page, info, `34-reviewed-teacher-${status}`, locale);
    }
    expect(state.confirmations).toBe(0);
  });
}
