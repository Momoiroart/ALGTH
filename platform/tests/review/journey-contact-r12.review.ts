import { test, expect } from '@playwright/test';
import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { capture } from './support';

const base = process.env.GATE_URL || 'http://127.0.0.1:5231';
const scope = 'DIAGNOSTIC asset-response A/B only. Garden stop EN, unchanged hemisphere 2.2/key 2.4 and normal paused camera. All backend APIs blocked. Not shipped, authentication, persistence, hosted or physical-device acceptance.';
const sha = (value: string | Buffer) => createHash('sha256').update(value).digest('hex');
const enabled = process.env.REVIEW_TOPIC === 'garden-contact-r12';
test.skip(!enabled, 'Explicit garden-contact-r12 diagnostic only.');
let indexSha: string, assetPath: string, originalPath: string, candidatePath: string;
let original: Buffer, candidate: Buffer;
test.beforeAll(() => {
  const required = (name: string) => { const value = process.env[name]; if (!value) throw new Error(`Missing explicit diagnostic pin: ${name}`); return value; };
  indexSha = required('CONTACT_INDEX_SHA256');
  assetPath = required('CONTACT_ASSET_PATH');
  if (!/^\/assets\/[^/]+\.glb$/.test(assetPath)) throw new Error('CONTACT_ASSET_PATH must be one exact compiled /assets/*.glb path.');
  originalPath = resolve('apps/web/dist' + assetPath); candidatePath = resolve(required('CONTACT_CANDIDATE_PATH'));
  original = readFileSync(originalPath); candidate = readFileSync(candidatePath);
  expect(sha(original)).toBe(required('CONTACT_ORIGINAL_SHA256'));
  expect(sha(candidate)).toBe(required('CONTACT_CANDIDATE_SHA256'));
  expect(sha(readFileSync('apps/web/dist/index.html'))).toBe(indexSha);
});

for (const variant of ['original', 'contact'] as const) test(`garden contact ${variant} en`, async ({ page }, info) => {
  test.setTimeout(120000);
  const dir = process.env.REVIEW_DIR!;
  mkdirSync(join(dir, info.project.name), { recursive: true });
  const errors: string[] = [], blocked: string[] = [], substitutions: object[] = [];
  const bytes = variant === 'original' ? original : candidate;
  const record = { scope, sourceBuildLabel: process.env.GATE_BUILD_LABEL || 'Exact index and asset hashes recorded; source label unspecified', indexSha,
    variant, project: info.project.name, fill: 2.2, key: 2.4, assetPath,
    originalPath, candidatePath,
    originalSha256: sha(original), candidateSha256: sha(candidate), responseSha256: sha(bytes),
    errors, blocked, substitutions, metrics: {} as Record<string, string | undefined>, passed: false };
  page.on('pageerror', error => errors.push(String(error)));
  await page.route('**/*', async route => {
    const url = route.request().url();
    if (/\/(auth|rest|functions|storage)\/v1\//.test(url) || new URL(url).origin !== new URL(base).origin) {
      blocked.push(url); return route.abort();
    }
    if (new URL(url).pathname === assetPath) {
      const response = await route.fetch(), served = await response.body();
      expect(sha(served)).toBe(sha(original));
      substitutions.push({ url, servedSha256: sha(served), substitutedSha256: sha(bytes), bytes: bytes.length });
      return route.fulfill({ response, body: bytes, contentType: 'model/gltf-binary' });
    }
    return route.continue();
  });
  try {
    const response = await page.goto(base + '/login'); expect(sha(await response!.body())).toBe(indexSha);
    await page.locator('.language-switch select').selectOption('en');
    const host = page.locator('.journey-canvas');
    await expect(host).toHaveAttribute('data-stop-status', 'ready', { timeout: 30000 });
    await page.waitForTimeout(1800);
    const board = page.locator('.journey-board .journey-primary'); if (await board.isVisible()) await board.click();
    await page.locator('.journey-bottom > button').nth(1).click();
    await expect(page.locator('.boat-journey')).toHaveAttribute('data-calm', 'true');
    await page.locator('.journey-map button').nth(2).click();
    await expect(host).toHaveAttribute('data-active-stop', '2', { timeout: 30000 });
    await expect(host).toHaveAttribute('data-stop-status', 'ready', { timeout: 30000 });
    await page.waitForTimeout(1800);
    record.metrics = await host.evaluate(element => ({ ...(element as HTMLElement).dataset }));
    await capture(page, info, { id: `${variant === 'original' ? '01' : '02'}-garden-${variant}-en`,
      title: `Garden ${variant} static contact shading — EN`, fullPage: false,
      check: `Compare tree/soil contact and Tumtum face, hat and outfit at the unchanged normal garden-stop camera. ${scope}` });
    expect(substitutions.length).toBeGreaterThan(0); expect(errors).toEqual([]);
    if (record.metrics.tier === 'low') {
      expect(Number(record.metrics.triangles)).toBeLessThanOrEqual(60000);
      expect(Number(record.metrics.drawCalls)).toBeLessThanOrEqual(60);
    }
    record.passed = true;
  } finally { writeFileSync(join(dir, info.project.name, `contact-${variant}-en.json`), JSON.stringify(record, null, 2)); }
});

test.afterAll(() => {
  if (!enabled) return;
  const dir = process.env.REVIEW_DIR!;
  const records = ['desktop', 'phone'].flatMap(project => {
    try { return readdirSync(join(dir, project)).filter(file => /^contact-.*\.json$/.test(file)).map(file => JSON.parse(readFileSync(join(dir, project, file), 'utf8'))); } catch { return []; }
  });
  writeFileSync(join(dir, 'verification.json'), JSON.stringify({ scope, url: base + '/login', records }, null, 2));
  writeFileSync(join(dir, 'accounts.html'), `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Garden contact A/B</title><style>body{font:17px/1.6 system-ui;max-width:800px;margin:auto;padding:20px;overflow-wrap:anywhere}article{padding:14px 0;border-bottom:1px solid #bbb}</style><h1>Garden contact A/B</h1><a href="index.html">Numbered viewport captures</a><p><a href="${base}/login">Live original candidate</a>. Contact B is substituted only during this test.</p><p>${scope}</p><p>LOCAL SYNTHETIC accounts; all passwords <b>LocalDemo!2026</b>.</p>${[
    ['Student / Sign in now', 'demo.student.ready', 'Guest garden contact comparison. Actual sign-in unverified.'],
    ['Parent, teacher or admin / Parent', 'demo.parent.a@example.test', 'Family unverified.'],
    ['Parent, teacher or admin / Teacher', 'demo.teacher.a@example.test', 'Studio/calendar unverified.'],
    ['Parent, teacher or admin / Admin', 'demo.admin.a@example.test', 'Operations unverified.'],
  ].map(([role, name, look]) => `<article><h2>${role}</h2>${name}<p>${look}</p></article>`).join('')}</html>`);
});
