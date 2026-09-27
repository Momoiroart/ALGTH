import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { freshFirstLoginStudent, seedPassword } from './support/first-login-student';

// Fixture accounts are removed after every test, pass or fail, so the seeded demo school
// (and the database tests that count its rows) stay exactly as the seed made them.
let removeFixture: (() => void) | undefined;
test.afterEach(() => { removeFixture?.(); removeFixture = undefined; });

const scenarios = [
  { kind: 'student', user: 'demo.student.ready', path: '/learn', en: 'Hello, Demo Student Ready', th: 'สวัสดี Demo Student Ready' },
  { kind: 'adult', user: 'demo.parent.a@example.test', path: '/family', en: 'My family', th: 'ครอบครัวของฉัน' },
  { kind: 'adult', user: 'demo.teacher.a@example.test', path: '/teach', en: 'My classroom', th: 'ห้องเรียนของฉัน' },
  { kind: 'adult', user: 'demo.admin.a@example.test', path: '/admin', en: 'School overview', th: 'ภาพรวมโรงเรียน' },
] as const;

async function signIn(page: Page, user: string, adult = false, locale: 'th'|'en' = 'en', password = 'LocalDemo!2026') {
  await page.goto('/login');
  await page.locator('.language-switch select').selectOption(locale);
  if (adult) await page.locator('.auth-kind button').nth(1).click();
  await page.locator('#login-identifier').fill(user);
  await page.locator('#login-password').fill(password);
  await page.locator('form .auth-primary').click();
}
async function accessible(page: Page) {
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
  const result = await new AxeBuilder({page}).withTags(['wcag2a','wcag2aa','wcag21aa']).analyze();
  expect(result.violations).toEqual([]);
  for (const control of await page.locator('.app-topbar button,.app-topbar select,.app-navigation a').all()) {
    if (!(await control.isVisible())) continue;
    const box = await control.boundingBox(); expect(box!.height).toBeGreaterThanOrEqual(44); expect(box!.width).toBeGreaterThanOrEqual(44);
  }
}

for (const locale of ['th','en'] as const) for (const scenario of scenarios) {
  test(`${locale} real ${scenario.kind} ${scenario.path} sign-in and accessible layout`, async ({page},info) => {
    const errors: string[] = []; page.on('pageerror', error => errors.push(error.message));
    await signIn(page,scenario.user,scenario.kind === 'adult',locale);
    await expect(page).toHaveURL(new RegExp(`${scenario.path}$`));
    await expect(page.getByRole('heading',{level:1})).toHaveText(scenario[locale]);
    await expect(page.locator('html')).toHaveAttribute('lang',locale);
    await expect(page.getByTestId('platform-health')).toHaveAttribute('data-state','connected');
    await expect(page.locator('.data-state[role=alert]')).toHaveCount(0);
    await accessible(page); expect(errors).toEqual([]);
    await page.screenshot({path:info.outputPath(`${locale}-${scenario.path.slice(1)}.png`),fullPage:true,animations:'disabled'});
    await page.reload(); await expect(page.getByRole('heading',{level:1})).toHaveText(scenario[locale]);
    await page.locator('.account-signout').click(); await expect(page).toHaveURL(/\/login$/);
  });
}
test('student never gets admin content by changing the URL; frozen account has no school data', async ({page}) => {
  await signIn(page,'demo.student.ready'); await expect(page).toHaveURL(/\/learn$/);
  await page.goto('/admin'); await expect(page.getByRole('heading',{level:1})).toHaveText('This space is not available');
  await expect(page.locator('.school-metrics')).toHaveCount(0);
  await page.locator('.account-signout').click();
  await signIn(page,'demo.frozen@example.test',true);
  await expect(page.getByRole('heading',{level:1})).toHaveText('Your account is not available yet');
  await expect(page.locator('.school-metrics')).toHaveCount(0);
});
test('student login has username input, password visibility, useful failure and keyboard skip', async ({page}) => {
  await page.goto('/login'); await page.locator('.language-switch select').selectOption('en');
  await expect(page.getByLabel('Username',{exact:true})).toHaveAttribute('type','text');
  await expect(page.locator('input[type=email]')).toHaveCount(0);
  await page.locator('#login-password').fill('not-valid');
  await page.getByRole('button',{name:'Show password',exact:true}).click();
  await expect(page.locator('#login-password')).toHaveAttribute('type','text');
  await page.locator('#login-identifier').fill('missing.demo'); await page.locator('form .auth-primary').click();
  await expect(page.getByRole('alert')).toContainText('That sign-in did not work');
  await page.reload(); await page.keyboard.press('Tab'); await expect(page.getByRole('link',{name:'Skip to content'})).toBeFocused();
  await page.keyboard.press('Enter'); await expect(page.getByRole('main')).toBeFocused();
  await accessible(page);
});
for (const locale of ['en','th'] as const) {
  test(`${locale} first login: own password, explorer onboarding, then straight to learning`, async ({page},info) => {
    const copy = locale === 'en'
      ? { first: 'Make this password yours', explorer: 'Choose your explorer', hello: 'Hello,' }
      : { first: 'ตั้งรหัสผ่านของตัวเอง', explorer: 'เลือกนักสำรวจของเธอ', hello: 'สวัสดี' };
    const slot = ['desktop','tablet','phone'].indexOf(info.project.name) * 2 + (locale === 'th' ? 1 : 0) + 6 * info.repeatEachIndex;
    const student = freshFirstLoginStudent(slot);
    removeFixture = student.remove;
    const newPassword = `Explorer-${slot}-garden`;
    const errors: string[] = []; page.on('pageerror', error => errors.push(error.message));

    await signIn(page,student.username,false,locale,seedPassword);
    await expect(page).toHaveURL(/\/first-password$/);
    await expect(page.getByRole('heading',{level:1})).toHaveText(copy.first);
    await accessible(page);
    await page.goto('/learn'); await expect(page).toHaveURL(/\/first-password$/);
    await page.locator('#new-password').fill('abc'); await page.locator('#confirm-password').fill('abc');
    await page.locator('form .auth-primary').click();
    await expect(page.locator('#new-password:invalid')).toHaveCount(1); await expect(page).toHaveURL(/\/first-password$/);
    await page.locator('#new-password').fill(newPassword); await page.locator('#confirm-password').fill(`${newPassword}x`);
    await page.locator('form .auth-primary').click(); await expect(page.getByRole('alert')).toBeVisible();
    await page.locator('#new-password').fill(newPassword); await page.locator('#confirm-password').fill(newPassword);
    await page.locator('form .auth-primary').click();

    await expect(page).toHaveURL(/\/onboarding$/);
    await expect(page.getByRole('heading',{level:1})).toHaveText(copy.explorer);
    await accessible(page);
    await page.goto('/learn'); await expect(page).toHaveURL(/\/onboarding$/);
    for (let step = 0; step < 4; step++) await page.locator('.onboarding-actions .primary-button').click();
    await page.locator('.world-name-label input').fill(`Garden ${slot}`);
    await page.locator('.onboarding-actions .primary-button').click();

    await expect(page).toHaveURL(/\/learn$/);
    await expect(page.getByRole('heading',{level:1})).toHaveText(`${copy.hello} ${student.displayName}`);
    await page.screenshot({path:info.outputPath(`${locale}-first-login-done.png`),fullPage:true,animations:'disabled'});
    await page.locator('.account-signout').click(); await expect(page).toHaveURL(/\/login$/);

    await signIn(page,student.username,false,locale,seedPassword);
    await expect(page.getByRole('alert')).toBeVisible();
    await signIn(page,student.username,false,locale,newPassword);
    await expect(page).toHaveURL(/\/learn$/);
    expect(errors).toEqual([]);
  });
}
test('too many sign-in tries says "wait a minute", not "wrong password"', async ({page}) => {
  // The auth service limits sign-ins per device; a 429 must not tell a child their password is wrong.
  await page.route('**/auth/v1/token?grant_type=password', route => route.fulfill({ status: 429, contentType: 'application/json', body: JSON.stringify({ code: 'over_request_rate_limit', message: 'Request rate limit reached' }) }));
  await page.goto('/login'); await page.locator('.language-switch select').selectOption('en');
  await page.locator('#login-identifier').fill('demo.student.ready'); await page.locator('#login-password').fill('LocalDemo!2026');
  await page.locator('form .auth-primary').click();
  await expect(page.getByRole('alert')).toHaveText('Too many tries in a short time. Wait a minute, then try again.');
});
