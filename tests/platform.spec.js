import {openLesson,closePanels,showCode,openPanel} from './workbench-helpers.js';
import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

const routes = ['/courses', '/notebook', '/resources', '/admin/school', '/admin/school/class', '/admin/school/homework', '/admin/school/course', '/admin/school/student', '/admin/school/account'];
for (const route of routes) {
  test(`${route} loads without runtime errors and passes accessibility audit`, async ({ page }) => {
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.goto(route);
    await expect(page.locator('main')).toBeVisible();
    await expect(page.locator('h1')).toBeVisible();
    const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze();
    expect(results.violations).toEqual([]);
    expect(errors).toEqual([]);
  });
}
for (const width of [375, 768, 1440]) {
  test(`learner and teacher pages fit ${width}px viewport`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    for (const route of ['/courses', '/notebook', '/admin/school', '/admin/school/class']) {
      await page.goto(route);
      await expect(page.locator('main')).toBeVisible();
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), route).toBe(true);
    }
  });
}

test('teacher creates a class, searches it, and retains it after reload', async ({ page }) => {
  await page.goto('/admin/school/class');
  await page.getByRole('button', { name: 'Create new class' }).click();
  const form = page.getByRole('region', { name: 'Create a class' });
  await form.getByLabel('Class name', { exact: true }).fill('QA robotics');
  await form.getByLabel('Teacher', { exact: true }).fill('QA teacher');
  await form.getByRole('button', { name: 'Save class' }).click();
  await expect(page.getByRole('status').filter({ hasText: 'created' })).toContainText('created');
  await page.reload();
  await page.getByLabel('Class or teacher', { exact: true }).fill('QA robotics');
  await page.getByRole('button', { name: 'Search', exact: true }).click();
  await expect(page.getByRole('cell', { name: 'QA robotics', exact: true })).toBeVisible();
  await expect(page.getByRole('cell', { name: 'Workshop starters', exact: true })).toHaveCount(0);
});

test('teacher prevents duplicate class names and can cancel', async ({ page }) => {
  await page.goto('/admin/school/class');
  await page.getByRole('button', { name: 'Create new class' }).click();
  const form = page.getByRole('region', { name: 'Create a class' });
  await form.getByLabel('Class name', { exact: true }).fill('Workshop starters');
  await form.getByLabel('Teacher', { exact: true }).fill('Another teacher');
  await form.getByRole('button', { name: 'Save class' }).click();
  await expect(form.getByRole('alert')).toContainText('already exists');
  await form.getByRole('button', { name: 'Cancel' }).click();
  await expect(form).toHaveCount(0);
});

test('teacher batch account changes persist', async ({ page }) => {
  await page.goto('/admin/school/student');
  await page.getByRole('checkbox', { name: 'Select Mika (demo)', exact: true }).check();
  await page.getByRole('button', { name: 'Batch Close' }).click();
  await page.reload();
  await expect(page.getByRole('row').filter({ hasText: 'Mika (demo)' })).toContainText('Frozen');
});

test('learner completes sequential lesson, retries a quiz, unlocks next lesson and persists notes', async ({ page }) => {
  await page.goto('/courses');
  await page.getByRole('button', { name: 'Start your first lesson' }).click();await openLesson(page);
  await expect(page.getByRole('heading', { name: 'Say hello, robot', exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: '5 Knowledge check' })).toBeDisabled();
  await page.getByLabel('A thought worth keeping?').fill('Sensors give the robot information.');
  for (let i = 0; i < 3; i++) await page.getByRole('button', { name: 'Got it. Next step' }).click();
  await page.getByRole('button', { name: 'Take the knowledge check' }).click();
  await expect(page.getByRole('button', { name: 'Check answer' })).toBeDisabled();
  await page.getByRole('radio', { name: 'It is deleted from the program' }).check();
  await page.getByRole('button', { name: 'Check answer' }).click();
  await expect(page.getByText('Not quite. Give it another go.')).toBeVisible();
  await page.getByRole('radio', { name: 'It waits until the sound finishes' }).check();
  await page.getByRole('button', { name: 'Check answer' }).click();
  await page.getByRole('button', { name: 'Next lesson' }).click();
  await expect(page.getByRole('heading', { name: 'Light up your code', exact: true })).toBeVisible();
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Light up your code', exact: true })).toBeVisible();
  await closePanels(page);
  if(!(await page.getByRole('link', { name: 'My notebook', exact: true }).isVisible()))await page.getByRole('button',{name:'Open navigation',exact:true}).click();
  await page.getByRole('link', { name: 'My notebook', exact: true }).click();
  await expect(page.getByRole('textbox', { name: 'Your notes' })).toHaveValue('Sensors give the robot information.');
  await page.getByRole('link', { name: 'My classroom', exact: true }).click();
  await page.getByRole('button', { name: 'Completed', exact: true }).click();
  await expect(page.locator('.lesson-card')).toHaveCount(1);
  await expect(page.locator('.lesson-card')).toContainText('Say hello, robot');
});

test('unit filter persists in URL and locked deep links cannot bypass progression', async ({ page }) => {
  await page.goto('/courses');
  await page.getByLabel('CURRENT UNIT').selectOption('2');
  await expect(page).toHaveURL(/unit=2/);
  await page.reload();
  await expect(page.getByLabel('CURRENT UNIT')).toHaveValue('2');
  await expect(page.locator('.lesson-card')).not.toContainText(['Say hello, robot']);
  await page.goto('/lesson?id=ready-to-code');await openLesson(page);
  await expect(page.getByRole('heading', { name: 'This lesson comes next.' })).toBeVisible();
});

test('source resources resolve to real PDFs', async ({ page, request }) => {
  await page.goto('/resources');
  const links = page.getByRole('link', { name: 'Open reference' });
  await expect(links).toHaveCount(2);
  for (const link of await links.all()) {
    const response = await request.get(await link.getAttribute('href'));
    expect(response.ok()).toBe(true);
    expect((await response.body()).subarray(0, 5).toString()).toBe('%PDF-');
  }
});

test('keyboard skip link and help dialog support focus and escape', async ({ page }) => {
  await page.goto('/courses');
  await page.keyboard.press('Tab');
  await expect(page.getByRole('link', { name: 'Skip to content' })).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.locator('main')).toBeFocused();
  const trigger = page.getByRole('button', { name: 'Classroom help' });
  await trigger.click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).not.toBeVisible();
  await expect(trigger).toBeFocused();
});

test('lesson and help pass accessibility; capture desktop and mobile', async ({ page }) => {
  await page.goto('/lesson?id=hello-robot');await openLesson(page);
  expect((await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze()).violations).toEqual([]);
  await page.goto('/courses');
  await page.screenshot({ path: 'test-results/classroom-desktop.png', fullPage: true, animations: 'disabled' });
  await page.getByRole('button', { name: 'Classroom help' }).click();
  expect((await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze()).violations).toEqual([]);
  await page.keyboard.press('Escape');
  await page.setViewportSize({ width: 375, height: 812 });
  await page.screenshot({ path: 'test-results/classroom-mobile.png', fullPage: true, animations: 'disabled' });
  await page.getByRole('button', { name: 'Open navigation' }).click();
  await page.getByRole('link', { name: 'Resources', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Good things to keep handy.' })).toBeVisible();
});


test('teacher preview does not alter learner progress and can continue preview', async ({ page }) => {
  await page.goto('/admin/school/course');
  await page.getByRole('button', { name: 'Preview lesson', exact: true }).first().click();
  await expect(page).toHaveURL(/preview=1/);await openLesson(page);
  await page.getByRole('button', { name: '5 Knowledge check' }).click();
  await page.getByRole('radio', { name: 'It waits until the sound finishes' }).check();
  await page.getByRole('button', { name: 'Check answer' }).click();
  await page.getByRole('button', { name: 'Continue preview' }).click();
  await expect(page.getByRole('heading', { name: 'Light up your code', exact: true })).toBeVisible();
  await expect(page).toHaveURL(/preview=1/);await openLesson(page);
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('momoiro.progress.v1')))).toEqual({});
});

test('class course scope selects and restricts its curriculum unit', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('momoiro.classes.v1', JSON.stringify([{ id: 'unit-two', name: 'Sensor workshop', course: 'Unit 2', grade: 'Beginner', teacher: 'Teacher', type: 'Workshop' }])));
  await page.goto('/courses');
  await page.getByRole('combobox', { name: 'YOUR CLASS' }).selectOption('unit-two');
  await expect(page.getByRole('combobox', { name: 'CURRENT UNIT' })).toHaveValue('2');
  await expect(page.locator('#unit-select option')).toHaveCount(1);
  await expect(page.locator('.lesson-card').first()).toContainText('Your first moves');
});

test('closed mobile navigation does not receive hidden keyboard focus', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto('/courses');
  await page.keyboard.press('Tab');
  await expect(page.getByRole('link', { name: 'Skip to content' })).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(page.getByRole('button', { name: 'Open navigation' })).toBeFocused();
});


test('invalid unit URL and malformed stored lesson state recover without crashing', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('momoiro.progress.v1', JSON.stringify({ 'hello-robot': { step: -5, completedSteps: -1 } })));
  await page.goto('/courses?unit=999');
  await expect(page.locator('.lesson-card')).toHaveCount(4);
  await page.goto('/lesson?id=hello-robot');await openLesson(page);
  await expect(page.getByRole('heading', { name: 'Your mission: Create an ordered welcome' })).toBeVisible();
});
