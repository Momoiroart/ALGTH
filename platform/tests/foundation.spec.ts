import { openSignIn } from './support/sign-in';
import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { freshFirstLoginStudent, seedPassword } from './support/first-login-student';
import { freshFirstLoginTeacher } from './support/first-login-staff';
import { freshLearner } from './support/learner';
import { readLocalSql, runLocalSql } from './support/local-db';
import { pinAdminLook } from './support/admin-look';
// The old admin look on purpose: Y3 made the new look the default (admin-default-home.spec.ts covers it).
test.beforeEach(({ page }) => pinAdminLook(page, 'off'));

// Teacher/admin home headings: accept GPT's redesigned workflow titles too (gpt/teacher-admin-workflow).
// Fixture accounts are removed after every test, pass or fail, so the seeded demo school
// (and the database tests that count its rows) stay exactly as the seed made them.
let removeFixture: (() => void) | undefined;
test.afterEach(() => { removeFixture?.(); removeFixture = undefined; });

const scenarios = [
  { kind: 'student', user: 'demo.student.ready', path: '/learn', en: 'Hello, Demo Student Ready', th: 'สวัสดี Demo Student Ready' },
  { kind: 'adult', user: 'demo.parent.a@example.test', path: '/family', en: 'Your child at a glance', th: 'ภาพรวมบุตรหลานของคุณ' },
  { kind: 'adult', user: 'demo.teacher.a@example.test', path: '/teach', en: /^(My classroom|What would you like to do today\?)$/, th: /^(ห้องเรียนของฉัน|วันนี้อยากเริ่มทำอะไร\?)$/ },
  { kind: 'adult', user: 'demo.admin.a@example.test', path: '/admin', en: /^(School overview|Keep the school moving)$/, th: /^(ภาพรวมโรงเรียน|ดูแลโรงเรียนให้พร้อมเรียน)$/ },
] as const;

async function signIn(page: Page, user: string, adult = false, locale: 'th'|'en' = 'en', password = 'LocalDemo!2026') {
  await openSignIn(page);
  await page.locator('.language-switch select').selectOption(locale);
  if (adult) await page.locator('.auth-kind button').nth(1).click();
  await page.locator('#login-identifier').fill(user);
  await page.locator('#login-password').fill(password);
  await page.locator('form .auth-primary').click();
}
async function settled(page: Page) {
  await page.waitForLoadState('networkidle');
  // Let one-time entrance animations settle so colour checks see the final colours. Content that loads
  // later starts new animations, so keep waiting until none is running (idle loops never end: skip them).
  await expect.poll(() => page.evaluate(async () => {
    const running = () => document.getAnimations().filter(animation => (animation.pending || animation.playState === 'running') && animation.effect?.getComputedTiming().iterations !== Infinity);
    await Promise.all(running().map(animation => animation.finished.catch(() => undefined)));
    await new Promise(resolve => setTimeout(resolve, 150));
    return running().length;
  }), { timeout: 10_000 }).toBe(0);
}
async function accessible(page: Page) {
  // Colour checks look at the final page: turn entrance animations off (same colours, no fade-in),
  // since content that arrives later would otherwise start new fades during the scan.
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await settled(page);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
  const result = await new AxeBuilder({page}).withTags(['wcag2a','wcag2aa','wcag21aa']).analyze();
  expect(result.violations).toEqual([]);
  for (const control of await page.locator('.app-topbar button,.app-topbar select,.app-navigation a,.harbor-nav-links a').all()) {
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
test('signed-in shell keeps a keyboard Skip to content link', async ({page}) => {
  await signIn(page, 'demo.student.ready');
  await expect(page).toHaveURL(/\/learn$/);
  await page.reload();
  await page.keyboard.press('Tab');
  await expect(page.locator('.skip-link')).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.locator('main')).toBeFocused();
});
test('student login has username input, password visibility, useful failure and keyboard skip', async ({page}) => {
  await openSignIn(page); await page.locator('.language-switch select').selectOption('en');
  await expect(page.getByLabel('Username',{exact:true})).toHaveAttribute('type','text');
  await expect(page.locator('input[type=email]')).toHaveCount(0);
  await page.locator('#login-password').fill('not-valid');
  await page.getByRole('button',{name:'Show password',exact:true}).click();
  await expect(page.locator('#login-password')).toHaveAttribute('type','text');
  await page.locator('#login-identifier').fill('missing.demo'); await page.locator('form .auth-primary').click();
  await expect(page.getByRole('alert')).toContainText('That sign-in did not work');
  await page.reload(); await expect(page.locator('.boat-journey')).toBeFocused();
  await page.keyboard.press('Tab'); await expect(page.locator('[data-journey-sign-in]')).toBeFocused();
  await page.keyboard.press('Enter'); await expect(page.locator('#login-identifier')).toBeFocused();
  await accessible(page);
});
for (const locale of ['en','th'] as const) {
  test(`${locale} first login: own password, explorer onboarding, then straight to learning`, async ({page},info) => {
    const copy = locale === 'en'
      ? { first: 'Make this password yours', explorer: 'Choose your explorer', hello: 'Hello,', short: 'This password is too short. Use at least 10 characters.', mismatch: 'The two passwords do not match yet.' }
      : { first: 'ตั้งรหัสผ่านของตัวเอง', explorer: 'เลือกนักสำรวจ', hello: 'สวัสดี', short: 'รหัสผ่านนี้ยังสั้นเกินไป ใช้อย่างน้อย 10 ตัวอักษร', mismatch: 'รหัสผ่านทั้งสองช่องยังไม่ตรงกัน' };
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
    // 9 characters: one short of the minimum for every role (hosted Auth: 10). Refused on the page, in the
    // page's language, under the field, and focus goes back to it.
    await page.locator('#new-password').fill('short-pw9'); await page.locator('#confirm-password').fill('short-pw9');
    await page.locator('form .auth-primary').click();
    await expect(page.locator('#new-password:invalid')).toHaveCount(1); await expect(page).toHaveURL(/\/first-password$/);
    await expect(page.getByRole('alert')).toHaveText(copy.short); await expect(page.locator('#new-password')).toBeFocused();
    await expect(page.locator('#new-password')).toHaveAttribute('aria-invalid', 'true');
    // The refused password is gone from the second box, and the message goes as soon as the box it is about
    // changes, so "too short" never sits under a meter that already says "long enough".
    await expect(page.locator('#confirm-password')).toHaveValue('');
    await page.locator('#new-password').fill('short-pw9123');
    await expect(page.getByRole('alert')).toHaveCount(0); await expect(page.locator('#new-password')).not.toHaveAttribute('aria-invalid', 'true');
    // A mismatch: its own text, under the second box, with focus and aria-invalid there only.
    await page.locator('#new-password').fill(newPassword); await page.locator('#confirm-password').fill(`${newPassword}x`);
    await page.locator('form .auth-primary').click();
    await expect(page.getByRole('alert')).toHaveText(copy.mismatch); await expect(page.locator('#confirm-password')).toBeFocused();
    await expect(page.locator('#confirm-password')).toHaveAttribute('aria-invalid', 'true');
    await expect(page.locator('#new-password')).not.toHaveAttribute('aria-invalid', 'true');
    await page.locator('#confirm-password').fill(newPassword);
    await expect(page.getByRole('alert')).toHaveCount(0); await expect(page.locator('#confirm-password')).not.toHaveAttribute('aria-invalid', 'true');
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
  await openSignIn(page); await page.locator('.language-switch select').selectOption('en');
  await page.locator('#login-identifier').fill('demo.student.ready'); await page.locator('#login-password').fill('LocalDemo!2026');
  await page.locator('form .auth-primary').click();
  await expect(page.getByRole('alert')).toHaveText('Too many tries in a short time. Wait a minute, then try again.');
});
test('phone: immediate sign-in shows the native form on the first screen and Back returns to the boat', async ({page},info) => {
  test.skip(info.project.name !== 'phone', 'phone layout only');
  await openSignIn(page); await page.locator('.language-switch select').selectOption('th');
  await expect(page.locator('.journey-sheet')).toBeVisible();
  const box = await page.locator('#login-identifier').boundingBox();
  expect(box).not.toBeNull(); expect(box!.y).toBeGreaterThanOrEqual(0);
  expect(box!.y + box!.height).toBeLessThanOrEqual(page.viewportSize()!.height);
  await page.keyboard.press('Escape');
  await expect(page.locator('.journey-sheet')).toBeHidden();
  await expect(page.locator('[data-journey-sign-in]')).toBeFocused();
});
// Lobby B (Owner 23 Oct): the ticker became three tiles and one card per course; their Thai text must stay inside.
test('reduced motion: lobby tiles and course cards keep long Thai text inside the box', async ({page}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await signIn(page,'demo.student.ready',false,'th'); await expect(page).toHaveURL(/\/learn$/);
  await expect(page.locator('.lobby-tile')).toHaveCount(3);
  await expect(page.locator('.lobby-week-day')).toHaveCount(7);
  await expect(page.locator('.lobby-course-card').first()).toBeVisible();
  const overflow = await page.locator('.lobby-tile, .lobby-course-card').evaluateAll(boxes => boxes.filter(box => box.scrollWidth > box.clientWidth + 1).length);
  expect(overflow).toBe(0);
});

// Text on the primary colour must stay readable in dark mode and with pale custom accents
// (the theme sets --color-on-primary to match). Checked with axe on the new home/Learn controls.
for (const [themeIndex, theme] of ([{ mode: 'dark', color: '#663bc4' }, { mode: 'light', color: '#f7c948' }, { mode: 'dark', color: '#f7c948' }] as const).entries()) {
  test(`primary buttons stay readable: ${theme.mode} mode, accent ${theme.color}`, async ({page},info) => {
    // Learner slots: gate 0-23, notebook 24-47, these 60-68, review packs 90+.
    const learner = freshLearner(60 + ['desktop','tablet','phone'].indexOf(info.project.name) * 3 + themeIndex);
    removeFixture = learner.remove;
    runLocalSql(`update public.student_profiles set theme_mode='${theme.mode}', theme_color='${theme.color}' where user_id='${learner.id}';`);
    await signIn(page, learner.username, false, 'en');
    await expect(page).toHaveURL(/\/learn$/);
    await expect(page.locator('.lobby-tile-value').first()).toBeVisible(); await settled(page);
    const home = await new AxeBuilder({page}).withRules(['color-contrast']).include('.lobby-tiles').include('.lobby-primary-quest').include('.lobby-courses').analyze();
    expect(home.violations).toEqual([]);
    // /learn/courses opens on the course board now; the lesson path (and its .lesson-action) is in the unit view.
    await page.locator('.voyage-caption-link').click(); await expect(page).toHaveURL(/\/learn\/courses\?.*unit=/);
    await expect(page.locator('.lesson-action').first()).toBeVisible(); await settled(page);
    const learn = await new AxeBuilder({page}).withRules(['color-contrast']).include('.lesson-grid').analyze();
    expect(learn.violations).toEqual([]);
  });
}
test('login journey fills the window below the header at phone and desktop sizes, with six map stops', async ({page},info) => {
  test.skip(info.project.name !== 'desktop', 'sizes are set explicitly below');
  for (const width of [390, 1440, 1920]) {
    await page.setViewportSize({ width, height: width === 390 ? 844 : width === 1440 ? 900 : 1080 });
    await page.goto('/login');
    const box = await page.locator('.boat-journey').boundingBox();
    expect(box, `${width}px journey`).not.toBeNull();
    expect(Math.round(box!.x)).toBe(0); expect(Math.round(box!.width)).toBe(width);
    expect(box!.y).toBeGreaterThanOrEqual(0);
    expect(Math.round(box!.y + box!.height)).toBe(page.viewportSize()!.height);
    await expect(page.locator('.journey-map button')).toHaveCount(6);
    await page.locator('[data-journey-sign-in]').click();
    await expect(page.locator('#login-identifier')).toBeVisible();
    await page.keyboard.press('Escape'); await expect(page.locator('[data-journey-sign-in]')).toBeFocused();
  }
});

test('parent sees only the verified child, with that child’s own courses; logo returns to the family page', async ({page}) => {
  const errors: string[] = []; page.on('pageerror', error => errors.push(error.message));
  await signIn(page,'demo.parent.a@example.test',true);
  await expect(page).toHaveURL(/\/family$/);
  await expect(page.locator('.family-child-hero h2')).toHaveText('Demo Student A');
  // Demo Student Ready's link is not verified, so they must not appear anywhere (no picker either).
  await expect(page.getByText('Demo Student Ready')).toHaveCount(0);
  await expect(page.locator('.family-child-picker')).toHaveCount(0);
  // Class A has two courses: Luau (some lessons open) and the robot demo (none open for this class).
  await expect(page.locator('.family-course')).toHaveCount(2);
  await expect(page.locator('.family-course', { hasText: 'Luau Lab' }).locator('p').first()).toHaveText(/^\d+ of [1-9]\d* open lessons completed$/);
  await expect(page.locator('.family-course', { hasText: 'Robotics' }).locator('p')).toHaveText('No lessons are open in this course yet.');
  await expect(page.locator('.family-course', { hasText: 'Luau Lab' }).locator('.family-next')).toHaveText(/^(Now on: .+|All open lessons done!)$/);
  // The first screen answers "how is it going?": a status line, then four cards (Parent Home rev 5).
  await expect(page.locator('.family-status h2')).toHaveText(/^(Learning this week|Ready to start|A quiet week|Waiting for the first lesson)$/);
  await expect(page.locator('.family-cards > section')).toHaveCount(4);
  await expect(page.locator('.family-cards > section h2')).toHaveText(['Next class', 'Teacher notes', 'Attendance', 'The last 7 days']);
  // Card 3: one row of topic tabs jumps along the same page; nothing is filtered or hidden.
  await expect(page.getByRole('navigation', { name: 'Topics on this page' }).getByRole('link')).toHaveText(['Next class', 'Teacher notes', 'Attendance', 'The last 7 days', 'Calendar', 'Learning']);
  // Full schedule jumps to the class calendar.
  await page.locator('.family-next-class').getByRole('button', { name: 'Full schedule' }).click();
  await expect(page.locator('#family-calendar')).toBeInViewport();
  // Teacher reports come before course status; the class calendar opens a class's details in a pop-up.
  // Both positions read at the same moment (the click above may still be smooth-scrolling).
  expect(await page.evaluate(() => document.querySelector('.family-reports')!.getBoundingClientRect().top < document.querySelector('.family-courses')!.getBoundingClientRect().top)).toBe(true);
  const calendar = page.locator('.family-calendar');
  // Parent Home opens the calendar on the week; the month grid is one press away.
  await expect(calendar.getByRole('button', { name: 'Week', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await calendar.getByRole('button', { name: 'Month', exact: true }).click();
  await expect(calendar.getByRole('table')).toBeVisible();
  // A month has loaded once it shows its class list or its empty note (networkidle was reached long before the click).
  const loaded = () => expect(calendar.locator('.fam-calendar-list button').or(calendar.locator('.fam-calendar-empty')).first()).toBeVisible();
  await loaded();
  for (let i = 0; i < 3 && !(await calendar.locator('.fam-calendar-list button').count()); i++) { await calendar.getByRole('button', { name: 'Next month' }).click(); await loaded(); }
  // Phones keep the class blocks in the month grid (Owner layout return, 63d24df6): the month canvas scrolls sideways, the page does not.
  const month = calendar.locator('.fam-month-viewport');
  await expect(month.locator('.fam-calendar-class').first()).toBeVisible();
  if (page.viewportSize()!.width <= 700) expect(await month.evaluate(box => box.scrollWidth > box.clientWidth && document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await calendar.locator('.fam-calendar-list button').first().click();
  const dialog = page.getByRole('dialog');
  await expect(dialog.getByRole('heading')).toHaveText('Demo Class A');
  await expect(dialog).toContainText('Length'); await expect(dialog).toContainText('minutes');
  await page.keyboard.press('Escape'); await expect(dialog).toBeHidden();
  await expect(page.locator('.family-page [role=alert]')).toHaveCount(0);
  await accessible(page);
  await page.goto('/family/anything'); await page.locator('.brand').click(); await expect(page).toHaveURL(/\/family$/);
  expect(errors).toEqual([]);
});

for (const adult of [{ user: 'demo.teacher.a@example.test', base: '/teach' }, { user: 'demo.admin.a@example.test', base: '/admin' }]) {
  test(`${adult.base}: sidebar Student accounts opens the class roster with account controls; logo goes home`, async ({page}) => {
    await signIn(page,adult.user,true);
    await expect(page).toHaveURL(new RegExp(`${adult.base}$`));
    const nav = page.locator('.app-navigation');
    await nav.getByRole('link',{name:'Student accounts'}).click();
    await expect(page).toHaveURL(new RegExp(`${adult.base}/classes#accounts$`));
    const roster = page.locator('#accounts');
    await expect(roster).toBeInViewport();
    // Choose the seeded class with a known roster: the first class in the list can be an empty one (for example a
    // class the Owner created on the spot), which has no per-pupil account controls (GPT 01:44 reproduction).
    if (adult.base === '/admin') {
      await page.getByRole('button',{name:'Back to class list',exact:true}).click();
      await page.locator('.ops-class-browser button[data-class-id="c1000000-0000-4000-8000-000000000001"]').click();
      await nav.getByRole('link',{name:'Student accounts'}).click();
    } else {
      // The teacher's class picker is a button group (the seeded class may already be pressed) or a select; a teacher with
      // one class gets no picker (fix B NB-1, Relief 00:30) and the heading check below still pins the class.
      const classA = page.getByRole('group',{name:'Class',exact:true}).getByRole('button',{name:'Demo Class A',exact:true});
      const picker = page.getByRole('combobox',{name:'Class',exact:true});
      if (await classA.count()) { if (await classA.getAttribute('aria-pressed') !== 'true') await classA.click(); }
      else if (await picker.count()) await picker.selectOption('c1000000-0000-4000-8000-000000000001');
    }
    await expect(page.getByRole('heading',{name:'Demo Class A',exact:true})).toBeVisible();
    await expect(roster.getByRole('button').first()).toBeVisible();
    await expect(nav.getByRole('link',{name:'Student accounts'})).toHaveAttribute('aria-current','page');
    await expect(nav.getByRole('link',{name:'Classes'})).not.toHaveAttribute('aria-current','page');
    // Scroll away, then choose the same menu item again: it must bring the roster back. Since W5 the per-lesson list is
    // collapsed, so open it first: the page is then as long as before and the roster can leave the viewport.
    const individual = page.locator('details:has(.ops-lesson-access)');
    if (await individual.count()) await individual.first().locator('> summary').click();
    await page.evaluate(() => window.scrollTo({ top: document.documentElement.scrollHeight, behavior: 'instant' }));
    await expect(roster).not.toBeInViewport();
    await nav.getByRole('link',{name:'Student accounts'}).click();
    await expect(roster).toBeInViewport();
    await page.locator('.brand').click();
    await expect(page).toHaveURL(new RegExp(`${adult.base}$`));
    await expect(page.getByRole('heading',{level:1})).not.toHaveText('This space is not available');
  });
}

test('login journey: six calm chapters stay navigable and the same native form remains usable', async ({page}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/login'); await page.locator('.language-switch select').selectOption('en');
  const journey = page.locator('.boat-journey');
  for (let index = 1; index < 6; index++) {
    await page.locator('.journey-bottom').getByRole('button', { name: 'Next', exact: true }).click();
    await expect(journey).toHaveAttribute('data-station', String(index));
    await expect(page.locator('.journey-map button').nth(index)).toHaveAttribute('aria-current', 'step');
  }
  await expect(page.locator('.journey-bottom').getByRole('button', { name: 'Next', exact: true })).toBeDisabled();
  await page.locator('[data-journey-sign-in]').click();
  await page.locator('#login-identifier').fill('someone');
  await expect(page.locator('#login-identifier')).toHaveValue('someone');
  await page.keyboard.press('Escape');
  await expect(journey).toHaveAttribute('data-station', '5');
  await page.locator('[data-journey-sign-in]').click();
  await expect(page.locator('#login-identifier')).toHaveValue('someone');
});

test('login journey: Pause offers still chapters without blocking sign-in or clearing entered text', async ({page}) => {
  await page.goto('/login'); await page.locator('.language-switch select').selectOption('en');
  await page.getByRole('button', { name: 'Pause motion', exact: true }).click();
  await expect(page.locator('.boat-journey')).toHaveAttribute('data-calm', 'true');
  await page.locator('.journey-map button').nth(2).click();
  await expect(page.locator('.boat-journey')).toHaveAttribute('data-station', '2');
  await page.getByRole('button', { name: 'Resume motion', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Pause motion', exact: true })).toBeVisible();
  await page.locator('[data-journey-sign-in]').click();
  await page.locator('#login-identifier').fill('someone'); await page.keyboard.press('Escape');
  await page.locator('[data-journey-sign-in]').click();
  await expect(page.locator('#login-identifier')).toHaveValue('someone');
});

test('Me: my explorer comes first, and any theme colour can be chosen and saved', async ({page},info) => {
  const learner = freshLearner(70 + ['desktop','tablet','phone'].indexOf(info.project.name)); removeFixture = learner.remove;
  await signIn(page, learner.username); await expect(page).toHaveURL(/\/learn$/);
  await page.goto('/learn/me');
  const colors = page.getByRole('region', { name: 'Your colors', exact: true });
  // Big explorer on the left (desktop) or on top (phone); explorer choices above the colours.
  const hero = (await page.locator('.onboarding-intro').boundingBox())!; const choices = (await page.locator('.onboarding-choices').boundingBox())!; const theme = (await colors.boundingBox())!;
  expect(choices.y).toBeLessThan(theme.y);
  if (page.viewportSize()!.width < 900) expect(hero.y).toBeLessThan(choices.y); else expect(hero.x + hero.width).toBeLessThanOrEqual(choices.x);
  await page.locator('.theme-custom input[type=color]').fill('#e0524a');
  await expect(page.locator('.theme-custom')).toHaveAttribute('data-active', 'true');
  const previewBg = await page.locator('.theme-preview-button').evaluate(el => getComputedStyle(el).backgroundColor);
  await page.getByRole('button', { name: 'Save colors' }).click();
  // The nested heading-font preferences have their own live status.
  await expect(colors.locator(':scope > form').getByRole('status')).toHaveText('Saved');
  await page.reload();
  await expect(page.locator('.theme-custom')).toHaveAttribute('data-active', 'true');
  // The app now uses the saved colour (adjusted for contrast), the same as the preview showed.
  expect(await page.locator('.theme-preview-button').evaluate(el => getComputedStyle(el).backgroundColor)).toBe(previewBg);
  expect(await page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--color-accent').trim().toLowerCase())).toBe('#e0524a');
  await accessible(page);
});

test('parent cards say "unavailable" when the schedule or notes cannot load', async ({page}) => {
  // Only the parent page's own reads fail; nothing is written.
  await page.route(/\/rest\/v1\/(sessions|teacher_notes)\?/, route => route.fulfill({ status: 500, contentType: 'application/json', body: '{"message":"test failure"}' }));
  await signIn(page,'demo.parent.a@example.test',true);
  await expect(page).toHaveURL(/\/family$/);
  await expect(page.locator('.family-next-class').getByRole('status')).toHaveText('The schedule is unavailable. Try refreshing later.');
  await expect(page.locator('.family-reports').getByRole('status')).toHaveText('Teacher notes are unavailable.');
});

// C4 (K20): the staff password. Needs migration 20260930050000 and the change-own-password function on the local
// stack (W4 or later). Every run uses its own flagged synthetic teacher (card password = the public demo password).
for (const locale of ['en','th'] as const) {
  test(`${locale} staff first sign-in: the card password, then a new one; "Change my password" later`, async ({page},info) => {
    const copy = locale === 'en' ? {
      forced: 'Choose a new password', voluntary: 'Change my password', card: 'Temporary password', current: 'Current password',
      cardEmpty: 'Type the temporary password.', cardWrong: 'This is not the temporary password. Check it and try again.',
      same: 'Choose a password different from the temporary one.', short: 'This password is too short. Use at least 10 characters.',
      saved: 'New password saved. The temporary password no longer works.', changed: /^Password changed\./, cont: 'Continue', back: 'Back', cancel: 'Cancel',
    } : {
      forced: 'ตั้งรหัสผ่านใหม่', voluntary: 'เปลี่ยนรหัสผ่าน', card: 'รหัสผ่านชั่วคราว', current: 'รหัสผ่านปัจจุบัน',
      cardEmpty: 'กรุณาพิมพ์รหัสผ่านชั่วคราว', cardWrong: 'รหัสผ่านนี้ไม่ใช่รหัสผ่านชั่วคราว กรุณาตรวจสอบแล้วลองอีกครั้ง',
      same: 'กรุณาตั้งรหัสผ่านใหม่ที่ไม่ซ้ำกับรหัสผ่านชั่วคราว', short: 'รหัสผ่านนี้ยังสั้นเกินไป ใช้อย่างน้อย 10 ตัวอักษร',
      saved: 'บันทึกรหัสผ่านใหม่แล้ว รหัสผ่านชั่วคราวใช้ไม่ได้อีกต่อไป', changed: /^เปลี่ยนรหัสผ่านแล้ว/, cont: 'ไปต่อ', back: 'กลับ', cancel: 'ยกเลิก',
    };
    const slot = ['desktop','tablet','phone'].indexOf(info.project.name) * 2 + (locale === 'th' ? 1 : 0) + 6 * info.repeatEachIndex;
    const teacher = freshFirstLoginTeacher(slot);
    removeFixture = teacher.remove;
    const chosen = `Teacher-${slot}-river-lamp`; const later = `Teacher-${slot}-cloud-tree`;
    const errors: string[] = []; page.on('pageerror', error => errors.push(error.message));
    const save = () => page.locator('.staff-password-actions .auth-primary').click();
    const fill = async (current: string, next: string, confirm = next) => {
      await page.locator('#current-password').fill(current); await page.locator('#new-password').fill(next); await page.locator('#confirm-password').fill(confirm);
    };

    await signIn(page,teacher.email,true,locale,seedPassword);
    await expect(page).toHaveURL(/\/account\/password$/);
    await expect(page.getByRole('heading',{level:1})).toHaveText(copy.forced);
    await expect(page.getByRole('heading',{level:1})).toBeFocused(); // the page announces itself when it opens
    await expect(page.getByLabel(copy.card, { exact: true })).toBeVisible(); // not the eye button that shows it
    await expect(page.locator('.app-navigation')).toHaveCount(0);
    await expect(page.locator('.account-password')).toHaveCount(0);
    await expect(page.locator('.auth-role-switcher')).toHaveCount(0); // its links would only lead back here
    await expect(page.locator('a.brand')).toHaveAttribute('href','/account/password');
    await expect(page.getByRole('link',{name:copy.cancel})).toHaveCount(0);
    await accessible(page);
    await page.goto('/teach'); await expect(page).toHaveURL(/\/account\/password$/);

    await save();
    await expect(page.getByRole('alert')).toHaveText(copy.cardEmpty); await expect(page.locator('#current-password')).toBeFocused();
    await expect(page.locator('#current-password')).toHaveAttribute('aria-invalid','true');
    await fill(seedPassword,'short-pw9'); await save();
    await expect(page.getByRole('alert')).toHaveText(copy.short); await expect(page.locator('#new-password')).toBeFocused();
    await expect(page.locator('#confirm-password')).toHaveValue('');
    await fill(seedPassword,seedPassword); await save();
    await expect(page.getByRole('alert')).toHaveText(copy.same); await expect(page.locator('#new-password')).toBeFocused();
    // A wrong card password goes to the server (one refusal row), and the message sits under the card box.
    await fill('LocalDemo!2025',chosen); await save();
    await expect(page.getByRole('alert')).toHaveText(copy.cardWrong); await expect(page.locator('#current-password')).toBeFocused();
    expect(readLocalSql(`select must_change_password from public.profiles where id='${teacher.id}'`)).toBe('t');
    // K20: the card typed as the NEW password (the boxes swapped) is a wrong card password, never a change.
    await fill(chosen,seedPassword); await save();
    await expect(page.getByRole('alert')).toHaveText(copy.cardWrong);
    expect(readLocalSql(`select must_change_password from public.profiles where id='${teacher.id}'`)).toBe('t');

    await fill(seedPassword,chosen); await save();
    await expect(page.locator('.staff-password-done[role=status]')).toBeVisible(); // the dev footer has a status too
    await expect(page.getByRole('heading',{level:1})).toHaveText(copy.saved); await expect(page.getByRole('heading',{level:1})).toBeFocused();
    expect(readLocalSql(`select must_change_password from public.profiles where id='${teacher.id}'`)).toBe('f');
    await page.screenshot({path:info.outputPath(`${locale}-staff-first-password-done.png`),fullPage:true,animations:'disabled'});
    await page.getByRole('button',{name:copy.cont}).click();
    await expect(page).toHaveURL(/\/teach$/);
    await expect(page.locator('.app-navigation')).toBeVisible();

    // "Change my password": in the top bar (icon-only on a phone, same name), 44 x 44 or larger; Cancel goes home.
    const link = page.getByRole('link',{name:copy.voluntary});
    await expect(link).toBeVisible();
    const box = await link.boundingBox(); expect(box!.width).toBeGreaterThanOrEqual(44); expect(box!.height).toBeGreaterThanOrEqual(44);
    await link.click(); await expect(page).toHaveURL(/\/account\/password$/);
    await expect(page.getByRole('heading',{level:1})).toHaveText(copy.voluntary);
    await expect(page.getByRole('heading',{level:1})).toBeFocused();
    await expect(page.getByLabel(copy.current, { exact: true })).toBeVisible();
    await accessible(page);
    await page.getByRole('link',{name:copy.cancel}).click(); await expect(page).toHaveURL(/\/teach$/);
    await link.click();
    await fill(chosen,later); await save();
    await expect(page.getByRole('heading',{level:1})).toHaveText(copy.changed);
    await page.screenshot({path:info.outputPath(`${locale}-staff-change-password-done.png`),fullPage:true,animations:'disabled'});
    await page.getByRole('button',{name:copy.back}).click(); await expect(page).toHaveURL(/\/teach$/);

    await page.locator('.account-signout').click(); await expect(page).toHaveURL(/\/login$/);
    await signIn(page,teacher.email,true,locale,seedPassword); await expect(page.getByRole('alert')).toBeVisible();
    await signIn(page,teacher.email,true,locale,chosen); await expect(page.getByRole('alert')).toBeVisible();
    await signIn(page,teacher.email,true,locale,later); await expect(page).toHaveURL(/\/teach$/);
    expect(errors).toEqual([]);
  });
}


// C4, Relief's 08:05 review (P3 #13): a lost reply. The request reaches the server, which makes and records the change,
// but the browser never sees the answer, and the page's sign-in with the new password is lost as well, so the page
// cannot tell: it says "not confirmed". Save again, unchanged, then tests the new password first and finds the change
// done: success, the flag cleared, one change and one start in the audit (nothing sent as a second change).
// Needs the W4 stack (migration 20260930050000 and change-own-password served); not run before it.
test('en staff first sign-in: a lost reply is confirmed by the next Save, with no second change', async ({page},info) => {
  const slot = 30 + ['desktop','tablet','phone'].indexOf(info.project.name) + 3 * info.repeatEachIndex;
  const teacher = freshFirstLoginTeacher(slot);
  removeFixture = teacher.remove;
  const chosen = `Teacher-${slot}-lost-reply`;
  const errors: string[] = []; page.on('pageerror', error => errors.push(error.message));
  const save = () => page.locator('.staff-password-actions .auth-primary').click();
  // The fixture teacher's id is reused across runs and the audit log keeps every run, so count this run's rows only.
  const since = readLocalSql('select clock_timestamp()');
  const audit = (action: string) => readLocalSql(`select count(*) from public.audit_log where action='${action}' and entity_id='${teacher.id}' and created_at >= '${since}'::timestamptz`);

  await signIn(page,teacher.email,true,'en',seedPassword);
  await expect(page).toHaveURL(/\/account\/password$/);
  let lose = true;
  await page.route('**/functions/v1/change-own-password', async route => {
    if (!lose) { await route.continue(); return; }
    await route.fetch(); // the server answers...
    await route.abort(); // ...and the page never sees it
  });
  await page.route(url => url.pathname.endsWith('/auth/v1/token') && url.searchParams.get('grant_type') === 'password',
    async route => { if (lose) await route.abort(); else await route.continue(); });
  await page.locator('#current-password').fill(seedPassword);
  await page.locator('#new-password').fill(chosen); await page.locator('#confirm-password').fill(chosen);
  await save();
  await expect(page.getByRole('alert')).toHaveText('The change could not be confirmed. Check the connection, then press “Save new password” again without changing anything.');
  await expect(page.locator('.staff-password-actions .auth-primary')).toBeFocused();
  expect(readLocalSql(`select must_change_password from public.profiles where id='${teacher.id}'`)).toBe('f'); // the server did it all
  expect(audit('account.password_changed')).toBe('1');

  lose = false;
  await save();
  await expect(page.locator('.staff-password-done[role=status]')).toBeVisible();
  await expect(page.getByRole('heading',{level:1})).toHaveText('New password saved. Please destroy the card now.');
  expect(audit('account.password_change_started')).toBe('1');
  expect(audit('account.password_changed')).toBe('1');
  await page.getByRole('button',{name:'Continue'}).click();
  await expect(page).toHaveURL(/\/teach$/);
  expect(errors).toEqual([]);
});
