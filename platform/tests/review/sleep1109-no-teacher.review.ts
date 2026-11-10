import { test, expect, type Page, type TestInfo } from '@playwright/test';
import { appendFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { openSignIn } from '../support/sign-in';
import { pinAdminLook } from '../support/admin-look';
import { seedPassword } from '../support/local-db';

// Relief 37a picture (Owner 10 Nov 07:22: "Show it as a deck picture, no data change"): the Today page's "No teacher"
// card, EN and TH, 1440x900 and 390x844, as Admin A. Local synthetic accounts only.
//  Part A (as it is): /admin/today with the real seeded rows, which today read "All clear".
//  Part N (the card): the browser's read of the sessions table is answered with the real rows, except that one of today's
//    scheduled meetings has teacher_id null. Nothing reaches the database: every non-GET call is answered in the browser.
// Run from platform/: $env:REVIEW_TOPIC='sleep1109-no-teacher'; $env:REVIEW_DIR='<pack>'; $env:PW_PORT='5180';
//   npx playwright test -c playwright.sleep1109.config.ts tests/review/sleep1109-no-teacher.review.ts --project=desktop --workers=1

type Locale = 'en' | 'th';
const topic = 'sleep1109-no-teacher';
const SIZES = [{ width: 1440, height: 900 }, { width: 390, height: 844 }] as const;
const dir = () => process.env.REVIEW_DIR!;
const log = (row: object) => appendFileSync(join(dir(), 'checks.jsonl'), `${JSON.stringify({ gate: topic, ...row })}\n`);
const bangkokDay = (iso: string) => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Bangkok' }).format(new Date(iso));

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
  await page.locator('.school-today-band:not([data-state="loading"])').first().waitFor({ timeout: 20_000 }).catch(() => undefined);
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(400);
}

async function shot(page: Page, info: TestInfo, locale: Locale, id: string, title: string, expected: string, problems: string[], errors: string[]) {
  const { width, height } = page.viewportSize()!;
  if (errors.length) problems.push(`page errors: ${errors.join(' | ')}`);
  errors.length = 0;
  const name = `${id}-${locale}-${width}`;
  const file = `${info.project.name}/${name}.png`;
  mkdirSync(join(dir(), info.project.name), { recursive: true });
  await page.mouse.move(0, 0);
  await page.screenshot({ path: join(dir(), file), animations: 'disabled' });
  const card = page.locator('.school-today-issue[data-kind="cover"]').first();
  if (id.startsWith('n') && await card.count()) await card.screenshot({ path: join(dir(), `${info.project.name}/${name}-card.png`), animations: 'disabled' }).catch(() => undefined);
  const check = `Expected: ${expected}. Result: ${problems.length ? `PROBLEM ${problems.join('; ')}` : 'as expected'}`;
  appendFileSync(join(dir(), 'manifest.jsonl'), `${JSON.stringify({ id: name, title: `${title} · ${width}x${height} · ${locale === 'en' ? 'English' : 'ไทย'}`, check, project: info.project.name, file })}\n`);
  log({ shot: name, locale, size: `${width}x${height}`, ok: problems.length === 0, problems, file });
  expect.soft(problems, name).toEqual([]);
}

for (const locale of ['en', 'th'] as const) {
  test(`37a No-teacher card on Today (${locale})`, async ({ page }, info) => {
    test.skip(process.env.REVIEW_TOPIC !== topic || info.project.name !== 'desktop');
    test.setTimeout(10 * 60_000);
    mkdirSync(dir(), { recursive: true });
    const errors: string[] = [];
    page.on('pageerror', e => errors.push(String(e.message).slice(0, 200)));
    const writes: string[] = [];
    await pinAdminLook(page, 'on');
    await page.setViewportSize(SIZES[0]);
    await signIn(page, locale);

    // Part A: as it is.
    for (const size of SIZES) {
      await page.setViewportSize(size);
      await page.goto('/admin/today'); await settle(page);
      const band = await page.locator('.school-today-band').first().getAttribute('data-state');
      const sideways = await page.evaluate(() => Math.max(0, document.documentElement.scrollWidth - innerWidth));
      const problems = sideways ? [`sideways ${sideways}px`] : [];
      log({ part: 'A', locale, band });
      await shot(page, info, locale, 'a1-today-as-is', 'Today as it is now (seeded data)', 'the real Today page; the band reads all clear or lists what needs the admin', problems, errors);
    }

    // Part N: one of today's meetings has no teacher, in the browser only. The seed has no meetings on this weekday, so the
    // nearest seeded day with scheduled meetings is shown as today (whole days moved, times kept), then one meeting that
    // starts later today loses its teacher. Reads that are RPCs pass through; every write is answered in the browser.
    const READ_RPC = /\/rpc\/(platform_health|list_|get_|my_)/;
    const DAY = 86_400_000;
    let picked: { id: string; starts_at: string; from: string } | null = null;
    let shiftDays: number | null = null;
    await page.route('**/rest/v1/**', async route => {
      const req = route.request();
      const isRpc = /\/rest\/v1\/rpc\//.test(req.url());
      if (!['GET', 'HEAD'].includes(req.method()) && !(isRpc && READ_RPC.test(req.url()))) {
        writes.push(`${req.method()} ${new URL(req.url()).pathname.replace('/rest/v1/', '')}`);
        return route.fulfill({ status: isRpc ? 200 : 204, contentType: 'application/json', body: isRpc ? 'null' : '' });
      }
      if (!/\/rest\/v1\/sessions\?/.test(req.url())) return route.continue();
      const res = await route.fetch();
      const rows = await res.json().catch(() => null);
      if (Array.isArray(rows)) {
        const today = bangkokDay(new Date().toISOString());
        const dayMs = (d: string) => Date.parse(`${d}T00:00:00Z`);
        const scheduled = rows.filter(r => r && r.status === 'scheduled' && typeof r.starts_at === 'string');
        if (shiftDays === null) {
          const days = [...new Set(scheduled.filter(r => r.teacher_id).map(r => bangkokDay(r.starts_at)))]
            .sort((a, b) => Math.abs(dayMs(a) - dayMs(today)) - Math.abs(dayMs(b) - dayMs(today)) || dayMs(b) - dayMs(a));
          if (days.length) shiftDays = Math.round((dayMs(today) - dayMs(days[0])) / DAY);
        }
        if (shiftDays) for (const r of rows) {
          if (!r || typeof r.starts_at !== 'string' || bangkokDay(r.starts_at) !== bangkokDay(new Date(Date.parse(today) - shiftDays * DAY + 12 * 3_600_000).toISOString())) continue;
          r.starts_at = new Date(Date.parse(r.starts_at) + shiftDays * DAY).toISOString();
          if (typeof r.ends_at === 'string') r.ends_at = new Date(Date.parse(r.ends_at) + shiftDays * DAY).toISOString();
        }
        const todays = rows.filter(r => r && r.status === 'scheduled' && typeof r.starts_at === 'string' && bangkokDay(r.starts_at) === today && (r.teacher_id || (picked && String(r.id) === picked.id)))
          .sort((a, b) => Date.parse(a.starts_at) - Date.parse(b.starts_at));
        const target = (picked && todays.find(r => String(r.id) === picked!.id)) ?? todays.find(r => Date.parse(r.starts_at) > Date.now()) ?? todays[0];
        if (target) { picked = { id: String(target.id), starts_at: target.starts_at, from: `${shiftDays ?? 0} days moved` }; target.teacher_id = null; }
      }
      return route.fulfill({ response: res, body: JSON.stringify(rows) });
    });
    for (const size of SIZES) {
      await page.setViewportSize(size);
      await page.goto('/admin/today'); await settle(page);
      const problems: string[] = [];
      if (!picked) problems.push('no scheduled meeting today to show without a teacher');
      const card = page.locator('.school-today-issue').filter({ hasText: locale === 'en' ? /No teacher/ : /ยังไม่มีครู/ });
      if (!(await card.count())) problems.push('no "No teacher" card');
      const sideways = await page.evaluate(() => Math.max(0, document.documentElement.scrollWidth - innerWidth));
      if (sideways) problems.push(`sideways ${sideways}px`);
      // Audit r3 (GPT keepCodesWhole): a class code on a Today card stays on one line.
      const codes = await page.locator('.school-today-code').evaluateAll(els => els.map(el => ({ text: (el.textContent ?? '').trim(), lines: el.getClientRects().length })));
      const split = codes.filter(code => code.lines > 1);
      if (split.length) problems.push(`class code split over lines: ${split.map(code => code.text).join(', ')}`);
      if (await card.count()) await card.first().scrollIntoViewIfNeeded({ timeout: 5_000 }).catch(() => undefined);
      log({ part: 'N', locale, size: `${size.width}x${size.height}`, codes, picked, band: await page.locator('.school-today-band').first().getAttribute('data-state', { timeout: 5_000 }).catch(() => null),
        cardText: (await card.allInnerTexts()).join(' | ').replace(/\s+/g, ' ').slice(0, 300), writesAnswered: [...writes] });
      writes.length = 0;
      await shot(page, info, locale, 'n1-today-no-teacher', 'Today with one meeting that has no teacher (shown in the browser only, no data change)',
        locale === 'en' ? 'the band asks for the admin; a card reads "No teacher · <branch> <class>", the time, how many teachers are free, and the button to arrange cover'
          : 'แถบบอกว่ามีเรื่องต้องจัดการ มีการ์ด "ยังไม่มีครู · <สาขา> <ชั้นเรียน>" เวลา จำนวนครูที่ว่าง และปุ่มจัดครูแทน', problems, errors);
    }
    await page.unroute('**/rest/v1/**');
  });
}
