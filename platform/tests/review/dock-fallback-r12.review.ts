import { test, expect, type Page, type Locator, type TestInfo } from '@playwright/test';
import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { capture } from './support';
import { mockIslandWorld, SCOPE as LOBBY_SCOPE } from './island-world-r7-mocks';
import { revealSignIn } from '../support/sign-in';
import { journeyEn, journeyTh } from '../../apps/web/src/features/auth/journey/copy';

const BASE = process.env.GATE_URL || 'http://127.0.0.1:5231';
const GUEST_SCOPE = 'Production guest UI with every account API blocked; no login submitted. Reduced-motion OS preference, no GLB requests.';
const ASSETS = 'apps/web/src/features/auth/journey/assets/';
const hash = (bytes: Buffer | string) => createHash('sha256').update(bytes).digest('hex');
const enabled = process.env.REVIEW_TOPIC === 'dock-fallback-r12';

function accounts(dir: string) {
  writeFileSync(join(dir, 'accounts.html'), `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Dock and Train fallback review</title><style>body{font:17px/1.6 system-ui;max-width:800px;margin:auto;padding:20px;overflow-wrap:anywhere}article{padding:12px 0;border-bottom:1px solid #aaa}</style><h1>Matching fallback art and compact Dock</h1><p><a href="index.html">Numbered pictures</a> / <a href="${BASE}/login">Live local preview</a></p><p>Guest: account APIs blocked. Lobby: all auth and course data browser-mocked. Real authentication, adult flows, persistence/RLS, physical devices and hosted behavior UNVERIFIED.</p><p>All LOCAL SYNTHETIC passwords: <b>LocalDemo!2026</b>.</p>${[
    ['Student / Sign in now', 'demo.student.ready', 'Guest reduced-motion Dock/Train; mocked student compact Dock fallback and actual WebGL scene.'],
    ['Parent, teacher or admin / Parent', 'demo.parent.a@example.test', 'Family; unverified.'],
    ['Parent, teacher or admin / Teacher', 'demo.teacher.a@example.test', 'Studio/calendar; unverified.'],
    ['Parent, teacher or admin / Admin', 'demo.admin.a@example.test', 'Operations; unverified.'],
  ].map(([role, user, inspect]) => `<article><h2>${role}</h2><p>${user}<br>LocalDemo!2026</p><p>${inspect}</p></article>`).join('')}</html>`);
}
function observe(page: Page) {
  const errors: string[] = [], glbRequests: string[] = [];
  const responses: { url: string; sha256: string }[] = [], pending: Promise<void>[] = [];
  page.on('pageerror', error => errors.push(String(error)));
  page.on('request', request => { if (/\.glb(?:\?|$)/.test(request.url())) glbRequests.push(request.url()); });
  page.on('response', response => {
    if (/\.(?:webp|glb)(?:\?|$)/.test(response.url()) && response.ok()) pending.push(response.body().then(bytes => { responses.push({ url: response.url(), sha256: hash(bytes) }); }));
  });
  return { errors, glbRequests, responses, pending };
}
async function entry(page: Page) {
  const response = await page.goto(BASE + '/login');
  const servedIndexSha256 = hash(await response!.body()), builtIndexSha256 = hash(readFileSync('apps/web/dist/index.html'));
  expect(servedIndexSha256).toBe(builtIndexSha256);
  return { servedIndexSha256, builtIndexSha256 };
}
async function exactStill(image: Locator, name: 'dock' | 'train', observed: ReturnType<typeof observe>) {
  const file = `island-world-r12/${name}.webp`;
  const manifest = JSON.parse(readFileSync(ASSETS + `island-world-r12/${name}-still.json`, 'utf8')) as { sha256: string; size: number[] };
  const sha256 = hash(readFileSync(ASSETS + file)); expect(sha256).toBe(manifest.sha256);
  await expect(image).toBeVisible();
  await expect(image).toHaveJSProperty('naturalWidth', manifest.size[0]);
  await expect(image).toHaveJSProperty('naturalHeight', manifest.size[1]);
  const url = await image.evaluate(node => (node as HTMLImageElement).currentSrc);
  await expect.poll(() => observed.responses.find(row => row.url === url)?.sha256).toBe(sha256);
  return { file, url, sha256, size: manifest.size };
}
async function shot(page: Page, info: TestInfo, locale: string, id: string, title: string, check: string) {
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
  await capture(page, info, { id: `${id}-${locale}`, title, check, fullPage: false });
}
function recordBase(info: TestInfo, locale: string, scope: string) {
  const dir = process.env.REVIEW_DIR!; mkdirSync(join(dir, info.project.name), { recursive: true }); accounts(dir);
  return { dir, record: { head: process.env.GATE_HEAD, base: BASE, project: info.project.name, locale, scope } as Record<string, unknown> };
}

for (const locale of ['en', 'th'] as const) {
  test(`guest fallback ${locale} - account APIs blocked`, async ({ page }, info) => {
    test.skip(!enabled); test.setTimeout(60000);
    const { dir, record } = recordBase(info, locale, GUEST_SCOPE), observed = observe(page);
    const blockedApis: string[] = [];
    await page.route('**/*', route => {
      if (/\/(auth|rest|functions|storage)\/v1(?:\/|$)/.test(new URL(route.request().url()).pathname)) { blockedApis.push(route.request().url()); return route.abort(); }
      return route.continue();
    });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.addInitScript(language => localStorage.setItem('algorithmics.language', language), locale);
    try {
      Object.assign(record, await entry(page));
      await expect(page.locator('.language-switch select')).toHaveValue(locale);
      const board = page.locator('.journey-board .journey-primary'); if (await board.isVisible()) await board.click();
      await expect(page.locator('.boat-journey')).toHaveAttribute('data-station', '0');
      const calmText = locale === 'th' ? journeyTh.calm : journeyEn.calm;
      await expect(page.locator('.journey-caption')).toBeVisible();
      await expect(page.locator('.journey-caption > p').first()).toHaveText(calmText);
      await expect(page.locator('.journey-still > p[role="status"]')).toHaveCount(0);
      record.dockCaption = { text: calmText, standaloneStatusCount: 0 };
      record.dock = await exactStill(page.locator('.journey-still .journey-still-picture > img').first(), 'dock', observed);
      await expect(page.locator('.journey-canvas canvas')).toHaveCount(0);
      await shot(page, info, locale, '01-guest-dock-still', 'Guest Dock without motion', `Inspect the authored shaped shore, pier and supported lanterns in the static Dock; captions and navigation remain readable. ${GUEST_SCOPE}`);
      await page.locator('.journey-map button').nth(3).click();
      await expect(page.locator('.boat-journey')).toHaveAttribute('data-station', '3');
      await expect(page.locator('.journey-caption')).toBeVisible();
      await expect(page.locator('.journey-caption > p').first()).toHaveText(calmText);
      await expect(page.locator('.journey-still > p[role="status"]')).toHaveCount(0);
      record.trainCaption = { text: calmText, standaloneStatusCount: 0 };
      record.train = await exactStill(page.locator('.journey-still .journey-still-picture > img').first(), 'train', observed);
      await expect(page.locator('.journey-canvas canvas')).toHaveCount(0);
      await shot(page, info, locale, '02-guest-train-still', 'Guest Train without motion', `Inspect the authored station/gable/roof plate and overlaid Tao. Labels stay outside the art. ${GUEST_SCOPE}`);
      await Promise.all(observed.pending); expect(observed.glbRequests).toEqual([]); expect(observed.errors).toEqual([]);
      Object.assign(record, { passed: true, blockedApis, errors: observed.errors, glbRequests: observed.glbRequests, responses: observed.responses });
    } finally { writeFileSync(join(dir, info.project.name, `verification-guest-${locale}.json`), JSON.stringify(record, null, 2)); }
  });

  test(`compact lobby ${locale} - all backend traffic mocked`, async ({ page, context }, info) => {
    test.skip(!enabled); test.setTimeout(90000);
    const { dir, record } = recordBase(info, locale, LOBBY_SCOPE), observed = observe(page);
    const mock = await mockIslandWorld(context, locale); record.mock = mock;
    await page.emulateMedia({ reducedMotion: 'reduce' });
    try {
      Object.assign(record, await entry(page));
      await revealSignIn(page); await page.locator('#login-identifier').fill('demo.student.ready');
      await page.locator('#login-password').fill('LocalDemo!2026'); await page.locator('form .auth-primary').click();
      await expect(page).toHaveURL(/\/learn$/); await page.keyboard.press('Escape');
      const hero = page.locator('.dock-hero'), art = page.locator('.dock-art');
      await expect(hero).toBeVisible(); await art.scrollIntoViewIfNeeded();
      record.dock = await exactStill(page.locator('.dock-still > img:not(.revised-friend-art)'), 'dock', observed);
      await expect(page.locator('.dock-canvas canvas')).toHaveCount(0);
      await Promise.all(observed.pending); expect(observed.glbRequests).toEqual([]); record.fallbackGlbRequests = [...observed.glbRequests];
      const fallbackBox = await art.boundingBox(); expect(fallbackBox!.height).toBeLessThanOrEqual(info.project.name === 'phone' ? 160.1 : 220.1);
      record.fallbackBox = fallbackBox;
      await shot(page, info, locale, '03-lobby-dock-still', 'Compact student Dock fallback', `Inspect the new Dock plate, companion and avatar within the compact greeting; learning content remains primary. Reduced motion, no GLB requested. ${LOBBY_SCOPE}`);
      await page.emulateMedia({ reducedMotion: 'no-preference' });
      await expect(hero).toHaveAttribute('data-ready', 'true', { timeout: 30000 });
      await expect(page.locator('.dock-canvas canvas')).toHaveCount(1); await expect(page.locator('.dock-canvas')).toHaveCSS('opacity', '1');
      await expect(page.locator('.dock-still')).toHaveCSS('visibility', 'hidden');
      await page.locator('.dock-controls button').first().click(); await expect(hero).toHaveAttribute('data-paused', 'true');
      await art.scrollIntoViewIfNeeded(); record.liveBox = await art.boundingBox();
      const metrics = await page.locator('.dock-canvas canvas').evaluate(node => ({ ...((node as HTMLCanvasElement).dataset) }));
      expect(Number(metrics.tris)).toBeGreaterThan(0); expect(Number(metrics.calls)).toBeGreaterThan(0);
      if (metrics.tier === 'low') { expect(Number(metrics.tris)).toBeLessThanOrEqual(60000); expect(Number(metrics.calls)).toBeLessThanOrEqual(60); }
      record.metrics = metrics;
      const speaker = await page.locator('.dock-speaker').getAttribute('src'), friend = speaker?.match(/(?:\/)(wun|tumtum|tao)-/)?.[1];
      expect(friend).toBeTruthy();
      const names = ['dock', 'boat', friend!, friend === 'tumtum' ? 'garden' : friend === 'tao' ? 'train' : 'meadow'];
      const inventory = readFileSync('apps/web/src/features/auth/journey/models.ts', 'utf8').split('export const MODEL_FILES = {')[1]!.split('} satisfies')[0]!;
      const assets = [...inventory.matchAll(/(\w+): '([^']+\.glb)'/g)].filter(([, name]) => names.includes(name!)).map(([, name, file]) => ({ name, file, sha256: hash(readFileSync(ASSETS + file)) }));
      expect(assets).toHaveLength(4); await Promise.all(observed.pending);
      for (const asset of assets) expect(observed.responses.some(row => row.sha256 === asset.sha256), asset.file).toBe(true);
      record.assets = assets;
      await shot(page, info, locale, '04-lobby-dock-3d', 'Compact student Dock in actual 3D', `Inspect pier, boat berth, companion contact, foliage and separate rear island within the compact art region. Motion paused for inspection; this still does not establish smoothness. ${LOBBY_SCOPE}`);
      expect(observed.errors).toEqual([]); expect(mock.unexpected).toEqual([]);
      Object.assign(record, { passed: true, errors: observed.errors, glbRequests: observed.glbRequests, responses: observed.responses });
    } finally { writeFileSync(join(dir, info.project.name, `verification-lobby-${locale}.json`), JSON.stringify(record, null, 2)); }
  });
}
