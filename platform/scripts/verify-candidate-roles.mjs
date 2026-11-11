import { chromium, expect } from '@playwright/test';
import crypto from 'node:crypto';
import fs from 'node:fs';
const base = 'http://127.0.0.1:5176';
const output = process.argv[2];
if (!output || !output.startsWith('D:/prototype1/review/2026-11-12_')) throw new Error('SYNTHETIC_PACK_REQUIRED');
const browser = await chromium.launch();
const roles = [];
const assets = new Map();
try {
  for (const width of [1440, 390]) {
    for (const [role, identifier, route] of [
      ['student', 'demo.student.ready', '/learn'],
      ['parent', 'demo.parent.a@example.test', '/family'],
      ['teacher', 'demo.teacher.a@example.test', '/teach'],
      ['admin', 'demo.admin.a@example.test', '/admin/'],
    ]) {
      const context = await browser.newContext({ viewport: { width, height: width === 390 ? 844 : 900 } });
      const page = await context.newPage();
      const errors = [];
      const pending = [];
      page.on('pageerror', error => errors.push(error.message));
      page.on('response', response => {
        const url = new URL(response.url());
        if (url.origin === base && /\.(js|css)$/.test(url.pathname)) {
          pending.push(response.body().then(bytes => assets.set(url.pathname, {
            path: url.pathname, status: response.status(), bytes: bytes.length,
            sha256: crypto.createHash('sha256').update(bytes).digest('hex'),
          })));
        }
      });
      await page.goto(`${base}/login`);
      const entry = page.locator('[data-journey-sign-in]');
      if (await entry.isVisible()) await entry.click();
      if (role !== 'student') await page.locator('.auth-kind button').nth(1).click();
      await page.locator('#login-identifier').fill(identifier);
      await page.locator('#login-password').fill('LocalDemo!2026');
      await page.locator('.auth-primary').click();
      await page.waitForURL(url => url.pathname.startsWith(route));
      await expect(page.locator('main')).toBeVisible();
      await page.waitForLoadState('networkidle');
      await Promise.all(pending);
      expect(errors).toEqual([]);
      roles.push({ role, width, result: 'LOGIN_ROUTE_SMOKE_PASS', pathname: new URL(page.url()).pathname, limits: 'Not a linked-child, workflow, persistence or authorization gate.' });
      await context.close();
    }
  }
  fs.writeFileSync(`${output}/role-smoke.json`, JSON.stringify({ url: base, observedAt: new Date().toISOString(), roles, servedAssets: [...assets.values()] }, null, 2));
  console.log(JSON.stringify({ checks: roles.length, assets: assets.size, result: 'LOGIN_ROUTE_SMOKE_PASS' }));
} finally { await browser.close(); }
