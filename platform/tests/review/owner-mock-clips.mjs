// Owner deck motion clips of a mock page (Relief, 30 Oct): records each URL until the page sets body[data-ready="1"].
// Run from platform/: node tests/review/owner-mock-clips.mjs <outDir> <name>=<url> [<name>=<url> ...]
// Add &w=390&h=844 to a URL for a phone-size clip (default 1280x720).
import { chromium } from '@playwright/test';
import { mkdirSync, renameSync } from 'node:fs';
import { join } from 'node:path';

const [out = 'owner-clips', ...jobs] = process.argv.slice(2);
mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
for (const job of jobs) {
  const at = job.indexOf('='), name = job.slice(0, at), url = job.slice(at + 1);
  const q = new URL(url).searchParams;
  const viewport = { width: +(q.get('w') || 1280), height: +(q.get('h') || 720) };
  const ctx = await browser.newContext({ viewport, recordVideo: { dir: out, size: viewport } });
  const page = await ctx.newPage();
  page.on('pageerror', e => console.error(name, 'page error', e.message));
  await page.goto(url);
  await page.locator('body[data-ready="1"]').waitFor({ timeout: 60_000 });
  await page.screenshot({ path: join(out, `${name}-end.png`) });
  const video = page.video();
  await ctx.close();
  renameSync(await video.path(), join(out, `${name}.webm`));
  console.log(name, 'ok');
}
await browser.close();
