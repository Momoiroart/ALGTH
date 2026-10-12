import { test, expect, type Page, type TestInfo } from '@playwright/test';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { revealSignIn } from '../support/sign-in';
import { capture } from './support';
import { MEADOW, MODULE5, TRAIN, SCOPE, mockIslandWorld } from './island-world-r7-mocks';

// REVIEW_TOPIC=island-world-r7 GATE_URL=http://127.0.0.1:5231 GATE_HEAD=<built SHA> pnpm review island-world-r7.review.ts
// No local-db helper, service key, APIRequestContext, fixture writes or genuine authentication are used by this pack.
const BASE = process.env.GATE_URL || 'http://127.0.0.1:5231';
if (!['127.0.0.1', 'localhost', '[::1]'].includes(new URL(BASE).hostname)) throw new Error('Island r7 review is restricted to a loopback preview.');
test.use({ serviceWorkers: 'block' });
const MAIN = '.trace-game:not([aria-labelledby*="-pin-"])';
const PASSWORD = 'LocalDemo!2026';
const LUAU_COURSE = 'd1000000-0000-4000-8000-000000000001';
const PACK_TITLE = process.env.REVIEW_TOPIC === 'course-first-wun-r9' ? 'Course first and Wun correction R9' : 'Learner islands';
const POSN_COURSE = 'd1000000-0000-4000-8000-000000000003';
const hash = (bytes: Buffer | string) => createHash('sha256').update(bytes).digest('hex');

async function shot(page: Page, info: TestInfo, locale: string, id: string, title: string, check: string) {
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), `${id}: no page overflow`).toBe(true);
  await capture(page, info, { id: `${id}-${locale}`, title: `${title} · ${locale}`, check: `${check} Evidence: ${SCOPE}`, fullPage: false });
}
async function lesson(page: Page, id: string) {
  await page.goto(`${BASE}/learn/lesson/${id}`);
  await expect(page.locator('.trace-player')).toBeVisible({ timeout: 30000 });
  await page.keyboard.press('Escape');
  await page.locator(MAIN).scrollIntoViewIfNeeded();
}
function accounts(dir: string) {
  writeFileSync(join(dir, 'accounts.html'), `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${PACK_TITLE} · accounts and limits</title><style>body{font:16px/1.6 system-ui;color:#23352c;background:#f8faf4;margin:0;padding:20px;overflow-wrap:anywhere}main{max-width:800px;margin:auto}article{padding:12px 0;border-bottom:1px solid #bccbb6}h1{font-size:26px}h2{font-size:20px}a{color:#284e88}</style><main><p><a href="index.html">Review pictures</a></p><h1>${PACK_TITLE}</h1><p><a href="${BASE}/login">Live candidate ${BASE}</a>. ${SCOPE} These screenshots require the Playwright mocks. Live login and every role below are <strong>UNVERIFIED</strong>; no account was contacted.</p><p>Only local synthetic identifiers. Password for each role: <strong>${PASSWORD}</strong>.</p>${[
    ['Student → Sign in now', 'demo.student.ready', 'Learner lobby, course-first selection, course-specific atlas, selected Module 5, illustrated lessons, Wun operation and revised Train. Only mocked student UI is exercised.'],
    ['Parent, teacher or admin → Parent', 'demo.parent.a@example.test', 'Family calendar and linked child; unavailable in this mock pack and unverified.'],
    ['Parent, teacher or admin → Teacher', 'demo.teacher.a@example.test', 'Teaching studio/calendar; unavailable in this mock pack and unverified.'],
    ['Parent, teacher or admin → Admin', 'demo.admin.a@example.test', 'Operations/calendar; unavailable in this mock pack and unverified.'],
  ].map(([role, user, inspect]) => `<article><h2>${role}</h2><p>${user}<br>Password: ${PASSWORD}</p><p>${inspect}</p></article>`).join('')}<p>No shared progress is reset or saved. Browser emulation does not verify physical devices or hosted access rules.</p></main></html>`);
}

for (const locale of ['en', 'th'] as const) test(`island world r7 · ${locale} · all backend traffic mocked`, async ({ page, context }, info) => {
  test.skip(!['island-world-r7', 'learner-balance-r8', 'course-first-wun-r9'].includes(process.env.REVIEW_TOPIC || ''));
  test.setTimeout(150000);
  const dir = process.env.REVIEW_DIR!; mkdirSync(dir, { recursive: true }); accounts(dir);
  const mock = await mockIslandWorld(context, locale);
  const errors: string[] = []; page.on('pageerror', error => errors.push(String(error)));
  const loadedAssets: string[] = []; page.on('response', response => { if (/\.(glb|js|css)(?:\?|$)/.test(response.url()) && response.ok()) loadedAssets.push(response.url()); });
  const record: Record<string, unknown> = { base: BASE, head: process.env.GATE_HEAD || 'UNSPECIFIED working tree', locale, project: info.project.name, scope: SCOPE, checks: [], errors, mock, loadedAssets };
  try {
    const entry = await page.goto(`${BASE}/login`);
    record.servedIndexSha256 = entry ? hash(await entry.body()) : null;
    if (process.env.REVIEW_TOPIC === 'course-first-wun-r9') {
      await expect(page.locator('.journey-canvas')).toHaveAttribute('data-assets', 'ready', { timeout: 30000 });
      await page.locator('.journey-board .journey-primary').click();
      await page.locator('.journey-map button').nth(1).click();
      await expect(page.locator('.boat-journey')).toHaveAttribute('data-station', '1');
      await page.waitForTimeout(1800);
      await page.locator('.journey-bottom > button').nth(1).click();
      if (info.project.name === 'phone') {
        for (const width of [360, 390]) {
          await page.setViewportSize({ width, height: 844 });
          const strip = await page.locator('.journey-map').boundingBox();
          const controls = await page.locator('.journey-bottom').boundingBox();
          expect(strip!.y + strip!.height, 'numbered stops stay above paused controls').toBeLessThanOrEqual(controls!.y - 4);
          for (const button of await page.locator('.journey-map button, .journey-bottom button').all()) {
            expect(await button.evaluate(node => {
              const b = node.getBoundingClientRect();
              return node.contains(document.elementFromPoint(b.x + b.width / 2, b.y + b.height / 2));
            }), 'every navigation control owns its centre hit target').toBe(true);
          }
        }
      }
      await shot(page, info, locale, '00-wun-login', 'Wun in the login meadow', 'Location: signed-out journey > Wun. Inspect the lower body beneath the mouth from the actual runtime model. Motion paused for inspection; no backend requests pass through.');
      // Pin only the random friend for a reproducible current-Wun sign-in plate.
      await page.evaluate(() => { Object.defineProperty(Math, '__reviewRandom', { value: Math.random, configurable: true }); Math.random = () => .01; });
    }
    await revealSignIn(page);
    if (process.env.REVIEW_TOPIC === 'course-first-wun-r9') {
      await page.evaluate(() => { Math.random = (Math as Math & { __reviewRandom: typeof Math.random }).__reviewRandom; Reflect.deleteProperty(Math, '__reviewRandom'); });
      const art = page.locator(info.project.name === 'desktop' ? '.journey-backdrop .journey-signin-island' : '.journey-signin-island-compact');
      await expect(art).toHaveAttribute('data-friend', '1');
      await expect(art.locator('img')).toHaveJSProperty('naturalWidth', 1800);
      await shot(page, info, locale, '00b-wun-signin', 'Wun matching sign-in artwork', 'Location: Sign in now, random choice pinned to Wun for this capture. Expected: the sharp static island uses the same corrected character as the live journey.');
    }
    await page.locator('#login-identifier').fill('demo.student.ready');
    await page.locator('#login-password').fill(PASSWORD);
    await page.locator('form .auth-primary').click();
    await expect(page).toHaveURL(/\/learn$/);
    await expect(page.locator('.dock-hero')).toBeVisible();
    await expect(page.locator('.dock-hero')).toHaveAttribute('data-ready', 'true', { timeout: 30000 });
    await page.keyboard.press('Escape');
    const dockBox = await page.locator('.dock-art').boundingBox();
    expect(dockBox!.height, 'scenery supports the compact greeting').toBeLessThanOrEqual(220.1);
    if (info.project.name === 'desktop') expect(dockBox!.width).toBeLessThan(340);
    await shot(page, info, locale, '01-lobby', 'Compact learner lobby', 'Location: synthetic Student → Home. Inspect greeting and learning links first, with smaller island art and the familiar lesson cards below. Expected: island art no taller than 220px (160px on phone), and no invented progress.');

    await page.goto(`${BASE}/learn/courses`);
    const chart = page.locator('.island-chart');
    await expect(page.locator('.course-choices a')).toHaveCount(2);
    await expect(chart).toHaveCount(0);
    await expect(page.locator('.lesson-path')).toHaveCount(0);
    await shot(page, info, locale, '02-course-choice', 'Choose a course first', 'Location: Student > Courses. Inspect the two course choices. Expected: no module map or lesson list appears before a course is selected.');
    await page.locator('.course-choices a[href*="course=' + LUAU_COURSE + '"]').click();
    await expect(chart).toBeVisible();
    await expect(chart.locator('.island-stop')).toHaveCount(5);
    await expect(chart).not.toHaveAttribute('data-focused', 'true');
    await expect(page.locator('.course-map-unit')).toHaveCount(0);
    await expect(page.locator('.lesson-path')).toHaveCount(0);
    await expect(chart.locator('.island-flat-art').first()).toHaveJSProperty('naturalWidth', 768);
    await expect(chart).toHaveAttribute('data-ready', 'true', { timeout: 30000 });
    await chart.locator('.island-atlas').evaluate(node => node.scrollIntoView({ block: 'center', behavior: 'instant' }));
    await shot(page, info, locale, '02-world', 'Modules for the selected course', 'Location: Student > Courses > Luau. Inspect five named island links and the module selector. Expected: only Luau modules appear; POSN modules are not mixed into this map.');
    await chart.locator(`.island-stop[href*="unit=${MODULE5}"]`).click();
    await expect(page).toHaveURL(new RegExp(`unit=${MODULE5}`));
    await expect(chart).toHaveAttribute('data-focused', 'true');
    await expect(chart.locator('.atlas-toolbar select')).toHaveValue(MODULE5);
    await expect(chart.locator('.island-stop[aria-current="page"]')).toHaveAttribute('href', new RegExp(MODULE5));
    await page.waitForTimeout(1000);
    const selectedBox = await chart.locator('.island-stop[aria-current="page"]').boundingBox();
    expect(selectedBox!.y, 'selected island stays visible after the overview contracts').toBeGreaterThanOrEqual(0);
    expect(selectedBox!.y + selectedBox!.height).toBeLessThanOrEqual(info.project.use.viewport!.height - (info.project.name === 'phone' ? 72 : 0));
    const canvas = chart.locator('canvas');
    if (await canvas.count()) {
      await expect(canvas).toHaveAttribute('data-view', 'island');
      await expect(canvas).toHaveAttribute('data-units', new RegExp(MODULE5));
    }
    await shot(page, info, locale, '03-module5', 'Selected Module 5 island', 'Location: Overview → Luau Module 5, the Owner-reported unit URL. Inspect the selected island, toolbar value and camera framing. Expected: Module 5 remains selected in the URL; the scene zooms when 3D is available, with readable flat fallback otherwise.');
    await chart.locator('.atlas-lessons').click();
    const locked = page.locator('.lesson-path .lesson-lock').first();
    await expect(locked).toBeVisible();
    await locked.scrollIntoViewIfNeeded(); await locked.click();
    await expect(page.locator('.lesson-lock-hint[role="status"]')).toBeVisible();
    await expect(locked.locator('.lesson-illustration img:not(.friend-art)')).toHaveJSProperty('naturalWidth', 768);
    await shot(page, info, locale, '04-locked-lessons', 'Illustrated locked lessons', 'Location: Module 5 → Explore this island → first locked lesson. Inspect illustration, lesson name and explanation. Expected: pressing a locked lesson explains its state without navigating or attempting to open it. This is a mocked access state, not an access-control test.');
    await chart.locator('.island-all').click();
    await expect(page).not.toHaveURL(/unit=/);
    await expect(chart).not.toHaveAttribute('data-focused', 'true');
    await expect(page.locator('.lesson-path')).toHaveCount(0);
    await chart.locator('.atlas-toolbar select').selectOption('e1000000-0000-4000-8000-000000000001');
    await chart.locator('.atlas-lessons').click();
    const open = page.locator('.lesson-path a.lesson-tile').first(); await open.scrollIntoViewIfNeeded();
    await expect(open).toHaveAttribute('href', /\/learn\/lesson\//);
    await expect(open.locator('.lesson-illustration img:not(.friend-art)')).toHaveJSProperty('naturalWidth', 768);
    await shot(page, info, locale, '05-open-lessons', 'Illustrated open lesson path', 'Location: World overview → select Module 1 → Explore. Inspect open lesson artwork, title, state and action. Expected: genuine lesson links retain the selected class context; returning to overview clears only the unit selection.');

    await page.locator('.course-map-course select').selectOption(POSN_COURSE);
    await expect(page).not.toHaveURL(/unit=/);
    await expect(chart.locator('.island-stop')).toHaveCount(3);
    await expect(page.locator('.lesson-path')).toHaveCount(0);
    await chart.scrollIntoViewIfNeeded();
    await shot(page, info, locale, '05b-switch-course', 'Switch courses without mixing modules', 'Location: course selector > POSN. Expected: three POSN modules only; the previous Luau lesson selection is cleared.');
    await page.goBack();
    await expect(page.locator('.course-map-course select')).toHaveValue(LUAU_COURSE);
    await expect(page.locator('.lesson-path')).toHaveCount(1);
    await page.locator('a.course-all').click();
    await expect(page.locator('.course-choices a')).toHaveCount(2);
    await expect(chart).toHaveCount(0);

    await lesson(page, MEADOW);
    const meadow = page.locator(`${MAIN} .trace-slimes`);
    if (await meadow.evaluate(node => node.clientWidth >= 480)) await expect(meadow).toHaveAttribute('data-three', 'true', { timeout: 30000 });
    record.meadowPresentation = await meadow.getAttribute('data-three') === 'true' ? '3D ready' : 'flat narrow-screen fallback';
    const story = page.locator('.meadow-story'); await expect(story).toBeVisible();
    await story.locator('summary').click();
    await shot(page, info, locale, '06-wun-story', 'Wun’s meadow task story', 'Location: POSN 2560 Q1 → Wun story disclosure. Inspect the purpose and variable/tag explanation. Expected: Wun guides little slimes through round stones; each slime represents one variable. The narrative is optional and the scene remains available below.');
    await story.locator('summary').click();
    // Freeze only the browser clock, not markup or lesson state, for reproducible actual Director phase pictures.
    await page.clock.install({ time: new Date('2026-10-12T07:00:00Z') });
    await page.clock.pauseAt(new Date('2026-10-12T07:00:01Z'));
    const x = page.locator('#posn-2560-q1-r1-c0'), y = page.locator('#posn-2560-q1-r1-c1');
    await x.fill('1'); await x.press('Tab'); await page.clock.runFor(1100);
    await y.fill('2'); await y.press('Tab'); await page.clock.runFor(140);
    const slimes = page.locator(`${MAIN} .trace-slimes`);
    await expect(slimes).toHaveAttribute('data-beat', 'act');
    await expect(slimes.locator('[data-actor]')).toHaveAttribute('data-mood', 'idle');
    await page.locator(MAIN).scrollIntoViewIfNeeded();
    await shot(page, info, locale, '07-wun-act', 'Wun delivers the entered value', 'Location: Wun lesson → row 2: x=1, y=2 → Tab. Inspect the neutral delivery tag and operation caption y=x*2. Expected: the action belongs to y even though focus has moved to sum; no fits/look mood during act. Browser clock paused on the real act phase for this capture.');
    await page.clock.runFor(380);
    await expect(slimes).toHaveAttribute('data-beat', 'react');
    await expect(slimes.locator('[data-actor]')).toHaveAttribute('data-mood', 'fits');
    await shot(page, info, locale, '08-wun-react', 'Result follows Wun’s action', 'Location: same entered value, Director react phase. Inspect the y slime and the existing result message. Expected: fits appears only after the neutral action, based on the learner-entered x=1 and y=2. Browser clock paused for this real UI state; nothing was saved to a backend.');
    await page.clock.runFor(1000); await page.clock.resume();

    await lesson(page, TRAIN);
    await expect(page.locator('.trace-train').first()).toBeVisible();
    await page.waitForTimeout(1800);
    await shot(page, info, locale, '09-train', 'Reworked Train lesson', 'Location: POSN 2564 Q2. Inspect Tao, the open wagons and station. Expected: the integrated reworked assets load in the real lesson scene; the table and lesson controls remain usable. Asset responses are recorded separately; picture alone does not prove the binary version.');
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto(`${BASE}/learn/courses?unit=${MODULE5}`);
    await expect(page.locator('.island-chart')).toHaveAttribute('data-calm', 'true');
    await expect(page.locator('.island-chart canvas')).toHaveCount(0);
    await shot(page, info, locale, '10-reduced-motion', 'Selected island without animation', 'Location: Module 5 with prefers-reduced-motion. Inspect the flat island and controls. Expected: the same selected module and native links remain usable with no chart canvas or forced camera movement.');
    expect(mock.unexpected, 'every backend request must be explicitly mocked').toEqual([]);
    expect(errors).toEqual([]);
    // The separate account card must remain readable on the same actual review viewport.
    await page.setContent(readFileSync(join(dir, 'accounts.html'), 'utf8'));
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), 'account card fits viewport').toBe(true);
    await expect(page.getByText('demo.admin.a@example.test', { exact: false })).toBeVisible();
    record.checks = ['mock form sign-in', 'course-first choices', 'five Luau / three POSN module scopes', 'course switching and browser Back', 'Module 5 URL/selection', 'overview return', 'locked explanation', 'open lesson links', 'Wun real act/react', 'Train present', 'reduced-motion fallback', 'no unknown API requests', 'no page errors'];
    record.passed = true;
  } finally {
    record.passed ??= false;
    const indexPath = 'apps/web/dist/index.html';
    if (existsSync(indexPath)) record.builtIndexSha256 = hash(readFileSync(indexPath));
    writeFileSync(join(dir, `verification-${info.project.name}-${locale}.json`), JSON.stringify(record, null, 2));
    writeFileSync(join(dir, 'verification.json'), JSON.stringify({ base: BASE, head: process.env.GATE_HEAD || 'UNSPECIFIED working tree', scope: SCOPE, records: ['desktop', 'tablet', 'phone'].flatMap(device => ['en', 'th'].map(language => `verification-${device}-${language}.json`)), limits: 'Per-device files report actual pass/failure. Parent must verify served build hashes, inspect pictures and image links; all real roles remain UNVERIFIED.' }, null, 2));
  }
});
