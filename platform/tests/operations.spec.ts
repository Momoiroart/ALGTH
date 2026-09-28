import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

// Synthetic seed accounts only (supabase/seed.sql). Nothing here touches a hosted project.
async function signIn(page: Page, user: string, locale: 'th' | 'en' = 'en') {
  await page.goto('/login');
  await page.locator('.language-switch select').selectOption(locale);
  await page.locator('.auth-kind button').nth(1).click();
  await page.locator('#login-identifier').fill(user);
  await page.locator('#login-password').fill('LocalDemo!2026');
  await page.locator('form .auth-primary').click();
}
async function fitsAndAccessible(page: Page) {
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
  const result = await new AxeBuilder({ page }).include('.ops-page').withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze();
  expect(result.violations).toEqual([]);
  for (const control of await page.locator('.ops-tabs a, .ops-workspace button:visible').all()) {
    const box = await control.boundingBox();
    if (box) expect(box.height).toBeGreaterThanOrEqual(44);
  }
}

const pages = [
  { user: 'demo.teacher.a@example.test', path: '/teach/classes', tab: { en: 'Classes', th: 'ชั้นเรียน' } },
  { user: 'demo.teacher.a@example.test', path: '/teach/calendar', tab: { en: 'Calendar', th: 'ตารางเรียน' } },
  { user: 'demo.teacher.a@example.test', path: '/teach/logs', tab: { en: 'Class logs', th: 'บันทึกการสอน' } },
  { user: 'demo.teacher.a@example.test', path: '/teach/income', tab: { en: 'Income & pay', th: 'รายได้และค่าสอน' } },
  { user: 'demo.admin.a@example.test', path: '/admin/calendar', tab: { en: 'Calendar', th: 'ตารางเรียน' } },
  { user: 'demo.admin.a@example.test', path: '/admin/pay', tab: { en: 'Income & pay', th: 'รายได้และค่าสอน' } },
  { user: 'demo.admin.a@example.test', path: '/admin/audit', tab: { en: 'Audit history', th: 'ประวัติการเปลี่ยนแปลง' } },
] as const;

for (const locale of ['th', 'en'] as const) for (const p of pages) {
  test(`${locale} ${p.path} loads, fits the screen and is accessible`, async ({ page }, info) => {
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await signIn(page, p.user, locale);
    await page.waitForURL(/\/(teach|admin)$/);
    await page.goto(p.path);
    await expect(page.locator('.ops-tabs a[aria-current=page]')).toHaveText(p.tab[locale]);
    await expect(page.locator('.ops-page [role=alert]')).toHaveCount(0);
    await fitsAndAccessible(page);
    expect(errors).toEqual([]);
    await page.screenshot({ path: info.outputPath(`${locale}-${p.path.replaceAll('/', '-').slice(1)}.png`), fullPage: true, animations: 'disabled' });
  });
}

test('students and parents cannot open teacher or admin operations', async ({ page }) => {
  await signIn(page, 'demo.parent.a@example.test');
  await page.waitForURL(/\/family$/);
  await page.goto('/teach/income');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('This space is not available');
  await expect(page.locator('.ops-page')).toHaveCount(0);
});

test('a teacher sees only their own pay and cannot confirm rates', async ({ page }) => {
  await signIn(page, 'demo.teacher.a@example.test');
  await page.waitForURL(/\/teach$/);
  await page.goto('/teach/income');
  await expect(page.locator('.ops-metrics article')).toHaveCount(5);
  await expect(page.getByRole('button', { name: 'Confirm', exact: true })).toHaveCount(0);
  await expect(page.locator('.ops-tabs a')).toHaveCount(4);
});

test('teacher reports start with a class picker before the dated workspace', async ({ page }) => {
  await signIn(page, 'demo.teacher.a@example.test');
  await page.waitForURL(/\/teach$/);
  await page.goto('/teach/logs');
  await expect(page.getByRole('heading', { name: 'My logs' })).toBeVisible();
  await expect(page.locator('.report-picker select').first()).toHaveValue('');
  await expect(page.locator('.report-workspace')).toHaveCount(0);
  await page.locator('.report-picker select').first().selectOption('c1000000-0000-4000-8000-000000000001');
  await expect(page.locator('.session-calendar')).toBeVisible();
});