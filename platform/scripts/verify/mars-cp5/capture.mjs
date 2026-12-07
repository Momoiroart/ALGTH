// Mars CP5 capture (heavy-slot step 2). Walks M1L1-M1L4 on the built harness and writes the evidence images plus a
// JSONL log; exits 1 on any failed check. It launches Chromium, so run it ONLY inside a granted Heavy Slot:
//   node platform/scripts/verify/mars-cp5/capture.mjs --plan     (prints the plan, launches nothing)
//   node platform/scripts/verify/mars-cp5/capture.mjs            (full capture)
// Env: MARS_CP5_OUT=<evidence dir> (default <worktree>/evidence/cp5), MARS_CP5_SHA=<sha8> (default git short sha).
import fs from 'node:fs';
import path from 'node:path';
import { execSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const platform = path.resolve(here, '../../..');
const repo = path.resolve(platform, '..');
const out = path.resolve(process.env.MARS_CP5_OUT ?? path.join(repo, 'evidence/cp5'));
const sha = (process.env.MARS_CP5_SHA ?? execSync('git rev-parse --short=8 HEAD', { cwd: repo }).toString()).trim();
const dist = path.join(out, 'harness-dist');

const lessons = ['mars-m1l1', 'mars-m1l2', 'mars-m1l3', 'mars-m1l4'];
const viewports = [{ name: 'desktop', width: 1440, height: 900 }, { name: 'mobile', width: 390, height: 844 }];
const locales = ['en', 'th'];
/** Primary (Full) pass: idle, celebrate (after a passing answer) and reset, every lesson, both viewports and locales.
 * The calm pass captures the 2D board; state 'board' names it. */
const plan = [
  ...viewports.flatMap(viewport => locales.map(locale => ({ motion: 'full', viewport, locale }))),
  ...viewports.flatMap(viewport => locales.map(locale => ({ motion: 'calm', viewport, locale }))),
];
const name = (capture, lesson, state) => `cp5-${sha}-${capture.viewport.name}-${capture.locale}-${capture.motion}-${lesson}-${state}.png`;
const query = (capture, lesson, extra) => `?lesson=${lesson}&lang=${capture.locale}&motion=${capture.motion}&${extra}`;
const checklist = [
  'M1L1: Rover start->dock, tiles lit, Dock v1 celebrates, reset restores materials (start tile relit)',
  'M1L2: repeat folds moves, lap badge shows lap k of n during the run and clears on reset',
  'M1L3: plan card shows tiles/turns, ghost rings in 3D and dots on the 2D board',
  'M1L4: touch event fires, event missions grade with events>=1, signal click-target pulses beacons',
  'No page errors, no console errors, mobile 390 HUD does not overlap the stage',
];

if (process.argv.includes('--plan')) {
  console.log(`Mars CP5 capture plan (sha ${sha}) -> ${out}`);
  for (const capture of plan) for (const lesson of lessons) {
    for (const state of ['idle', 'celebrate', 'reset']) console.log(`  ${name(capture, lesson, state)}`);
    if (capture.motion === 'calm' && (lesson === 'mars-m1l3' || lesson === 'mars-m1l4')) console.log(`  ${name(capture, lesson, 'board')}`);
    if (lesson === 'mars-m1l4') console.log(`  ${name(capture, lesson, 'signal')}`);
  }
  console.log('checklist:'); for (const line of checklist) console.log(`  - ${line}`);
  process.exit(0);
}

const mime = { '.js': 'text/javascript', '.html': 'text/html', '.css': 'text/css', '.glb': 'model/gltf-binary', '.gltf': 'model/gltf+json', '.webp': 'image/webp', '.woff2': 'font/woff2', '.svg': 'image/svg+xml' };
if (!fs.existsSync(path.join(dist, 'index.html'))) { console.error(`missing harness dist: ${dist} (run build-harness.mjs first)`); process.exit(1); }
fs.mkdirSync(out, { recursive: true });
const logPath = path.join(out, `verify-${sha}.log`);
fs.writeFileSync(logPath, '');
const record = row => fs.appendFileSync(logPath, JSON.stringify(row) + '\n');

const { chromium } = await import(new URL('file:///' + path.join(platform, 'node_modules/@playwright/test/index.mjs').replaceAll('\\', '/')).href);
const failures = [];
const check = (ok, where, why) => { if (!ok) { failures.push(`${where}: ${why}`); record({ kind: 'fail', where, why }); } };
const ready = async page => {
  await page.waitForFunction(() => !!(/** @type {any} */ (window)).marsHarness?.mission, null, { timeout: 20000 }).catch(() => {});
};
const settle = page => page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
/** The 3D scene can fall back to the 2D board if a WebGL context is refused (busy GPU): retry once, then report it. */
const ensure3d = async page => {
  const present = () => page.locator('.mars-3d').waitFor({ timeout: 12000 }).then(() => true).catch(() => false);
  if (await present()) return '3d';
  await page.reload();
  await page.locator('.mars-run').waitFor({ timeout: 20000 }).catch(() => {});
  await ready(page);
  return await present() ? '3d' : (await page.locator('.mars-board').count() ? '2d' : 'missing');
};

const browser = await chromium.launch({ channel: 'msedge', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
try {
  for (const capture of plan) {
    const tag = `${capture.viewport.name}-${capture.locale}-${capture.motion}`;
    for (const lesson of lessons) {
      const page = await browser.newPage({ viewport: { width: capture.viewport.width, height: capture.viewport.height }, deviceScaleFactor: capture.viewport.name === 'mobile' ? 2 : 1, isMobile: capture.viewport.name === 'mobile', hasTouch: capture.viewport.name === 'mobile' });
      const errors = [];
      page.on('pageerror', error => errors.push(`pageerror: ${error.message}`));
      page.on('console', message => { if (message.type() === 'error') errors.push(`console: ${message.text()}`); });
      await page.route('http://mars.test/**', route => {
        const url = new URL(route.request().url());
        const file = path.resolve(dist, '.' + (url.pathname === '/' ? '/index.html' : url.pathname));
        if (!file.startsWith(dist + path.sep) || !fs.existsSync(file)) return route.fulfill({ status: 404, body: '' });
        return route.fulfill({ body: fs.readFileSync(file), contentType: mime[path.extname(file)] ?? 'application/octet-stream' });
      });
      const shoot = async state => { await settle(page); await page.screenshot({ path: path.join(out, name(capture, lesson, state)), fullPage: true, timeout: 20000 }); };
      try {
        // Idle: the mission opens with its starter (plan missions show the plan card, event missions the signal target).
        await page.goto('http://mars.test/' + query(capture, lesson, 'mission=0&program=none'));
        await page.locator('.mars-run').waitFor({ timeout: 20000 });
        await ready(page);
        if (capture.motion === 'calm') {
          await page.locator('.mars-board').waitFor({ timeout: 15000 });
          check(await page.locator('.mars-3d').count() === 0, `${tag}/${lesson}/idle`, 'calm mode should render the 2D board');
        } else {
          const stage = await ensure3d(page);
          check(stage === '3d', `${tag}/${lesson}/idle`, `full mode fell back to ${stage}`);
          if (stage === '3d') await page.waitForFunction(() => { const tag = document.querySelector('.mars-tag[data-kind=rover]'); return !!tag && !!tag.style.transform; }, null, { timeout: 20000 }).catch(() => {});
        }
        check((await page.locator('.mars-mission h2').innerText()).length > 3, `${tag}/${lesson}/idle`, 'mission title is missing');
        if (lesson === 'mars-m1l3') check(await page.locator('.mars-plan').count() === 1, `${tag}/${lesson}/idle`, 'plan card missing');
        if (lesson === 'mars-m1l4') check(await page.locator('.mars-signal').count() === 1, `${tag}/${lesson}/idle`, 'beacon click-target missing');
        if (capture.motion === 'calm' && lesson === 'mars-m1l3') check(await page.locator('.mars-plan-dot').count() > 0, `${tag}/${lesson}/board`, 'plan dots missing on the board');
        if (capture.motion === 'calm' && lesson === 'mars-m1l4') check(await page.locator('.mars-beacon').count() > 0, `${tag}/${lesson}/board`, 'beacon dots missing on the board');
        await shoot('idle');
        if (capture.motion === 'calm' && (lesson === 'mars-m1l3' || lesson === 'mars-m1l4')) await shoot('board');

        // A passing answer: celebrate, then reset.
        await page.goto('http://mars.test/' + query(capture, lesson, 'mission=0&program=answer'));
        await page.locator('.mars-run').waitFor({ timeout: 20000 });
        await ready(page);
        const stage = capture.motion === 'calm' ? '2d' : await ensure3d(page);
        check(capture.motion === 'calm' || stage === '3d', `${tag}/${lesson}/run`, `full mode run fell back to ${stage}`);
        await page.locator('.mars-run').click();
        await page.locator('.mars-line[data-mood="right"]').waitFor({ timeout: 25000 });
        if (lesson === 'mars-m1l2' && stage === '3d') {
          const badge = await page.locator('.mars-lap').textContent().catch(() => '');
          check(/lap \d+ of \d+/.test(badge ?? '') || /รอบ \d+\/\d+/.test(badge ?? ''), `${tag}/${lesson}/celebrate`, `lap badge text was "${badge}"`);
        }
        if (lesson === 'mars-m1l4' && await page.locator('.mars-signal').count()) {
          await page.locator('.mars-signal').scrollIntoViewIfNeeded();
          await page.locator('.mars-signal').click({ timeout: 15000 });
          check(await page.locator('.mars-signal[data-sent]').count() === 1, `${tag}/${lesson}/celebrate`, 'signal click did not mark the target');
          await shoot('signal');
        }
        await shoot('celebrate');
        await page.locator('.mars-btn.ghost').first().click();
        await page.locator('.mars-line[data-mood="coach"]').waitFor({ timeout: 15000 });
        await shoot('reset');
        check(errors.length === 0, `${tag}/${lesson}`, errors.join(' | ') || 'ok');
        record({ kind: 'ok', where: `${tag}/${lesson}`, stage, errors });
      } catch (error) {
        check(false, `${tag}/${lesson}`, error instanceof Error ? error.message.split('\n')[0] : String(error));
      } finally {
        await page.close();
      }
    }
  }
} finally {
  await browser.close();
}
if (failures.length) { console.error(`${failures.length} failures`); for (const line of failures) console.error(' - ' + line); process.exit(1); }
console.log(`CP5 capture passed: ${plan.length * lessons.length} lesson runs, images in ${out}, log ${logPath}`);
