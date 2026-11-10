import { test, expect, type Page } from '@playwright/test';
import { appendFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { openSignIn } from '../support/sign-in';
import { pinAdminLook } from '../support/admin-look';
import { seedPassword } from '../support/local-db';

// Relief audit labels r3 gate (10 Nov): GPT's 4d3ac9dd + 7ff707de. /admin/audit as Admin A, new admin look, EN and TH,
// 1440x900 and 390x844: the Action filter offers every current action once, by a plain name (no raw key, no name twice,
// no older-only key); a link to an older key (?action=session.booked) still shows its plain "(older record)" name.
// The option list is drawn into a temporary panel in the browser only, so the picture can show it (a native select list
// cannot be photographed); the panel is removed after the picture. Reads only: no SQL, no saves.
// AUDIT_OLD=1 records the same on the old build (no checks fail).
// Run from platform/: $env:REVIEW_TOPIC='sleep1109-audit-r3'; $env:REVIEW_DIR='<pack>'; $env:PW_PORT='5180';
//   npx playwright test -c playwright.sleep1109.config.ts tests/review/sleep1109-audit-r3.review.ts --project=desktop --workers=1

type Locale = 'en' | 'th';
const topic = 'sleep1109-audit-r3';
const OLD = process.env.AUDIT_OLD === '1';
const SIZES = [{ width: 1440, height: 900 }, { width: 390, height: 844 }] as const;
const LEGACY = ['class.course_changed', 'class.operational_course_changed', 'session.booked'];

async function signIn(page: Page, locale: Locale) {
  await openSignIn(page);
  expect(new URL(page.url()).hostname, 'Never enter demo credentials into a hosted page').toBe('127.0.0.1');
  await page.locator('.language-switch select').selectOption(locale);
  await page.locator('.auth-kind button').nth(1).click();
  await page.locator('#login-identifier').fill('demo.admin.a@example.test');
  await page.locator('#login-password').fill(seedPassword);
  await page.locator('form .auth-primary').click();
  await page.waitForURL(/\/admin(?:[/?#]|$)/);
  // No login screenshot, trace or credential logging.
}

async function settle(page: Page) {
  await page.waitForLoadState('networkidle', { timeout: 10_000 }).catch(() => undefined);
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(400);
}

for (const locale of ['en', 'th'] as const) {
  test(`audit r3 action names (${locale})`, async ({ page }, info) => {
    test.skip(process.env.REVIEW_TOPIC !== topic || info.project.name !== 'desktop');
    test.setTimeout(10 * 60_000);
    const dir = process.env.REVIEW_DIR!;
    mkdirSync(join(dir, 'desktop'), { recursive: true });
    const errors: string[] = [];
    page.on('pageerror', e => errors.push(String(e.message).slice(0, 200)));
    await pinAdminLook(page, 'on');
    await page.setViewportSize(SIZES[0]);
    await signIn(page, locale);
    let n = locale === 'en' ? 0 : 10;
    for (const size of SIZES) {
      await page.setViewportSize(size);
      for (const [what, path] of [['filter', '/admin/audit'], ['older-key link', '/admin/audit?action=session.booked']] as const) {
        await page.goto(path, { timeout: 60_000 });
        await expect(page.locator('#main-content')).toBeVisible({ timeout: 30_000 });
        await settle(page);
        const more = page.locator('details.admin-audit-more');
        if (await more.count() && !await more.evaluate(el => (el as HTMLDetailsElement).open)) await more.locator('summary').click();
        const select = page.locator('#main-content form select').first();
        await select.waitFor({ timeout: 15_000 });
        const options = await select.locator('option').evaluateAll(els => els.map(el => ({ value: (el as HTMLOptionElement).value, label: (el.textContent ?? '').trim() })));
        const chosen = await select.evaluate(el => { const s = el as HTMLSelectElement; return { value: s.value, label: s.selectedOptions[0]?.textContent?.trim() ?? '' }; });
        const problems: string[] = [];
        const real = options.filter(o => o.value);
        const raw = real.filter(o => !o.label || o.label === o.value || /^[a-z_]+(\.[a-z_]+)?$/.test(o.label));
        if (raw.length) problems.push(`raw keys shown: ${raw.map(o => o.label || o.value).join(', ')}`);
        const seen = new Map<string, string[]>();
        for (const o of real) seen.set(o.label, [...(seen.get(o.label) ?? []), o.value]);
        const twice = [...seen].filter(([, v]) => v.length > 1);
        if (twice.length) problems.push(`one name for two actions: ${twice.map(([l, v]) => `"${l}" = ${v.join(' + ')}`).join('; ')}`);
        if (what === 'filter') {
          const legacy = real.filter(o => LEGACY.includes(o.value));
          if (legacy.length) problems.push(`older-only keys offered: ${legacy.map(o => o.value).join(', ')}`);
        } else {
          const want = locale === 'en' ? 'Meeting booked (older record)' : 'จองคาบเรียน (บันทึกเก่า)';
          if (chosen.value !== 'session.booked' || chosen.label !== want) problems.push(`older key link shows "${chosen.label}" (${chosen.value}), expected "${want}"`);
        }
        const sideways = await page.evaluate(() => Math.max(0, document.documentElement.scrollWidth - innerWidth));
        if (sideways > 1) problems.push(`sideways page scroll ${sideways}px`);
        if (errors.length) problems.push(`page errors: ${errors.join(' | ')}`);
        errors.length = 0;
        n += 1;
        const nn = String(n).padStart(2, '0');
        const base = `desktop/${locale}-${nn}-${what.replace(/[^a-z0-9]+/gi, '-')}-${size.width}`;
        await select.scrollIntoViewIfNeeded().catch(() => undefined);
        await page.mouse.move(0, 0);
        await page.screenshot({ path: join(dir, `${base}.png`), animations: 'disabled' }).catch(() => undefined);
        if (what === 'filter') {
          // The option list as a picture: drawn in the browser only, then removed.
          await page.evaluate(({ list, title }) => {
            const panel = document.createElement('div');
            panel.id = 'relief-option-panel';
            panel.setAttribute('style', 'position:fixed;inset:0;z-index:99999;overflow:auto;background:#fff;color:#111;font:13px/1.35 system-ui,sans-serif;padding:12px 16px');
            const h = document.createElement('div'); h.textContent = title; h.setAttribute('style', 'font-weight:700;margin-bottom:8px'); panel.append(h);
            const cols = document.createElement('ol'); cols.setAttribute('style', `columns:${innerWidth > 900 ? 4 : 1};column-gap:24px;margin:0;padding-left:28px`);
            for (const o of list) { const li = document.createElement('li'); li.textContent = o.label; cols.append(li); }
            panel.append(cols); document.body.append(panel);
          }, { list: real, title: `${locale === 'en' ? 'Action filter, every choice' : 'ตัวกรองการกระทำ ทุกตัวเลือก'} (${real.length})` });
          await page.screenshot({ path: join(dir, `${base}-options.png`), fullPage: false }).catch(() => undefined);
          const tall = await page.evaluate(() => { const p = document.getElementById('relief-option-panel')!; return p.scrollHeight; });
          if (tall > size.height) {
            await page.setViewportSize({ width: size.width, height: Math.min(tall + 24, 9000) });
            await page.screenshot({ path: join(dir, `${base}-options.png`) }).catch(() => undefined);
            await page.setViewportSize(size);
          }
          await page.evaluate(() => document.getElementById('relief-option-panel')?.remove());
        }
        const ok = problems.length === 0;
        appendFileSync(join(dir, 'checks.jsonl'), `${JSON.stringify({ gate: topic, old: OLD, id: `${locale}-${nn}`, what, size: `${size.width}x${size.height}`, ok, problems, count: real.length, chosen, options: real })}\n`);
        appendFileSync(join(dir, 'manifest.jsonl'), `${JSON.stringify({ id: `${locale}-${nn}`, title: `${nn} · Audit ${what} · ${size.width}x${size.height} · ${locale === 'en' ? 'English' : 'ไทย'}`, check: `${real.length} actions; ${ok ? 'as expected' : `PROBLEM ${problems.join('; ')}`}`, project: 'desktop', file: `${base}.png` })}\n`);
        if (!OLD) expect.soft(problems, `${locale}-${nn} ${what}`).toEqual([]);
      }
    }
  });
}
