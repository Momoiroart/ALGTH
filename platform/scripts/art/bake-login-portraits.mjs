// Reproduce sign-in plates from the actual built journey, with current runtime models.
// Run from platform: node scripts/art/bake-login-portraits.mjs <loopback-url> <output-dir> [wun|tumtum|tao|mok]
import { chromium } from '@playwright/test';
import { mkdirSync, writeFileSync, readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join } from 'node:path';
import assert from 'node:assert/strict';
const base = process.argv[2] || 'http://127.0.0.1:5231';
if (!['127.0.0.1', 'localhost'].includes(new URL(base).hostname)) throw new Error('Local build only');
const out = process.argv[3]; if (!out) throw new Error('Pass output directory');
const only = process.argv[4];
if (only && !['wun', 'tumtum', 'tao', 'mok'].includes(only)) throw new Error('Unknown friend');
mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ channel: 'msedge' });
try {
 const page = await browser.newPage({ viewport: { width: 1800, height: 1676 }, deviceScaleFactor: 1 });
 const errors = [], blocked = [];
 const modelResponses = [], pendingResponses = [];
 const sha = bytes => createHash('sha256').update(bytes).digest('hex');
 page.on('response', response => {
  if (/\.glb(?:\?|$)/.test(response.url()) && response.ok()) pendingResponses.push(response.body().then(bytes => modelResponses.push({ url: response.url(), sha256: sha(bytes) })));
 });
 page.on('pageerror', error => errors.push(String(error)));
 page.on('console', message => { if (message.type() === 'error' && message.text() !== 'Failed to load resource: net::ERR_FAILED') errors.push(message.text()); });
 await page.route('**/*', route => {
  if (/\/(auth|rest|functions|storage)\/v1\//.test(route.request().url())) { blocked.push(route.request().url()); return route.abort(); }
  return route.continue();
 });
 await page.addInitScript(() => localStorage.setItem('algorithmics.language','en'));
 const response = await page.goto(base + '/login');
 const servedIndexSha256 = createHash('sha256').update(await response.body()).digest('hex');
 await page.locator('.language-switch select').selectOption('en');
 await page.locator('.journey-canvas[data-assets="ready"]').waitFor({ timeout: 30000 });
 // Asset decoding completes before the quality probe. Let its real frames finish
 // before pausing, so the art capture cannot skew the application's verdict.
 await page.waitForFunction(() => document.querySelector('.journey-canvas')?.getAttribute('data-probe-frames') === '60', undefined, { timeout: 30000 });
 await page.locator('.journey-board .journey-primary').click();
 await page.getByRole('button', { name: 'Pause motion', exact: true }).click();
 const records = [];
 for (const [i, name] of ['wun', 'tumtum', 'tao', 'mok'].entries()) {
  if (only && only !== name) continue;
  await page.locator('.journey-map button').nth(i + 1).click();
  await page.locator(`.journey-canvas[data-active-stop="${i + 1}"][data-stop-status="ready"]`).waitFor({ timeout: 30000 });
  // Mok's plate is the only picture of Mok in calm and Lite: hold the lantern so the fog clears off the friend.
  // The mist only eases while motion runs, so resume, hold until clear, then pause again before the capture.
  if (name === 'mok') {
   const pause = page.getByRole('button', { name: 'Pause motion', exact: true });
   if (await pause.getAttribute('aria-pressed') === 'true') await pause.click();
   await page.locator('.journey-character').focus(); await page.keyboard.down('Space');
   await page.locator('.journey-caption [data-fog-clear]').waitFor({ timeout: 15000 });
   await page.waitForTimeout(1600);
   await pause.click();
  }
  await page.waitForTimeout(1000);
  await page.addStyleTag({ content: '.journey-top,.journey-world-ui,.journey-sheet {visibility:hidden!important}' });
  try {
   await page.locator('.journey-canvas canvas').screenshot({ path: join(out, name + '.png') });
  } catch (error) {
   await page.screenshot({ path: join(out, name + '-failed.png') });
   writeFileSync(join(out, 'failure.json'), JSON.stringify({ friend: name, errors, blocked, servedIndexSha256, host: await page.locator('.journey-canvas').evaluate(node => ({...node.dataset})), body: await page.locator('body').innerText() }, null, 2));
   throw error;
  }
  const environment = {wun:'island-world-r12/meadow.glb',tumtum:'island-world-r12/garden.glb',tao:'island-world-r12/train.glb',mok:'island-world-r12/fog.glb'}[name];
  await Promise.all(pendingResponses);
  const extras = name === 'wun' ? ['slime-r2/young.glb'] : name === 'tao' ? ['shared/engine.glb', 'shared/cart.glb'] : [];
  const assets = [environment, `characters-r2/${name}${name === 'tumtum' || name === 'mok' ? '-redesign' : ''}.glb`, 'runtime/boat.glb', 'shared/explorer.glb', 'island-world-r12/route.glb', ...extras].map(file => ({file, sha256:sha(readFileSync(file.startsWith('shared/') ? 'packages/lantern-art/assets/models/'+file.slice(7) : 'apps/web/src/features/auth/journey/assets/'+file))}));
  for (const asset of assets) assert(modelResponses.some(row => row.sha256 === asset.sha256), `Built response must equal current source: ${asset.file}`);
  records.push({ friend: name, environment: assets[0], character: assets[1], assets, renderSha256: sha(readFileSync(join(out, name + '.png'))), modelResponses: [...modelResponses], renderer: await page.locator('.journey-canvas canvas').evaluate(c => ({ width: c.width, height: c.height, ...c.dataset })) });
  await page.addStyleTag({ content: '.journey-top,.journey-world-ui,.journey-sheet {visibility:visible!important}' });
 }
 writeFileSync(join(out, 'bake.json'), JSON.stringify({ base, servedIndexSha256, records, errors, blocked, scope: 'Guest-only local art bake; account APIs blocked, no authentication acceptance.' }, null, 2));
} finally { await browser.close(); }
