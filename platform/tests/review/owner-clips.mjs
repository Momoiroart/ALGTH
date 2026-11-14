// Owner deck motion clips (Relief, 30 Oct). Records short screen videos of one HKICO lesson flow on a running local
// server, so the one-page Owner deck can show the same moment before and after a change.
// Read-only: picks a card and presses Check on a guess step (no points), then measures the work column.
// Run from platform/: node tests/review/owner-clips.mjs <baseURL> <outDir> <label>
import { chromium } from '@playwright/test';
import { mkdirSync, renameSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const [base = 'http://127.0.0.1:5175', out = 'owner-clips', label = 'before'] = process.argv.slice(2);
const lesson = 'f1700000-0000-4000-8000-000000000101'; // HKICO Scratch L1, step 1 is a guess step
const user = 'demo.qa.all', password = 'LocalDemo!2026';
mkdirSync(out, { recursive: true });

// A visible pointer, so the Owner can follow where the click lands.
const pointer = () => {
  const dot = document.createElement('div');
  dot.style.cssText = 'position:fixed;z-index:2147483647;width:26px;height:26px;margin:-13px 0 0 -13px;border-radius:50%;background:rgba(240,140,0,.35);border:3px solid #f08c00;pointer-events:none;left:-40px;top:-40px;transition:transform .12s';
  addEventListener('mousemove', e => { dot.style.left = e.clientX + 'px'; dot.style.top = e.clientY + 'px'; }, true);
  addEventListener('mousedown', () => { dot.style.transform = 'scale(.7)'; }, true);
  addEventListener('mouseup', () => { dot.style.transform = ''; }, true);
  addEventListener('DOMContentLoaded', () => document.body.appendChild(dot));
};

const sizes = { pc: { width: 1440, height: 900 }, phone: { width: 390, height: 844 } };
const browser = await chromium.launch();
const facts = {};
for (const [kind, viewport] of Object.entries(sizes)) {
  for (const locale of ['en', 'th']) {
    if (kind === 'phone' && locale === 'th') continue;
    const name = `${label}-${kind}-${locale}`;
    // Sign in without recording, then record only the lesson.
    const login = await browser.newContext({ viewport, baseURL: base });
    const lp = await login.newPage();
    await lp.goto('/login');
    const id = lp.locator('#login-identifier');
    await id.waitFor({ state: 'attached' });
    if (!await id.isVisible()) await lp.locator('[data-journey-sign-in]').click();
    await id.waitFor({ state: 'visible' });
    await lp.locator('.language-switch select').selectOption(locale);
    await lp.locator('.auth-kind button').nth(0).click();
    await lp.locator('#login-identifier').fill(user);
    await lp.locator('#login-password').fill(password);
    await lp.locator('form .auth-primary').click();
    await lp.waitForURL(/\/learn$/);
    const state = await login.storageState();
    await login.close();

    const ctx = await browser.newContext({ viewport, baseURL: base, storageState: state, recordVideo: { dir: out, size: viewport }, isMobile: kind === 'phone', hasTouch: false });
    await ctx.addInitScript(pointer);
    const page = await ctx.newPage();
    await page.goto(`/learn/lesson/${lesson}`);
    await page.locator('#main-content').waitFor({ timeout: 30_000 });
    await page.waitForTimeout(2500);
    // The QA student may have saved progress: go back to step 1 (a guess step) on the lesson map.
    if (!await page.locator('.py-choice:visible').count()) {
      await page.keyboard.press('Escape');
      const pick = page.locator('.py-map-pick:visible').first();
      if (await pick.count()) await pick.click();
      await page.waitForTimeout(1500);
    }
    // A step already answered is read-only until "Answer again" (practice: nothing is saved, no points).
    const again = page.getByRole('button', { name: /^(Answer again|ตอบอีกครั้ง)/ }).first();
    if (await again.isVisible().catch(() => false)) {
      const ab = await again.boundingBox();
      if (ab) await page.mouse.move(ab.x + ab.width / 2, ab.y + ab.height / 2, { steps: 20 });
      await again.click();
      await page.waitForTimeout(1200);
    }
    await page.screenshot({ path: join(out, `${name}-start.png`) });
    await page.locator('.py-choice:visible:not([disabled])').first().waitFor({ timeout: 30_000 });
    const measure = () => page.evaluate(() => {
      const r = el => { const e = document.querySelector(el); if (!e) return null; const b = e.getBoundingClientRect(); return { x: Math.round(b.x), y: Math.round(b.y), w: Math.round(b.width), h: Math.round(b.height) }; };
      return { choice: r('.py-choice'), main: r('#main-content'), scrollW: document.documentElement.scrollWidth, innerW: innerWidth, innerH: innerHeight };
    });
    const before = await measure();
    const card = page.locator('.py-choice:visible:not([disabled]) label').first();
    const box = await card.boundingBox();
    if (box) { await page.mouse.move(viewport.width / 2, viewport.height / 2); await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2, { steps: 25 }); }
    await page.waitForTimeout(400);
    await card.click();
    await page.waitForTimeout(900);
    const check = page.getByRole('button', { name: /^(Check|ตรวจ)/ }).first();
    await check.scrollIntoViewIfNeeded();
    const cb = await check.boundingBox();
    if (cb) await page.mouse.move(cb.x + cb.width / 2, cb.y + cb.height / 2, { steps: 25 });
    await page.waitForTimeout(400);
    await check.click();
    await page.waitForTimeout(3000);
    const after = await measure();
    await page.screenshot({ path: join(out, `${name}-end.png`) });
    facts[name] = { before, after };
    const video = page.video();
    await ctx.close();
    renameSync(await video.path(), join(out, `${name}.webm`));
    console.log(name, JSON.stringify(facts[name]));
  }
}
writeFileSync(join(out, `${label}-facts.json`), JSON.stringify(facts, null, 2));
await browser.close();
