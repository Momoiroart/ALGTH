import { test, expect, type Page, type TestInfo } from '@playwright/test';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { capture } from './support';
import { revealSignIn } from '../support/sign-in';
import { mockIslandWorld, reads, SCOPE } from './island-world-r7-mocks';
import { lessons } from '../../courses/luau/src/lessons';

// Owner review pack: row 7, Graphics Lite = A with the 3D world drawn as animated flat 2D art (claude/lite-flat 0420dfda,
// trial-merged on sleeping def5e6ae). Lesson "Find the missing platform": arrival, clicking parts, the failed starter run,
// the fixed run's replay and walk, reduced motion, the old look, dark, and Lite off (the 3D world). Every backend request
// is browser-mocked (island-world-r7-mocks); nothing is stored.
// Run: REVIEW_TOPIC=lite-flat PLAYWRIGHT_BASE_URL=<preview> npx playwright test --config=playwright.liteflat.config.ts
type Locale = 'en' | 'th';
const lesson = lessons.find(item => item.id === 'find-the-platform')!;
const LESSON = reads.get_my_course_map.find(row => row.slug === lesson.id)!.id;
const builder = (page: Page) => page.locator('.flat-builder').getAttribute('style');

async function open(page: Page) {
  // Set once: later switches (old look, Lite off) must survive the next page load.
  await page.addInitScript(() => { if (localStorage.getItem('algth.lite') === null) { localStorage.setItem('algth.look', '1'); localStorage.setItem('algth.lite', '1'); } });
  await page.goto('/login'); await revealSignIn(page);
  await page.locator('#login-identifier').fill('demo.student.ready'); await page.locator('#login-password').fill('LocalDemo!2026');
  await page.locator('form .auth-primary').click(); await expect(page).toHaveURL(/\/learn$/);
  await lessonPage(page);
}
async function lessonPage(page: Page) {
  await page.goto(`/learn/lesson/${LESSON}`);
  await expect(page.locator('.luau-frame, .luau-columns').first()).toBeVisible({ timeout: 30_000 }); await page.keyboard.press('Escape');
}
/** Run and let the replay play out (no skip), recording the builder's hops and the ring's pulses on the way. */
async function run(page: Page) {
  await page.evaluate(() => {
    const w = window as any; w.__beats = { hops: [] as string[], pulses: 0 };
    w.__obs?.disconnect(); w.__obs = new MutationObserver(() => {
      const hop = document.querySelector('.flat-hop')?.getAttribute('data-hop'); if (hop && w.__beats.hops.at(-1) !== hop) w.__beats.hops.push(hop);
      if (document.querySelector('.flat-ring.flat-pulse')) w.__beats.pulses++;
    });
    w.__obs.observe(document.querySelector('.flat-scene')!, { subtree: true, childList: true, attributes: true });
  });
  const recorded = page.waitForResponse(response => new URL(response.url()).pathname === '/rest/v1/rpc/record_lesson_run');
  await Promise.all([recorded, page.locator('.luau-actions button').filter({ hasText: /\S/ }).first().click()]);
  await expect(page.locator('.luau-replay')).toBeHidden({ timeout: 30_000 });
  await page.waitForTimeout(4000); // the walk after the replay
  return page.evaluate(() => (window as any).__beats as { hops: string[]; pulses: number });
}
async function shot(page: Page, info: TestInfo, locale: Locale, id: string, title: string, check: string) {
  await page.mouse.move(0, 0); await page.waitForTimeout(400);
  expect.soft(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), `${id}: no sideways page scroll`).toBe(true);
  await page.locator('.world-flat, .world-canvas').first().scrollIntoViewIfNeeded().catch(() => undefined);
  await capture(page, info, { id: `${id}-${locale}`, title: `${title} (${locale === 'en' ? 'English' : 'ไทย'})`, check: `${check} Evidence: ${SCOPE}`, fullPage: false });
}
async function flatShown(page: Page, id: string) {
  await expect(page.locator('.world-flat .flat-scene')).toBeVisible();
  await expect(page.locator('.world-canvas')).toHaveCount(0); await expect(page.locator('.world-poster')).toHaveCount(0);
  await expect(page.locator('.world-flat-note')).toBeVisible();
  const fit = await page.evaluate(() => { const s = document.querySelector('.flat-scene')!.getBoundingClientRect(), p = document.querySelector('.world-flat')!.getBoundingClientRect(); return s.left >= p.left - 1 && s.right <= p.right + 1; });
  expect.soft(fit, `${id}: the drawing fits its column`).toBe(true);
}
function writeReviewArtifacts(dir: string, base: string) {
  mkdirSync(dir, { recursive: true });
  const rows = [
    ['Student', 'Student', 'demo.student.ready', `/learn/me → Graphics Lite on (try "Try the new look" on and off). Open Luau → "${lesson.title.en}". The world column is a flat drawing (no 3D, no poster). Click the platforms and the gate; run the starter code (fails on Platfrom, the builder stays home), then fix it (the replay pulses the ring, the builder hops, then walks across). Lite off: the 3D world as before.`],
    ['Parent', 'Parent, teacher or admin', 'demo.parent.a@example.test', 'Not affected (no Luau player).'],
    ['Teacher', 'Parent, teacher or admin', 'demo.teacher.a@example.test', 'Not affected (no Luau player).'],
    ['Admin', 'Parent, teacher or admin', 'demo.admin.a@example.test', 'Not affected (no Luau player).'],
  ];
  writeFileSync(join(dir, 'accounts.html'), `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Lite flat world review accounts</title>
<style>body{font:16px/1.6 system-ui,sans-serif;max-width:960px;margin:32px auto;padding:0 16px}table{border-collapse:collapse;width:100%}th,td{padding:8px 12px;border:1px solid #ddd;text-align:left}code{background:#f3effb;padding:2px 6px}</style></head>
<body><h1>Graphics Lite: the flat 2D world (row 7, A)</h1><p>Live URL: <a href="${base}/learn/lesson/${LESSON}">${base}/learn/lesson/${LESSON}</a>. Password for all: <code>LocalDemo!2026</code></p>
<table><tr><th>Role</th><th>Login choice</th><th>Account</th><th>What to inspect</th></tr>
${rows.map(r => `<tr><td>${r[0]}</td><td>${r[1]}</td><td><code>${r[2]}</code></td><td>${r[3]}</td></tr>`).join('\n')}</table>
<p>A preview of claude/lite-flat 0420dfda trial-merged on sleeping def5e6ae. The deck mocks every backend request in the browser; real saving is not checked here.</p></body></html>`);
  writeFileSync(join(dir, 'verification.json'), JSON.stringify({
    schema: 1, topic: 'lite-flat', source: { branch: 'claude/lite-flat', head: '0420dfda', trialMergeOn: 'sleeping/2026-10-23 def5e6ae' },
    server: { url: base, backend: 'none: every auth/rest request browser-mocked (island-world-r7-mocks)' },
    checksRun: ['Lite: flat drawing shown, no world-canvas, no poster, Lite note', 'Drawing fits its column', 'Click Gate / Platform2: ring moves, Properties shows that part',
      'Failed run (Platfrom): builder stays home, Explorer shows the missing name', 'Fixed run: ring pulses and builder hops during the replay, builder walks after',
      'Reduced motion: no transition on the builder, same end state', 'Old look + Lite: flat drawing', 'Dark theme: flat drawing', 'Lite off: the 3D world canvas, no world-flat', 'No sideways page scroll'],
    notChecked: ['The gate CanCollide=false walk-on to the far island (not part of this lesson; unit-tested in flat.test.ts)', 'Real saving and hosted'],
  }, null, 2));
}

for (const locale of ['en', 'th'] as const) {
  test(`${locale} Lite flat world`, async ({ page, context }, info) => {
    test.skip(process.env.REVIEW_TOPIC !== 'lite-flat');
    test.setTimeout(240_000);
    if (process.env.REVIEW_DIR) writeReviewArtifacts(process.env.REVIEW_DIR, info.project.use.baseURL || '');
    const errors: string[] = []; page.on('pageerror', error => errors.push(String(error)));
    const mock = await mockIslandWorld(context, locale);
    // Installed after the generic mock: the pass is answered in the browser as well, so nothing is stored.
    await context.route('**/rest/v1/rpc/complete_lesson', route => route.request().method() === 'OPTIONS' ? route.fulfill({ status: 204, headers: { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' } })
      : route.fulfill({ headers: { 'access-control-allow-origin': '*' }, json: { completed: true, alreadyCompleted: false, xpAwarded: 50, totalXp: 50, level: 1 } }));

    await open(page);
    await flatShown(page, '01');
    const home = await builder(page);
    expect.soft(await page.locator('.flat-builder').evaluate(el => getComputedStyle(el).transitionDuration), '01: the builder moves with a transition').not.toBe('0s');
    await shot(page, info, locale, '01-arrival', 'Lite: the flat world on arrival', `Location: Student → Luau → "${lesson.title[locale]}", new look, Graphics Lite on. Expected: beside the card (below on phone/tablet) a flat drawing of the 3D scene: two islands, two platforms, the dark-red gate, tree and flag, the builder on the home island, the pink ring on Platform, and the Lite note under it. No 3D canvas, no poster.`);

    const ring = () => page.locator('.flat-ring').getAttribute('points');
    const before = await ring();
    await page.locator('.flat-part[data-part=Gate] .flat-hit').click({ force: true });
    expect(await ring()).not.toBe(before);
    const tabs = page.locator('.luau-scene-tabs button');
    if (await tabs.count()) await tabs.nth(1).click();
    await expect(page.locator('.luau-props h3, .luau-inspector h3').filter({ hasText: 'Gate' }).first()).toBeVisible();
    await shot(page, info, locale, '02-select-gate', 'Click a part: the gate', 'Expected: the pink ring now sits on the gate, and Properties shows "Gate" (Color, Transparency, CanCollide).');
    await page.locator('.flat-part[data-part=Platform2] .flat-hit').click({ force: true });
    await expect(page.locator('.luau-props h3, .luau-inspector h3').filter({ hasText: 'Platform2' }).first()).toBeVisible();
    if (await tabs.count()) await tabs.nth(0).click();

    const guess = page.locator('.luau-guess button'); if (await guess.count()) await guess.nth(2).click();
    const failBeats = await run(page);
    await expect(page.locator('.luau-missing')).toContainText('Platfrom');
    expect(await builder(page), '03: the builder stays home on a failed run').toBe(home);
    await shot(page, info, locale, '03-fail', 'The starter run fails', `Expected: "Not yet"; Explorer ends "✗ In the code: Platfrom"; the builder stays on the home island. Builder beats seen: ${failBeats.hops.join(', ') || 'none'}.`);

    const editor = page.locator('.cm-content'); await editor.click();
    await page.keyboard.press('ControlOrMeta+A'); await page.keyboard.insertText(lesson.solution);
    const passBeats = await run(page);
    await expect(page.locator('.luau-verdict')).toHaveAttribute('data-verdict', 'pass');
    const walked = await builder(page);
    // Soft: on 24 Oct the run reports metrics.x = -9 (home) for every lesson, so builderX never takes the crossing (FINDING to Claude).
    expect.soft(walked, '04: the builder walks after a pass').not.toBe(home);
    expect.soft(passBeats.hops.length, '04: the builder hops during the replay').toBeGreaterThan(0);
    expect.soft(passBeats.pulses, '04: the ring pulses on the replay steps').toBeGreaterThan(0);
    await shot(page, info, locale, '04-pass', 'The fixed run passes', `Expected: "Right!"; Platform2 now drawn solid with a dark rim; the builder has walked across Platform2 and stopped before the gate. Builder beats seen: ${passBeats.hops.join(', ')}; ring pulses seen: ${passBeats.pulses}.`);

    await page.emulateMedia({ reducedMotion: 'reduce' });
    await lessonPage(page);
    await flatShown(page, '05');
    expect(await page.locator('.flat-builder').evaluate(el => getComputedStyle(el).transitionDuration), '05: reduced motion has no walk transition').toMatch(/^(0s|1e-05s)$/);
    const hopAnim = await page.locator('.flat-hop').evaluate(el => getComputedStyle(el).animationName);
    expect.soft(hopAnim, '05: reduced motion has no hop').toBe('none');
    await shot(page, info, locale, '05-reduced', 'Reduced motion', 'Location: the same lesson with the device set to reduce motion. Expected: the same flat drawing; runs jump straight to their end state (no walk, hop or pulse).');
    await page.emulateMedia({ reducedMotion: 'no-preference' });

    await page.evaluate(() => localStorage.setItem('algth.look', '0'));
    await lessonPage(page);
    const worldTab = page.locator('.luau-tabs button').nth(1); if (await worldTab.isVisible()) await worldTab.click(); // below 1024px the old look shows one pane at a time
    await flatShown(page, '06');
    await shot(page, info, locale, '06-old-look', 'Old look + Lite', 'Location: Settings → "Try the new look" off, Lite on (World tab on phone/tablet). Expected: the three-column Luau page with the same flat drawing in its world pane, no 3D.');

    await page.evaluate(() => localStorage.setItem('algth.look', '1'));
    await page.emulateMedia({ colorScheme: 'dark' });
    await lessonPage(page);
    await flatShown(page, '07');
    await shot(page, info, locale, '07-dark', 'Dark theme', 'Location: new look, Lite on, the device in dark mode. Expected: a dark sky and ground behind the same drawing; the parts and the builder keep their colours.');
    await page.emulateMedia({ colorScheme: 'light' });

    await page.evaluate(() => localStorage.setItem('algth.lite', '0'));
    await lessonPage(page);
    await expect(page.locator('.world-canvas canvas')).toBeVisible({ timeout: 30_000 }); await page.waitForTimeout(1500);
    await expect(page.locator('.world-flat')).toHaveCount(0);
    await shot(page, info, locale, '08-full', 'Lite off: the 3D world', 'Location: Settings → Graphics Lite off. Expected: the 3D world beside the card, as before; no flat drawing.');

    expect(errors, 'page errors').toEqual([]);
    expect(mock.unexpected, 'unmocked backend requests').toEqual([]);
  });
}
