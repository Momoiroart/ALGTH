import { test, expect, type Locator, type Page, type TestInfo } from '@playwright/test';
import { appendFileSync, mkdirSync, readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { openSignIn } from '../support/sign-in';
import { pinAdminLook } from '../support/admin-look';
import { seedPassword } from '../support/local-db';
import { capture } from './support';

// A1 only. No SQL fixtures, account creation, fee writes or learning writes.
// Run with playwright.sleep1109.config.ts: a freshly built local CSP candidate.
// Screenshots are evidence awaiting separate image inspection, not automatic visual acceptance.
// Never retain automatic login-failure screenshots, videos or traces.
test.use({ screenshot: 'off', video: 'off', trace: 'off' });
type Locale = 'en' | 'th';
type Theme = 'light' | 'dark';
const topic = 'sleep1109-admin-a1';
const scope = 'Local synthetic account; live sign-in and reads. Staff theme follows this browser’s emulated device color scheme; no profile preference is written. History two-step refusal is retained when present; no mocked history data or access bypass. Browser emulation, not hosted or physical-device evidence. ภาพจากบัญชีสาธิตในเครื่อง ไม่ใช่ข้อมูลจริงหรือหลักฐานระบบออนไลน์';

function record(info: TestInfo, data: Record<string, unknown>) {
  if (!process.env.REVIEW_DIR) throw new Error('REVIEW_DIR is required');
  mkdirSync(process.env.REVIEW_DIR, { recursive: true });
  appendFileSync(join(process.env.REVIEW_DIR, 'a1-checks.jsonl'), `${JSON.stringify({ project: info.project.name, ...data })}\n`);
}

async function localSignIn(page: Page, locale: Locale, role: 'admin' | 'teacher' | 'parent' | 'student', info: TestInfo) {
  await openSignIn(page);
  expect(new URL(page.url()).hostname, 'Never enter demo credentials into a hosted page').toBe('127.0.0.1');
  await page.locator('.language-switch select').selectOption(locale);
  const choice = page.locator('.auth-kind button').nth(role === 'student' ? 0 : 1);
  record(info, { kind: 'login-choice', role, locale, label: await choice.innerText() });
  await choice.click();
  await page.locator('#login-identifier').fill(role === 'student' ? 'demo.student.ready' : `demo.${role}.a@example.test`);
  await page.locator('#login-password').fill(seedPassword);
  await page.locator('form .auth-primary').click();
  await page.waitForURL(new RegExp(`/${role === 'admin' ? 'admin' : role === 'teacher' ? 'teach' : role === 'parent' ? 'family' : 'learn'}(?:[/?#]|$)`));
  // No login screenshot, trace or credential logging.
}

async function theme(page: Page, value: Theme) {
  // Staff follow the device. Do not race ThemeSync with a review-only DOM override.
  await page.emulateMedia({ colorScheme: value });
  await expect(page.locator('html')).toHaveAttribute('data-theme', value);
}

async function keyboardFocus(page: Page, control: Locator) {
  await page.keyboard.press('Tab');
  await control.focus();
  await expect(control).toBeFocused();
  expect(await control.evaluate(el => el.matches(':focus-visible')), 'Keyboard focus must be visible').toBe(true);
}

async function servedBuild(page: Page, info: TestInfo) {
  const build = process.env.SLEEP1109_BUILD_DIR;
  if (!build) throw new Error('Isolated build directory is required');
  const response = await page.request.get('/');
  expect(response.ok()).toBe(true);
  const html = await response.text();
  const assets = [...new Set([...html.matchAll(/(?:src|href)="(\/assets\/[^"?#]+\.(?:js|css))"/g)].map(match => match[1]))];
  expect(assets.length).toBeGreaterThan(1);
  const hashes = [];
  for (const asset of assets) {
    expect(asset).toMatch(/^\/assets\/[a-zA-Z0-9_.-]+\.(?:js|css)$/);
    const fetched = await page.request.get(asset);
    expect(fetched.ok()).toBe(true);
    const bytes = await fetched.body();
    expect(bytes.equals(readFileSync(join(build, asset.slice(1))))).toBe(true);
    hashes.push({ path: asset, sha256: createHash('sha256').update(bytes).digest('hex'), bytes: bytes.length });
  }
  record(info, { kind: 'served-build', assets: hashes, scope: 'Entry HTML JS/CSS references fetched over loopback and matched byte-for-byte to isolated build; not every lazy chunk.' });
}

async function inspectBounds(control: Locator) {
  await control.scrollIntoViewIfNeeded();
  await expect(control).toBeVisible();
  const facts = await control.evaluate(el => {
    const box = el.getBoundingClientRect();
    const center = document.elementFromPoint(box.left + box.width / 2, box.top + box.height / 2);
    return {
      left: box.left, right: box.right, top: box.top, bottom: box.bottom,
      width: box.width, height: box.height,
      inViewport: box.left >= -1 && box.right <= innerWidth + 1 && box.top >= -1 && box.bottom <= innerHeight + 1,
      centerReachable: !!center && (el === center || el.contains(center)),
      pageOverflow: document.documentElement.scrollWidth - innerWidth,
    };
  });
  expect(facts.pageOverflow, 'No sideways page scrolling').toBeLessThanOrEqual(1);
  expect(facts.inViewport, 'Important control is inside viewport').toBe(true);
  expect(facts.centerReachable, 'Important control is not under fixed navigation').toBe(true);
  return facts;
}

async function shot(page: Page, info: TestInfo, locale: Locale, mode: Theme, id: string, title: string, check: string, control: Locator) {
  await theme(page, mode);
  await keyboardFocus(page, control);
  const facts = await inspectBounds(control);
  await page.mouse.move(0, 0);
  await page.evaluate(() => document.fonts.ready);
  await expect(page.locator('html')).toHaveAttribute('data-theme', mode);
  const renderedTheme = await page.evaluate(() => ({ mode: document.documentElement.dataset.theme, background: getComputedStyle(document.body).backgroundColor, colorScheme: matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light' }));
  record(info, { kind: 'rendered-theme', id, locale, theme: mode, renderedTheme });
  await capture(page, info, { id: `${id}-${locale}-${mode}`, title: `${title} · ${locale.toUpperCase()} · ${mode}`, check: `${check} ${scope}`, fullPage: false });
  record(info, { kind: 'capture', id, locale, theme: mode, viewport: page.viewportSize(), facts, visualInspection: 'PENDING' });
}

for (const locale of ['en', 'th'] as const) for (const mode of ['light', 'dark'] as const) {
  test(`${locale} ${mode}: A1 navigation, Calendar and History states`, async ({ page }, info) => {
    test.skip(process.env.REVIEW_TOPIC !== topic);
    test.setTimeout(180_000);
    expect(new URL(String(info.project.use.baseURL)).hostname).toBe('127.0.0.1');
    await pinAdminLook(page, 'on');
    record(info, { kind: 'capture-source', sha256: createHash('sha256').update(readFileSync(fileURLToPath(import.meta.url))).digest('hex') });
    await page.emulateMedia({ colorScheme: mode });
    await localSignIn(page, locale, 'admin', info);
    await theme(page, mode);
    if (locale === 'en' && mode === 'light') await servedBuild(page, info);

    const navPay = page.locator('.app-navigation a[href="/admin/pay"]');
    if (!await navPay.isVisible()) await page.locator('.admin-v2-menu-toggle').click();
    await expect(navPay.locator('svg.lucide-coins')).toBeVisible();
    await navPay.focus();
    await shot(page, info, locale, mode, '01-admin-navigation', 'Pay navigation / เมนูค่าตอบแทน',
      'Look at the focused Pay link. Expected: currency-neutral Coins icon, readable label and focus ring. ดูไอคอนเหรียญ ข้อความเมนู และเส้นแสดงโฟกัส', navPay);

    await page.goto('/admin/calendar');
    await theme(page, mode);
    const views = page.locator('.calendar-view-options');
    const filters = page.locator('.admin-calendar-tools > button');
    await expect(views).toBeVisible();
    // Exercise both board families affected by the shared <=700px selector.
    for (const [index, id] of [[0, 'day'], [1, 'week'], [2, 'month']] as const) {
      await views.locator('button').nth(index).click();
      await expect(views.locator('button').nth(index)).toHaveAttribute('aria-pressed', 'true');
      await inspectBounds(filters);
      const boxes = await Promise.all([views.boundingBox(), filters.boundingBox()]);
      if ((page.viewportSize()?.width ?? 9999) <= 700) {
        expect(boxes[1]!.y, `${id}: filter follows the full-width view row`).toBeGreaterThanOrEqual(boxes[0]!.y + boxes[0]!.height - 1);
      }
      record(info, { kind: 'calendar-reflow', locale, theme: mode, view: id, boxes });
    }
    await views.locator('button').first().click();
    await shot(page, info, locale, mode, '02-calendar-controls', 'Calendar controls / ปุ่มมุมมองปฏิทิน',
      'Location: Admin → Calendar → Day. Expected: Day/Week/Month labels fit; Filters has its own phone row. ดูปุ่มวัน สัปดาห์ เดือน และตัวกรอง ต้องไม่ซ้อนหรือถูกตัด', filters);
    await filters.click();
    await expect(filters).toHaveAttribute('aria-expanded', 'true');
    const panelId = await filters.getAttribute('aria-controls');
    expect(panelId).toBeTruthy();
    const filterPanel = page.locator(`[id="${panelId}"]`);
    const firstFilter = filterPanel.locator('select').first();
    await firstFilter.focus();
    await shot(page, info, locale, mode, '03-calendar-filters', 'Open filters / เปิดตัวกรอง',
      'Expected: filter labels and focused selection remain readable. Escape closes filters and restores focus to their button. ดูชื่อช่องตัวกรองและโฟกัส กด Escape แล้วกลับไปที่ปุ่มตัวกรอง', firstFilter);
    await page.keyboard.press('Escape');
    await expect(filters).toHaveAttribute('aria-expanded', 'false');
    await expect(filters).toBeFocused();

    await page.goto('/admin/history?from=2026-05-01&to=2026-06-30');
    await theme(page, mode);
    const form = page.locator('.admin-history-form');
    const from = form.locator('input[name="from"]');
    const to = form.locator('input[name="to"]');
    const caption = form.locator('time').first();
    await expect(from).toHaveValue('2026-05-01');
    await expect(to).toHaveValue('2026-06-30');
    await expect(caption).toHaveText(locale === 'th' ? '1 พฤษภาคม 2569' : '1 May 2026');
    // A1-D1 (4b3a836b): the words line is an always-present <p id="<input>-date"> ("Chosen: <time>" / "No date chosen");
    // describedby points at that line, not at the <time>.
    const words = from.locator('..').locator('.admin-history-date-words');
    await expect(words).toContainText(locale === 'th' ? 'วันที่เลือก:' : 'Chosen:');
    await expect(from).toHaveAttribute('aria-describedby', new RegExp(`-help ${await words.getAttribute('id')}$`));
    await from.focus();
    await shot(page, info, locale, mode, '04-history-dates', 'History dates / วันที่ในประวัติ',
      'Expected: native date picker with a separate localized caption, Thai Buddhist year, no duplicate label. History may retain its legitimate two-step requirement. ดูคำอธิบายวันที่ไทย พ.ศ. และช่องวันที่เดิม ไม่ข้ามการยืนยันตัวตน', from);

    await from.fill('2026-05-09');
    await expect(caption).toHaveText(locale === 'th' ? '9 พฤษภาคม 2569' : '9 May 2026');
    await form.locator('button[type="submit"]').click();
    await expect(page).toHaveURL(/from=2026-05-09/);
    await expect(from).toHaveValue('2026-05-09');
    await shot(page, info, locale, mode, '05-history-date-edited', 'Edited range / แก้ไขช่วงวันที่',
      'Expected: edited caption matches 9 May; submitted URL remains ISO 2026-05-09. ดูวันที่ที่แก้ไขและช่วงค้นหา ต้องตรงกันและไม่เลื่อนวัน', from);
    await page.goBack();
    await expect(from).toHaveValue('2026-05-01');
    await expect(caption).toHaveText(locale === 'th' ? '1 พฤษภาคม 2569' : '1 May 2026');
    await theme(page, mode);
    await from.fill('');
    await expect(from.locator('..').locator('time')).toHaveCount(0);
    await expect(words).toHaveText(locale === 'th' ? 'ยังไม่ได้เลือกวันที่' : 'No date chosen');
    await expect(from).toHaveAttribute('aria-describedby', new RegExp(`-help ${await words.getAttribute('id')}$`));
    expect(await from.evaluate(el => (el as HTMLInputElement).validity.valueMissing)).toBe(true);
    await shot(page, info, locale, mode, '06-history-date-empty', 'Empty date / ล้างวันที่',
      'Expected: empty required date has no stale caption; second date remains intact. Native validation prevents submission. ดูช่องวันที่ว่าง ต้องไม่มีคำอธิบายวันที่เก่าค้างอยู่', from);
  });
}

for (const role of ['teacher', 'parent', 'student'] as const) test(`${role}: retained local role landing and admin boundary`, async ({ page }, info) => {
  test.skip(process.env.REVIEW_TOPIC !== topic || info.project.name === 'tablet');
  await localSignIn(page, 'en', role, info);
  const landing = new URL(page.url()).pathname;
  if (role === 'teacher') await expect(page.locator('.app-navigation a[href="/teach/income"] svg.lucide-receipt')).toBeVisible();
  await page.goto('/admin/history');
  await expect(page.locator('.admin-history')).toHaveCount(0);
  // RoleGate renders an explicit refusal in place; it does not redirect.
  await expect(page.locator('.auth-state h1')).toHaveText('This space is not available');
  await expect(page).toHaveURL(/\/admin\/history/);
  record(info, { kind: 'role-boundary', role, landing, finalPath: new URL(page.url()).pathname, scope: 'Client navigation boundary and live local sign-in only; not a database RLS test.' });
});
