/** Original course preview: the actual Luau lesson renderer, synthetic browser-only data.
 * Run with node --experimental-strip-types scripts/art/course-previews-r11.ts.
 * No backend requests pass the fail-closed mock. PNG is the lossless source for WebP.
 */
import { chromium } from '@playwright/test';
import { mkdirSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { mockIslandWorld, reads } from '../../tests/review/island-world-r7-mocks.ts';
const base = process.env.GATE_URL || 'http://127.0.0.1:5231';
if (!['localhost','127.0.0.1'].includes(new URL(base).hostname)) throw new Error('Loopback only');
const out = 'apps/web/src/features/student/chart/assets';
const raw = 'D:/prototype1/review/2026-10-12_course-art-r11';
mkdirSync(out, { recursive: true });
mkdirSync(raw, { recursive: true });
const browser = await chromium.launch({ headless: true });
try {
  const context = await browser.newContext({ viewport: { width: 1800, height: 1100 }, deviceScaleFactor: 2, serviceWorkers: 'block' });
  const mock = await mockIslandWorld(context, 'en');
  const page = await context.newPage();
  await page.goto(`${base}/login`);
  if (!await page.locator('#login-identifier').isVisible()) await page.locator('[data-journey-sign-in]').click();
  await page.locator('#login-identifier').fill('demo.student.ready');
  await page.locator('#login-password').fill('LocalDemo!2026');
  await page.locator('form .auth-primary').click();
  await page.waitForURL('**/learn');
  const lesson = reads.get_my_course_map.find(row => row.slug === 'build-the-route')!;
  await page.goto(`${base}/learn/lesson/${lesson.id}`);
  await page.locator('.world-canvas canvas').waitFor();
  await page.keyboard.press('Escape');
  await page.addStyleTag({ content: '.world-canvas{position:fixed!important;inset:0!important;width:1600px!important;height:920px!important;z-index:99999!important}.world-canvas canvas{width:1600px!important;height:920px!important}' });
  await page.waitForTimeout(2000);
  await page.locator('.world-canvas canvas').screenshot({ path: `${raw}/luau-bridge.png` });
  execFileSync('python', ['-c', 'from PIL import Image; import sys; Image.open(sys.argv[1]).resize((1600,920)).save(sys.argv[2],quality=92,method=6)', `${raw}/luau-bridge.png`, `${out}/luau-bridge.webp`]);
  if (mock.unexpected.length) throw new Error(mock.unexpected.join('\n'));
  writeFileSync(`${out}/provenance.json`, JSON.stringify({ title:'Luau Lab bridge course illustration', source:'courses/luau/src/components/World.tsx', lesson:lesson.slug, method:'Actual runtime canvas, browser-only synthetic mocks, 1600×920 CSS pixels at 2× DPR. Not a learner result or gameplay screenshot claim.', generatedAt:new Date().toISOString() }, null, 2));
} finally { await browser.close(); }
