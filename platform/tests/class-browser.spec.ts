import { openSignIn } from './support/sign-in';
import { test, expect, type Page } from '@playwright/test';
import { opsEn } from '../apps/web/src/i18n/ops.en';
import { operationalCoursesEn } from '../apps/web/src/i18n/operational-courses.en';
import { browserBranches, browserTeacherName, largeClassFixture } from './support/class-browser';
import { seedPassword } from './support/local-db';
import { pinAdminLook } from './support/admin-look';
// The old admin look on purpose: Y3 made the new look the default (admin-default-home.spec.ts covers it).
test.beforeEach(({ page }) => pinAdminLook(page, 'off'));

// Each case creates and removes 120 classes per canonical branch plus one unassigned class.
// Root runs this gate with --workers=1 inside the shared demo writer window.
test.describe.configure({ mode: 'serial' });

async function login(page: Page, email = 'demo.admin.a@example.test') {
  await openSignIn(page);
  await page.locator('.language-switch select').selectOption('en');
  await page.locator('.auth-kind button').nth(1).click();
  await page.locator('#login-identifier').fill(email);
  await page.locator('#login-password').fill(seedPassword);
  await page.locator('form .auth-primary').click();
  await page.waitForURL(/\/(admin|teach)$/);
}
const browser = (page: Page) => page.locator('.ops-class-browser');
const rows = (page: Page) => browser(page).locator('.class-browser-row:visible');
const branchButton = (page: Page, branch: string) => browser(page).getByRole('button', { name: new RegExp(`^${branch}\\b`) });
const openButtons = (page: Page) => browser(page).getByRole('button', { name: /^Open / });
async function noOverflow(page: Page) {
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
}

test('hundreds of classes: branch totals stay visible, pages are bounded, and no-branch classes are reachable', async ({ page }, info) => {
  const fixture = largeClassFixture(info.project.name, 'gate');
  try {
    const counts = fixture.create(), unchanged = fixture.fingerprint();
    await login(page);
    await page.goto('/admin/classes');
    await expect(rows(page)).toHaveCount(25);
    for (const branch of browserBranches) await expect(branchButton(page, branch).locator('strong')).toHaveText(String(counts[branch]));
    if (info.project.name === 'phone') {
      // A full-width teacher row must sit below status; the old three-row status span overlapped it.
      expect(await rows(page).evaluateAll(items => items.every(row => {
        const teacher = row.querySelector('.class-browser-time')!.getBoundingClientRect();
        const status = row.querySelector('.class-browser-state')!.getBoundingClientRect();
        return teacher.top >= status.bottom - 1;
      }))).toBe(true);
      await page.setViewportSize({ width: 375, height: 812 }); await noOverflow(page);
      await page.setViewportSize({ width: 844, height: 390 }); await noOverflow(page);
      await page.setViewportSize({ width: 390, height: 844 });
    }
    expect(await browser(page).locator('button:visible').evaluateAll(buttons => buttons.every(button => {
      const bounds = button.getBoundingClientRect();
      return bounds.width >= 44 && bounds.height >= 44;
    }))).toBe(true);
    await branchButton(page, 'Samyan').click();
    await expect(branchButton(page, 'Samyan')).toHaveAttribute('aria-pressed', 'true');
    await expect(rows(page)).toHaveCount(25);
    await expect(rows(page).first()).toContainText('Samyan');
    const firstPage = await rows(page).allTextContents();
    for (let n = 0; n < Math.ceil(counts.Samyan / 25) - 1; n++) await browser(page).getByRole('button', { name: 'Next page', exact: true }).click();
    await expect(rows(page)).toHaveCount(counts.Samyan % 25 || 25);
    expect(await rows(page).allTextContents()).not.toEqual(firstPage);
    await expect(browser(page).getByRole('button', { name: 'Next page', exact: true })).toBeDisabled();
    await expect(browser(page).getByRole('button', { name: 'Previous page', exact: true })).toBeEnabled();
    // Filtering from the last page must clamp to a valid first page.
    await branchButton(page, opsEn.noBranch).click();
    const search = browser(page).getByLabel(operationalCoursesEn.courseSearch);
    await search.fill(fixture.items[360].code);
    await expect(rows(page)).toHaveCount(1);
    await expect(rows(page)).toContainText(fixture.items[360].name);
    await expect(browser(page).getByRole('button', { name: 'Previous page', exact: true })).toBeDisabled();
    await noOverflow(page);
    expect(fixture.fingerprint()).toBe(unchanged);
  } finally { fixture.cleanup(); }
});

test('search by code, teacher and Thai; combine status/teacher/platform without losing focus or branch counts', async ({ page }, info) => {
  const fixture = largeClassFixture(info.project.name, 'gate');
  try {
    const counts = fixture.create();
    await login(page);
    await page.goto('/admin/classes');
    await branchButton(page, 'Samyan').click();
    const search = browser(page).getByLabel(operationalCoursesEn.courseSearch);
    await search.fill(fixture.items[119].code.toUpperCase());
    await expect(rows(page)).toHaveCount(1);
    await expect(rows(page)).toContainText('ชั้นเรียนทดลองไทย');
    await expect(search).toBeFocused();
    for (const branch of browserBranches) await expect(branchButton(page, branch).locator('strong')).toHaveText(String(counts[branch]));
    await search.fill('ชั้นเรียนทดลองไทย');
    await expect(rows(page)).toHaveCount(1);
    await search.fill(browserTeacherName);
    await expect(rows(page)).toHaveCount(25);
    await search.fill('zz-no-class-zz');
    await expect(rows(page)).toHaveCount(0);
    await expect(page.getByText(opsEn.noClassMatch, { exact: true })).toBeVisible();
    await browser(page).getByRole('button', { name: opsEn.clearSearch, exact: true }).click();
    await expect(search).toBeFocused();
    await expect(search).toHaveValue('');
    await branchButton(page, 'Samyan').click();
    await browser(page).getByRole('button', { name: 'Next page', exact: true }).click();
    await browser(page).getByRole('button', { name: 'Next page', exact: true }).click();
    await browser(page).getByRole('combobox', { name: 'Teacher', exact: true }).selectOption(fixture.teacher);
    await browser(page).getByRole('combobox', { name: 'Status', exact: true }).selectOption('paused');
    await expect(rows(page)).toHaveCount(10);
    await expect(browser(page).getByRole('button', { name: 'Previous page', exact: true })).toBeDisabled();
    await browser(page).getByRole('combobox', { name: opsEn.platformFilter, exact: true }).selectOption('ours');
    await expect(rows(page)).toHaveCount(4);
    for (const row of await rows(page).all()) {
      await expect(row).toContainText(browserTeacherName);
      await expect(row).toContainText('Paused');
    }
    await noOverflow(page);
  } finally { fixture.cleanup(); }
});

test('Open and Back preserve branch, page and keyboard focus; a class deep link opens its own detail', async ({ page }, info) => {
  const fixture = largeClassFixture(info.project.name, 'gate');
  try {
    fixture.create();
    await login(page);
    await page.goto('/admin/classes');
    await branchButton(page, 'Pinklao').click();
    await browser(page).getByRole('button', { name: 'Next page', exact: true }).click();
    const before = await rows(page).allTextContents();
    const open = openButtons(page).nth(3);
    const name = await open.getAttribute('aria-label');
    expect(name).toBeTruthy();
    await open.focus();
    await page.keyboard.press('Enter');
    await expect(page.getByRole('button', { name: 'Back to class list', exact: true })).toBeVisible();
    await expect(rows(page)).toHaveCount(0);
    expect(new URL(page.url()).searchParams.get('class')).toBeTruthy();
    await page.getByRole('button', { name: 'Back to class list', exact: true }).click();
    await expect(rows(page)).toHaveCount(25);
    expect(await rows(page).allTextContents()).toEqual(before);
    await expect(browser(page).getByRole('button', { name: name!, exact: true })).toBeFocused();
    await expect(branchButton(page, 'Pinklao')).toHaveAttribute('aria-pressed', 'true');
    await expect(browser(page).getByRole('button', { name: 'Previous page', exact: true })).toBeEnabled();
    expect(new URL(page.url()).searchParams.get('class')).toBeNull();
    const target = fixture.items[118];
    await page.goto(`/admin/classes?class=${target.id}`);
    await expect(page.getByRole('button', { name: 'Back to class list', exact: true })).toBeVisible();
    await expect(page.locator('h2').filter({ hasText: target.name })).toBeVisible();
    await expect(rows(page)).toHaveCount(0);
    await noOverflow(page);
  } finally { fixture.cleanup(); }
});

test('teacher keeps the assigned-class picker; the admin browser is not shown on the teacher route', async ({ page }, info) => {
  const fixture = largeClassFixture(info.project.name, 'gate');
  try {
    fixture.create();
    await login(page, 'demo.teacher.a@example.test');
    await page.goto('/teach/classes');
    await expect(browser(page)).toHaveCount(0);
    const picker = page.getByRole('combobox', { name: opsEn.classLabel, exact: true });
    await expect(picker).toBeVisible();
    await expect(picker.locator(`option[value="${fixture.items[1].id}"]`)).toHaveCount(1);
    await expect(picker.locator(`option[value="${fixture.items[0].id}"]`)).toHaveCount(0);
    await picker.selectOption(fixture.items[1].id);
    await expect(page.locator('h2').filter({ hasText: fixture.items[1].name })).toBeVisible();
    await noOverflow(page);
  } finally { fixture.cleanup(); }
});
