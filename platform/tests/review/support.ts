import { appendFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import type { Page, TestInfo } from '@playwright/test';

// Owner review packs: screenshots of what changed, with what to look for, in one folder
// (C:/prototype1/review/<pack>/). playwright.review.config.ts sets REVIEW_DIR for the run.
export type Shot = {
  /** Sort key and file name, e.g. "04-dashboard". */
  id: string;
  /** Short heading shown above the pictures. */
  title: string;
  /** Where to look and what it should look like. */
  check: string;
  /** Capture the whole page (default true); false = just what is on screen. */
  fullPage?: boolean;
};

const maxPhoneScreens = 4;

export async function capture(page: Page, info: TestInfo, shot: Shot) {
  const dir = process.env.REVIEW_DIR;
  if (!dir) throw new Error('Run review packs with: pnpm review');
  const project = info.project.name;
  mkdirSync(join(dir, project), { recursive: true });
  const record = (file: string) => appendFileSync(join(dir, 'manifest.jsonl'), `${JSON.stringify({ ...shot, project, file })}\n`);
  const fullPage = shot.fullPage ?? true;
  if (project !== 'phone' || !fullPage) {
    const file = `${project}/${shot.id}.png`;
    await page.screenshot({ path: join(dir, file), fullPage, animations: 'disabled' });
    record(file);
    return;
  }
  // Phones: a stitched full-page image draws the fixed bottom menu part-way down. Capture real
  // phone screens instead, scrolling one screen at a time, exactly as a child would see them.
  const { height, total } = await page.evaluate(() => ({ height: innerHeight, total: document.documentElement.scrollHeight }));
  const screens = Math.min(maxPhoneScreens, Math.max(1, Math.ceil(total / height)));
  for (let screen = 0; screen < screens; screen++) {
    await page.evaluate(top => window.scrollTo({ top, behavior: 'instant' }), screen * height);
    await page.waitForTimeout(150);
    const file = `${project}/${shot.id}${screens > 1 ? `-${screen + 1}` : ''}.png`;
    await page.screenshot({ path: join(dir, file), animations: 'disabled' });
    record(file);
  }
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
}
