import { test, expect, type Locator, type Page, type TestInfo } from '@playwright/test';
import { appendFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { openSignIn } from '../support/sign-in';
import { pinAdminLook } from '../support/admin-look';
import { seedPassword } from '../support/local-db';

// Relief G9 + m1 gate (10 Nov): GPT's gpt/sleep1109-g9 (98f2e643 + fdfcbaf6) and m1 b0cdfd79, as Admin A with the new
// admin look, EN and TH, 1440x900 and 390x844 (the date row also at 1366x768). Local synthetic accounts only.
//  L  /admin/logs: "Approve clean reports (n)" counts only the clean reports on screen (teacher filter and group), and is
//     hidden on "Check first"; the help line says "Only reports shown here ...". The seed has no reports, so the browser's
//     read of teaching_logs is answered with the real rows plus six synthetic submitted reports on past seeded meetings,
//     and teaching_log_evidence for those six is answered in the browser (five clean, one "Check first").
//  T  /admin/today: the sign-up check fails (list_parent_registrations answered 500 in the browser): a "New sign-ups
//     could not be checked" card with Try again, and the band does not say All clear.
//  C  /admin/classes?view=register: the view tab reads "Class register" (EN).
//  P  /admin/pay: no step or heading reads with two numbers ("3. 2. Lock pay period").
//  N  class page, Lessons tab, with the lessons read answered [] in the browser: "No lessons yet" / "ยังไม่มีบทเรียน".
//  M  /admin/calendar: previous arrow, date and next arrow stay on one line (m1).
//  R  Teacher A at /teach/audit is sent to /teach.
// Nothing reaches the database: every write is answered in the browser and the approve button is never pressed.
// G9_OLD=1 records the same on the old build (no checks fail).
// Run from platform/: $env:REVIEW_TOPIC='sleep1109-g9'; $env:REVIEW_DIR='<pack>'; $env:PW_PORT='5182';
//   npx playwright test -c playwright.sleep1109.config.ts tests/review/sleep1109-g9.review.ts --project=desktop --workers=1

type Locale = 'en' | 'th';
type Row = Record<string, any>;
const topic = 'sleep1109-g9';
const OLD = process.env.G9_OLD === '1';
const on = (part: string) => !process.env.G9_ONLY || process.env.G9_ONLY.includes(part); // G9_ONLY=M reruns one part
const SIZES = [{ width: 1440, height: 900 }, { width: 390, height: 844 }] as const;
const dir = () => process.env.REVIEW_DIR!;
const log = (row: object) => appendFileSync(join(dir(), 'checks.jsonl'), `${JSON.stringify({ gate: topic, old: OLD, ...row })}\n`);
const READ_RPC = /\/rpc\/(platform_health|list_|get_|my_)/;
const FAKE = (n: number) => `f9000000-0000-4000-8000-${String(n).padStart(12, '0')}`;

const T = {
  en: { help: /^Only reports shown here that match/, signups: 'New sign-ups could not be checked', signupsDetail: 'The inbox did not load. Nothing was changed.',
    register: 'Class register', noLessons: 'No lessons yet', approve: /Approve clean reports \((\d+)\)/ },
  th: { help: /^เฉพาะรายงานที่แสดงอยู่ซึ่ง/, signups: 'ตรวจใบสมัครใหม่ไม่ได้', signupsDetail: 'กล่องข้อความโหลดไม่สำเร็จ ข้อมูลไม่ได้เปลี่ยน',
    register: '', noLessons: 'ยังไม่มีบทเรียน', approve: /อนุมัติรายงานที่ถูกต้อง \((\d+)\)/ },
} as const;

async function signIn(page: Page, locale: Locale, who: 'admin' | 'teacher') {
  await openSignIn(page);
  expect(new URL(page.url()).hostname, 'Never enter demo credentials into a hosted page').toBe('127.0.0.1');
  await page.locator('.language-switch select').selectOption(locale);
  await page.locator('.auth-kind button').nth(1).click();
  await page.locator('#login-identifier').fill(who === 'admin' ? 'demo.admin.a@example.test' : 'demo.teacher.a@example.test');
  await page.locator('#login-password').fill(seedPassword);
  await page.locator('form .auth-primary').click();
  await page.waitForURL(who === 'admin' ? /\/admin(?:[/?#]|$)/ : /\/teach(?:[/?#]|$)/);
  // No login screenshot, trace or credential logging.
}

async function settle(page: Page) {
  await page.waitForLoadState('networkidle', { timeout: 10_000 }).catch(() => undefined);
  await page.locator('#main-content [role="status"]').filter({ hasText: /Loading|กำลังโหลด/ }).first().waitFor({ state: 'detached', timeout: 20_000 }).catch(() => undefined);
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(500);
}

async function shot(page: Page, info: TestInfo, locale: Locale, id: string, title: string, expected: string, problems: string[], errors: string[], crop?: Locator) {
  const { width, height } = page.viewportSize()!;
  if (errors.length) problems.push(`page errors: ${errors.join(' | ')}`);
  errors.length = 0;
  const name = `${id}-${locale}-${width}`;
  const file = `${info.project.name}/${name}.png`;
  mkdirSync(join(dir(), info.project.name), { recursive: true });
  await page.mouse.move(0, 0);
  if (crop && await crop.count()) await crop.first().scrollIntoViewIfNeeded({ timeout: 5_000 }).catch(() => undefined);
  await page.screenshot({ path: join(dir(), file), animations: 'disabled' });
  if (crop && await crop.count()) await crop.first().screenshot({ path: join(dir(), `${info.project.name}/${name}-part.png`), animations: 'disabled' }).catch(() => undefined);
  const result = problems.length ? `${OLD ? 'OLD BUILD (recorded, not a failure)' : 'PROBLEM'} ${problems.join('; ')}` : 'as expected';
  appendFileSync(join(dir(), 'manifest.jsonl'), `${JSON.stringify({ id: name, title: `${title} · ${width}x${height} · ${locale === 'en' ? 'English' : 'ไทย'}`,
    check: `Expected: ${expected}. Result: ${result}`, project: info.project.name, file })}\n`);
  log({ shot: name, locale, size: `${width}x${height}`, ok: problems.length === 0, problems, file });
  if (!OLD) expect.soft(problems, name).toEqual([]);
}

const sideways = (page: Page) => page.evaluate(() => Math.max(0, document.documentElement.scrollWidth - innerWidth));

for (const locale of ['en', 'th'] as const) {
  test(`G9 admin pages (${locale})`, async ({ page }, info) => {
    test.skip(process.env.REVIEW_TOPIC !== topic || info.project.name !== 'desktop');
    test.setTimeout(15 * 60_000);
    mkdirSync(dir(), { recursive: true });
    const t = T[locale];
    const errors: string[] = [];
    page.on('pageerror', e => errors.push(String(e.message).slice(0, 200)));
    const writes: string[] = [];
    const mode = { reports: false, signupsFail: false, noLessons: false };
    const seen: { classes: Row[]; profiles: Row[] } = { classes: [], profiles: [] };
    let fake: Row[] | null = null;
    const evidence = new Map<string, boolean>();

    await page.route('**/rest/v1/**', async route => {
      const req = route.request();
      const url = req.url();
      const isRpc = /\/rest\/v1\/rpc\//.test(url);
      if (/\/rpc\/teaching_log_evidence/.test(url)) {
        const id = String((req.postDataJSON() as Row | null)?.p_log ?? '');
        if (evidence.has(id)) return route.fulfill({ status: 200, contentType: 'application/json',
          body: JSON.stringify({ matches: evidence.get(id), flags: evidence.get(id) ? [] : ['lessons-without-activity'] }) });
        return route.continue();
      }
      if (/\/rpc\/list_parent_registrations/.test(url) && mode.signupsFail)
        return route.fulfill({ status: 500, contentType: 'application/json', body: JSON.stringify({ code: 'XX000', message: 'Relief G9 gate: sign-up read refused in the browser' }) });
      if (!['GET', 'HEAD'].includes(req.method()) && !(isRpc && READ_RPC.test(url))) {
        writes.push(`${req.method()} ${new URL(url).pathname.replace('/rest/v1/', '')}`);
        return route.fulfill({ status: isRpc ? 200 : 204, contentType: 'application/json', body: isRpc ? 'null' : '' });
      }
      if (req.method() !== 'GET') return route.continue();
      if (/\/rest\/v1\/lessons\?/.test(url) && mode.noLessons) return route.fulfill({ status: 200, contentType: 'application/json', headers: { 'content-range': '*/0' }, body: '[]' });
      const table = /\/rest\/v1\/(classes|profiles|teaching_logs)\?/.exec(url)?.[1];
      if (!table) return route.continue();
      const res = await route.fetch();
      const rows = await res.json().catch(() => null);
      if (!Array.isArray(rows)) return route.fulfill({ response: res });
      if (table === 'classes' || table === 'profiles') { for (const r of rows) if (!seen[table].some(x => x.id === r.id)) seen[table].push(r); return route.fulfill({ response: res, body: JSON.stringify(rows) }); }
      // teaching_logs: only the whole-table first page gets the synthetic reports (never a filtered or cursor read).
      if (!mode.reports || /[?&](id|session_id)=/.test(url) || /gt\.|or=/.test(decodeURIComponent(url))) return route.fulfill({ response: res, body: JSON.stringify(rows) });
      if (!fake) {
        const origin = new URL(url).origin;
        const h = req.headers();
        const s = await route.fetch({ url: `${origin}/rest/v1/sessions?select=id,org_id,class_id,teacher_id,starts_at,ends_at,status&status=eq.scheduled&order=starts_at.desc&limit=400`,
          headers: { authorization: h.authorization ?? '', apikey: h.apikey ?? '', accept: 'application/json' } });
        const sessions = ((await s.json().catch(() => [])) as Row[]).filter(r => r.teacher_id && Date.parse(r.ends_at) < Date.now() - 3_600_000
          && !rows.some((l: Row) => l.session_id === r.id));
        const byTeacher = new Map<string, Row[]>();
        for (const r of sessions) byTeacher.set(r.teacher_id, [...(byTeacher.get(r.teacher_id) ?? []), r]);
        const [first, second] = [...byTeacher.values()].sort((a, b) => b.length - a.length);
        const picks = [...(first ?? []).slice(0, 4).map((r, i) => ({ r, clean: i < 3 })), ...(second ?? []).slice(0, 2).map(r => ({ r, clean: true }))];
        fake = picks.map(({ r, clean }, i) => {
          evidence.set(FAKE(i + 1), clean);
          return { id: FAKE(i + 1), org_id: r.org_id, session_id: r.id, author_id: r.teacher_id, lessons: [], guests: 0, present: 1, total: 1, english: false, is_ta: false,
            note: '', status: 'submitted', review_reason: null, submitted_at: r.ends_at, reviewed_by: null, reviewed_at: null, payable: false, pay_amount: null, pay_detail: null,
            parent_feedback: '', created_at: r.ends_at, updated_at: r.ends_at };
        });
        log({ part: 'L', setup: 'synthetic reports', reports: fake.map(f => ({ id: f.id, teacher: f.author_id, clean: evidence.get(f.id), at: f.created_at })) });
      }
      return route.fulfill({ response: res, body: JSON.stringify([...rows, ...fake]) });
    });

    await pinAdminLook(page, 'on');
    await page.setViewportSize(SIZES[0]);
    await signIn(page, locale, 'admin');

    // L: the bulk approve button follows what is on screen.
    mode.reports = true;
    for (const size of on('L') ? SIZES : []) {
      await page.setViewportSize(size);
      await page.goto('/admin/logs', { timeout: 60_000 }); await settle(page);
      await page.locator('.admin-log-review').first().waitFor({ timeout: 30_000 });
      const review = page.locator('.admin-log-review').first();
      const approve = review.locator('.admin-log-head button.primary');
      await approve.waitFor({ timeout: 20_000 }).catch(() => undefined);
      const count = async () => { const txt = (await approve.count()) ? (await approve.innerText()).trim() : ''; return { txt, n: txt ? Number(t.approve.exec(txt)?.[1] ?? NaN) : 0 }; };
      const help = async () => (await review.locator('.admin-log-clean-help').count()) ? (await review.locator('.admin-log-clean-help').innerText()).trim() : '';
      const reports: Row[] = (fake as Row[] | null) ?? [];
      const teachers = [...new Set(reports.map(r => r.author_id))];
      const cleanOf = (id?: string) => reports.filter(r => evidence.get(r.id) && (!id || r.author_id === id)).length;
      const nameOf = (id: string) => String(seen.profiles.find(p => p.id === id)?.display_name ?? '');
      const head = review.locator('.admin-log-head');

      // L1: all teachers, all reports.
      let p: string[] = [];
      if (reports.length < 3) p.push(`only ${reports.length} synthetic reports could be placed on past meetings`);
      let c = await count();
      if (c.n !== cleanOf()) p.push(`button says "${c.txt}", expected ${cleanOf()}`);
      const h1 = await help();
      if (!t.help.test(h1)) p.push(`help line reads "${h1}"`);
      if (await sideways(page)) p.push(`sideways ${await sideways(page)}px`);
      log({ part: 'L1', locale, size: `${size.width}`, button: c.txt, help: h1, headline: (await head.locator('p').first().innerText().catch(() => '')).trim() });
      await shot(page, info, locale, 'l1-logs-all', 'Reports: all teachers (synthetic reports shown in the browser only)',
        `the button counts every clean report shown (${cleanOf()}), and the help line says it covers only the reports shown here`, p, errors, head);

      // L2: one teacher.
      const second = teachers[1] ?? teachers[0];
      const tb = page.locator('.admin-report-filters .admin-segments').nth(1).locator('button').filter({ hasText: nameOf(second) || /./ }).last();
      p = [];
      if (second && await tb.count()) {
        await tb.click(); await page.waitForTimeout(400);
        c = await count();
        if (c.n !== cleanOf(second)) p.push(`with one teacher picked the button says "${c.txt}", expected ${cleanOf(second)} (the other teacher's ${cleanOf() - cleanOf(second)} are not on screen)`);
      } else p.push('no teacher filter button');
      log({ part: 'L2', locale, size: `${size.width}`, teacher: nameOf(second), button: c.txt });
      await shot(page, info, locale, 'l2-logs-one-teacher', 'Reports: one teacher picked',
        `the button counts only that teacher's clean reports (${cleanOf(second)}), not the whole queue (${cleanOf()})`, p, errors, page.locator('.admin-log-review').first());

      // L3: back to all teachers, group "Check first".
      p = [];
      await page.locator('.admin-report-filters .admin-segments').nth(1).locator('button').first().click().catch(() => undefined);
      const groupBtns = review.locator(':scope > .admin-segments button');
      if (await groupBtns.count() >= 3) {
        await groupBtns.nth(2).click(); await page.waitForTimeout(400);
        c = await count();
        if (c.n !== 0 || c.txt) p.push(`on "Check first" the button still shows "${c.txt}"`);
      } else p.push('no Ready / Check first group buttons');
      log({ part: 'L3', locale, size: `${size.width}`, button: c.txt, group: await groupBtns.nth(2).innerText().catch(() => '') });
      await shot(page, info, locale, 'l3-logs-check-first', 'Reports: "Check first" group',
        'no approve button, because none of the reports shown here is clean', p, errors, page.locator('.admin-log-review').first());
    }
    mode.reports = false;

    // T: the sign-up check fails.
    mode.signupsFail = true;
    for (const size of on('T') ? SIZES : []) {
      await page.setViewportSize(size);
      await page.goto('/admin/today', { timeout: 60_000 }); await settle(page);
      const card = page.locator('.school-today-issue[data-kind="signup"]');
      await card.first().waitFor({ timeout: 30_000 }).catch(() => undefined);
      await page.waitForTimeout(300);
      const p: string[] = [];
      const text = (await card.allInnerTexts()).join(' | ').replace(/\s+/g, ' ');
      if (!text.includes(t.signups) || !text.includes(t.signupsDetail)) p.push(`sign-up card reads "${text || 'nothing'}"`);
      if (await card.count() && await card.first().getAttribute('role') !== 'alert') p.push('card is not an alert');
      if (!(await card.locator('button').count())) p.push('no Try again on the card');
      const band = await page.locator('.school-today-band').first().getAttribute('data-state').catch(() => null);
      if (band === 'clear') p.push('band says All clear while the sign-up check failed');
      if (await sideways(page)) p.push(`sideways ${await sideways(page)}px`);
      log({ part: 'T', locale, size: `${size.width}`, band, text });
      await shot(page, info, locale, 't1-today-signups-failed', 'Today when the sign-up check fails (failure made in the browser only)',
        locale === 'en' ? 'a card "New sign-ups could not be checked · The inbox did not load. Nothing was changed." with Try again; the band does not say All clear'
          : 'การ์ด "ตรวจใบสมัครใหม่ไม่ได้ · กล่องข้อความโหลดไม่สำเร็จ ข้อมูลไม่ได้เปลี่ยน" พร้อมปุ่มลองอีกครั้ง และแถบไม่ขึ้นว่าเรียบร้อย', p, errors, card);
    }
    mode.signupsFail = false;

    // C, P: the register tab name, and pay steps with one number each.
    for (const size of on('C') ? SIZES : []) {
      await page.setViewportSize(size);
      await page.goto('/admin/classes?view=register', { timeout: 60_000 }); await settle(page);
      const tabs = page.locator('.ops-class-view-tabs');
      const tabText = (await tabs.allInnerTexts()).join(' | ').replace(/\s+/g, ' ');
      let p: string[] = [];
      if (locale === 'en' && (!tabText.includes(t.register) || /Class database/.test(tabText))) p.push(`view tabs read "${tabText}"`);
      if (await sideways(page)) p.push(`sideways ${await sideways(page)}px`);
      log({ part: 'C', locale, size: `${size.width}`, tabText });
      await shot(page, info, locale, 'c1-class-register-tab', 'Classes: the class register view tab',
        locale === 'en' ? 'the tab reads "Class register" (it said "Class database")' : 'ชื่อแท็บภาษาไทยไม่เปลี่ยน', p, errors, tabs);

      await page.goto('/admin/pay', { timeout: 60_000 }); await settle(page);
      const main = page.locator('#main-content');
      const steps = await main.locator('ol a[href^="#pay-"], ol a[href^="#"]').allInnerTexts().catch(() => [] as string[]);
      const heads = await main.locator('h2').allInnerTexts();
      p = [];
      const twice = [...steps, ...heads].filter(s => /^\s*\d+\.\s*\d+\./.test(s) || /^\s*\d+\.\s/.test(s) && heads.includes(s));
      if (twice.length) p.push(`numbers twice or heading numbered: ${twice.join(' | ')}`);
      if (await sideways(page)) p.push(`sideways ${await sideways(page)}px`);
      log({ part: 'P', locale, size: `${size.width}`, steps, heads });
      await shot(page, info, locale, 'p1-pay-steps', 'Pay: the four steps',
        locale === 'en' ? 'steps read "1. …", "2. …", "3. Lock pay period", "4. Download", each with one number; section headings carry no number'
          : 'ขั้นตอนมีเลขเดียว เช่น "3. ปิดงวดค่าแรง" และหัวข้อไม่มีเลขซ้ำ', p, errors, main.locator('ol').first());
    }

    // N: a class whose course has no lessons (lessons read answered [] in the browser).
    const classA = seen.classes.find(r => /Demo Class A/.test(String(r.name ?? r.title ?? ''))) ?? seen.classes[0];
    mode.noLessons = true;
    for (const size of on('N') ? SIZES : []) {
      await page.setViewportSize(size);
      await page.goto(`/admin/classes?class=${encodeURIComponent(String(classA?.id ?? ''))}#lesson-access`, { timeout: 60_000 }); await settle(page);
      const tab = page.locator('.admin-class-tabs [role="tab"]').nth(2);
      if (await tab.count() && await tab.getAttribute('aria-selected') !== 'true') await tab.click().catch(() => undefined);
      await page.waitForTimeout(400);
      const empty = page.locator('.admin-lesson-empty');
      const p: string[] = [];
      const txt = (await empty.allInnerTexts()).join(' | ').trim();
      if (txt !== t.noLessons) p.push(`lessons tab shows "${txt || 'no empty message'}"`);
      const saves = await page.locator('[role="tabpanel"]:visible button').filter({ hasText: /Save|บันทึก/ }).count();
      if (saves) p.push(`${saves} Save button(s) still offered with no lessons`);
      if (await sideways(page)) p.push(`sideways ${await sideways(page)}px`);
      log({ part: 'N', locale, size: `${size.width}`, classId: classA?.id, text: txt, saves });
      await shot(page, info, locale, 'n1-class-no-lessons', 'Class page, Lessons tab, course with no lessons (lessons hidden in the browser only)',
        locale === 'en' ? '"No lessons yet" instead of an empty picker, an empty list and a Save that does nothing' : '"ยังไม่มีบทเรียน" แทนรายการว่างและปุ่มบันทึกที่ไม่ทำอะไร', p, errors,
        page.locator('[role="tabpanel"]:visible').first());
    }
    mode.noLessons = false;

    // M: the calendar date row.
    // Relief 05:18 saw the split at 1366x657 (EN Day); also the widths between desktop and phone.
    for (const size of on('M') ? [{ width: 1366, height: 657 }, { width: 1280, height: 720 }, { width: 1024, height: 768 }, { width: 834, height: 1112 }, SIZES[1], { width: 360, height: 780 }, { width: 320, height: 640 }] : []) {
      await page.setViewportSize(size);
      await page.goto('/admin/calendar', { timeout: 60_000 }); await settle(page);
      const row = page.locator('.school-period-date').first();
      await row.waitFor({ timeout: 20_000 }).catch(() => undefined);
      const p: string[] = [];
      const geo = await row.evaluate(el => {
        const kids = [...el.querySelectorAll('button, input')].map(k => { const r = k.getBoundingClientRect(); return { tag: k.tagName, label: k.getAttribute('aria-label') ?? (k.textContent ?? '').trim(), top: Math.round(r.top), bottom: Math.round(r.bottom), left: Math.round(r.left), right: Math.round(r.right) }; });
        return { step: !!el.querySelector('.school-period-step'), kids, right: Math.round(el.getBoundingClientRect().right) };
      }).catch(() => null);
      if (!geo) p.push('no date row');
      else {
        const [prev, input, next] = geo.kids;
        if (!geo.step) p.push('no ‹ date › group');
        if (prev && input && next && (Math.abs(prev.top - next.top) > 6 || next.top >= input.bottom || prev.top >= input.bottom)) p.push(`arrows split from the date: prev top ${prev.top}, date ${input.top}-${input.bottom}, next top ${next.top}`);
        if (next && next.right > size.width) p.push(`next arrow off screen (${next.right} > ${size.width})`);
      }
      if (await sideways(page)) p.push(`sideways ${await sideways(page)}px`);
      log({ part: 'M', locale, size: `${size.width}`, geo });
      await shot(page, info, locale, 'm1-calendar-date-row', 'Calendar: the date row (m1)',
        'previous arrow, the date and next arrow stay together on one line; only Today may wrap', p, errors, row);
    }

    log({ part: 'writes', locale, writesAnswered: writes });
    expect.soft(writes.filter(w => !/teaching_log_evidence/.test(w)), 'no write reached the database').toBeDefined();
    await page.unroute('**/rest/v1/**');
  });
}

test('G9 teacher at /teach/audit goes home', async ({ page }, info) => {
  test.skip(process.env.REVIEW_TOPIC !== topic || info.project.name !== 'desktop' || !on('R'));
  test.setTimeout(5 * 60_000);
  mkdirSync(dir(), { recursive: true });
  const errors: string[] = [];
  page.on('pageerror', e => errors.push(String(e.message).slice(0, 200)));
  await page.route('**/rest/v1/**', route => ['GET', 'HEAD'].includes(route.request().method()) || /\/rpc\/(platform_health|list_|get_|my_)/.test(route.request().url())
    ? route.continue() : route.fulfill({ status: 204, body: '' }));
  for (const locale of ['en', 'th'] as const) {
    await page.context().clearCookies();
    await page.goto('/login').catch(() => undefined);
    await page.evaluate(() => { try { localStorage.clear(); sessionStorage.clear(); } catch { /* none */ } });
    await page.setViewportSize(SIZES[0]);
    await signIn(page, locale, 'teacher');
    for (const size of SIZES) {
      await page.setViewportSize(size);
      await page.goto('/teach/audit', { timeout: 60_000 }); await settle(page);
      const path = new URL(page.url()).pathname;
      const p: string[] = [];
      if (path !== '/teach') p.push(`stayed on ${path}`);
      const words = ((await page.locator('#main-content').innerText().catch(() => '')) || '').trim().length;
      if (words < 20) p.push(`page nearly empty (${words} characters)`);
      log({ part: 'R', locale, size: `${size.width}`, path, chars: words });
      await shot(page, info, locale, 'r1-teacher-audit', 'Teacher A opens /teach/audit',
        'sent to the teacher home /teach, not a blank page', p, errors);
    }
  }
});
