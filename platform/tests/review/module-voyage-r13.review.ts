import { test, expect, type Page, type TestInfo } from '@playwright/test';
import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { capture } from './support';
import { mockIslandWorld, reads, SCOPE } from './island-world-r7-mocks';
import { studentEn } from '../../apps/web/src/i18n/student.en';
import { studentTh } from '../../apps/web/src/i18n/student.th';
import { revealSignIn } from '../support/sign-in';

const BASE = process.env.GATE_URL || 'http://127.0.0.1:5231';
const COURSE = 'd1000000-0000-4000-8000-000000000003';
const GARDEN = 'e1310000-0000-4000-8000-000000000005';
const CLASS = 'b018cacf-a7d7-4221-a2f0-6eff42edf96e';
const MODULE_URL = `${BASE}/learn/courses?course=${COURSE}&class=${CLASS}`;
const hash = (bytes: Buffer | string) => createHash('sha256').update(bytes).digest('hex');
const enabled = process.env.REVIEW_TOPIC === 'module-voyage-r13';

function accounts(dir: string) {
  writeFileSync(join(dir, 'accounts.html'), `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Module island preview R13</title><style>body{font:17px/1.6 system-ui;max-width:800px;margin:auto;padding:20px;overflow-wrap:anywhere}article{padding:12px 0;border-bottom:1px solid #aaa}</style><h1>Module island preview R13</h1><p><a href="index.html">Numbered review</a> / <a href="${MODULE_URL}">Direct module overview</a> / <a href="${BASE}/login">Login</a></p><p>${SCOPE} Actual authentication and adult flows are UNVERIFIED. Preview only; no all-world or earned-form approval.</p><p>All LOCAL SYNTHETIC passwords: <b>LocalDemo!2026</b>.</p>${[
    ['Student / Sign in now', 'demo.student.ready', 'POSN module island overview, Garden zoom and model introduction, existing lesson route, return, and reduced-motion fallback. Browser-mocked student only.'],
    ['Parent, teacher or admin / Parent', 'demo.parent.a@example.test', 'Family; unavailable in this mocked pack and unverified.'],
    ['Parent, teacher or admin / Teacher', 'demo.teacher.a@example.test', 'Studio/calendar; unavailable in this mocked pack and unverified.'],
    ['Parent, teacher or admin / Admin', 'demo.admin.a@example.test', 'Operations; unavailable in this mocked pack and unverified.'],
  ].map(([role, user, inspect]) => `<article><h2>${role}</h2><p>${user}<br>LocalDemo!2026</p><p>${inspect}</p></article>`).join('')}</html>`);
}
async function shot(page: Page, info: TestInfo, locale: string, id: string, title: string, check: string) {
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
  await capture(page, info, { id: `${id}-${locale}`, title, check: `${check} ${SCOPE}`, fullPage: false });
}
async function enterGarden(page: Page) {
  const link = page.locator('.module-enter');
  await expect(link).toBeVisible();
  const href = new URL((await link.getAttribute('href'))!, BASE);
  expect(href.pathname).toBe('/learn/courses'); expect(href.searchParams.get('course')).toBe(COURSE); expect(href.searchParams.get('unit')).toBe(GARDEN);
  await link.click();
  await expect(page).toHaveURL(new RegExp(`unit=${GARDEN}`));
  await expect(page.locator('.island-chart')).toHaveCount(0);
  await expect(page.locator('.lesson-journey')).toBeVisible();
  await expect(page.locator('.lesson-path > li')).toHaveCount(20);
  const titles = await page.locator('.lesson-path .lesson-title').allTextContents();
  const expected = reads.get_my_course_map.filter(row => row.module_id === GARDEN);
  expect(expected).toHaveLength(20);
  const urls = await page.locator('.lesson-path a.lesson-tile').evaluateAll(nodes => nodes.map(node => (node as HTMLAnchorElement).href));
  expect(urls.length).toBeGreaterThan(0);
  for (const url of urls) expect(expected.some(row => new URL(url).pathname === `/learn/lesson/${row.id}`)).toBe(true);
  return { href: href.href, count: titles.length, titles, lessonUrls: urls };
}

for (const locale of ['en', 'th'] as const) for (const fallback of [false, true]) {
  test(`module voyage ${locale} - ${fallback ? 'reduced fallback' : 'native overview and introduction'}`, async ({ page, context }, info) => {
    test.skip(!enabled); test.setTimeout(120000);
    const dir = process.env.REVIEW_DIR!; mkdirSync(join(dir, info.project.name), { recursive: true }); accounts(dir);
    const mock = await mockIslandWorld(context, locale), errors: string[] = [];
    page.on('pageerror', error => errors.push(String(error)));
    // Avoid unrelated guest/lobby rendering before the scoped module visit.
    await page.emulateMedia({ reducedMotion: 'reduce' });
    const record: Record<string, unknown> = { head: process.env.GATE_HEAD, base: BASE, directUrl: MODULE_URL, project: info.project.name, locale, fallback, scope: SCOPE, mock, errors };
    const glbRequests: string[] = [], responses: {url: string; sha256: string}[] = [], pending: Promise<void>[] = [], abortedBodies: string[] = [];
    try {
      const response = await page.goto(BASE + '/login');
      record.servedIndexSha256 = hash(await response!.body()); record.builtIndexSha256 = hash(readFileSync('apps/web/dist/index.html'));
      expect(record.servedIndexSha256).toBe(record.builtIndexSha256);
      await revealSignIn(page); await page.locator('#login-identifier').fill('demo.student.ready'); await page.locator('#login-password').fill('LocalDemo!2026');
      await page.locator('form .auth-primary').click(); await expect(page).toHaveURL(/\/learn$/); await page.keyboard.press('Escape');
      page.on('request', request => { if (/\.glb(?:\?|$)/.test(request.url())) glbRequests.push(request.url()); });
      page.on('response', response => { if (/\.glb(?:\?|$)/.test(response.url()) && response.ok()) pending.push(response.body().then(bytes => { responses.push({url: response.url(), sha256: hash(bytes)}); }).catch(() => { abortedBodies.push(response.url()); })); });
      await page.goto(MODULE_URL); await expect(page.locator('.island-chart')).toBeVisible(); await page.keyboard.press('Escape');
      await page.emulateMedia({ reducedMotion: fallback ? 'reduce' : 'no-preference' });
      const chart = page.locator('.island-chart'), choices = chart.locator('button.module-island-choice');
      await expect(choices).toHaveCount(3); await expect(page.locator('.lesson-path')).toHaveCount(0);
      if (fallback) {
        await expect(chart.locator('.module-voyage')).toHaveAttribute('data-mode', 'fallback');
        await expect(chart.locator('canvas')).toHaveCount(0);
      } else {
        await expect(chart.locator('.module-voyage-canvas')).toHaveAttribute('data-ready', 'true', {timeout: 45000});
        await expect(chart.locator('.module-voyage-canvas canvas')).toHaveCount(1);
        await expect(chart.locator('.module-voyage-canvas canvas')).toHaveAttribute('data-view', 'world');
        await expect(chart.locator('.module-voyage-canvas canvas')).toHaveAttribute('data-settled', 'true');
      }
      await chart.evaluate(node => node.scrollIntoView({block: 'start', behavior: 'instant'}));
      record.overview = { choices: await choices.allTextContents(), canvasCount: await chart.locator('canvas').count() };
      if (!fallback) {
        const canvas = chart.locator('.module-voyage-canvas canvas');
        const tick = async () => Number(await canvas.getAttribute('data-life-tick'));
        const initialTick = await tick();
        await expect.poll(tick).toBeGreaterThan(initialTick);
        const tier = await canvas.getAttribute('data-tier');
        expect(['low', 'medium', 'high']).toContain(tier);
        const guides = (await canvas.getAttribute('data-overview-guides') || '').split(' ').filter(Boolean).sort();
        if (tier !== 'low') expect(guides).toEqual(['mok', 'tao', 'tumtum', 'wun']);
        const pause = chart.locator('.module-voyage-toolbar button[aria-pressed]');
        await pause.click(); await expect(pause).toHaveAttribute('aria-pressed', 'true');
        const frozen = await tick();
        await page.waitForTimeout(350);
        expect(await tick()).toBe(frozen);
        await pause.click(); await expect.poll(tick).toBeGreaterThan(frozen);
        const copy = locale === 'en' ? studentEn : studentTh;
        const firstMarker = chart.locator('.module-voyage-markers button').first();
        const originalPosition = await firstMarker.getAttribute('style');
        await chart.getByRole('button', { name: copy.voyageRight, exact: true }).click();
        await expect.poll(() => firstMarker.getAttribute('style')).not.toBe(originalPosition);
        await chart.getByRole('button', { name: copy.voyageReset, exact: true }).click();
        await expect(firstMarker).toHaveAttribute('style', originalPosition!);
        const toolBounds = await chart.locator('.voyage-explore-tools').boundingBox();
        for (const marker of await chart.locator('.module-voyage-markers button').all()) {
          const bounds = await marker.boundingBox();
          expect(bounds!.y + bounds!.height).toBeLessThanOrEqual(toolBounds!.y);
        }
        record.cameraControls = { movedAnchors: true, reset: true, signsClearOfControls: true };
        record.livingOverview = { tier, guides, ticking: true, pauseFreezes: true, resumes: true };
      }
      await shot(page, info, locale, fallback ? '05-reduced-overview' : '01-overview', fallback ? 'Reduced-motion module choices' : 'Three native module islands', 'Inspect readable island choices and all three destinations; no lesson list until a module is entered. Fallback must remain navigable without WebGL.');
      if (!fallback) {
        await page.waitForTimeout(1800);
        await shot(page, info, locale, '01b-living-overview', 'Living islands later in the idle cycle', 'Compare with overview: lore-specific character activity on Medium/High; Low keeps a static overview. Two timed stills and pause checks are not full motion-quality acceptance.');
      }
      const garden = chart.locator(`button.module-island-choice[data-module-id="${GARDEN}"]`);
      if (locale === 'en') await garden.click(); else { await garden.focus(); await garden.press('Enter'); }
      const intro = chart.locator(`.module-introduction[data-module-id="${GARDEN}"]`);
      await expect(intro).toHaveAttribute('data-arrived', 'true', {timeout: 30000});
      await expect(intro).toBeVisible(); await expect(page.locator('.lesson-path')).toHaveCount(0);
      expect(new URL(page.url()).searchParams.has('unit')).toBe(false);
      record.introduction = { module: GARDEN, arrived: await intro.getAttribute('data-arrived'), text: await intro.innerText() };
      if (!fallback) {
        const canvas = chart.locator('.module-voyage-canvas canvas');
        await expect(canvas).toHaveAttribute('data-view', 'island');
        await expect(canvas).toHaveAttribute('data-settled', 'true');
        await expect(canvas).toHaveAttribute('data-guide', 'tumtum mok');
        record.gardenCanvas = await canvas.evaluate(node => ({...((node as HTMLCanvasElement).dataset)}));
      }
      if (!fallback) {
        await chart.locator('.module-voyage-world').evaluate(node => node.scrollIntoView({block: 'start', behavior: 'instant'}));
        await shot(page, info, locale, '02-garden-arrival', 'Garden arrival and models', 'Inspect camera arrival, Garden model and relevant guides. Selection alone has not entered the lesson path. This is a normal-time settled arrival, not motion-quality proof.');
        await intro.scrollIntoViewIfNeeded();
        await shot(page, info, locale, '02b-garden-introduction', 'Garden introduction and Enter action', 'Inspect the module-specific story and mission before Enter. This is a separate scrolled viewport when the phone layout places the introduction below the world.');
        await chart.locator('.module-voyage-back').click();
        await expect(intro).toHaveCount(0);
        await expect(chart.locator('.module-voyage-canvas canvas')).toHaveAttribute('data-view', 'world');
        await expect(chart.locator('.module-voyage-canvas canvas')).toHaveAttribute('data-settled', 'true');
        record.previewBack = true;
        await garden.click(); await expect(intro).toHaveAttribute('data-arrived', 'true', {timeout: 30000});
      }
      record.lessonJourney = await enterGarden(page);
      if (!fallback) {
        const world = page.locator('.module-story-world');
        await expect(world).toHaveAttribute('data-ready', 'true', {timeout: 45000});
        await expect(world.locator('canvas')).toHaveAttribute('data-guide', 'tumtum mok');
        await world.scrollIntoViewIfNeeded();
        await shot(page, info, locale, '03a-living-introduction', 'Live island inside the lesson introduction', 'Actual Garden models and lore guides replace the large still; camera controls and pause remain accessible.');
        record.liveStory = { ready: true, guide: await world.locator('canvas').getAttribute('data-guide') };
        await page.locator('.trail-caption').evaluate(node => node.scrollIntoView({block: 'start', behavior: 'instant'}));
        await shot(page, info, locale, '03-lesson-journey', 'Existing Garden lesson path retained', 'After Enter, inspect the existing dotted lesson path, Garden lesson names and native open/locked controls. Exactly20 Garden lesson stops; no unrelated module lessons.');
        await page.locator('.course-map-unit > .island-all').click();
        await expect(page).not.toHaveURL(/unit=/); await expect(choices).toHaveCount(3);
        await expect(chart.locator('.module-introduction')).toHaveCount(0);
        await expect(chart.locator('.module-voyage-canvas')).toHaveAttribute('data-ready', 'true', {timeout: 45000});
        await chart.evaluate(node => node.scrollIntoView({block: 'start', behavior: 'instant'}));
        await shot(page, info, locale, '04-return-overview', 'Return to module overview', 'Returning from the lesson path restores the three-island overview without a stale Garden introduction.');
        record.returned = true;
      }
      await Promise.all(pending); if (fallback) expect(glbRequests).toEqual([]); else expect(responses.length).toBeGreaterThan(0);
      if (!fallback) {
        const inventory = readFileSync('apps/web/src/features/auth/journey/models.ts', 'utf8').split('export const MODEL_FILES = {')[1]!.split('} satisfies')[0]!;
        const names = ['meadow', 'garden', 'train', 'boat', 'wun', 'tumtum', 'mok', 'tao'];
        const assets = [...inventory.matchAll(/(\w+): '([^']+\.glb)'/g)].filter(([, name]) => names.includes(name!)).map(([, name, file]) => ({name, file, sha256: hash(readFileSync('apps/web/src/features/auth/journey/assets/' + file))}));
        expect(assets).toHaveLength(8);
        for (const asset of assets) expect(responses.some(response => response.sha256 === asset.sha256), asset.file).toBe(true);
        record.assets = assets;
      }
      expect(errors).toEqual([]); expect(mock.unexpected).toEqual([]);
      Object.assign(record, { passed: true, glbRequests, responses, abortedBodies });
    } finally { writeFileSync(join(dir, info.project.name, `verification-${fallback ? 'fallback' : 'native'}-${locale}.json`), JSON.stringify(record, null, 2)); }
  });
}
