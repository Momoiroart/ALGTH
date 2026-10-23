import { expect, type Page } from '@playwright/test';

/**
 * The first-visit page tour (apps/web PageTour) opens on a lesson the learner has not touched for 200 ms, takes focus and,
 * on a phone, covers the tabs a tap needs. Specs that are not about the tour start with every tour already seen (its
 * memory keys: algth.tour.v1:<learner>:<module>).
 */
export const skipPageTour = (page: Page) => page.addInitScript(() => {
  const get = Storage.prototype.getItem;
  Storage.prototype.getItem = function (key: string) { return key.startsWith('algth.tour.v1:') ? '1' : get.call(this, key); };
});

/**
 * Types code into the lesson editor and runs it once the page has really taken the new code.
 * A code change cancels a run in progress, so pressing Run before the page registers the edit
 * (common under load) silently discards the run. The page only sends save_lesson_draft with the
 * new code after it has taken the edit, so that request is the reliable signal.
 */
export async function typeAndRun(page: Page, code: string) {
  const lastLine = code.trim().split('\n').pop()!.trim();
  const marker = JSON.stringify(lastLine).slice(1, -1);
  const taken = page.waitForResponse(response => response.url().includes('/rpc/save_lesson_draft') && (response.request().postData() ?? '').includes(marker), { timeout: 30_000 });
  await page.locator('.cm-content').click();
  await page.keyboard.press('ControlOrMeta+A');
  await page.keyboard.insertText(code);
  expect((await taken).ok()).toBe(true);
  await page.locator('.luau-editor-actions > button:first-child, .luau-mobile-run').filter({ visible: true }).first().click();
}
