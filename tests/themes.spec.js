import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

const themes = ['Space', 'Ocean', 'Sunshine', 'Berry'];
const audit = async page => expect((await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze()).violations).toEqual([]);

for (const name of themes) {
  test(`${name} theme persists and classroom, lesson, and preferences are accessible`, async ({ page }) => {
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    await page.goto('/courses');
    await page.getByRole('button', { name: 'Choose your theme', exact: true }).click();
    const dialog = page.getByRole('dialog', { name: 'Make it your space', exact: true });
    await expect(dialog).toBeVisible();
    await dialog.getByRole('button', { name, exact: true }).click();
    await expect(dialog.getByRole('button', { name, exact: true })).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('html')).toHaveAttribute('data-palette', name.toLowerCase());
    await audit(page);
    await page.keyboard.press('Escape');
    await expect(dialog).not.toBeVisible();
    await audit(page);
    await page.reload();
    await expect(page.locator('html')).toHaveAttribute('data-palette', name.toLowerCase());
    await page.goto('/lesson?id=hello-robot');
    await page.getByText('Need a hint?', { exact: true }).click();
    await page.getByText('Compare your thinking', { exact: true }).click();
    await audit(page);
    await page.screenshot({ path: `test-results/activity-${name.toLowerCase()}-desktop.png`, fullPage: true, animations: 'disabled' });
    await page.setViewportSize({ width: 375, height: 812 });
    for (const route of ['/courses', '/lesson?id=hello-robot']) {
      await page.goto(route);
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), route).toBe(true);
    }
    await page.goto('/courses');
    await page.screenshot({ path: `test-results/theme-${name.toLowerCase()}-mobile.png`, fullPage: true, animations: 'disabled' });
    await page.setViewportSize({ width: 1440, height: 1000 });
    await page.screenshot({ path: `test-results/theme-${name.toLowerCase()}-desktop.png`, fullPage: true, animations: 'disabled' });
    expect(errors).toEqual([]);
  });
}

test('changing themes retains learner progress and notes', async ({ page }) => {
  await page.goto('/courses');
  await page.getByRole('button', { name: 'Start your first lesson' }).click();
  await page.getByLabel('A thought worth keeping?').fill('My robot can sense obstacles.');
  await page.getByRole('button', { name: 'Got it. Next step' }).click();
  const before = await page.evaluate(() => ({ progress: localStorage.getItem('momoiro.progress.v1'), notes: localStorage.getItem('momoiro.notes.v1') }));
  await page.getByRole('button', { name: 'Choose your theme', exact: true }).click();
  const dialog = page.getByRole('dialog', { name: 'Make it your space', exact: true });
  for (const name of themes) await dialog.getByRole('button', { name, exact: true }).click();
  await page.keyboard.press('Escape');
  await page.reload();
  const after = await page.evaluate(() => ({ progress: localStorage.getItem('momoiro.progress.v1'), notes: localStorage.getItem('momoiro.notes.v1') }));
  expect(after).toEqual(before);
  await expect(page.getByLabel('A thought worth keeping?')).toHaveValue('My robot can sense obstacles.');
  await expect(page.getByRole('heading', { name: 'Make your message visible', exact: true })).toBeVisible();
});

test('theme preferences trap keyboard focus and return it when dismissed', async ({ page }) => {
  await page.goto('/courses');
  const trigger = page.getByRole('button', { name: 'Choose your theme', exact: true });
  await trigger.click();
  const dialog = page.getByRole('dialog', { name: 'Make it your space', exact: true });
  for (let i = 0; i < 12; i++) {
    await page.keyboard.press('Tab');
    expect(await dialog.evaluate(el => el.contains(document.activeElement) || document.activeElement === document.body)).toBe(true);
  }
  await page.keyboard.press('Escape');
  await expect(trigger).toBeFocused();
});
