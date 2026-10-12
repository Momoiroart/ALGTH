// Reproduce sign-in plates from the actual built journey, with current runtime models.
// Run from platform: node scripts/art/bake-login-portraits.mjs <loopback-url> <output-dir> [wun|tumtum|tao|mok]
import { chromium } from '@playwright/test';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
const base = process.argv[2] || 'http://127.0.0.1:5231';
if (!['127.0.0.1', 'localhost'].includes(new URL(base).hostname)) throw new Error('Local build only');
const out = process.argv[3]; if (!out) throw new Error('Pass output directory');
const only = process.argv[4];
if (only && !['wun', 'tumtum', 'tao', 'mok'].includes(only)) throw new Error('Unknown friend');
mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ channel: 'msedge' });
try {
 const page = await browser.newPage({ viewport: { width: 1800, height: 1676 }, deviceScaleFactor: 1 });
 await page.route('**/*', route => /\/(auth|rest|functions|storage)\/v1\//.test(route.request().url()) ? route.abort() : route.continue());
 await page.goto(base + '/login');
 await page.locator('.language-switch select').selectOption('en');
 await page.reload();
 await page.locator('.journey-canvas[data-assets="ready"]').waitFor({ timeout: 30000 });
 await page.locator('.journey-board .journey-primary').click();
 await page.getByRole('button', { name: 'Pause motion', exact: true }).click();
 const records = [];
 for (const [i, name] of ['wun', 'tumtum', 'tao', 'mok'].entries()) {
  if (only && only !== name) continue;
  await page.locator('.journey-map button').nth(i + 1).click();
  await page.waitForTimeout(1000);
  await page.addStyleTag({ content: '.journey-top,.journey-world-ui,.journey-sheet {visibility:hidden!important}' });
  await page.locator('.journey-canvas canvas').screenshot({ path: join(out, name + '.png') });
  records.push({ friend: name, renderer: await page.locator('.journey-canvas canvas').evaluate(c => ({ width: c.width, height: c.height, ...c.dataset })) });
  await page.addStyleTag({ content: '.journey-top,.journey-world-ui,.journey-sheet {visibility:visible!important}' });
 }
 writeFileSync(join(out, 'bake.json'), JSON.stringify({ base, records }, null, 2));
} finally { await browser.close(); }
