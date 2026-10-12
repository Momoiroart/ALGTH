import { test, expect } from '@playwright/test';
import { capture } from './support';
import { mkdirSync, writeFileSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { createHash } from 'node:crypto';
const base = process.env.GATE_URL || 'http://127.0.0.1:5231';
test('sign-in friend islands: stable form, all friends, Lite and reduced motion', async ({ page }, info) => {
 test.skip(process.env.REVIEW_TOPIC !== 'login-signin-r6');
 test.setTimeout(120000);
 const errors: string[] = [];
 page.on('pageerror', e => errors.push(String(e)));
 await page.route('**/*', route => /\/(auth|rest|functions|storage)\/v1\//.test(route.request().url()) ? route.abort() : route.continue());
 for (const locale of ['en', 'th']) {
  await page.goto(base + '/login');
  await page.locator('.language-switch select').selectOption(locale);
  for (const friend of [1, 2, 3, 4]) {
   // Pin randomness only for reproducible screenshots; production chooses on opening.
   await page.evaluate(value => { Math.random = () => value; }, (friend - 1) / 4 + .01);
   await page.locator('[data-journey-sign-in]').click();
   const art = page.locator(info.project.name === 'desktop' ? '.journey-backdrop .journey-signin-island' : '.journey-signin-island-compact');
   await expect(art).toHaveAttribute('data-friend', String(friend));
   await expect(art.locator('img')).toHaveJSProperty('naturalWidth', 1800);
   await expect(page.locator('#login-identifier')).toBeFocused();
   await page.locator('#login-identifier').fill('demo.student.ready');
   await page.locator('#login-password').fill('LocalDemo!2026');
   await expect(art).toHaveAttribute('data-friend', String(friend));
   await expect(page.locator('.journey-canvas canvas')).toHaveCount(0);
   expect(await page.locator('.journey-sheet').evaluate(el => el.scrollWidth <= el.clientWidth + 1)).toBe(true);
   const submit = await page.locator('.auth-primary').boundingBox();
   expect(submit!.y + submit!.height).toBeLessThanOrEqual(info.project.use.viewport!.height);
   await capture(page, info, { id: `${locale}-0${friend}-friend`, title: `Sign-in with friend ${friend} · ${locale}`, fullPage: false,
    check: 'Actual local build, guest form only. Random choice is pinned for this picture. Current-model island is sharp; friend/name agree. Typed credentials do not change the island. Form is immediately available without a canvas.' });
   await page.locator('.auth-kind button').nth(1).click();
   await expect(art).toHaveAttribute('data-friend', String(friend));
   await expect(page.locator('#login-identifier')).toHaveAttribute('type', 'email');
   await page.locator('.journey-close').click();
   await expect(page.locator('[data-journey-sign-in]')).toBeFocused();
  }
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.evaluate(() => localStorage.setItem('algth.lite', '1'));
  await page.reload();
  await page.locator('[data-journey-sign-in]').click();
  await expect(page.locator('.journey-canvas canvas')).toHaveCount(0);
  await page.locator('.auth-kind button').nth(1).click();
  await page.locator('#login-identifier').fill('demo.admin.a@example.test');
  await page.locator('#login-password').fill('LocalDemo!2026');
  await page.locator('.auth-primary').scrollIntoViewIfNeeded();
  await capture(page, info, { id: `${locale}-05-lite-adult`, title: `Adult sign-in · Lite / reduced motion · ${locale}`, fullPage: false,
   check: 'Same sharp still with all animation disabled. Admin email and submit are usable; no account request is made. Signed-in roles are not verified.' });
  await page.evaluate(() => localStorage.removeItem('algth.lite'));
  await page.emulateMedia({ reducedMotion: 'no-preference' });
 }
 expect(errors).toEqual([]);
 const dir=process.env.REVIEW_DIR!; mkdirSync(dir,{recursive:true});
 writeFileSync(join(dir,`verification-${info.project.name}.json`),JSON.stringify({base,head:process.env.GATE_HEAD||'working tree',indexSha256:createHash('sha256').update(readFileSync('apps/web/dist/index.html')).digest('hex'),errors,scope:'Guest-only, account APIs blocked. Deterministic random choices. No signed-in/hosted/physical-device acceptance.'},null,2));
  writeFileSync(join(dir, 'accounts.html'), `<!doctype html><meta charset="utf-8"><title>Local review accounts</title><style>body{font:18px/1.6 system-ui;max-width:900px;margin:32px auto;padding:20px}td,th{padding:12px;border:1px solid #bbb}table{border-collapse:collapse;max-width:100%;overflow-wrap:anywhere}</style><h1>Sign-in friend islands r6</h1><p><a href="${base}/login">Live feature preview</a>. Guest pictures verified; all signed-in flows UNVERIFIED on this feature build. Do not treat this as a release gate.</p><p>Public synthetic password for every role: <strong>LocalDemo!2026</strong></p><table><tr><th>Role / choice</th><th>Username or email</th><th>Inspect later</th></tr><tr><td>Student → Sign in now</td><td>demo.student.ready</td><td>Login journey, learner landing</td></tr><tr><td>Parent, teacher or admin → parent</td><td>demo.parent.a@example.test</td><td>Family</td></tr><tr><td>Parent, teacher or admin → teacher</td><td>demo.teacher.a@example.test</td><td>Studio/calendar</td></tr><tr><td>Parent, teacher or admin → admin</td><td>demo.admin.a@example.test</td><td>Operations/calendar</td></tr></table>`);
});
