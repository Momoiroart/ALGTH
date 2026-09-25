import {openLesson,closePanels,showCode,openPanel} from './workbench-helpers.js';
import { test, expect } from '@playwright/test';

test('fresh classroom and path begin with code before connection setup', async ({ page }) => {
  await page.goto('/courses');
  await expect(page.locator('.lesson-card').first()).toContainText('Say hello, robot');
  await page.getByRole('button', { name: 'Start your first lesson' }).click();
  await expect(page).toHaveURL(/id=hello-robot/);await openLesson(page);
  await expect(page.locator('pre code')).toContainText('display("heart")');
  await expect(page.locator('.lesson-prose')).toContainText(/Try the code in this lesson with a simulated Buggy Ultra/);
  await expect(page.locator('#activity-response')).toBeVisible();
  await page.goto('/path');
  const first = page.locator('.path-row').first();
  await expect(first).toContainText('Say hello, robot');
  await first.click();await openLesson(page);
  await expect(page.locator('pre code')).toContainText('display("heart")');
  await page.goto('/lesson?id=light-up-your-code');await openLesson(page);
  await expect(page.getByRole('heading', { name: 'This lesson comes next.' })).toBeVisible();
  await page.goto('/lesson?id=ready-to-code');await openLesson(page);
  await expect(page.getByRole('heading', { name: 'This lesson comes next.' })).toBeVisible();
});

test('reordered curriculum preserves legacy completed and started lessons without completing new ones', async ({ page }) => {
  const progress = {
    'meet-your-buggy': { completed: true, completedSteps: 5, step: 4, score: 100 },
    'ready-to-code': { started: true, completedSteps: 1, step: 1 },
  };
  const notes = { 'meet-your-buggy': 'My original robot notes', 'ready-to-code': 'My connection notes' };
  const responses = { 'meet-your-buggy': { 0: 'My earlier prediction' } };
  await page.goto('/courses');
  await page.evaluate(({ progress, notes, responses }) => {
    localStorage.setItem('momoiro.progress.v1', JSON.stringify(progress));
    localStorage.setItem('momoiro.notes.v1', JSON.stringify(notes));
    localStorage.setItem('momoiro.responses.v1', JSON.stringify(responses));
  }, { progress, notes, responses });
  await page.reload();await openLesson(page);
  await expect(page.getByRole('button', { name: 'Start your first lesson' })).toBeVisible();
  await page.goto('/lesson?id=meet-your-buggy');await openLesson(page);
  await expect(page.getByRole('heading', { name: 'Meet your Buggy', exact: true })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Look what you discovered!' })).toBeVisible();
  await expect(page.getByLabel('A thought worth keeping?')).toHaveValue(notes['meet-your-buggy']);
  await page.goto('/lesson?id=ready-to-code');await openLesson(page);
  await expect(page.locator('.reading-panel h2')).toHaveText('Trace a worked example');
  await expect(page.getByLabel('A thought worth keeping?')).toHaveValue(notes['ready-to-code']);
  await page.goto('/lesson?id=light-up-your-code');await openLesson(page);
  await expect(page.getByRole('heading', { name: 'This lesson comes next.' })).toBeVisible();
  const stored = await page.evaluate(() => ({
    progress: JSON.parse(localStorage.getItem('momoiro.progress.v1')),
    notes: JSON.parse(localStorage.getItem('momoiro.notes.v1')),
    responses: JSON.parse(localStorage.getItem('momoiro.responses.v1')),
  }));
  expect(stored).toEqual({ progress, notes, responses });
});
