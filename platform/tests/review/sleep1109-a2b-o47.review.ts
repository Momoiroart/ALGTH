import { test, expect, type Locator, type Page, type TestInfo } from '@playwright/test';
import { appendFileSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { openSignIn } from '../support/sign-in';
import { pinAdminLook } from '../support/admin-look';
import { demoOrg, readLocalSql, removeFixtureSql, runLocalSql, seedPassword, studentAccountSql } from '../support/local-db';
import { feesEn, feesTh } from '../../apps/web/src/features/operations/admin-v2/fees.i18n';
import { calendarEn } from '../../apps/web/src/i18n/calendar.en';
import { calendarTh } from '../../apps/web/src/i18n/calendar.th';
import { opsEn } from '../../apps/web/src/i18n/ops.en';
import { opsTh } from '../../apps/web/src/i18n/ops.th';
import { authEn } from '../../apps/web/src/i18n/auth.en';
import { authTh } from '../../apps/web/src/i18n/auth.th';
import { weekCalendarEn } from '../../apps/web/src/i18n/week-calendar.en';
import { weekCalendarTh } from '../../apps/web/src/i18n/week-calendar.th';
import { capture } from './support';

// Sleep1109 A2b gate (gpt/sleep1109-a2b-o47 16a206af, A2b r2.4): O47 replacement contract on the admin screens.
//  1. Fee screen, make-up hold: an unlinked make-up is never offered as a Raise target; a private meeting retyped to a
//     make-up after the list loaded (stale list) is refused with errors.makeupHold and nothing is charged.
//  2. Charged replacement cancel (Owner card 5): a linked make-up is cancelled from the admin calendar after the round was
//     charged for pupil 1; the replacement is marked owed, and pupil 2's round charge keeps pupil 1's price line and amount.
//  3. Calendar type panel (r2.4 m1): a meeting with its own fee charge cannot become a make-up; typeCharged shows and the
//     kind is unchanged.
//  4. Calendar type panel (r2.5 N5, 5fe40431): once the class round has a round charge (session_id null), a timetabled
//     weekly meeting of that round cannot become a make-up; typeRoundCharged shows, nothing is saved or audited. The same
//     meeting can still become private (same side of the make-up/catch-up line).
//  5. A1 N1–N3 layout (5fe40431, desktop project only, light): at 1440 EN/TH, 1366 TH and 1280 EN, the open Filters panel
//     is a full-width row of the board header under its button; 12px between the date label and its box; the new admin
//     top bar's Old look button shows only the short words up to 1679 px, its name and tooltip keep the full words.
// Copy from 16a206af is hard-coded below (lines cited); r2.5 typeRoundCharged is read from calendar.en/th.ts at run time
// and test 4 fails with a plain message if the tree it runs from does not contain 5fe40431.
// The link itself has no admin screen yet in A2b: it is made with public.link_replacement as the admin, inside SQL.
// Fee setup is the owner SQL with made-up values (rule 41g); every fee row, replacement row, the class and the second
// pupil are removed after each test. One school fee switch, so tests run one at a time.
// Run: REVIEW_TOPIC=sleep1109-a2b REVIEW_DIR=<pack> npx playwright test --config=playwright.sleep1109.config.ts
//   --project=desktop --project=tablet --project=phone --workers=1
test.use({ screenshot: 'off', video: 'off', trace: 'off' });
type Locale = 'en' | 'th';
type Theme = 'light' | 'dark';
const copyOf = (l: Locale) => (l === 'en' ? feesEn : feesTh);
const calOf = (l: Locale) => (l === 'en' ? calendarEn : calendarTh);
const opsOf = (l: Locale) => (l === 'en' ? opsEn : opsTh);
// 5fe40431 (r2.5 N4) platform/apps/web/src/features/operations/admin-v2/fees.i18n.ts:70 (EN) and :139 (TH), errors.makeupHold.
const makeupHold: Record<Locale, string> = {
  en: 'Separate make-up charge on hold. This meeting is now a make-up, and a make-up is not charged on its own. It counts in the round charge once it is linked to the lesson it replaces. Choose another meeting or the round. Nothing was charged.',
  th: 'พักการเรียกเก็บค่าเรียนชดเชยแยก นัดนี้เปลี่ยนเป็นเรียนชดเชยแล้ว และเรียนชดเชยไม่เรียกเก็บแยก จะนับรวมในยอดของรอบเมื่อเชื่อมกับนัดที่ยกเลิก โปรดเลือกนัดอื่นหรือเลือกทั้งรอบ ยังไม่มีการเรียกเก็บเงิน',
};
// 16a206af platform/apps/web/src/i18n/calendar.en.ts:36 and calendar.th.ts:37, typeCharged.
const typeCharged: Record<Locale, string> = {
  en: 'This meeting already has a fee charge, so it cannot become a make-up or stop being one. Keep its current type. Nothing was saved.',
  th: 'คาบนี้มีการเรียกเก็บค่าเรียนแล้ว จึงเปลี่ยนเป็นคาบเรียนชดเชยหรือเปลี่ยนจากคาบเรียนชดเชยไม่ได้ โปรดคงประเภทเดิมไว้ ระบบยังไม่ได้บันทึก',
};
// 5fe40431 platform/apps/web/src/i18n/calendar.en.ts:37 and calendar.th.ts:38, typeRoundCharged (r2.5 N5). Imported, not
// hard-coded; read loosely so the spec still loads from a tree without it, where test 4 then fails with a plain message.
function typeRoundCharged(l: Locale) {
  const text = (calOf(l) as unknown as { typeRoundCharged?: string }).typeRoundCharged;
  expect(text, 'calendar copy typeRoundCharged exists: run from a tree that contains 5fe40431').toBeTruthy();
  return text!;
}
// platform/apps/web/src/i18n/auth.en.ts:48 and auth.th.ts:47 (unchanged in 5fe40431), adminLook.toOld: the top-bar switch's
// visible short words and the rest that 5fe40431 workspace.css:82–84 hides visually up to 1679 px.
const oldLookOf = (l: Locale) => (l === 'en' ? authEn : authTh).adminLook.toOld;
const dateLabelOf = (l: Locale) => (l === 'en' ? weekCalendarEn : weekCalendarTh).date;

const admin = '00000000-0000-4000-8000-000000000001', teacher = '00000000-0000-4000-8000-000000000002';
const pupil = '00000000-0000-4000-8000-000000000004'; // Demo Student A, verified guardian Demo Parent A
const guardian = '00000000-0000-4000-8000-000000000006'; // Demo Parent A
const k = (n: number) => `fe5a2b00-0000-4000-8000-${String(n).padStart(12, '0')}`;
// The second pupil exists only during test 2 (synthetic, never signs in), linked to Demo Parent A.
const pupil2 = k(5), pupil2Name = 'A2b Second Pupil (synthetic)', pupil2User = 'demo.student.a2b';
const pupilName = 'Demo Student A';
const className = 'A2b O47 class (synthetic)';
const classId = k(30), courseId = k(20);
const SCOPE = 'Local synthetic demo stack on the freshly built CSP candidate; owner fee SQL with made-up values and the replacement link made in SQL as the admin, all removed after each test. Browser emulation, not hosted or physical-device evidence.';
const ids = {
  // Test 1: make-up hold
  t1Weekly: k(40), t1Private: k(41), t1Makeup: k(42),
  // Test 2: charged replacement cancel
  t2Weekly1: k(50), t2Original: k(51), t2Makeup: k(52), t2Weekly2: k(53),
  // Test 3: calendar type panel
  t3Weekly: k(70), t3Private: k(71),
  // Test 4: charged round type lock (r2.5 N5); k(103) is the round charge's operation ID
  t4Weekly1: k(100), t4Weekly2: k(101), t4Weekly3: k(102),
};
const prices = { round3: k(60), round2: k(61), meeting: k(62) };

const asAdmin = (sql: string) => `select set_config('request.jwt.claim.sub','${admin}',true);
  select set_config('request.jwt.claim.role','authenticated',true);
  select set_config('request.jwt.claims','{"sub":"${admin}","role":"authenticated"}',true);
  set local role authenticated;
  ${sql}
  reset role;`;
const students = `('${pupil}','${pupil2}')`;
const clearFees = `delete from fee_private.receipts where org_id='${demoOrg}' and student_id in ${students};
  delete from fee_private.charges where org_id='${demoOrg}' and student_id in ${students} and chain_id<>id;
  delete from fee_private.charges where org_id='${demoOrg}' and student_id in ${students};
  delete from fee_private.choices where org_id='${demoOrg}' and student_id in ${students};
  delete from fee_private.prices where id in ('${prices.round3}','${prices.round2}','${prices.meeting}');
  delete from fee_private.codes where org_id='${demoOrg}' and code in ('transfer','entered_wrong','bank_mismatch');
  delete from fee_private.notice_versions where org_id='${demoOrg}' and version='v1-review';
  delete from fee_private.finance_admins where org_id='${demoOrg}' and admin_id='${admin}';
  delete from fee_private.settings where org_id='${demoOrg}';`;
const classSessions = `(select id from public.sessions where class_id='${classId}')`;
const cleanup = () => runLocalSql(`${clearFees}
  delete from public.session_replacement_operations where org_id='${demoOrg}' and (original_id in ${classSessions} or successor_id in ${classSessions});
  delete from public.session_replacement_closures where org_id='${demoOrg}' and original_id in ${classSessions};
  delete from public.session_replacements where org_id='${demoOrg}' and (original_id in ${classSessions} or successor_id in ${classSessions});
  delete from public.sessions where class_id='${classId}'; delete from public.class_members where class_id='${classId}';
  delete from public.class_operational_courses where class_id='${classId}';
  delete from public.classes where id='${classId}'; delete from public.operational_courses where id='${courseId}';
  delete from public.guardian_links where student_id='${pupil2}';
  ${removeFixtureSql(pupil2)}`);
const makeClass = (withPupil2: boolean) => runLocalSql(`${withPupil2 ? studentAccountSql(pupil2, pupil2User, pupil2Name, false) : ''}
  ${withPupil2 ? `insert into public.guardian_links(org_id,guardian_id,student_id,verified_at) values('${demoOrg}','${guardian}','${pupil2}',now());` : ''}
  insert into public.operational_courses(id,org_id,name,kind) values('${courseId}','${demoOrg}','A2b O47 course (synthetic)','local');
  insert into public.classes(id,org_id,name,teacher_id,status) values('${classId}','${demoOrg}','${className}','${teacher}','active');
  insert into public.class_operational_courses(org_id,class_id,course_id) values('${demoOrg}','${classId}','${courseId}');
  insert into public.class_members(org_id,class_id,student_id) values('${demoOrg}','${classId}','${pupil}');
  ${withPupil2 ? `insert into public.class_members(org_id,class_id,student_id) values('${demoOrg}','${classId}','${pupil2}');` : ''}`);
// Late-evening / early-morning UTC slots in September 2027, one meeting per day, clear of seeded meetings.
const session = (id: string, starts: string, ends: string, kind: string, meeting: number) =>
  `('${id}','${demoOrg}','${classId}','${teacher}','${starts}','${ends}','${kind}',1,${meeting})`;
const insertSessions = (rows: string[]) => `insert into public.sessions(id,org_id,class_id,teacher_id,starts_at,ends_at,kind,round_number,round_meeting_number) values
  ${rows.join(',\n  ')};`;
// Owner SQL (41i), made-up values only (rule 41g). Two round lines: 3 meetings at 3,150.00 and a 2-meeting decoy at
// 2,100.00. fee_private.priced picks the line whose meetings equal the round count, so pupil 2 lands on the decoy if the
// cancelled-but-owed replacement stopped counting.
const ownerSetup = () => runLocalSql(`insert into fee_private.settings(org_id,enabled) values('${demoOrg}',true);
  insert into fee_private.finance_admins(org_id,admin_id,can_correct) values('${demoOrg}','${admin}',true);
  insert into fee_private.codes(org_id,kind,code) values('${demoOrg}','method','transfer'),('${demoOrg}','reversal','entered_wrong'),('${demoOrg}','differs','bank_mismatch');
  insert into fee_private.notice_versions(org_id,version) values('${demoOrg}','v1-review');
  insert into fee_private.prices(id,org_id,course_id,unit,meetings,amount,valid_from) values
   ('${prices.round3}','${demoOrg}','${courseId}','round',3,3150.00,'2026-01-01'),
   ('${prices.round2}','${demoOrg}','${courseId}','round',2,2100.00,'2026-01-01'),
   ('${prices.meeting}','${demoOrg}','${courseId}','meeting',null,456.00,'2026-01-01');`);

function record(data: Record<string, unknown>) {
  if (!process.env.REVIEW_DIR) return;
  mkdirSync(process.env.REVIEW_DIR, { recursive: true });
  appendFileSync(join(process.env.REVIEW_DIR, 'a2b-checks.jsonl'), `${JSON.stringify(data)}\n`);
}
async function signIn(page: Page, locale: Locale, user = 'demo.admin.a@example.test') {
  await openSignIn(page);
  expect(new URL(page.url()).hostname, 'Never enter demo credentials into a hosted page').toBe('127.0.0.1');
  await page.locator('.language-switch select').selectOption(locale);
  await page.locator('.auth-kind button').nth(1).click();
  await page.locator('#login-identifier').fill(user);
  await page.locator('#login-password').fill(seedPassword);
  await page.locator('form .auth-primary').click();
  await page.waitForURL(/\/(admin|teach|teacher|dashboard)/);
}
/**
 * Visible text and accessible names, attribute values excluded, must never show a fixture meeting ID. On the fee screen
 * the 8-character prefix is checked too; the calendar dialog shows the class ID by design and that ID shares the prefix,
 * so calendar shots check the full meeting IDs only.
 */
async function noRawIds(page: Page, step: string, prefix: boolean) {
  const leaked = await page.evaluate(({ list, prefix }) => {
    const text = document.body.innerText;
    const names = [...document.querySelectorAll('[aria-label],[title]')].map(e => `${e.getAttribute('aria-label') ?? ''} ${e.getAttribute('title') ?? ''}`).join(' ');
    return list.filter(id => text.includes(id) || names.includes(id) || (prefix && text.includes(id.slice(0, 8))));
  }, { list: Object.values(ids), prefix });
  expect.soft(leaked, `${step}: no raw meeting ID in visible text`).toEqual([]);
}
async function shot(page: Page, info: TestInfo, locale: Locale, theme: Theme, id: string, title: string, check: string, area: 'fees' | 'calendar', scope = SCOPE) {
  await page.mouse.move(0, 0);
  await page.waitForLoadState('networkidle', { timeout: 10_000 }).catch(() => undefined);
  await expect(page.locator('html')).toHaveAttribute('data-theme', theme);
  const noScroll = await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1);
  expect.soft(noScroll, `${id}: no sideways page scroll`).toBe(true);
  if (info.project.name === 'phone') {
    const root = area === 'fees' ? '.admin-fees' : '.calendar-dialog';
    const small = await page.locator(`${root} button:visible, ${root} select:visible, ${root} input:not([type=radio]):visible`)
      .evaluateAll(els => els.filter(e => e.getBoundingClientRect().height < 44).map(e => e.textContent || e.getAttribute('name') || e.tagName));
    expect.soft(small, `${id}: phone controls at least 44px tall`).toEqual([]);
  }
  await noRawIds(page, id, area === 'fees');
  record({ project: info.project.name, locale, theme, step: id, noScroll });
  await capture(page, info, { id: `${id}-${locale}-${theme}`, title: `${title} · ${locale.toUpperCase()} · ${theme}`, check: `${check} Evidence: ${scope}`, fullPage: false });
}
const pupilRow = (page: Page, name: string) => page.locator('.admin-fees-pupils > li').filter({ hasText: name });
const targetValues = (row: Locator) => row.locator('select[name=target] option').evaluateAll(els => els.map(e => (e as HTMLOptionElement).value));
const escapeRegExp = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const exactly = (text: string) => new RegExp(`^\\s*${escapeRegExp(text)}\\s*$`);
const sql1 = (sql: string) => readLocalSql(sql);
const meetingDay = (sessionId: string) => sql1(`select to_char(starts_at at time zone 'Asia/Bangkok','YYYY-MM-DD') from public.sessions where id='${sessionId}';`);

async function openFees(page: Page, locale: Locale, theme: Theme) {
  const c = copyOf(locale);
  await page.goto('/admin/fees');
  await expect(page.locator('html')).toHaveAttribute('data-theme', theme);
  const form = page.locator('.admin-fees-block').first().locator('form').first();
  await form.locator('select').first().selectOption({ label: className });
  await form.getByRole('button', { name: c.showRound, exact: true }).click();
}
/** Records the guardian's yes for one pupil row, as the sibling A2a deck does. */
async function recordYes(page: Page, locale: Locale, row: Locator) {
  const c = copyOf(locale);
  await row.getByRole('button', { name: c.recordChoice, exact: true }).click();
  await row.locator('input[value=yes]').check();
  await row.getByRole('button', { name: c.save, exact: true }).click();
  await expect(page.locator('.admin-fees-status')).toHaveText(c.choiceSaved);
}
/** Admin calendar → Month → the meeting's Bangkok day → that meeting's card → its dialog. */
async function openMeeting(page: Page, theme: Theme, sessionId: string) {
  await page.goto(`/admin/calendar?class=${classId}`);
  await expect(page.locator('html')).toHaveAttribute('data-theme', theme);
  const day = meetingDay(sessionId);
  // The new admin look opens the calendar on the Day board ("Rooms at a glance") with a date field, not a month grid:
  // pick the meeting's Bangkok day there, then its card on the room board (or the day list on narrow screens).
  await page.locator('input[type=date][data-calendar-anchor]:visible').first().fill(day);
  const card = page.locator(`.admin-room-meeting[data-session="${sessionId}"]:visible`)
    .or(page.locator(`.dense-day-session[data-session-id="${sessionId}"]:visible`))
    // Phones show the room board as a plain list (.admin-room-mobile) whose buttons carry no session id; the deck books
    // one A2b meeting per day, clear of seeded meetings, so the A2b button on that day is this meeting.
    .or(page.locator('.admin-room-mobile button:visible', { hasText: /A2b O47/ })).first();
  await card.click();
  const dialog = page.locator('.calendar-dialog');
  await expect(dialog).toBeVisible();
  return dialog;
}

function writeAccounts(dir: string, base: string) {
  mkdirSync(dir, { recursive: true });
  const rows = [
    ['Student', 'Student → Sign in now', 'demo.student.ready', 'Not affected; cannot reach /admin.'],
    ['Parent', 'Parent, teacher or admin', 'demo.parent.a@example.test', 'Not affected by A2b screens; cannot reach /admin.'],
    ['Teacher', 'Parent, teacher or admin', 'demo.teacher.a@example.test', 'Not affected by A2b; /admin/fees keeps the role guard (fees deck 08).'],
    ['Admin', 'Parent, teacher or admin', 'demo.admin.a@example.test', 'Fees → choose the class round → Raise target (make-up hold, round price after an owed replacement); Calendar → a meeting → Change the session type / Cancel session. Fee records are off by default; the filled screens need the owner setup SQL, which this deck runs and removes afterwards.'],
  ];
  writeFileSync(join(dir, 'accounts.html'), `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Sleep1109 A2b accounts</title>
<style>body{font:16px/1.6 system-ui,"Noto Sans Thai",sans-serif;max-width:960px;margin:32px auto;padding:0 16px}.wrap{overflow-x:auto}table{border-collapse:collapse;width:100%}th,td{padding:8px 12px;border:1px solid #ddd;text-align:left;vertical-align:top}code{background:#f3effb;padding:2px 6px;overflow-wrap:anywhere}</style></head>
<body><p><a href="index.html">Review pictures / ดูภาพตรวจสอบ</a></p><h1>Sleep1109 A2b — O47 replacement contract</h1><p><strong>Gate HOLD until Relief inspects every picture.</strong></p>
<p>Local built CSP preview: <a href="${base}/login">${base}/login</a> (may be stopped after capture). Password for all: <code>${seedPassword}</code>. Local synthetic accounts only; never use this password on a hosted site. บัญชีสมมติในเครื่องเท่านั้น</p>
<div class="wrap"><table><tr><th>Role</th><th>Login choice</th><th>Account</th><th>What to inspect</th></tr>
${rows.map(r => `<tr><td>${r[0]}</td><td>${r[1]}</td><td><code>${r[2]}</code></td><td>${r[3]}</td></tr>`).join('\n')}</table></div>
<p>All amounts are made up (rule 41g). The second pupil (“${pupil2Name}”) is a temporary synthetic class member created and removed by the deck; it never signs in. Not in A2b: a link/unlink or close/reopen screen (the link is made in SQL as the admin), confirming a make-up as a separate paid class (later plan), credit notes, slip receipts (A3).</p></body></html>`);
}

const combos = [['en', 'light'], ['th', 'light'], ['en', 'dark'], ['th', 'dark']] as const;
test.describe.configure({ mode: 'serial' });

for (const [locale, theme] of combos) {
  test(`A2b 1 fee make-up hold ${locale} ${theme}`, async ({ page }, info) => {
    test.skip(process.env.REVIEW_TOPIC !== 'sleep1109-a2b');
    test.setTimeout(240_000);
    expect(new URL(String(info.project.use.baseURL)).hostname).toBe('127.0.0.1');
    if (process.env.REVIEW_DIR) writeAccounts(process.env.REVIEW_DIR, info.project.use.baseURL || '');
    const c = copyOf(locale);
    cleanup();
    try {
      makeClass(false);
      runLocalSql(insertSessions([
        session(ids.t1Weekly, '2027-09-13 16:00Z', '2027-09-13 17:00Z', 'weekly', 1),
        session(ids.t1Private, '2027-09-14 02:00Z', '2027-09-14 03:00Z', 'private', 2),
        session(ids.t1Makeup, '2027-09-15 02:00Z', '2027-09-15 03:00Z', 'makeup', 3),
      ]));
      ownerSetup();
      await page.emulateMedia({ colorScheme: theme });
      await pinAdminLook(page, 'on');
      await signIn(page, locale);
      await openFees(page, locale, theme);
      const row = pupilRow(page, pupilName);
      await recordYes(page, locale, row);

      const target = row.locator('select[name=target]');
      await expect(target).toBeVisible();
      expect(await targetValues(row), '01: round + the booked private only; the unlinked make-up is not offered').toEqual(['', 'round', ids.t1Private]);
      await target.focus();
      await shot(page, info, locale, theme, '01-makeup-not-offered', 'Unlinked make-up not offered',
        `Where: Admin → Fees → "${className}", ${c.round(1)}, ${pupilName}. Expected: the target list holds "${c.roundCharge} · ${c.round(1)}" and ${c.meetingKinds.private} 14 Sep 2027 09:00–10:00 (Bangkok) only; the make-up on 15 Sep 2027 is NOT offered; focus ring on the target.`, 'fees');

      // Stale list: the private meeting is chosen, then another admin retypes it to a make-up before Raise is pressed.
      await target.selectOption(ids.t1Private);
      const raise = row.getByRole('button', { name: c.raiseMeeting, exact: true });
      await expect(raise).toBeEnabled();
      runLocalSql(asAdmin(`select public.set_session_type('${ids.t1Private}','makeup','regular');`));
      expect(sql1(`select kind from public.sessions where id='${ids.t1Private}'`), 'fixture: the chosen meeting is now a make-up').toBe('makeup');
      // The list on screen is stale on purpose; if a live refresh already removed the option, the hold path is not reached.
      await expect(raise, 'the screen still offers the meeting it loaded (stale list)').toBeEnabled();
      await raise.click();
      const alert = row.locator('.admin-fees-form-error[role=alert]');
      await expect(alert).toContainText(makeupHold[locale]);
      await alert.scrollIntoViewIfNeeded();
      await shot(page, info, locale, theme, '02-makeup-hold', 'Retyped make-up refused',
        `Expected: a boxed alert with an icon under the Raise button reads "${makeupHold[locale]}"; no new charge card; the status line does not claim a saved charge.`, 'fees');
      await expect(row.locator('.admin-fees-charge')).toHaveCount(0);
      expect(sql1(`select count(*) from fee_private.charges where org_id='${demoOrg}' and student_id='${pupil}' and class_id='${classId}'`), 'no charge row after the hold').toBe('0');
      record({ project: info.project.name, locale, theme, step: 'db-1', charges: 0, kind: 'makeup' });
    } finally { cleanup(); }
  });
}

for (const [locale, theme] of combos) {
  test(`A2b 2 charged replacement cancel ${locale} ${theme}`, async ({ page }, info) => {
    test.skip(process.env.REVIEW_TOPIC !== 'sleep1109-a2b');
    test.setTimeout(300_000);
    expect(new URL(String(info.project.use.baseURL)).hostname).toBe('127.0.0.1');
    const c = copyOf(locale), cal = calOf(locale), ops = opsOf(locale), status = page.locator('.admin-fees-status');
    cleanup();
    try {
      makeClass(true);
      // The original weekly lesson is cancelled first (the guard stamps cancelled_at), then the make-up is booked in the
      // same transaction (created_at = now() = cancelled_at, which link_replacement accepts), then the admin links them.
      runLocalSql(`${insertSessions([
        session(ids.t2Weekly1, '2027-09-13 16:00Z', '2027-09-13 17:00Z', 'weekly', 1),
        session(ids.t2Original, '2027-09-20 16:00Z', '2027-09-20 17:00Z', 'weekly', 2),
        session(ids.t2Weekly2, '2027-09-27 16:00Z', '2027-09-27 17:00Z', 'weekly', 3),
      ])}
        update public.sessions set status='cancelled',cancel_reason='A2b synthetic original cancel' where id='${ids.t2Original}';
        ${insertSessions([session(ids.t2Makeup, '2027-09-22 02:00Z', '2027-09-22 03:00Z', 'makeup', 4)])}
        ${asAdmin(`select public.link_replacement('${ids.t2Original}','${ids.t2Makeup}','${k(90)}');`)}`);
      expect(sql1(`select count(*) from public.session_replacements where original_id='${ids.t2Original}' and successor_id='${ids.t2Makeup}' and owed_at is null`), 'fixture: make-up linked, not owed').toBe('1');
      ownerSetup();
      await page.emulateMedia({ colorScheme: theme });
      await pinAdminLook(page, 'on');
      await signIn(page, locale);

      // Pupil 1: the round is priced with the linked make-up counted (2 weekly + 1 linked make-up = 3 meetings).
      await openFees(page, locale, theme);
      const rowA = pupilRow(page, pupilName);
      await recordYes(page, locale, rowA);
      expect(await targetValues(rowA), '03: round only; the linked make-up and weekly meetings are not separate targets').toEqual(['', 'round']);
      await rowA.locator('select[name=target]').selectOption('round');
      await rowA.getByRole('button', { name: c.raise, exact: true }).click();
      await expect(rowA.locator('.admin-fees-charge')).toHaveCount(1);
      await expect(rowA.locator('.admin-fees-charge').first()).toContainText('3,150.00');
      await rowA.locator('.admin-fees-charge').first().scrollIntoViewIfNeeded();
      await shot(page, info, locale, theme, '03-round-pupil1', 'Round charged for pupil 1',
        `Where: Admin → Fees → "${className}", ${c.round(1)}. Expected: ${pupilName} has one ${c.roundCharge} card, ${c.state.unpaid}, 3,150.00 (3-meeting line: two weekly lessons + the linked make-up); the target list offered the round only.`, 'fees');
      expect(sql1(`select price_id from fee_private.charges where org_id='${demoOrg}' and student_id='${pupil}' and class_id='${classId}' and round_number=1`), 'pupil 1 on the 3-meeting line').toBe(prices.round3);

      // Cancel the linked make-up from the admin calendar: two-step submit (arm, then confirm).
      const dialog = await openMeeting(page, theme, ids.t2Makeup);
      await dialog.locator('#calendar-cancel-reason').fill('A2b synthetic replacement cancel');
      await dialog.locator('form.calendar-cancel-form').getByRole('button', { name: ops.cancel, exact: true }).click();
      const confirm = dialog.locator('form.calendar-cancel-form').getByRole('button', { name: cal.confirmCancel, exact: true });
      await expect(confirm).toBeVisible();
      await confirm.scrollIntoViewIfNeeded();
      await shot(page, info, locale, theme, '04-cancel-armed', 'Cancel the linked make-up',
        `Where: Admin → Calendar → 22 Sep 2027 09:00–10:00, the ${ops.kinds.makeup} meeting. Expected: reason filled; the button now reads "${cal.confirmCancel}" with its help line; no ID of the meeting in view.`, 'calendar');
      await confirm.click();
      await expect.poll(() => sql1(`select status from public.sessions where id='${ids.t2Makeup}'`), { timeout: 15_000 }).toBe('cancelled');
      expect(sql1(`select (owed_at is not null)::text from public.session_replacements where original_id='${ids.t2Original}' and successor_id='${ids.t2Makeup}'`), 'replacement marked owed').toBe('true');
      expect(sql1(`select (cancelled_at is not null)::text from public.sessions where id='${ids.t2Makeup}'`), 'cancelled_at stamped').toBe('true');
      expect(sql1(`select count(*) from public.audit_log where action='session.replacement_owed' and entity_id='${ids.t2Original}'`), 'owed audit row').not.toBe('0');
      await shot(page, info, locale, theme, '05-cancelled', 'Linked make-up cancelled',
        `Expected: the cancel went through (no "${cal.confirmCancel}" error); the make-up on 22 Sep shows as ${ops.cancelled} on the calendar. The round charge of ${pupilName} is unchanged (SQL check).`, 'calendar');

      // Pupil 2: same round, same line and amount as pupil 1, because the owed replacement still counts.
      await openFees(page, locale, theme);
      const rowB = pupilRow(page, pupil2Name);
      await recordYes(page, locale, rowB);
      expect(await targetValues(rowB), '06: round offered (no "Replacement pending")').toEqual(['', 'round']);
      await rowB.locator('select[name=target]').selectOption('round');
      await rowB.getByRole('button', { name: c.raise, exact: true }).click();
      await expect(rowB.locator('.admin-fees-charge')).toHaveCount(1);
      await expect(rowB.locator('.admin-fees-charge').first()).toContainText('3,150.00');
      await expect(rowB.locator('.admin-fees-form-error')).toHaveCount(0);
      await expect(status).not.toHaveText('');
      await rowB.locator('.admin-fees-charge').first().scrollIntoViewIfNeeded();
      await shot(page, info, locale, theme, '06-round-pupil2', 'Round charged for pupil 2 after the cancel',
        `Expected: ${pupil2Name} has one ${c.roundCharge} card, ${c.state.unpaid}, 3,150.00, the same as ${pupilName} (not 2,100.00); no error alert. Made-up values.`, 'fees');
      const lines = sql1(`select string_agg(price_id::text||'/'||amount::text, ',' order by student_id) from fee_private.charges where org_id='${demoOrg}' and class_id='${classId}' and round_number=1 and student_id in ${students}`);
      expect(lines, 'both pupils on the 3-meeting line at 3150.00').toBe(`${prices.round3}/3150.00,${prices.round3}/3150.00`);
      record({ project: info.project.name, locale, theme, step: 'db-2', lines, owed: true });
    } finally { cleanup(); }
  });
}

for (const [locale, theme] of combos) {
  test(`A2b 3 calendar type panel ${locale} ${theme}`, async ({ page }, info) => {
    test.skip(process.env.REVIEW_TOPIC !== 'sleep1109-a2b');
    test.setTimeout(240_000);
    expect(new URL(String(info.project.use.baseURL)).hostname).toBe('127.0.0.1');
    const cal = calOf(locale), ops = opsOf(locale);
    cleanup();
    try {
      makeClass(false);
      runLocalSql(insertSessions([
        session(ids.t3Weekly, '2027-09-13 16:00Z', '2027-09-13 17:00Z', 'weekly', 1),
        session(ids.t3Private, '2027-09-14 02:00Z', '2027-09-14 03:00Z', 'private', 2),
      ]));
      ownerSetup();
      // The private meeting gets its own fee charge, as the admin, before the calendar opens.
      runLocalSql(asAdmin(`select public.record_fee_choice('${pupil}','${guardian}',true,'v1-review');
        select public.raise_fee_charge('${pupil}','${classId}',null,'${ids.t3Private}',null,'${k(80)}');`));
      expect(sql1(`select count(*) from fee_private.charges where org_id='${demoOrg}' and session_id='${ids.t3Private}' and is_current`), 'fixture: the private meeting has a current charge').toBe('1');
      await page.emulateMedia({ colorScheme: theme });
      await pinAdminLook(page, 'on');
      await signIn(page, locale);

      const dialog = await openMeeting(page, theme, ids.t3Private);
      const typePanel = dialog.locator('details').filter({ has: page.locator('summary').filter({ hasText: exactly(cal.changeType) }) });
      await typePanel.locator('summary').click();
      const kind = typePanel.locator('select[name=kind]');
      await expect(kind).toHaveValue('private');
      await kind.selectOption('makeup');
      await typePanel.getByRole('button', { name: cal.saveType, exact: true }).click();
      const alert = typePanel.locator('p[role=alert].ops-form-note');
      await expect(alert).toBeVisible(); // the refusal must stay on screen, not inside a collapsed panel
    await expect(alert).toContainText(typeCharged[locale]);
      await alert.scrollIntoViewIfNeeded();
      await shot(page, info, locale, theme, '07-type-charged', 'Charged meeting kept its type',
        `Where: Admin → Calendar → 14 Sep 2027 09:00–10:00, the ${ops.kinds.private} meeting → "${cal.changeType}". Expected: after choosing ${ops.kinds.makeup} and "${cal.saveType}", the panel stays open with the alert "${typeCharged[locale]}"; nothing was saved.`, 'calendar');
      expect(sql1(`select kind from public.sessions where id='${ids.t3Private}'`), 'kind unchanged').toBe('private');
      expect(sql1(`select count(*) from fee_private.charges where org_id='${demoOrg}' and session_id='${ids.t3Private}'`), 'the one charge is untouched').toBe('1');
      expect(sql1(`select count(*) from public.audit_log where action='session.type_changed' and entity_id='${ids.t3Private}'`), 'no type-change audit row (rolled back)').toBe('0');
      record({ project: info.project.name, locale, theme, step: 'db-3', kind: 'private', charges: 1 });
    } finally { cleanup(); }
  });
}

const typePanelOf = (page: Page, dialog: Locator, locale: Locale) =>
  dialog.locator('details').filter({ has: page.locator('summary').filter({ hasText: exactly(calOf(locale).changeType) }) });

for (const [locale, theme] of combos) {
  test(`A2b 4 charged round type lock ${locale} ${theme}`, async ({ page }, info) => {
    test.skip(process.env.REVIEW_TOPIC !== 'sleep1109-a2b');
    test.setTimeout(240_000);
    expect(new URL(String(info.project.use.baseURL)).hostname).toBe('127.0.0.1');
    const cal = calOf(locale), ops = opsOf(locale), roundLocked = typeRoundCharged(locale);
    const kindOf = () => sql1(`select kind from public.sessions where id='${ids.t4Weekly3}'`);
    // The audit log is append-only and earlier combos leave their allowed retype in it, so compare against a count taken
    // before this combo's clicks.
    const typeAudits = () => Number(sql1(`select count(*) from public.audit_log where action='session.type_changed' and entity_id='${ids.t4Weekly3}'`));
    const roundCharge = `select coalesce(string_agg(price_id::text, ','), '') from fee_private.charges where org_id='${demoOrg}' and class_id='${classId}' and round_number=1 and session_id is null and is_current`;
    cleanup();
    try {
      makeClass(false);
      // Three timetabled weekly meetings in round 1 (the 3-meeting line), 09:00–10:00 Bangkok, one a week.
      runLocalSql(insertSessions([
        session(ids.t4Weekly1, '2027-09-14 02:00Z', '2027-09-14 03:00Z', 'weekly', 1),
        session(ids.t4Weekly2, '2027-09-21 02:00Z', '2027-09-21 03:00Z', 'weekly', 2),
        session(ids.t4Weekly3, '2027-09-28 02:00Z', '2027-09-28 03:00Z', 'weekly', 3),
      ]));
      ownerSetup();
      // The class round gets its round charge (session_id null), as the admin, before the calendar opens.
      runLocalSql(asAdmin(`select public.record_fee_choice('${pupil}','${guardian}',true,'v1-review');
        select public.raise_fee_charge('${pupil}','${classId}',1,null,null,'${k(103)}');`));
      expect(sql1(roundCharge), 'fixture: one current round charge, on the 3-meeting line').toBe(prices.round3);
      const auditsBefore = typeAudits();
      await page.emulateMedia({ colorScheme: theme });
      await pinAdminLook(page, 'on');
      await signIn(page, locale);

      const dialog = await openMeeting(page, theme, ids.t4Weekly3);
      const typePanel = typePanelOf(page, dialog, locale);
      await typePanel.locator('summary').click();
      const kind = typePanel.locator('select[name=kind]');
      await expect(kind).toHaveValue('weekly');
      await kind.selectOption('makeup');
      await typePanel.getByRole('button', { name: cal.saveType, exact: true }).click();
      const alert = typePanel.locator('p[role=alert].ops-form-note');
      await expect(alert).toBeVisible(); // the refusal must stay on screen, not inside a collapsed panel
    await expect(alert).toHaveText(roundLocked);
      expect(roundLocked, 'the round message is its own, not the per-meeting typeCharged').not.toBe(typeCharged[locale]);
      await alert.scrollIntoViewIfNeeded();
      await shot(page, info, locale, theme, '08-type-round-charged', 'Charged round keeps the meeting type',
        `Where: Admin → Calendar → 28 Sep 2027 09:00–10:00 (Bangkok), the ${ops.kinds.weekly} meeting (meeting 3 of round 1) → "${cal.changeType}". The round already has its round charge (made-up 3,150.00), no charge of the meeting's own. Expected: after choosing ${ops.kinds.makeup} and "${cal.saveType}", the panel stays open with the alert "${roundLocked}" (the round message, not the per-meeting one); nothing was saved.`, 'calendar');
      expect(kindOf(), 'kind unchanged').toBe('weekly');
      expect(typeAudits(), 'no session.type_changed audit row for the refusal (rolled back)').toBe(auditsBefore);
      expect(sql1(roundCharge), 'the round charge is untouched').toBe(prices.round3);
      record({ project: info.project.name, locale, theme, step: 'db-4-refused', kind: 'weekly', audits: 0 });

      // Same side of the make-up/catch-up line: weekly → private is still allowed in the charged round.
      await kind.selectOption('private');
      await typePanel.getByRole('button', { name: cal.saveType, exact: true }).click();
      await expect(dialog, 'a saved type change closes the dialog').toBeHidden({ timeout: 15_000 });
      await expect.poll(kindOf, { timeout: 15_000 }).toBe('private');
      // Also shows the refusal check above reads the action the server really writes.
      expect.soft(typeAudits(), 'the allowed retype is audited once').toBe(auditsBefore + 1);
      expect(sql1(roundCharge), 'the round charge is still untouched').toBe(prices.round3);
      const reopened = await openMeeting(page, theme, ids.t4Weekly3);
      const reopenedPanel = typePanelOf(page, reopened, locale);
      await reopenedPanel.locator('summary').click();
      const reopenedKind = reopenedPanel.locator('select[name=kind]');
      await expect(reopenedKind).toHaveValue('private');
      await expect(reopenedPanel.locator('p[role=alert]')).toHaveCount(0);
      await reopenedKind.focus();
      await shot(page, info, locale, theme, '09-type-same-side', 'Same-side retype still saves',
        `Where: the same meeting, reopened after "${cal.saveType}" with ${ops.kinds.private}. Expected: the dialog closed on save; reopened, "${cal.changeType}" shows ${ops.kinds.private} with focus on it and no alert. Weekly → private stays on the same side of the make-up/catch-up line, so the charged round allows it.`, 'calendar');
      record({ project: info.project.name, locale, theme, step: 'db-4-allowed', kind: 'private', audits: typeAudits() - auditsBefore });
    } finally { cleanup(); }
  });
}

// Test 5 runs in the desktop project only, at fixed viewports, light theme, with no SQL fixture.
const LAYOUT_SCOPE = 'Local synthetic admin account; live sign-in and reads only, no SQL fixture. Desktop browser emulation at the stated viewport, light theme; not hosted or physical-device evidence.';
const layouts = [
  { width: 1440, height: 900, locale: 'en' },
  { width: 1440, height: 900, locale: 'th' },
  { width: 1366, height: 657, locale: 'th' },
  { width: 1280, height: 800, locale: 'en' },
] as const;
const boardHeader = ':is(.admin-room-board,.admin-period-board) > .school-board-header';

/** N1 geometry of the open Filters panel against its button, the board header it sits in and the board after it. */
async function filterPanelFacts(page: Page, panelId: string) {
  return page.evaluate(id => {
    const panel = document.getElementById(id) as HTMLElement;
    const header = panel.closest('.school-board-header') as HTMLElement | null;
    const button = document.querySelector(`.admin-calendar-tools > button[aria-controls="${CSS.escape(id)}"]`) as HTMLElement;
    const p = panel.getBoundingClientRect(), b = button.getBoundingClientRect();
    const h = (header ?? panel).getBoundingClientRect(), hs = getComputedStyle(header ?? panel);
    const headerWidth = h.width - parseFloat(hs.paddingLeft) - parseFloat(hs.paddingRight) - parseFloat(hs.borderLeftWidth) - parseFloat(hs.borderRightWidth);
    // The board: the first element after the header that takes up room.
    let next = header?.nextElementSibling ?? null;
    while (next && next.getBoundingClientRect().height === 0) next = next.nextElementSibling;
    return {
      inHeader: !!header, headerInBoard: !!header?.parentElement?.matches('.admin-room-board,.admin-period-board'),
      panelTop: p.top, panelBottom: p.bottom, panelLeft: p.left, panelRight: p.right, panelWidth: p.width, headerWidth,
      buttonBottom: b.bottom, buttonLeft: b.left, buttonRight: b.right,
      boardTop: next ? next.getBoundingClientRect().top : null, board: next ? `${next.tagName.toLowerCase()}.${String(next.className)}` : null,
      gridRow: getComputedStyle(panel).gridRowStart,
    };
  }, panelId);
}

/** N2: the gap between the date label's words (the text node) and its box. */
async function dateLabelFacts(label: Locator) {
  return label.evaluate(el => {
    const words = [...el.childNodes].find(n => n.nodeType === Node.TEXT_NODE && n.textContent!.trim());
    const input = el.querySelector('input') as HTMLInputElement;
    const range = document.createRange();
    if (words) range.selectNodeContents(words);
    const textRight = words ? range.getBoundingClientRect().right : NaN;
    return { words: words?.textContent?.trim() ?? '', type: input.type, gap: input.getBoundingClientRect().left - textRight, cssGap: getComputedStyle(el).columnGap };
  });
}

for (const { width, height, locale } of layouts) {
  test(`A2b 5 admin calendar layout N1-N3 ${width} ${locale}`, async ({ page }, info) => {
    test.skip(process.env.REVIEW_TOPIC !== 'sleep1109-a2b' || info.project.name !== 'desktop');
    test.setTimeout(180_000);
    expect(new URL(String(info.project.use.baseURL)).hostname).toBe('127.0.0.1');
    const theme: Theme = 'light', look = oldLookOf(locale), full = look.short + look.rest, at = `${width}×${height}`;
    await page.setViewportSize({ width, height });
    await page.emulateMedia({ colorScheme: theme });
    await pinAdminLook(page, 'on');
    await signIn(page, locale);
    await page.goto('/admin/calendar');
    await expect(page.locator('html')).toHaveAttribute('data-theme', theme);
    await expect(page.locator('.app-frame.admin-v2-admin'), 'new admin look').toHaveCount(1);

    // N3: up to 1679 px the switch shows only the short words; its name and tooltip keep the full words.
    const lookSwitch = page.locator('.app-frame.admin-v2-admin .app-topbar .account-controls .admin-look-switch');
    await expect(lookSwitch).toBeVisible();
    await expect(lookSwitch).toHaveAttribute('aria-label', full);
    await expect(lookSwitch).toHaveAttribute('title', full);
    await expect(lookSwitch).toHaveAccessibleName(full);
    const n3 = await lookSwitch.evaluate(el => {
      const rest = el.querySelector('.admin-look-rest') as HTMLElement, shown = rest.previousElementSibling as HTMLElement;
      const box = rest.getBoundingClientRect(), style = getComputedStyle(rest);
      const controls = el.closest('.account-controls') as HTMLElement;
      const boxes = [...controls.querySelectorAll('a,button,select,input')].map(e => e.getBoundingClientRect()).filter(r => r.width > 2 && r.height > 2);
      return {
        shown: shown.textContent, rest: rest.textContent, restWidth: box.width, restHeight: box.height, restDisplay: style.display,
        switchWidth: el.getBoundingClientRect().width, controls: boxes.length,
        oneRow: boxes.length > 0 && Math.max(...boxes.map(r => r.top)) < Math.min(...boxes.map(r => r.bottom)),
        controlsHeight: controls.getBoundingClientRect().height,
      };
    });
    expect.soft(n3.shown, 'N3: visible short words').toBe(look.short);
    expect.soft(n3.rest, 'N3: the rest of the words stays in the button').toBe(look.rest);
    expect.soft(n3.restWidth, 'N3: the rest is visually hidden (1px clip)').toBeLessThanOrEqual(1);
    expect.soft(n3.restDisplay, 'N3: visually hidden, not display:none').not.toBe('none');
    // 1280 EN may wrap onto two rows (pre-existing, outside N3's 1440 EN claim): a note, not a failure.
    const wrapNote = width === 1280 && locale === 'en';
    if (!wrapNote) expect.soft(n3.oneRow, `N3: account controls on one row at ${at} ${locale.toUpperCase()}`).toBe(true);
    record({ project: info.project.name, locale, theme, step: 'n3-topbar', viewport: at, ...n3,
      note: wrapNote ? (n3.oneRow ? 'one row' : 'NOTE: account controls wrap at 1280 EN (pre-existing; not an N3 failure)') : undefined });
    await lookSwitch.focus();
    await shot(page, info, locale, theme, `10-topbar-old-look-${width}`, `Admin top bar at ${at}`,
      `Where: Admin → Calendar, top bar (${at}). Expected: the look switch (focused) shows only "${look.short}" with its icon; its name and tooltip are the full "${full}"; ${wrapNote ? 'the account controls may wrap onto a second row at 1280 EN (pre-existing, recorded as a note)' : 'the account controls (password, two-step sign-in, the switch, language, sign out) stay on one row'}.`, 'calendar', LAYOUT_SCOPE);

    // N1 and N2 in each board: Day (room board), Week and Month (period board). Pictures in Day only.
    const views = page.locator('.calendar-view-options button');
    for (const [index, view] of [[0, 'day'], [1, 'week'], [2, 'month']] as const) {
      await views.nth(index).click();
      await expect(views.nth(index)).toHaveAttribute('aria-pressed', 'true');
      const filters = page.locator(`${boardHeader} .admin-calendar-tools > button`);
      await expect(filters).toBeVisible();
      await expect(filters).toHaveAttribute('aria-expanded', 'false');
      await filters.click();
      await expect(filters).toHaveAttribute('aria-expanded', 'true');
      const panelId = await filters.getAttribute('aria-controls');
      expect(panelId).toBeTruthy();
      const panel = page.locator(`[id="${panelId}"]`);
      await expect(panel).toBeVisible();
      const n1 = await filterPanelFacts(page, panelId!);
      record({ project: info.project.name, locale, theme, step: 'n1-filters', view, viewport: at, ...n1 });
      // Focus inside the panel: its own Escape handler closes it (as the A1 deck does).
      await panel.locator('select').first().focus();
      if (view === 'day') {
        await shot(page, info, locale, theme, `11-filters-under-button-${width}`, `Filters open in the board header at ${at}`,
          `Where: Admin → Calendar → Day, Filters pressed (${at}). Expected: the filter panel is a boxed, full-width row inside the board header, directly under the row with the Filters button (button tinted, arrow turned up), not above the header; the board starts at least 16 px below the panel; first filter focused.`, 'calendar', LAYOUT_SCOPE);
      }
      expect.soft(n1.inHeader && n1.headerInBoard, `N1 ${view}: the panel sits inside the board header`).toBe(true);
      expect.soft(n1.panelTop, `N1 ${view}: panel top at or below the Filters button`).toBeGreaterThanOrEqual(n1.buttonBottom - 0.5);
      expect.soft(Math.abs(n1.panelWidth - n1.headerWidth), `N1 ${view}: panel spans the header width`).toBeLessThanOrEqual(2);
      expect.soft(n1.panelLeft <= n1.buttonLeft + 0.5 && n1.panelRight >= n1.buttonRight - 0.5, `N1 ${view}: panel runs under the button`).toBe(true);
      expect.soft(n1.gridRow, `N1 ${view}: header row 3 from 1280 px`).toBe('3');
      expect.soft(n1.boardTop, `N1 ${view}: something follows the header`).not.toBeNull();
      if (n1.boardTop !== null) expect.soft(n1.boardTop - n1.panelBottom, `N1 ${view}: board starts >=16px below the panel`).toBeGreaterThanOrEqual(15.5);
      await page.keyboard.press('Escape');
      await expect(filters).toHaveAttribute('aria-expanded', 'false');
      await expect(panel).toBeHidden();

      // N2: 12px between the date label and its box (same rule in both boards).
      const label = page.locator(`${boardHeader} .calendar-day-controls label`).first();
      await expect(label).toBeVisible();
      const n2 = await dateLabelFacts(label);
      record({ project: info.project.name, locale, theme, step: 'n2-date-gap', view, viewport: at, ...n2 });
      expect.soft(n2.words, `N2 ${view}: the date label words`).toBe(dateLabelOf(locale));
      expect.soft(n2.cssGap, `N2 ${view}: label gap rule`).toBe('12px');
      expect.soft(Math.abs(n2.gap - 12), `N2 ${view}: ${n2.gap.toFixed(1)}px between "${n2.words}" and the box (12 ±1)`).toBeLessThanOrEqual(1);
      if (view === 'day' && locale === 'th') {
        await label.locator('input').focus();
        await shot(page, info, locale, theme, `12-date-label-gap-${width}`, `Date label spacing at ${at}`,
          `Where: Admin → Calendar → Day, board header date control (${at}). Expected: "${dateLabelOf(locale)}" then a clear 12 px space, then the date box (focused); the label stays on one line and does not touch the box.`, 'calendar', LAYOUT_SCOPE);
      }
    }
  });
}
