import { openSignIn } from './support/sign-in';
import { expect, test } from '@playwright/test';
import { seedPassword } from './support/local-db';

// Read-only synthetic account; calendar reads use empty response fixtures.
// No class/session/report fixtures or application mutations are created.
for (const inputMode of ['native', 'text fallback'] as const) {
  test(`calendar and reports keep ${inputMode} month navigation inside supported years`, async ({ page }, info) => {
    test.setTimeout(90_000);
    if (inputMode === 'text fallback') {
      await page.addInitScript(() => {
        const descriptor = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'type')!;
        Object.defineProperty(HTMLInputElement.prototype, 'type', {
          configurable: true, enumerable: descriptor.enumerable,
          get() { return descriptor.get!.call(this); },
          set(value: string) { descriptor.set!.call(this, value === 'month' ? 'text' : value); },
        });
      });
    }
    const errors: string[] = [];
    page.on('pageerror', error => errors.push(error.message));
    await openSignIn(page);
    await page.locator('.language-switch select').selectOption('en');
    await page.locator('.auth-kind button').nth(1).click();
    await page.locator('#login-identifier').fill('demo.teacher.a@example.test');
    await page.locator('#login-password').fill(seedPassword);
    await page.locator('form .auth-primary').click();
    await page.waitForURL(/\/teach$/);

    const requestedMonths: string[] = [];
    await page.route('**/rest/v1/rpc/get_calendar_sessions**', async route => {
      const body = route.request().postDataJSON();
      const start = new Date(body.p_from); const end = new Date(body.p_to);
      expect(Number.isFinite(start.getTime()) && Number.isFinite(end.getTime())).toBe(true);
      expect(end.getTime() - start.getTime()).toBeGreaterThan(0);
      expect(end.getTime() - start.getTime()).toBeLessThanOrEqual(32 * 86400000);
      const parts = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Bangkok', year: 'numeric', month: '2-digit' }).formatToParts(start);
      requestedMonths.push(`${parts.find(part => part.type === 'year')!.value}-${parts.find(part => part.type === 'month')!.value}`);
      await route.fulfill({ status: 200, contentType: 'application/json', body: '[]', headers: { 'content-range': '*/0' } });
    });

    for (const path of ['/teach/calendar', '/teach/logs']) {
      await page.goto(path);
      const calendar = page.locator('.session-calendar');
      const month = calendar.getByLabel('Calendar month', { exact: true });
      const previous = calendar.getByRole('button', { name: 'Previous month', exact: true });
      const next = calendar.getByRole('button', { name: 'Next month', exact: true });
      await expect(month).toHaveAttribute('type', inputMode === 'native' ? 'month' : 'text');
      await expect(month).toHaveAttribute('min', '1970-01');
      await expect(month).toHaveAttribute('max', '2100-12');

      await month.fill('2100-12');
      await expect(calendar.locator('h2')).toHaveText('December 2100');
      await expect(next).toBeDisabled();
      await previous.click();
      await expect(month).toHaveValue('2100-11');
      await next.click();
      await expect(month).toHaveValue('2100-12');

      for (const invalid of ['0001-01','0099-12','1969-12','2101-01','9999-12']) {
        // Exercise an actual focus transfer: Chromium touch-native month
        // inputs can ignore input.blur() without emitting blur/focusout.
        await month.focus();
        await month.fill(invalid);
        await expect(calendar.locator('h2')).toHaveText('December 2100');
        await calendar.getByRole('button', { name: 'This month', exact: true }).focus();
        await expect(month).toHaveValue('2100-12');
        await expect(next).toBeDisabled();
      }
      await month.fill('1970-01');
      await expect(calendar.locator('h2')).toHaveText('January 1970');
      await expect(previous).toBeDisabled();
      await next.click();
      await expect(month).toHaveValue('1970-02');
      await previous.click();
      await expect(month).toHaveValue('1970-01');
      await calendar.getByRole('button', { name: 'This month', exact: true }).click();
      const current = await page.evaluate(() => {
        const parts = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Bangkok', year: 'numeric', month: '2-digit' }).formatToParts(new Date());
        return `${parts.find(part => part.type === 'year')!.value}-${parts.find(part => part.type === 'month')!.value}`;
      });
      await expect(month).toHaveValue(current);
      await expect(previous).toBeEnabled();
      await expect(next).toBeEnabled();
      expect(errors).toEqual([]);
      await page.screenshot({ path: info.outputPath(`bounds-${path.endsWith('logs') ? 'reports' : 'calendar'}-${inputMode.replace(' ', '-')}.png`), fullPage: true });
    }
    expect(requestedMonths.length).toBeGreaterThan(0);
    for (const month of requestedMonths) expect(month >= '1970-01' && month <= '2100-12').toBe(true);
  });
}
