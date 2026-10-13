import { test, expect, type Page, type Locator, type TestInfo } from '@playwright/test';
import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { capture } from './support';
import { mockIslandWorld, SCOPE as LOBBY_SCOPE } from './island-world-r7-mocks';
import { revealSignIn } from '../support/sign-in';

const BASE = process.env.GATE_URL || 'http://127.0.0.1:5231';
const ASSETS = 'apps/web/src/features/auth/journey/assets/';
const hash = (bytes: Buffer | string) => createHash('sha256').update(bytes).digest('hex');
const enabled = process.env.REVIEW_TOPIC === 'quest-lobby-r16';

function accounts(dir: string) {
  writeFileSync(join(dir, 'accounts.html'), `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Quest board and living lobby R16</title><style>body{font:17px/1.6 system-ui;max-width:800px;margin:auto;padding:20px;overflow-wrap:anywhere}article{padding:12px 0;border-bottom:1px solid #aaa}</style><h1>Quest board and living lobby R16</h1><p><a href="index.html">Numbered pictures</a> / <a href="${BASE}/login">Live local preview</a></p><p>Lobby and quest board: all auth and course data browser-mocked; live backend traffic blocked. Real authentication, adult flows, persistence/RLS, physical devices and hosted behavior UNVERIFIED.</p><p>All LOCAL SYNTHETIC passwords: <b>LocalDemo!2026</b>.</p>${[
    ['Student / Sign in now', 'demo.student.ready', 'Mocked student compact lobby in reduced-motion and actual WebGL, then both course quest notices and keyboard entry.'],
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
  test(`quest board and compact lobby ${locale} - all backend traffic mocked`, async ({ page, context }, info) => {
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
      await shot(page, info, locale, '01-lobby-dock-still', 'Compact student Dock fallback', `Inspect the new Dock plate, companion and avatar within the compact greeting; learning content remains primary. Reduced motion, no GLB requested. ${LOBBY_SCOPE}`);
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
      await shot(page, info, locale, '02-lobby-dock-3d', 'Compact student Dock in actual 3D', `Inspect pier, boat berth, companion contact, foliage and separate rear island within the compact art region. Motion paused for inspection; this still does not establish smoothness. ${LOBBY_SCOPE}`);
      await page.goto(BASE + '/learn/courses'); await page.keyboard.press('Escape');
      const notices = page.locator('a.course-destination');
      await expect(notices).toHaveCount(2);
      const questLinks = await notices.evaluateAll(nodes => nodes.map(node => ({ text: node.textContent, href: (node as HTMLAnchorElement).href })));
      expect(questLinks.some(link => link.text?.includes('Luau'))).toBe(true);
      expect(questLinks.some(link => link.text?.includes('POSN'))).toBe(true);
      for (const link of questLinks) { const url = new URL(link.href); expect(url.pathname).toBe('/learn/courses'); expect(url.searchParams.get('course')).toBeTruthy(); }
      const questImages = [];
      for (let index = 0; index < 2; index++) {
        const notice = notices.nth(index), image = notice.locator('.course-destination-scene img').first();
        await expect(image).toBeVisible(); await expect.poll(() => image.evaluate(node => (node as HTMLImageElement).naturalWidth)).toBeGreaterThan(0);
        const source = await image.evaluate(node => (node as HTMLImageElement).currentSrc);
        const response = await page.request.get(source); expect(response.ok()).toBe(true);
        const name = questLinks[index]!.text?.includes('Luau') ? 'course-luau' : 'course-posn';
        expect(new URL(source).pathname).toContain(name);
        const sha256 = hash(await response.body());
        expect(sha256).toBe(hash(readFileSync(ASSETS + `quest-r16/${name}.webp`)));
        questImages.push({ name, url: source, sha256 });
        await notice.scrollIntoViewIfNeeded();
        await shot(page, info, locale, `03${index ? 'b' : 'a'}-quest-notice`, index ? 'POSN tracing quest' : 'Luau building quest', `Inspect original course-specific pixel artwork, course name, modules/lessons and unchanged link. Board and labels fit the viewport. ${LOBBY_SCOPE}`);
      }
      expect(questImages[0]!.sha256).not.toBe(questImages[1]!.sha256);
      await notices.first().focus(); await expect(notices.first()).toBeFocused();
      await page.keyboard.press('Enter'); await expect(page.locator('.island-chart')).toBeVisible();
      record.quest = { links: questLinks, images: questImages, keyboardEntered: true };
      expect(observed.errors).toEqual([]); expect(mock.unexpected).toEqual([]);
      Object.assign(record, { passed: true, errors: observed.errors, glbRequests: observed.glbRequests, responses: observed.responses });
    } finally { writeFileSync(join(dir, info.project.name, `verification-lobby-${locale}.json`), JSON.stringify(record, null, 2)); }
  });
}
