import { expect, test } from '@playwright/test';
import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import { CAMPUS, COURSE, mockClassWizard, WIZARD_ROUTE } from './class-wizard-course-ready.fixture';

const copy = {
  th: { course: 'คอร์สและสาขา', pay: 'ค่าสอน ฿600 / 90 นาที · ครู 2 คน', name: 'ชื่อคลาส', next: 'ถัดไป: ตารางเรียน', schedule: 'ตารางเรียน', mode: 'คลาสนี้เรียนบ่อยแค่ไหน' },
  en: { course: 'Course & campus', pay: 'Pay: ฿600 / 90 min · 2 teachers', name: 'Class name', next: 'Next: Schedule', schedule: 'Schedule', mode: 'How often the class meets' },
};

test('an unlinked priced course becomes selectable only after an explicit link', async ({ context, page, baseURL }) => {
  const { denied, linkWrites } = await mockClassWizard(context, new URL(baseURL!).origin, 'en', true);
  await page.goto(WIZARD_ROUTE);
  const card = page.locator('.kit-cp-course').filter({ hasText: COURSE.en });
  const choice = card.getByRole('radio');
  await expect(choice).toBeDisabled();
  await expect(card.getByText('Lessons not linked yet')).toBeVisible();
  await card.getByRole('button', { name: 'Link lessons' }).click();
  const dialog = page.getByRole('dialog');
  await expect(dialog.getByRole('button', { name: 'Link lessons', exact: true })).toBeDisabled();
  await dialog.getByRole('combobox').selectOption({ label: 'Demo Sold Python' });
  await dialog.getByRole('button', { name: 'Link lessons', exact: true }).click();
  await expect(dialog).toBeHidden();
  await expect(choice).toBeEnabled();
  await expect(choice).not.toBeChecked();
  await expect(card.getByText(copy.en.pay, { exact: true })).toBeVisible();
  expect(linkWrites).toHaveLength(1);
  expect(denied).toEqual([]);
});

for (const locale of ['th', 'en'] as const) {
  test(`${locale}: a linked, priced course can be selected and opens Schedule`, async ({ context, page, baseURL }, testInfo) => {
    const output = process.env.CLASS_WIZARD_CAPTURE_DIR!;
    const current = copy[locale];
    const errors: string[] = [];
    page.on('pageerror', error => errors.push(error.message));
    const { denied, reads } = await mockClassWizard(context, new URL(baseURL!).origin, locale);
    const wizard = page.locator('#class-setup .cw');
    const now = wizard.locator('[aria-current="step"] .kit-wz-step-name');
    const card = wizard.locator('.kit-cp-course').filter({ hasText: COURSE[locale] });
    const choice = card.getByRole('radio');
    const noHorizontalScroll = () => page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1);
    try {
      await page.goto(WIZARD_ROUTE);
      await expect(page).toHaveURL(new URL(WIZARD_ROUTE, baseURL).href);
      await expect(page.locator('html')).toHaveAttribute('lang', locale);
      await expect(now).toHaveText(current.course);
      await expect(card).toBeVisible();
      await expect(choice).toBeEnabled();
      await expect(choice).not.toBeChecked();
      await expect(card.getByText(current.pay, { exact: true })).toBeVisible();
      await expect(await noHorizontalScroll()).toBe(true);

      await wizard.getByRole('radio', { name: CAMPUS, exact: true }).check();
      await choice.check();
      await expect(choice).toBeChecked();
      // The real wizard must receive the selected course; it uses it to suggest the class name.
      await expect(wizard.getByRole('textbox', { name: current.name, exact: true })).toHaveValue(/HKICO Python/);
      await page.evaluate(() => document.fonts.ready.then(() => undefined));
      await mkdir(output, { recursive: true });
      const prefix = `${locale}-${testInfo.project.name}`;
      // A separate card crop preserves the actual text even when the sticky navigation is below the fold.
      await card.screenshot({ path: join(output, `${prefix}-01-ready-card.png`), animations: 'disabled' });
      await page.screenshot({ path: join(output, `${prefix}-01-course-and-campus.png`), animations: 'disabled', fullPage: true });

      await wizard.getByRole('button', { name: current.next, exact: true }).click();
      await expect(now).toHaveText(current.schedule);
      await expect(wizard.getByRole('group', { name: current.mode, exact: true })).toBeVisible();
      await expect(await noHorizontalScroll()).toBe(true);
      await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
      await page.screenshot({ path: join(output, `${prefix}-02-schedule.png`), animations: 'disabled' });
      expect(reads.some(read => read.endsWith('/auth/v1/user')), 'MFA user lookup was served by Playwright').toBe(true);
      expect(reads.filter(read => read.endsWith('/rest/v1/pay_rates')).length, 'rate keyset read fetched rows and an exhaustion page').toBeGreaterThanOrEqual(2);
    } finally {
      expect.soft(denied, 'unexpected/unsafe requests (all blocked)').toEqual([]);
      expect.soft(errors, 'page runtime errors').toEqual([]);
    }
  });
}
