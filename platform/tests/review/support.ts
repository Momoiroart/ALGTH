import { appendFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import type { Page, TestInfo } from '@playwright/test';

// Owner review packs: screenshots of what changed, with what to look for, in one folder
// (D:/prototype1/review/<pack>/). playwright.review.config.ts sets REVIEW_DIR for the run.
export type Shot = {
  /** Sort key and file name, e.g. "04-dashboard". */
  id: string;
  /** Short heading shown above the pictures. */
  title: string;
  /** Where to look and what it should look like. */
  check: string;
  /** Scroll the whole page into the picture (default true). */
  fullPage?: boolean;
};

export async function capture(page: Page, info: TestInfo, shot: Shot) {
  const dir = process.env.REVIEW_DIR;
  if (!dir) throw new Error('Run review packs with: pnpm review');
  const project = info.project.name;
  mkdirSync(join(dir, project), { recursive: true });
  const file = `${project}/${shot.id}.png`;
  await page.screenshot({ path: join(dir, file), fullPage: shot.fullPage ?? true, animations: 'disabled' });
  appendFileSync(join(dir, 'manifest.jsonl'), `${JSON.stringify({ ...shot, project, file })}\n`);
}
