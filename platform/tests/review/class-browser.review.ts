import { openSignIn } from '../support/sign-in';
import { test, expect, type Page } from '@playwright/test';
import { opsEn } from '../../apps/web/src/i18n/ops.en';
import { opsTh } from '../../apps/web/src/i18n/ops.th';
import { classBrowserEn } from '../../apps/web/src/i18n/class-browser.en';
import { classBrowserTh } from '../../apps/web/src/i18n/class-browser.th';
import { largeClassFixture } from '../support/class-browser';
import { seedPassword } from '../support/local-db';
import { capture } from './support';
import { pinAdminLook } from '../support/admin-look';
// The old admin look on purpose: Y3 made the new look the default (admin-default-home.spec.ts covers it).
test.beforeEach(({ page }) => pinAdminLook(page, 'off'));

// Run only this pack: REVIEW_TOPIC=class-browser pnpm review class-browser.review.ts.
// Six cases (TH/EN × desktop/tablet/phone) capture the actual candidate's list and detail.
// Synthetic 120-per-branch fixtures are removed by exact IDs in finally, pass or fail.
// No shared password, lesson progress, approval or schedule is changed.
test.describe.configure({ mode: 'serial' });

async function login(page: Page, locale: 'th' | 'en') {
  await openSignIn(page);
  await page.locator('.language-switch select').selectOption(locale);
  await page.locator('.auth-kind button').nth(1).click();
  await page.locator('#login-identifier').fill('demo.admin.a@example.test');
  await page.locator('#login-password').fill(seedPassword);
  await page.locator('form .auth-primary').click();
  await page.waitForURL(/\/admin$/);
}

for (const locale of ['th', 'en'] as const) test(`large class browser: ${locale}`, async ({ page }, info) => {
  test.skip(process.env.REVIEW_TOPIC !== 'class-browser', 'Run with REVIEW_TOPIC=class-browser and only this review file');
  const fixture = largeClassFixture(info.project.name, 'review');
  try {
    const counts = fixture.create();
    const copy = locale === 'en' ? opsEn : opsTh;
    const listCopy = locale === 'en' ? classBrowserEn : classBrowserTh;
    await login(page, locale);
    await page.goto('/admin/classes');
    const browser = page.locator('.ops-class-browser'), rows = browser.locator('.class-browser-row:visible');
    await expect(rows).toHaveCount(25);
    await expect(browser.getByRole('button', { name: /^Samyan\b/ }).locator('strong')).toHaveText(String(counts.Samyan));
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
    await capture(page, info, {
      id: `01-branches-${locale}`,
      title: locale === 'th' ? 'ค้นหาชั้นเรียนจากทุกสาขา' : 'Browse classes across branches',
      check: 'Admin → Classes. Synthetic scale: 120 classes each at Samyan, Pinklao and Ekkamai, plus one without a branch. Branch totals stay visible; search and filters sit above a bounded 25-row list. Class code, teacher, weekly time, roster count and status can be scanned before opening. Phone: stacked fields and readable rows, no horizontal page overflow.',
      fullPage: false,
    });
    await browser.getByRole('button', { name: /^Samyan\b/ }).click();
    await expect(browser.getByRole('button', { name: /^Samyan\b/ })).toHaveAttribute('aria-pressed', 'true');
    await rows.first().scrollIntoViewIfNeeded();
    await capture(page, info, {
      id: `02-branch-list-${locale}`,
      title: locale === 'th' ? 'ชั้นเรียนสาขาสามย่าน' : 'Samyan class list',
      check: 'The selected branch is Samyan. This viewport focuses on the class rows: each has a single Open action and visible facts, including waiting-for-confirmation, active, paused or archived status in text. The list shows only this branch, with 25 rows on each full page. These are synthetic demo classes; the image is a browser viewport, not a stitched mobile page.',
      fullPage: false,
    });
    const search = browser.getByLabel(copy.classSearch);
    await search.fill(fixture.items[118].code);
    await expect(rows).toHaveCount(1);
    await search.scrollIntoViewIfNeeded();
    await capture(page, info, {
      id: `03-find-one-class-${locale}`,
      title: locale === 'th' ? 'ค้นหาชั้นเรียนด้วยรหัส' : 'Find one class by code',
      check: 'Typing a class code narrows the list to the matching class without changing the branch totals. The sample has a deliberately long course name: it should wrap within the row rather than widen the page. Clear the search returns keyboard focus to the search input.',
      fullPage: false,
    });
    await browser.getByRole('button', { name: listCopy.open(fixture.items[118].code), exact: true }).click();
    await expect(rows).toHaveCount(0);
    await expect(page.getByRole('button', { name: listCopy.back, exact: true })).toBeVisible();
    await expect(page.locator('h2').filter({ hasText: fixture.items[118].name })).toBeVisible();
    await page.locator('h2').filter({ hasText: fixture.items[118].name }).scrollIntoViewIfNeeded();
    await capture(page, info, {
      id: `04-class-detail-${locale}`,
      title: locale === 'th' ? 'เปิดชั้นเรียนและกลับไปที่รายการเดิม' : 'Open a class and return to the same list',
      check: 'The selected class details use the available width after the browser collapses. Back to class list is at the top; returning keeps the branch, search, page and focus. Existing roster, assignment and account tools remain available. No form is saved in this review pack.',
      fullPage: false,
    });
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
  } finally { fixture.cleanup(); }
});
