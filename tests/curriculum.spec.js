import {openLesson,closePanels,showCode,openPanel} from './workbench-helpers.js';
import { test, expect } from '@playwright/test';
import { readFileSync } from 'node:fs';
import AxeBuilder from '@axe-core/playwright';
const lessons = JSON.parse(readFileSync(new URL('../src/data/lessons.json', import.meta.url), 'utf8').replace(/^\uFEFF/, ''));
const storage = page => page.evaluate(() => JSON.parse(localStorage.getItem('momoiro.practice.v1') || '{}'));
async function openPractice(page, lesson, preview = false) {
  await page.goto(`/lesson?id=${lesson.id}${preview ? '&preview=1' : ''}`);await openLesson(page);
  if (preview) await page.locator('.step-sidebar button').nth(2).click();
  else { await page.getByRole('button', { name: 'Got it. Next step' }).click(); await page.getByRole('button', { name: 'Got it. Next step' }).click(); }
  return page.getByRole('region', { name: 'Guided practice', exact: true });
}
async function addBlocks(region, ids) {
  for (const id of ids) await region.locator(`button[data-block-id="${id}"]`).click();
}

test('all lessons supply mission, worked trace, practice and challenge', () => {
  for (const lesson of lessons) {
    for (const key of ['story','goal','connection']) expect(lesson.mission[key].length).toBeGreaterThan(5);
    const walkthrough = lesson.steps[1].walkthrough;
    expect(walkthrough.lines.length).toBeGreaterThan(0);
    for (const line of walkthrough.lines) for (const key of ['code','explanation','result']) expect(line[key]).toBeTruthy();
    const practice = lesson.steps[2].practice;
    expect(practice.hints).toHaveLength(3);
    expect(new Set(practice.blocks.map(b => b.id)).size).toBe(practice.blocks.length);
    for (const id of practice.solution) expect(practice.blocks.map(b => b.id)).toContain(id);
    expect(lesson.steps[3].challenge.criteria).toHaveLength(3);
  }
});

for (const lesson of lessons) {
  test(`${lesson.id} practice retries then matches its solution without awarding completion`, async ({ page }) => {
    const region = await openPractice(page, lesson, true);
    const practice = lesson.steps[2].practice;
    await expect(region.getByRole('button', { name: 'Check my reasoning' })).toBeDisabled();
    await addBlocks(region, [practice.solution[0]]);
    await region.getByRole('button', { name: 'Check my reasoning' }).click();
    await expect(region.getByRole('status')).toContainText('Keep experimenting');
    await region.getByRole('button', { name: 'Start over' }).click();
    await addBlocks(region, practice.solution);
    await region.getByRole('button', { name: 'Check my reasoning' }).click();
    await expect(region.getByRole('status')).toContainText('Sequence matched');
    expect(await page.evaluate(() => JSON.parse(localStorage.getItem('momoiro.progress.v1')))).toEqual({});
    expect(await storage(page)).toEqual({});
  });
}

test('practice keeps attempts and help through reload and reset; edits invalidate success', async ({ page }) => {
  const lesson = lessons[0];
  const region = await openPractice(page, lesson);
  const practice = lesson.steps[2].practice;
  await addBlocks(region, practice.solution);
  await region.getByRole('button', { name: 'Check my reasoning' }).click();
  await expect(region.getByRole('status')).toContainText('Sequence matched');
  const before = (await storage(page))[lesson.id]['2'];
  expect(before.checked).toBe(true);
  await region.getByRole('button', { name: 'Move block 1 down', exact: true }).click();
  expect((await storage(page))[lesson.id]['2'].checked).toBe(false);
  await region.getByRole('button', { name: 'Check my reasoning' }).click();
  await expect(region.getByRole('status')).toContainText('Keep experimenting');
  for (let i=0; i<3; i++) await region.getByRole('button', { name: /^Show a hint/ }).click();
  await expect(region.getByRole('button', { name: /^Show a hint/ })).toBeDisabled();
  await region.getByRole('button', { name: 'Show worked solution', exact: true }).click();
  let saved = (await storage(page))[lesson.id]['2'];
  expect(saved.revealed).toBe(true); expect(saved.checked).toBe(false); expect(saved.hintCount).toBe(3);
  await region.getByRole('button', { name: 'Check my reasoning' }).click();
  await expect(region).toContainText('Matched with the worked solution');
  saved = (await storage(page))[lesson.id]['2'];
  await page.reload();await openLesson(page);
  expect((await storage(page))[lesson.id]['2']).toEqual(saved);
  await expect(region).toContainText('Matched with the worked solution');
  await region.getByRole('button', { name: 'Start over' }).click();
  const reset = (await storage(page))[lesson.id]['2'];
  expect(reset.selected).toEqual([]); expect(reset.checked).toBe(false);
  expect(reset.revealed).toBe(true); expect(reset.hintCount).toBe(3); expect(reset.attempts).toBe(saved.attempts);
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('momoiro.progress.v1'))['hello-robot'].completed)).not.toBe(true);
});

test('preview practice is isolated from saved learner work and malformed block IDs are ignored', async ({ page }) => {
  const lesson = lessons[0];
  let region = await openPractice(page, lesson);
  await addBlocks(region, [lesson.steps[2].practice.solution[0]]);
  const before = await storage(page);
  region = await openPractice(page, lesson, true);
  await region.getByRole('button', { name: 'Show worked solution', exact: true }).click();
  await region.getByRole('button', { name: 'Check my reasoning' }).click();
  expect(await storage(page)).toEqual(before);
  await page.evaluate(id => {
    const state = JSON.parse(localStorage.getItem('momoiro.practice.v1'));
    state[id]['2'].selected = ['missing-id', null, state[id]['2'].selected[0]];
    state[id]['2'].checked = true; state[id]['2'].definitionKey = 'stale';
    localStorage.setItem('momoiro.practice.v1', JSON.stringify(state));
  }, lesson.id);await openLesson(page);
  await page.goto(`/lesson?id=${lesson.id}`);await openLesson(page);
  const program = page.getByRole('region', { name: 'Guided practice' }).locator('ol li');
  await expect(program).toHaveCount(1);
  expect((await storage(page))[lesson.id]['2'].checked).toBe(false);
});

for (const name of ['Space','Ocean','Sunshine','Berry']) {
  test(`${name} expanded practice is accessible and fits mobile`, async ({ page }) => {
    await page.goto('/courses');
    await page.getByRole('button', { name: 'Choose your theme' }).click();
    await page.getByRole('dialog', { name: 'Make it your space' }).getByRole('button', { name, exact: true }).click();
    await page.keyboard.press('Escape');
    const region = await openPractice(page, lessons[0], true);
    await region.getByRole('button', { name: /^Show a hint/ }).click();
    await region.getByRole('button', { name: 'Show worked solution', exact: true }).click();
    await region.getByRole('button', { name: 'Check my reasoning' }).click();
    await page.setViewportSize({ width: 375, height: 812 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
    expect((await new AxeBuilder({ page }).withTags(['wcag2a','wcag2aa','wcag21aa']).analyze()).violations).toEqual([]);
    await page.evaluate(() => window.scrollTo(0,0));
    await page.screenshot({ path:`test-results/practice-${name.toLowerCase()}-mobile.png`, fullPage:true, animations:'disabled' });
    await page.setViewportSize({ width:1440,height:1000 });
    await page.evaluate(() => window.scrollTo(0,0));
    await page.screenshot({ path:`test-results/practice-${name.toLowerCase()}-desktop.png`, fullPage:true, animations:'disabled' });
  });
}

test('worked example explains each line and practice can be reordered with keyboard controls', async ({ page }) => {
  await page.goto(`/lesson?id=${lessons[0].id}&preview=1`);await openLesson(page);
  await page.locator('.step-sidebar button').nth(1).click();
  const worked = page.getByRole('region', { name: 'Worked example', exact:true });
  await expect(worked.getByRole('button', { name:'Previous line',exact:true })).toBeDisabled();
  await worked.getByRole('button', { name:'Next line',exact:true }).click();
  await expect(worked.getByRole('status')).toContainText(lessons[0].steps[1].walkthrough.lines[1].result);
  await worked.getByRole('button', { name:'Previous line',exact:true }).click();
  await expect(worked.getByRole('status')).toContainText(lessons[0].steps[1].walkthrough.lines[0].result);
  await page.locator('.step-sidebar button').nth(2).click();
  const region = page.getByRole('region', { name:'Guided practice',exact:true });
  await addBlocks(region, lessons[0].steps[2].practice.solution.slice(0,2));
  const down = region.getByRole('button', { name:'Move block 1 down',exact:true });
  await down.focus(); await page.keyboard.press('Enter');
  await expect(region.locator('ol li').first()).toHaveAttribute('data-block-id',lessons[0].steps[2].practice.solution[1]);
  await region.getByRole('button', { name:'Remove block 1',exact:true }).focus(); await page.keyboard.press('Enter');
  await expect(region.locator('ol li')).toHaveCount(1);
});

test('same-lesson SPA history mode switch does not copy preview work into learner storage', async ({ page }) => {
  const lesson = lessons[0];
  let region = await openPractice(page, lesson);
  await addBlocks(region, [lesson.steps[2].practice.solution[0]]);
  const before = await storage(page);
  await page.evaluate(id => { history.pushState({}, '', `/lesson?id=${id}&preview=1`); dispatchEvent(new PopStateEvent('popstate')); }, lesson.id);await openLesson(page);
  region = page.getByRole('region', { name:'Guided practice',exact:true });
  await page.locator('.step-sidebar button').nth(2).click();
  await region.getByRole('button', { name:'Show worked solution',exact:true }).click();
  await page.evaluate(id => { history.pushState({}, '', `/lesson?id=${id}`); dispatchEvent(new PopStateEvent('popstate')); }, lesson.id);await openLesson(page);
  await expect(region.locator('ol li')).toHaveCount(1);
  expect(await storage(page)).toEqual(before);
});

test('legacy responses stay archived while revised activities save separately', async ({ page }) => {
  const legacy = { 'hello-robot': { 0:'My original response to the old prompt' } };
  await page.goto('/courses');
  await page.evaluate(value => localStorage.setItem('momoiro.responses.v1', JSON.stringify(value)), legacy);
  await page.goto('/lesson?id=hello-robot');await openLesson(page);
  await expect(page.locator('#activity-response')).toHaveValue('');
  await page.getByText('Earlier saved response', {exact:true}).click();
  await expect(page.getByText(legacy['hello-robot'][0], {exact:true})).toBeVisible();
  await page.locator('#activity-response').fill('My reasoning about the revised mission');
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('momoiro.responses.v1')))).toEqual(legacy);
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('momoiro.responses.v2'))['hello-robot']['0'])).toBe('My reasoning about the revised mission');
  await page.goto('/lesson?id=hello-robot&preview=1');await openLesson(page);
  await expect(page.getByText('Earlier saved response', {exact:true})).toHaveCount(0);
  await expect(page.locator('#activity-response')).toHaveValue('');
  await page.locator('#activity-response').fill('Preview only');
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('momoiro.responses.v1')))).toEqual(legacy);
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('momoiro.responses.v2'))['hello-robot']['0'])).toBe('My reasoning about the revised mission');
});
