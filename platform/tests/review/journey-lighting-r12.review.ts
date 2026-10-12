import { test, expect } from '@playwright/test';
import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { capture } from './support';

const base = process.env.GATE_URL || 'http://127.0.0.1:5231';
const scope = 'DIAGNOSTIC A/B: real guest models; only the browser response hemisphere intensity changes. Not a shipped build. All account APIs blocked; signed-in roles, persistence, physical devices and hosted behavior unverified.';
const sha = (value: string | Buffer) => createHash('sha256').update(value).digest('hex');
const enabled = process.env.REVIEW_TOPIC === 'journey-lighting-r12';
test.skip(!enabled, 'Explicit journey-lighting-r12 diagnostic only.');
const expression = 'new ne(`#d5e5f3`,`#5c6c67`,2.2)';
// Exactly observed in scene-vFcHJGzR.js on candidate 7e5099ef; fail closed if a rebuild changes it.
const sceneName = 'scene-vFcHJGzR.js';
let sceneBytes: Buffer;
test.beforeAll(() => {
  sceneBytes = readFileSync(join('apps/web/dist/assets', sceneName));
  if (sceneBytes.toString().split(expression).length !== 2) throw new Error('Observed lighting expression changed; inspect the new compiled candidate first.');
});
const stops = ['Dock / traveller', 'Meadow / Wun', 'Garden / Tumtum', 'Train / Tao', 'Fog / Mok', 'Home beacon / traveller'];

for (const locale of ['en', 'th']) for (const fill of [2.2, 1.1]) test(`lighting ${fill} ${locale}`, async ({ page }, info) => {
  test.setTimeout(120000);
  const dir = process.env.REVIEW_DIR!, variant = fill === 2.2 ? 'a-fill22' : 'b-fill11';
  mkdirSync(join(dir, info.project.name), { recursive: true });
  const errors: string[] = [], models: string[] = [], patched: { url: string; originalSha: string; responseSha: string }[] = [];
  const metrics: Record<string, string | undefined>[] = [];
  page.on('pageerror', error => errors.push(String(error)));
  page.on('request', request => { if (/\.glb(?:\?|$)/.test(request.url())) models.push(request.url()); });
  await page.route('**/*', async route => {
    const url = route.request().url();
    if (/\/(auth|rest|functions|storage)\/v1\//.test(url)) return route.abort();
    if (new URL(url).pathname === `/assets/${sceneName}`) {
      const response = await route.fetch(), body = await response.body();
      expect(sha(body)).toBe(sha(sceneBytes));
      const changed = body.toString().replace(expression, expression.replace('2.2)', `${fill})`));
      patched.push({ url, originalSha: sha(body), responseSha: sha(changed) });
      return route.fulfill({ response, body: changed, contentType: 'text/javascript' });
    }
    return route.continue();
  });
  const record = { scope, sourceBuildLabel: process.env.GATE_BUILD_LABEL || 'Source label unverified; exact served/build hashes recorded',
    guestSceneReferenceHead: '7e5099ef', sceneName, fill, key: 2.4, locale, project: info.project.name,
    builtIndexSha: sha(readFileSync('apps/web/dist/index.html')), servedIndexSha: '', errors, models, patched, metrics, passed: false };
  try {
    await page.goto(base + '/login'); await page.locator('.language-switch select').selectOption(locale);
    const response = await page.reload(); record.servedIndexSha = sha(await response!.body());
    expect(record.servedIndexSha).toBe(record.builtIndexSha);
    const host = page.locator('.journey-canvas');
    await expect(host).toHaveAttribute('data-stop-status', 'ready', { timeout: 30000 });
    await page.waitForTimeout(1800);
    const board = page.locator('.journey-board .journey-primary'); if (await board.isVisible()) await board.click();
    await page.locator('.journey-bottom > button').nth(1).click();
    await expect(page.locator('.boat-journey')).toHaveAttribute('data-calm', 'true');
    for (let index = 0; index < stops.length; index++) {
      await page.locator('.journey-map button').nth(index).click();
      await expect(host).toHaveAttribute('data-active-stop', String(index), { timeout: 30000 });
      await expect(host).toHaveAttribute('data-stop-status', 'ready', { timeout: 30000 });
      await page.waitForTimeout(1600);
      const measured = await host.evaluate(element => ({ ...(element as HTMLElement).dataset })); metrics.push(measured);
      await capture(page, info, { id: `${String(index + 1).padStart(2, '0')}-${variant}-${locale}`,
        title: `${stops[index]} — hemisphere ${fill}, key 2.4 (${locale.toUpperCase()})`, fullPage: false,
        check: `Guest login → paused map stop ${index + 1}. Compare face/eyes, hat silhouette, outfit and prop separation against the other fill value. Expect readable dark features without crushed shadows. ${scope}` });
      if (measured.tier === 'low') {
        expect(Number(measured.triangles)).toBeLessThanOrEqual(60000);
        expect(Number(measured.drawCalls)).toBeLessThanOrEqual(60);
      }
    }
    expect(patched.length).toBeGreaterThan(0); expect(errors).toEqual([]); record.passed = true;
  } finally {
    writeFileSync(join(dir, info.project.name, `lighting-${variant}-${locale}.json`), JSON.stringify(record, null, 2));
  }
});

test.afterAll(() => {
  if (!enabled) return;
  const dir = process.env.REVIEW_DIR!;
  const records = ['desktop', 'phone'].flatMap(project => {
    try { return readdirSync(join(dir, project)).filter(file => /^lighting-.*\.json$/.test(file)).map(file =>
      JSON.parse(readFileSync(join(dir, project, file), 'utf8'))); } catch { return []; }
  });
  writeFileSync(join(dir, 'verification.json'), JSON.stringify({ scope, url: base + '/login', records }, null, 2));
  writeFileSync(join(dir, 'accounts.html'), `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Diagnostic lighting A/B</title><style>body{font:17px/1.6 system-ui;max-width:800px;margin:auto;padding:20px;overflow-wrap:anywhere}article{padding:14px 0;border-bottom:1px solid #bbb}</style><h1>Diagnostic lighting A/B</h1><a href="index.html">Numbered viewport captures</a><p><a href="${base}/login">Live base candidate</a> retains its shipped light; B changes only the intercepted script in this test.</p><p>${scope}</p><p>LOCAL SYNTHETIC accounts; all passwords <b>LocalDemo!2026</b>.</p>${[
    ['Student / Sign in now', 'demo.student.ready', 'Guest six-stop lighting comparison. Actual sign-in unverified.'],
    ['Parent, teacher or admin / Parent', 'demo.parent.a@example.test', 'Family unverified.'],
    ['Parent, teacher or admin / Teacher', 'demo.teacher.a@example.test', 'Studio/calendar unverified.'],
    ['Parent, teacher or admin / Admin', 'demo.admin.a@example.test', 'Operations unverified.'],
  ].map(([role, name, look]) => `<article><h2>${role}</h2>${name}<p>${look}</p></article>`).join('')}</html>`);
});
