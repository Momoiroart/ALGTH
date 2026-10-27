import { openSignIn } from './support/sign-in';
import { expect, test, type Page } from '@playwright/test';
import { join } from 'node:path';
import { routeKeyset } from './support/keyset-mock';
import { pinAdminLook } from './support/admin-look';
// The old admin look on purpose: Y3 made the new look the default (admin-default-home.spec.ts covers it).
test.beforeEach(({ page }) => pinAdminLook(page, 'off'));

// Teachers have the school look: their pages sit in the side menu; admins keep the tab strip until they turn the new view on.
const menu = (role: 'teacher' | 'admin') => role === 'teacher' ? '.app-navigation' : '.ops-tabs';
async function expectActiveTabInView(page: Page, selector: string) {
  await expect.poll(() => page.locator(selector).evaluate(nav => {
    const active = nav.querySelector('[aria-current="page"]');
    if (!active) return false;
    const outer = nav.getBoundingClientRect();
    const item = active.getBoundingClientRect();
    return item.left >= outer.left - 1 && item.right <= outer.right + 1;
  })).toBe(true);
}

for (const role of ['teacher', 'admin'] as const) {
  for (const motion of ['reduce', 'no-preference'] as const) {
    test(`${role} active pay tab stays visible on entry and language change (${motion})`, async ({ page }, info) => {
      test.setTimeout(90_000);
      await page.emulateMedia({ reducedMotion: motion });
      // Synthetic seeded accounts only. Permit read RPCs, fail on any attempted
      // school-data mutation; this test is safe during another team's DB window.
      // All permitted RPCs are STABLE reads; teaching_log_evidence runs when Class logs
      // shows a submitted report awaiting review.
      const blockedWrites: string[] = [];
      await routeKeyset(page, '**/rest/v1/**', async route => {
        const request = route.request();
        const read = ['GET', 'HEAD'].includes(request.method())
          || /\/rpc\/(get_teaching_context|my_pay_summary|platform_health|teaching_log_evidence)(\?|$)/.test(request.url());
        if (read) await route.continue();
        else { blockedWrites.push(new URL(request.url()).pathname); await route.abort(); }
      });
      await openSignIn(page);
      const language = page.locator('.language-switch select');
      await language.selectOption('en');
      await page.locator('.auth-kind button').nth(1).click();
      await page.locator('#login-identifier').fill(`demo.${role}.a@example.test`);
      await page.locator('#login-password').fill('LocalDemo!2026');
      await page.locator('form .auth-primary').click();
      await page.waitForURL(role === 'admin' ? /\/admin$/ : /\/teach$/);
      const path = role === 'admin' ? '/admin/pay' : '/teach/income';
      await page.goto(path);
      // The admin page opens on its pay filters (scoped totals); the teacher page on the pay hero.
      await expect(role === 'admin' ? page.getByRole('heading', { name: 'Pay filters', level: 2 }) : page.locator('.pay-hero')).toBeVisible();
      await page.evaluate(() => document.fonts.ready);
      await expectActiveTabInView(page, menu(role));
      expect(await page.evaluate(() => scrollY)).toBe(0);
      const nav = page.locator(menu(role));
      await expect(nav.locator('[aria-current="page"]')).toHaveText('Income & pay');

      for (const locale of ['en', 'th'] as const) {
        if (locale === 'th') {
          await page.evaluate(() => scrollTo({ top: 120, behavior: 'instant' }));
          const beforeY = await page.evaluate(() => scrollY);
          // Dispatch the real language control's change without Playwright
          // scrolling that off-screen control into view first.
          await language.evaluate(select => {
            const control = select as HTMLSelectElement;
            control.focus({ preventScroll: true });
            control.value = 'th';
            control.dispatchEvent(new Event('change', { bubbles: true }));
          });
          await expect(nav.locator('[aria-current="page"]')).toHaveText('รายได้และค่าสอน');
          await expectActiveTabInView(page, menu(role));
          expect(await page.evaluate(() => scrollY)).toBe(beforeY);
          await expect(language).toBeFocused();
          await page.evaluate(() => scrollTo({ top: 0, behavior: 'instant' }));
        }
        if (motion === 'reduce' && process.env.REVIEW_DIR) {
          // Refresh existing pay images only; keep the deck's curated manifest
          // and navigation intact rather than appending duplicate records.
          await page.screenshot({
            path: join(process.env.REVIEW_DIR, info.project.name, `${role === 'teacher' ? '01-teacher-income' : '02-admin-pay'}-${locale}.png`),
            animations: 'disabled',
          });
        }
      }

      // Ordinary links retain their keyboard order and focus after navigation.
      const active = nav.locator('[aria-current="page"]');
      await active.focus();
      await page.keyboard.press('Shift+Tab');
      await expect(nav.locator('a[href$="/logs"]')).toBeFocused();
      await page.keyboard.press('Enter');
      await page.waitForURL(/\/logs$/);
      await expectActiveTabInView(page, menu(role));
      await page.keyboard.press('Tab');
      await expect(nav.locator(`a[href="${path}"]`)).toBeFocused();
      await page.keyboard.press('Enter');
      await page.waitForURL(new RegExp(`${path}$`));
      await expectActiveTabInView(page, menu(role));
      await expect(nav.locator('[aria-current="page"]')).toBeFocused();
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
      expect(blockedWrites).toEqual([]);
    });
  }
}
