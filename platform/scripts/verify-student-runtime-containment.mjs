import { chromium, expect } from '@playwright/test';

const lesson = 'http://127.0.0.1:5176/learn/lesson/f1600000-0000-4000-8000-000000000101';
const browser = await chromium.launch();
try {
  for (const [project, width, height] of [['desktop', 1440, 900], ['tablet', 834, 1112], ['phone', 390, 844]]) {
    for (const locale of ['en', 'th']) {
      const page = await browser.newPage({ viewport: { width, height } });
      await page.addInitScript(lang => { try { localStorage.setItem('algorithmics.language', lang); } catch {} }, locale);
      await page.goto('http://127.0.0.1:5176/login');
      const entry = page.locator('[data-journey-sign-in]');
      if (await entry.isVisible()) await entry.click();
      await page.locator('#login-identifier').fill('demo.student.ready');
      await page.locator('#login-password').fill('LocalDemo!2026');
      await page.locator('.auth-primary').click();
      await page.waitForURL('**/learn');
      await page.goto(lesson);

      const disclosure = page.locator('section[aria-label="Optional practice"],section[aria-label="แบบฝึกเสริม"]');
      await expect(disclosure).toBeVisible();
      const openBtn = disclosure.locator('button');
      await expect(openBtn).toBeVisible();
      const openBox = await openBtn.boundingBox();
      if (!openBox || openBox.height < 44) throw new Error(`TOUCH_TARGET_TOO_SMALL_DISCLOSURE_${project}_${locale}`);

      await openBtn.click();
      const runner = page.locator('.hkico-exam-runner');
      await expect(runner).toBeVisible();
      await expect(runner).toHaveClass(/hkico-exam-runner-embedded/);

      const closeBtn = disclosure.locator('button').filter({ hasText: /Close optional practice|ปิดแบบฝึกเสริม/i }).first();
      await expect(closeBtn).toBeVisible();
      const closeBox = await closeBtn.boundingBox();
      if (!closeBox || closeBox.height < 44) throw new Error(`TOUCH_TARGET_TOO_SMALL_CLOSE_${project}_${locale}`);

      const stageItems = runner.locator('.stepper-nav-node, .stepper-nav-item');
      if (await stageItems.count() > 0) {
        const itemBox = await stageItems.first().boundingBox();
        if (!itemBox || itemBox.height < 36) throw new Error(`STAGE_NAV_TOUCH_TARGET_SMALL_${project}_${locale}`);
      }

      const reviewBtn = runner.locator('button').filter({ hasText: /Review reference trace|ทบทวนตัวอย่างการทำงาน/i }).first();
      await expect(reviewBtn).toBeVisible();
      const reviewBox = await reviewBtn.boundingBox();
      if (!reviewBox || reviewBox.height < 44) throw new Error(`TOUCH_TARGET_TOO_SMALL_REVIEW_${project}_${locale}`);

      const scrollWidth = await page.evaluate(() => document.documentElement.scrollWidth);
      const clientWidth = await page.evaluate(() => document.documentElement.clientWidth);
      if (scrollWidth > clientWidth) throw new Error(`HORIZONTAL_OVERFLOW_${project}_${locale}`);

      await page.keyboard.press('Tab');
      const activeTag = await page.evaluate(() => document.activeElement?.tagName);
      if (!activeTag) throw new Error('NO_KEYBOARD_FOCUS');

      console.log(JSON.stringify({ project, locale, touchTargetMinHeight: 44, horizontalOverflow: false, activeTag }));
      await page.close();
    }
  }
} finally { await browser.close(); }
