import {openLesson,closePanels,showCode,openPanel} from './workbench-helpers.js';
import { test, expect } from '@playwright/test';
import { readFileSync } from 'node:fs';
import AxeBuilder from '@axe-core/playwright';
const lessons = JSON.parse(readFileSync(new URL('../src/data/lessons.json', import.meta.url), 'utf8').replace(/^\uFEFF/, ''));

test('all twelve lessons have complete guided learning content', () => {
  expect(lessons).toHaveLength(12);
  expect(new Set(lessons.map(l => l.id)).size).toBe(12);
  for (const lesson of lessons) {
    expect(lesson.source.document).toBeTruthy();
    expect(lesson.source.pages).toBeTruthy();
    expect(lesson.quiz.answer).toBeGreaterThanOrEqual(0);
    expect(lesson.quiz.answer).toBeLessThan(lesson.quiz.options.length);
    expect(lesson.quiz.hint.length).toBeGreaterThan(10);
    for (const key of ['did', 'bigIdea', 'tryNext']) expect(lesson.recap[key].length).toBeGreaterThan(10);
    for (const step of lesson.steps) {
      if (step.activity) { expect(['predict', 'try', 'reflect']).toContain(step.activity.type); expect(step.activity.prompt.length).toBeGreaterThan(10); }
      expect(step.hint.length).toBeGreaterThan(10);
    }
  }
});

test('activity responses persist; hints and comparison do not award completion', async ({ page }) => {
  await page.goto('/lesson?id=hello-robot');await openLesson(page);
  const response = page.locator('#activity-response');
  await response.fill('The sensor notices a wall before the robot moves.');
  const before = await page.evaluate(() => localStorage.getItem('momoiro.progress.v1'));
  await page.getByText('Need a hint?', { exact: true }).click();
  await expect(page.locator('.lesson-hint')).toHaveAttribute('open', '');
  await page.getByText('Compare your thinking', { exact: true }).click();
  await expect(page.locator('.activity-answer')).toHaveAttribute('open', '');
  expect(await page.evaluate(() => localStorage.getItem('momoiro.progress.v1'))).toBe(before);
  await page.reload();await openLesson(page);
  await expect(response).toHaveValue('The sensor notices a wall before the robot moves.');
  await expect(page.locator('.activity-answer')).not.toHaveAttribute('open', '');
  for (let i = 0; i < 3; i++) await page.getByRole('button', { name: 'Got it. Next step' }).click();
  await page.getByRole('button', { name: 'Take the knowledge check' }).click();
  await expect(page.getByRole('heading', { name: 'Look what you discovered!' })).toHaveCount(0);
  await page.getByText('Need a hint?', { exact: true }).click();
  await expect(page.getByRole('button', { name: 'Check answer' })).toBeDisabled();
  await page.getByRole('radio', { name: 'It waits until the sound finishes' }).check();
  await page.getByRole('button', { name: 'Check answer' }).click();
  await expect(page.getByRole('heading', { name: 'Look what you discovered!' })).toBeVisible();
  await page.getByText('Try a little remix', { exact: true }).click();
  await expect(page.locator('.lesson-recap details')).toHaveAttribute('open', '');
  await page.reload();await openLesson(page);
  await expect(page.getByRole('heading', { name: 'Look what you discovered!' })).toBeVisible();
});

test('teacher activity preview cannot change learner responses or notes', async ({ page }) => {
  await page.goto('/lesson?id=hello-robot');await openLesson(page);
  await page.locator('#activity-response').fill('My learner response');
  await page.getByLabel('A thought worth keeping?').fill('My learner note');
  const before = await page.evaluate(() => ({ responses: localStorage.getItem('momoiro.responses.v2'), notes: localStorage.getItem('momoiro.notes.v1') }));
  await page.goto('/lesson?id=hello-robot&preview=1');await openLesson(page);
  await page.locator('#activity-response').fill('Teacher experiment');
  await expect(page.getByLabel('A thought worth keeping?')).toBeDisabled();
  const after = await page.evaluate(() => ({ responses: localStorage.getItem('momoiro.responses.v2'), notes: localStorage.getItem('momoiro.notes.v1') }));
  expect(after).toEqual(before);
  await page.goto('/lesson?id=hello-robot');await openLesson(page);
  await expect(page.locator('#activity-response')).toHaveValue('My learner response');
});

for (const lesson of lessons) {
  test(`${lesson.id}: every mobile lesson step and quiz renders without errors`, async ({ page }) => {
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto(`/lesson?id=${lesson.id}&preview=1`);await openLesson(page);
    for (let index = 0; index < lesson.steps.length; index++) {
      const step = lesson.steps[index];
      await page.locator('.step-sidebar button').nth(index).click();
      await expect(page.locator('.reading-panel h2')).toHaveText(step.title);
      if (step.activity) await expect(page.locator('#activity-response')).toBeVisible();
      if (step.walkthrough) await expect(page.locator('.trace-code code')).toHaveText(step.walkthrough.lines.map(line => line.code));
      else if (step.code) await expect(page.locator('pre code')).toHaveText(step.code);
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
    }
    await page.locator('.step-sidebar button').last().click();
    await page.getByRole('radio').nth(lesson.quiz.answer).check();
    await page.getByRole('button', { name: 'Check answer' }).click();
    await expect(page.getByRole('heading', { name: 'Look what you discovered!' })).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
    expect(errors).toEqual([]);
  });
}

test('expanded lesson activities and completed recap pass accessibility', async ({ page }) => {
  await page.goto('/lesson?id=hello-robot&preview=1');await openLesson(page);
  await page.getByText('Need a hint?', { exact: true }).click();
  await page.getByText('Compare your thinking', { exact: true }).click();
  expect((await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze()).violations).toEqual([]);
  await page.locator('.step-sidebar button').last().click();
  await page.getByRole('radio', { name: 'It waits until the sound finishes' }).check();
  await page.getByRole('button', { name: 'Check answer' }).click();
  await page.getByText('Try a little remix', { exact: true }).click();
  expect((await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze()).violations).toEqual([]);
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.screenshot({ path: 'test-results/lesson-recap.png', fullPage: true, animations: 'disabled' });
});


test('capture guided lesson layout on desktop and mobile with a code example', async ({ page }) => {
  await page.goto('/lesson?id=hello-robot');await openLesson(page);
  await page.screenshot({ path: 'test-results/lesson-activity-desktop.png', fullPage: true, animations: 'disabled' });
  await page.setViewportSize({ width: 375, height: 812 });
  await page.screenshot({ path: 'test-results/lesson-activity-mobile.png', fullPage: true, animations: 'disabled' });
  const reading = await page.locator('.reading-panel').boundingBox();
  const sidebar = await page.locator('.step-sidebar').boundingBox();
  expect(sidebar.y).toBeLessThan(reading.y);
  await expect(page.getByRole('button', { name: 'Lesson', exact: true })).toHaveAttribute('aria-expanded', 'true');
  await page.goto('/lesson?id=hello-robot&preview=1');await openLesson(page);
  await page.locator('.step-sidebar button').nth(1).click();
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.screenshot({ path: 'test-results/lesson-code-mobile.png', fullPage: true, animations: 'disabled' });
  expect((await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze()).violations).toEqual([]);
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.screenshot({ path: 'test-results/lesson-code-desktop.png', fullPage: true, animations: 'disabled' });
});
