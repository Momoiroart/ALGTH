import { chromium } from '@playwright/test';
const browser = await chromium.launch();
try {
  const page = await browser.newPage();
  await page.goto('http://127.0.0.1:5176/login');
  const entry = page.locator('[data-journey-sign-in]');
  if (await entry.isVisible()) await entry.click();
  await page.locator('.auth-kind button').nth(1).click();
  await page.locator('#login-identifier').fill('demo.teacher.a@example.test');
  await page.locator('#login-password').fill('LocalDemo!2026');
  await page.locator('.auth-primary').click();
  await page.waitForURL('**/teach*');
  await page.goto('http://127.0.0.1:5176/teach/logs');
  await page.waitForLoadState('networkidle');
  const buttons = page.locator('.school-today-issue[data-kind="write"] button');
  const count = await buttons.count();
  console.log(JSON.stringify({ pendingSessionButtons: count }));
  for (let i = 0; i < Math.min(count, 20); i++) {
    await buttons.nth(i).click();
    const forms = page.locator('details[data-session-id]');
    const target = forms.last();
    const studio = target.locator('.teacher-studio-attendance');
    await studio.waitFor();
    console.log(JSON.stringify({ index: i, sessionId: await target.getAttribute('data-session-id'), rosterCards: await studio.locator('.teacher-studio-card').count(), empty: await studio.locator('.teacher-studio-empty').count() }));
  }
} finally { await browser.close(); }
