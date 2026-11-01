import { test, expect, type Page, type TestInfo } from '@playwright/test';
import { appendFileSync, mkdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { signIn, settle, type Locale } from './calendar-review-helpers';
import { capture } from './support';

// Hotfix gate HOTFIX-D (Relief, 1 Nov; OWNER APPROVAL "Same hotfix, before push"): the Owner saw dark-mode text that
// was hard or impossible to read (the lesson topic, the simulator output, and more). Run with playwright.csp.config.ts
// (the production build with the hosted headers). Each page and state is measured twice with tests/review/contrast-audit.js
// (every visible text run against the colours behind it: 4.5:1, large text 3:1), once light and once dark, in the same
// state on the same page, so a dark-only failure is a dark-mode defect and a failure in both themes is reported apart.
// Staff and parents follow the device scheme; the student is set to "Same as device" on /learn/me for the run and put back
// to their own setting after. Celebration and the hosted-only data are left to the hosted re-check.
// DARK_LOCALES (default th,en) and DARK_PAGES (comma page keys) narrow a run.

const SRC = readFileSync(join(process.cwd(), 'tests/review/contrast-audit.js'), 'utf8');
const LOCALES = (process.env.DARK_LOCALES || 'th,en').split(',') as Locale[];
const LESSON = (id: string) => `/learn/lesson/${id}`;
const RUN = /^(Run|รัน)$/;
const FAST = /^(Skip to the end|ข้ามไปตอนจบ|Run to the end|รันจนจบ)/;
const AGAIN = /^(Answer again|ตอบอีกครั้ง|Try again|ลองอีกครั้ง)/;
const CHECK = /^(Check|ตรวจ)/;
type Act = 'none' | 'blocks' | 'predict' | 'luau';
type Spot = { key: string; path: string; name: string; act: Act; keys?: string };
const STUDENT: Spot[] = [
  { key: 'home', path: '/learn', name: 'Student home', act: 'none' },
  { key: 'blockly1', path: LESSON('f1600000-0000-4000-8000-000000000101'), name: 'HKICO Blockly 1', act: 'blocks' },
  { key: 'scratch1', path: LESSON('f1700000-0000-4000-8000-000000000101'), name: 'HKICO Scratch 1', act: 'blocks' },
  { key: 'hkpy1', path: LESSON('f1500000-0000-4000-8000-000000000101'), name: 'HKICO Python 1', act: 'predict', keys: 'hkico-py1-l1' },
  { key: 'posnpy1', path: LESSON('f1310000-0000-4000-8000-000000000101'), name: 'POSN Python 1', act: 'predict', keys: 'posn-py1-l1' },
  { key: 'luau2', path: LESSON('f1100000-0000-4000-8000-000000000002'), name: 'Luau 2', act: 'luau' },
  { key: 'trace3', path: LESSON('f1300000-0000-4000-8000-000025600003'), name: 'POSN trace 3', act: 'none' },
];
const STAFF: (Spot & { user: string })[] = [
  { key: 'teach', path: '/teach', name: 'Teacher home', act: 'none', user: 'demo.teacher.a@example.test' },
  { key: 'family', path: '/family', name: 'Parent home', act: 'none', user: 'demo.parent.a@example.test' },
  { key: 'admin', path: '/admin', name: 'Admin home', act: 'none', user: 'demo.admin.a@example.test' },
];
const only = (spots: Spot[]) => process.env.DARK_PAGES ? spots.filter(s => process.env.DARK_PAGES!.split(',').includes(s.key)) : spots;

type Fail = { sel: string; text: string; ratio: number; need: number; fg: string; bg: string; px: number; svg: boolean; count: number };
type Audit = { theme: string | null; measured: number; fails: Fail[] };
const same = (f: Fail) => `${f.sel}|${f.text.slice(0, 24)}`;
const line = (f: Fail) => `${f.ratio}/${f.need} ${f.fg} on ${f.bg} "${f.text.slice(0, 40)}" ${f.sel.split(' > ').pop()}`;

async function audit(page: Page): Promise<Audit> {
  await page.evaluate(SRC);
  const res = await page.evaluate(() => {
    const r = (window as unknown as { __reliefContrast: () => Audit & { all?: unknown } }).__reliefContrast();
    delete r.all;
    document.querySelectorAll('[data-relief-c],[data-relief-m]').forEach(e => { e.removeAttribute('data-relief-c'); e.removeAttribute('data-relief-m'); });
    return r;
  });
  return res;
}
/** Switches the device scheme and waits for the page to follow it. */
async function scheme(page: Page, dark: boolean) {
  await page.emulateMedia({ colorScheme: dark ? 'dark' : 'light' });
  const ok = await page.waitForFunction(want => document.documentElement.dataset.theme === want, dark ? 'dark' : 'light', { timeout: 8_000 }).then(() => true, () => false);
  await page.waitForTimeout(500);
  return ok;
}
async function press(page: Page, scope: string, name: RegExp, wait: number) {
  const button = page.locator(scope).getByRole('button', { name }).locator('visible=true').first();
  if (!await button.isVisible().catch(() => false) || !await button.isEnabled().catch(() => false)) return false;
  await button.click({ timeout: 10_000 }).catch(() => undefined);
  await page.waitForTimeout(wait);
  return true;
}
/** The state with output on screen: blocks Run and Skip to the end; a Python lesson's first step (what does it print?)
 *  answered with the key and checked, which shows the program's output; Luau's Run. */
async function act(page: Page, spot: Spot) {
  const how = spot.act;
  if (how === 'blocks') { const ran = await press(page, '.py-player', RUN, 2500); await press(page, '.py-player', FAST, 2000); return ran ? 'after Run' : ''; }
  if (how === 'predict') {
    const key = JSON.parse(readFileSync(join(process.cwd(), 'courses/posn/pysteps-keys', `${spot.keys}.json`), 'utf8'));
    const letters = String(key.answers.predict).split(',');
    await press(page, '#main-content', AGAIN, 500);
    const items = page.locator('.py-choice > ul > li');
    for (let k = 0; k < await items.count(); k++) {
      const on = (await items.nth(k).getAttribute('data-picked')) !== null;
      if (letters.includes('abcde'[k]) !== on) { await items.nth(k).locator('label').click({ timeout: 5_000 }).catch(() => undefined); await page.waitForTimeout(150); }
    }
    if (!await press(page, '.pc-run-row, .py-bar, .py-actions, .py-tasknav', CHECK, 1500)) return '';
    await page.locator('.py-tray .py-verdict[data-verdict]').first().waitFor({ timeout: 20_000 }).catch(() => undefined);
    if (!await press(page, '.py-player', FAST, 6000)) await press(page, '.py-player', RUN, 6000);
    return 'after Check (output shown)';
  }
  if (how === 'luau') {
    const run = page.locator('.luau-editor-actions > button:first-child, .luau-mobile-run').locator('visible=true').first();
    if (!await run.isVisible().catch(() => false)) return '';
    await run.click({ timeout: 10_000 }).catch(() => undefined);
    await page.waitForTimeout(8000);
    return 'after Run';
  }
  return '';
}

async function both(page: Page, info: TestInfo, locale: Locale, spot: Spot, state: string) {
  const dir = process.env.REVIEW_DIR!;
  mkdirSync(dir, { recursive: true });
  const width = page.viewportSize()!.width;
  const tag = `${locale}-${spot.key}${state ? '-run' : ''}-${width}`;
  const light = (await scheme(page, false), await audit(page));
  await capture(page, info, { id: `${tag}-light`, fullPage: false, title: `${spot.name}${state ? ` · ${state}` : ''} · light · ${width}px · ${locale === 'en' ? 'English' : 'ไทย'}`,
    check: `Expected: all text readable (4.5:1, large 3:1). Light: ${light.fails.length ? `${light.fails.length} low (${light.fails.slice(0, 3).map(line).join('; ')})` : 'none low'}` }).catch(() => undefined);
  const followed = await scheme(page, true);
  const dark = await audit(page);
  const lightKeys = new Set(light.fails.map(same));
  const darkOnly = dark.fails.filter(f => !lightKeys.has(same(f)));
  const bothThemes = dark.fails.filter(f => lightKeys.has(same(f)));
  await capture(page, info, { id: `${tag}-dark`, fullPage: false, title: `${spot.name}${state ? ` · ${state}` : ''} · dark · ${width}px · ${locale === 'en' ? 'English' : 'ไทย'}`,
    check: `Expected: in dark, every text run readable (4.5:1, large 3:1). Result: ${!followed ? 'PROBLEM the page did not turn dark; ' : ''}${darkOnly.length ? `PROBLEM ${darkOnly.length} dark-only low: ${darkOnly.slice(0, 6).map(line).join('; ')}` : 'as expected, no dark-only low text'}${bothThemes.length ? ` (also low in light, not a dark defect: ${bothThemes.length})` : ''}` }).catch(() => undefined);
  appendFileSync(join(dir, 'checks.jsonl'), `${JSON.stringify({ gate: 'hotfix-dark', locale, page: spot.key, path: spot.path, state: state || 'open', size: width,
    themeFollowed: followed, measuredLight: light.measured, measuredDark: dark.measured, darkOnly, bothThemes, lightOnly: light.fails.filter(f => !new Set(dark.fails.map(same)).has(same(f))) })}\n`);
  expect.soft(followed, `${locale} ${spot.name} ${state}: turned dark`).toBe(true);
  expect.soft(darkOnly.map(line), `${locale} ${spot.name} ${state || 'open'}: dark-only low text`).toEqual([]);
}
async function visit(page: Page, info: TestInfo, locale: Locale, spot: Spot) {
  await page.emulateMedia({ colorScheme: 'light' });
  await page.goto(spot.path, { timeout: 60_000 });
  await expect(page.locator('#main-content')).toBeVisible();
  await expect(page.locator('.data-state[data-loading]')).toHaveCount(0, { timeout: 30_000 }).catch(() => undefined);
  await settle(page);
  for (let i = 0; i < 3 && await page.locator('.page-tour').count(); i++) { await page.keyboard.press('Escape'); await page.waitForTimeout(300); }
  await both(page, info, locale, spot, '');
  const state = await act(page, spot);
  if (state) await both(page, info, locale, spot, state);
}

/** The student's own light/dark setting on /learn/me: real select and Save clicks, as the student would. */
async function studentMode(page: Page, mode?: string) {
  await page.goto('/learn/me', { timeout: 60_000 });
  await settle(page);
  const form = page.locator('.theme-preferences form', { has: page.locator('option[value="system"]') }).first();
  const select = form.locator('select');
  await select.waitFor({ timeout: 20_000 });
  const was = await select.inputValue();
  if (mode && mode !== was) {
    await select.selectOption(mode);
    await form.locator(':scope > button').click();
    await expect(form.locator('[role=status]')).not.toBeEmpty({ timeout: 20_000 });
  }
  return was;
}

for (const locale of LOCALES) {
  test(`hotfix dark · student · ${locale}`, async ({ page }, info) => {
    await signIn(page, locale, 'demo.qa.all');
    const was = await studentMode(page, 'system');
    try {
      for (const spot of only(STUDENT)) await visit(page, info, locale, spot);
    } finally {
      await page.emulateMedia({ colorScheme: 'light' });
      await studentMode(page, was);
    }
  });
  for (const spot of only(STAFF) as typeof STAFF) {
    test(`hotfix dark · ${spot.key} · ${locale}`, async ({ page }, info) => {
      await signIn(page, locale, spot.user);
      await visit(page, info, locale, spot);
    });
  }
}
