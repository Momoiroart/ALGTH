// Mars CP5 capture (heavy-slot step 2). Walks M1L1-M1L4 on the built harness and writes the evidence images plus a
// JSONL log; exits 1 on any failed check. It launches Chromium, so run it ONLY inside a granted Heavy Slot:
//   node platform/scripts/verify/mars-cp5/capture.mjs --plan     (prints the plan, launches nothing)
//   node platform/scripts/verify/mars-cp5/capture.mjs            (full capture)
// Env: MARS_CP5_OUT=<evidence dir> (default <worktree>/evidence/cp5), MARS_CP5_SHA=<sha8> (default git short sha).
import assert from 'node:assert/strict';
import { inspectStage, measurePlan, requireStage, waitStage } from './stage.mjs';
import { dragForward } from './touch.mjs';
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
 * The lite pass captures the 2D board; state 'board' names it. */
const plan = [
  ...viewports.flatMap(viewport => locales.map(locale => ({ motion: 'full', viewport, locale }))),
  ...viewports.flatMap(viewport => locales.map(locale => ({ motion: 'lite', viewport, locale }))),
];
const name = (capture, lesson, state) => `cp5-${sha}-${capture.viewport.name}-${capture.locale}-${capture.motion}-${lesson}-${state}.png`;
const query = (capture, lesson, extra) => `?lesson=${lesson}&lang=${capture.locale}&motion=${capture.motion}&${extra}`;
const drag = (c, lesson) => c.viewport.name === 'mobile' && lesson === 'mars-m1l1';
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
    for (const state of ['idle', 'wrong', 'celebrate', 'reset', 'complete', 'reload',
      ...(drag(capture, lesson) ? ['tutorial', 'drawer', 'touch-drop'] : [])]) console.log(`  ${name(capture, lesson, state)}`);
    if (capture.motion === 'lite' && (lesson === 'mars-m1l3' || lesson === 'mars-m1l4')) console.log(`  ${name(capture, lesson, 'board')}`);
    if (lesson === 'mars-m1l4') console.log(`  ${name(capture, lesson, 'signal')}`);
  }
  console.log('  Touch on L1 mobile, starter miss, known programs through all 5 missions, reset, reload, replay, one completion callback.');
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
  await page.waitForFunction(() => !!(/** @type {any} */ (window)).marsHarness?.mission, null, { timeout: 20000 });
};
const settle = page => page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
// Let Edge select the GPU. Forcing SwiftShader put every Full frame on the CPU.
// Keep the device probe and circuit breaker intact. A fallback is a failed Full test.
const browser = await chromium.launch({ channel: 'msedge', args: ['--enable-gpu'] });
try {
  for (const capture of plan) {
    const tag = `${capture.viewport.name}-${capture.locale}-${capture.motion}`;
    for (const lesson of lessons) {
      const page = await browser.newPage({ viewport: { width: capture.viewport.width, height: capture.viewport.height }, deviceScaleFactor: capture.viewport.name === 'mobile' ? 2 : 1, isMobile: capture.viewport.name === 'mobile', hasTouch: capture.viewport.name === 'mobile' });
      const errors = [];
      const where = tag + '/' + lesson;
      const stage = capture.motion === 'lite' ? '2d' : '3d';
      const desktopLitePlan = lesson === 'mars-m1l3' && capture.viewport.name === 'desktop' && capture.motion === 'lite';
      const inspectPlan = async (mission = 1, phase = 'entry') => {
        await page.evaluate(() => document.fonts.ready.then(() => true));
        await settle(page);
        const result = await page.evaluate(measurePlan);
        record({ kind: 'plan', where, mission, phase, ...result });
        check(result.fits && result.gap >= 0 && result.contrast >= 4.5, where, 'plan ' + JSON.stringify(result));
        if (desktopLitePlan) {
          check(result.desktopFit && (phase !== 'before-next' || result.next !== null), where,
            'desktop Lite plan or controls outside viewport: mission ' + mission + ' ' + phase);
        }
      };
      const readyStage = async phase => {
        const info = await waitStage(page, capture.motion, phase);
        record({ kind: 'stage', where, phase, ...info });
      };
      const prior = failures.length;
      page.setDefaultTimeout(12000);
      page.on('pageerror', error => errors.push(`pageerror: ${error.message}`));
      page.on('console', message => { if (message.type() === 'error') errors.push(`console: ${message.text()}`); });
      await page.route('**/*', route => {
        if (new URL(route.request().url()).origin !== 'http://127.0.0.1') return route.abort();
        const url = new URL(route.request().url());
        const file = path.resolve(dist, '.' + (url.pathname === '/' ? '/index.html' : url.pathname));
        if (!file.startsWith(dist + path.sep) || !fs.existsSync(file)) return route.fulfill({ status: 404, body: '' });
        return route.fulfill({ body: fs.readFileSync(file), contentType: mime[path.extname(file)] ?? 'application/octet-stream' });
      });
      const shoot = async state => { await page.evaluate(() => document.fonts.ready.then(() => true)); await settle(page); await page.screenshot({ path: path.join(out, name(capture, lesson, state)), fullPage: true, timeout: 20000 }); };
      try {
        // Idle: the mission opens with its starter (plan missions show the plan card, event missions the signal target).
        await page.goto('http://127.0.0.1/' + query(capture, lesson, 'mission=0&program=none' + (drag(capture, lesson) ? '&intro=drag' : '')));
        await page.locator('.mars-run').waitFor({ timeout: 20000 });
        await ready(page);
        await readyStage('idle');
        if (capture.motion === 'lite') {
          assert(await page.evaluate(() => document.documentElement.hasAttribute('data-lite')), 'missing Lite mode');
        }
        if (lesson === 'mars-m1l3') {
          // The open finale has no prescribed route. Measure the first mission at both widths.
          await inspectPlan();
          if (capture.viewport.name === 'mobile') {
            await page.setViewportSize({ width: 320, height: 640 });
            await inspectPlan();
            await page.setViewportSize({ width: capture.viewport.width, height: capture.viewport.height });
            await settle(page);
          }
        }
        check((await page.locator('.mars-mission h2').innerText()).length > 3, `${tag}/${lesson}/idle`, 'mission title is missing');
        if (lesson === 'mars-m1l3') check(await page.locator('.mars-plan').count() === 1, `${tag}/${lesson}/idle`, 'plan card missing');
        if (lesson === 'mars-m1l4') check(await page.locator('.mars-signal').count() === 1, `${tag}/${lesson}/idle`, 'beacon click-target missing');
        if (capture.motion === 'lite' && lesson === 'mars-m1l3') check(await page.locator('.mars-plan-dot').count() > 0, `${tag}/${lesson}/board`, 'plan dots missing on the board');
        if (capture.motion === 'lite' && lesson === 'mars-m1l4') check(await page.locator('.mars-beacon').count() > 0, `${tag}/${lesson}/board`, 'beacon dots missing on the board');
        if (drag(capture, lesson)) await dragForward(page, capture.locale, shoot, capture.motion);
        else await shoot('idle');
        if (capture.motion === 'lite' && (lesson === 'mars-m1l3' || lesson === 'mars-m1l4')) await shoot('board');

        const run = async mood => {
          await page.locator('.mars-run').click();
          await page.locator('.mars-line[data-mood="' + mood + '"]').waitFor({ timeout: 25000 });
        };
        requireStage(await page.evaluate(inspectStage), capture.motion, 'before starter');
        await run('look');
        await shoot('wrong');
        const snapshot = () => page.evaluate(() => {
          const { state, log, resumed } = window.marsHarness;
          return { done: document.querySelectorAll('.mars-steps li[data-state=done]').length,
            attempts: state.attempts, passed: JSON.parse(state.code).passed, completes: state.completes, resumed,
            calls: log.filter(([type]) => type === 'complete').length, runs: log.filter(([type]) => type === 'run').length };
        });
        const miss = await snapshot();
        assert(miss.attempts === 1 && !miss.done && !miss.completes && !miss.passed.length, 'starter credited');
        // Load fixture programs without seeding any passes. Each mission must be run and unlocked.

        await page.goto('http://127.0.0.1/' + query(capture, lesson, 'mission=0&program=all'));
        await page.locator('.mars-run').waitFor({ timeout: 20000 });
        await ready(page);
        await readyStage('fix');
        const fixed = await snapshot();
        assert(fixed.attempts === 1 && !fixed.done && !fixed.completes && !fixed.passed.length);
        await run('right');
        if (lesson === 'mars-m1l2' && stage === '3d') {
          const badge = await page.locator('.mars-lap').textContent().catch(() => '');
          check(/lap \d+ of \d+/.test(badge ?? '') || /รอบ \d+\/\d+/.test(badge ?? ''), `${tag}/${lesson}/celebrate`, `lap badge text was "${badge}"`);
        }
        if (lesson === 'mars-m1l4') {
          await page.locator('.mars-signal').scrollIntoViewIfNeeded();
          await page.locator('.mars-signal').click({ timeout: 15000 });
          check(await page.locator('.mars-signal[data-sent]').count() === 1, `${tag}/${lesson}/celebrate`, 'signal click did not mark the target');
          await shoot('signal');
        }
        await shoot('celebrate');
        await page.locator('.mars-btn.ghost').first().click();
        await page.locator('.mars-line[data-mood="coach"]').waitFor({ timeout: 15000 });
        await shoot('reset');
        assert.equal(await page.locator('.mars-lap:visible,.mars-signal[data-sent]').count(), 0, 'reset retained signal or lap');
        for (let i = 1; i < 5; i++) {
          // Catch controls below the fold before Playwright can scroll them into view.
          if (desktopLitePlan) await inspectPlan(i, 'before-next');
          await page.locator('.mars-next').click();
          await page.locator('.mars-steps li:nth-child(' + (i + 1) + ') [aria-current=step]').waitFor();
          await page.locator('.mars-line[data-mood=coach]').waitFor();
          if (lesson === 'mars-m1l3' && i < 4) await inspectPlan(i + 1, 'after-next');
          await run('right');
          assert.equal((await snapshot()).done, i + 1, 'mission ' + (i + 1) + ' progress');
          requireStage(await page.evaluate(inspectStage), capture.motion, 'mission ' + (i + 1));
        }
        await page.locator('.mars-saved').waitFor();
        const win = await snapshot();
        assert(win.completes === 1 && win.calls === 1 && win.runs === 1 && win.attempts === 6 && win.passed.length === 5);
        await readyStage('complete');
        await shoot('complete');
        await page.locator('.mars-btn.ghost').first().click();
        await page.locator('.mars-line[data-mood=coach]').waitFor();
        await page.reload();
        await ready(page);
        await page.locator('.mars-saved').waitFor();
        await readyStage('reload');
        const restored = await snapshot();
        assert(restored.resumed && restored.done === 5 && restored.completes === 1 && !restored.calls);
        assert.deepEqual(restored.passed, win.passed);
        await shoot('reload');
        await run('right');
        requireStage(await page.evaluate(inspectStage), capture.motion, 'replay');
        const replay = await snapshot();
        assert(replay.attempts === 7 && replay.completes === 1 && !replay.calls && !replay.runs);
        record({ kind: 'callback-proof', where: tag + '/' + lesson, miss, win, restored, replay });
        check(errors.length === 0, `${tag}/${lesson}`, errors.join(' | ') || 'ok');
        if (failures.length === prior) record({ kind: 'ok', where: `${tag}/${lesson}`, stage, errors });
      } catch (error) {
        const info = await page.evaluate(inspectStage).catch(() => null);
        record({ kind: 'diagnostic', where, info, errors, stack: String(error?.stack ?? error).slice(0, 2400),
          actual: error?.actual, expected: error?.expected });
        await shoot('failure').catch(() => {});
        check(false, `${tag}/${lesson}`, error instanceof Error ? error.message.slice(0, 600) : String(error));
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
