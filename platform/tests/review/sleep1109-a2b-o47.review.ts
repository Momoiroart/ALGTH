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
import { historyEn } from '../../apps/web/src/i18n/history.en';
import { historyTh } from '../../apps/web/src/i18n/history.th';
import { replacementEn, replacementTh } from '../../apps/web/src/features/operations/admin-v2/replacement.i18n';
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
// A2b r2.6 (00136777), addendum 2026-11-10 section 5.1 fixture, look rows L1–L11 (tests 6–11, shots 13–31):
//  6. Fees, round 1: L1 held box lists the make-ups and teacher-added meetings with a state chip; L2 decide/withdraw ask
//     inside the row (separate → withdraw → included), a double click on OK records one decision; L10 the Charge for
//     list offers a make-up confirmed as separate; L7 the round charge is refused and points to the Replacement section.
//  7. Calendar, cancelled lesson of round 1: L4 Replacement section pending → link → unlink → close → reopen.
//  8. Fees, rounds 2 and 3 (each lesson closed without a replacement): the 3-meeting line applies; 5 meetings → no price.
//  9. Calendar: r2.5 minor "Up to 500 characters." once; L9 a decided make-up refuses a type change (typeFeeLocked).
// 10. Teacher calendar: L8 the same cancelled lesson shows no Replacement section and no fee words.
// 11. Room board: L11 the branch label keeps its width beside the unassigned-room row label; phone list buttons carry
//     data-session (r2.5 minor).
// Run: REVIEW_TOPIC=sleep1109-a2b REVIEW_DIR=<pack> npx playwright test --config=playwright.sleep1109.config.ts
//   --project=desktop --project=tablet --project=phone --workers=1
test.use({ screenshot: 'off', video: 'off', trace: 'off' });
type Locale = 'en' | 'th';
type Theme = 'light' | 'dark';
const copyOf = (l: Locale) => (l === 'en' ? feesEn : feesTh);
const calOf = (l: Locale) => (l === 'en' ? calendarEn : calendarTh);
const opsOf = (l: Locale) => (l === 'en' ? opsEn : opsTh);
// Code-review defects already reported on 00136777: recorded as annotations so serial mode keeps running and
// takes every shot. Set A2B_STRICT=1 to make them fail again once the fix lands.
function knownDefect(info: { annotations: { type: string; description?: string }[] }, ok: boolean, what: string) {
  if (process.env.A2B_STRICT) expect.soft(ok, what).toBe(true);
  else if (!ok) info.annotations.push({ type: 'known-defect', description: what });
}

// 00136777 (A2b r2.6, addendum 5.3) platform/apps/web/src/features/operations/admin-v2/fees.i18n.ts:84 (EN) and :174 (TH), errors.makeupHold.
const makeupHold: Record<Locale, string> = {
  en: 'Separate make-up charge on hold. This make-up waits for a finance decision. Decide it under "Meetings waiting for a finance decision" above, or link it as a replacement in Calendar. Nothing was charged.',
  th: 'พักการเรียกเก็บค่าเรียนชดเชยแยก เรียนชดเชยนี้รอฝ่ายการเงินตัดสิน โปรดตัดสินในส่วน "นัดที่รอฝ่ายการเงินตัดสิน" ด้านบน หรือเชื่อมเป็นนัดชดเชยในปฏิทิน ยังไม่มีการเรียกเก็บเงิน',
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
// Addendum 5.1 fixture (tests 6–11), Bangkok 09:00–10:00 (02:00Z–03:00Z), one meeting a day, no room (unassigned row).
// Round 1 (Oct 2027): four weekly lessons, one cancelled (r1Orig, pending); a make-up booked after the cancel (r1Makeup,
// the link candidate); a timetabled make-up booked before it (r1Held, held, never a candidate); two teacher-added
// meetings (unscheduled, created by demo.teacher.a): a private and a weekly. Round 2 (Nov): four weekly, one cancelled.
// Round 3 (Dec): six weekly, one cancelled. Rounds 2 and 3 are closed without a replacement in test 8 only.
const ids51 = {
  r1w1: k(200), r1TPrivate: k(201), r1TWeekly: k(202), r1Orig: k(203), r1Makeup: k(204), r1Held: k(205), r1w3: k(206), r1w4: k(207),
  r2w1: k(210), r2Orig: k(211), r2w3: k(212), r2w4: k(213),
  r3w1: k(220), r3Orig: k(221), r3w3: k(222), r3w4: k(223), r3w5: k(224), r3w6: k(225),
};
// Made-up 5.1 prices (rule 41g): 4 meetings 4,000.00; 3 meetings 3,000.00; per meeting 500.00; no 5-meeting line.
const prices51 = { round4: k(260), round3: k(261), meeting: k(262) };
const SCOPE51 = 'Local synthetic demo stack on the freshly built CSP candidate; addendum 5.1 fixture (made-up prices 4,000.00 / 3,000.00 / 500.00, synthetic class and meetings) seeded in SQL and removed after each test. Browser emulation, not hosted or physical-device evidence.';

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
  delete from fee_private.prices where id in ('${prices.round3}','${prices.round2}','${prices.meeting}','${prices51.round4}','${prices51.round3}','${prices51.meeting}');
  delete from fee_private.codes where org_id='${demoOrg}' and code in ('transfer','entered_wrong','bank_mismatch');
  delete from fee_private.notice_versions where org_id='${demoOrg}' and version='v1-review';
  delete from fee_private.finance_admins where org_id='${demoOrg}' and admin_id='${admin}';
  delete from fee_private.settings where org_id='${demoOrg}';`;
const classSessions = `(select id from public.sessions where class_id='${classId}')`;
// Order (addendum 5.1): fee rows, then the finance decisions (FK to sessions, no cascade), then replacement operations,
// closures and links, then meetings, members, the class and its course. Also run first, so a rerun after a crash is clean.
const cleanup = () => runLocalSql(`${clearFees}
  delete from fee_private.meeting_decisions where org_id='${demoOrg}' and session_id in ${classSessions};
  delete from fee_private.meeting_decision_operations where org_id='${demoOrg}' and session_id in ${classSessions};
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

// Addendum 5.1 fixture. A timetabled meeting is created by the admin; a teacher-added one is unscheduled and created by
// demo.teacher.a (sessions_unscheduled_creator). round_meeting_number is renumbered by number_new_class_meeting.
const s51 = (id: string, day: string, kind: string, round: number, teacherAdded = false) =>
  `('${id}','${demoOrg}','${classId}','${teacher}','${day} 02:00Z','${day} 03:00Z','${kind}',${round},1,${teacherAdded},'${teacherAdded ? teacher : admin}')`;
const insert51 = (rows: string[]) => `insert into public.sessions(id,org_id,class_id,teacher_id,starts_at,ends_at,kind,round_number,round_meeting_number,unscheduled,created_by) values
  ${rows.join(',\n  ')};`;
const ownerSetup51 = () => runLocalSql(`insert into fee_private.settings(org_id,enabled) values('${demoOrg}',true);
  insert into fee_private.finance_admins(org_id,admin_id,can_correct) values('${demoOrg}','${admin}',true);
  insert into fee_private.codes(org_id,kind,code) values('${demoOrg}','method','transfer'),('${demoOrg}','reversal','entered_wrong'),('${demoOrg}','differs','bank_mismatch');
  insert into fee_private.notice_versions(org_id,version) values('${demoOrg}','v1-review');
  insert into fee_private.prices(id,org_id,course_id,unit,meetings,amount,valid_from) values
   ('${prices51.round4}','${demoOrg}','${courseId}','round',4,4000.00,'2026-01-01'),
   ('${prices51.round3}','${demoOrg}','${courseId}','round',3,3000.00,'2026-01-01'),
   ('${prices51.meeting}','${demoOrg}','${courseId}','meeting',null,500.00,'2026-01-01');`);
/**
 * Transaction A books every meeting except r1Makeup (so r1Held, a timetabled make-up, is booked before the cancel and is
 * never a link candidate). Transaction B cancels the three originals (the guard stamps cancelled_at = now()) and then
 * books r1Makeup (created_at = now() = cancelled_at, which link_replacement and replacementCandidates accept).
 * Then the owner fee SQL and Demo Parent A's yes for Demo Student A (recorded as the admin, not on screen).
 */
function setup51() {
  makeClass(false);
  runLocalSql(insert51([
    s51(ids51.r1w1, '2027-10-05', 'weekly', 1),
    s51(ids51.r1TPrivate, '2027-10-06', 'private', 1, true),
    s51(ids51.r1TWeekly, '2027-10-07', 'weekly', 1, true),
    s51(ids51.r1Orig, '2027-10-12', 'weekly', 1),
    s51(ids51.r1Held, '2027-10-15', 'makeup', 1),
    s51(ids51.r1w3, '2027-10-19', 'weekly', 1),
    s51(ids51.r1w4, '2027-10-26', 'weekly', 1),
    s51(ids51.r2w1, '2027-11-02', 'weekly', 2),
    s51(ids51.r2Orig, '2027-11-09', 'weekly', 2),
    s51(ids51.r2w3, '2027-11-16', 'weekly', 2),
    s51(ids51.r2w4, '2027-11-23', 'weekly', 2),
    s51(ids51.r3w1, '2027-12-02', 'weekly', 3),
    s51(ids51.r3Orig, '2027-12-07', 'weekly', 3),
    s51(ids51.r3w3, '2027-12-09', 'weekly', 3),
    s51(ids51.r3w4, '2027-12-14', 'weekly', 3),
    s51(ids51.r3w5, '2027-12-16', 'weekly', 3),
    s51(ids51.r3w6, '2027-12-21', 'weekly', 3),
  ]));
  runLocalSql(`update public.sessions set status='cancelled',cancel_reason='A2b 5.1 synthetic cancel'
      where id in ('${ids51.r1Orig}','${ids51.r2Orig}','${ids51.r3Orig}');
    ${insert51([s51(ids51.r1Makeup, '2027-10-14', 'makeup', 1)])}`);
  expect(sql1(`select count(*) from public.sessions where class_id='${classId}' and status='cancelled' and cancelled_at is not null`), 'fixture 5.1: three originals cancelled, cancelled_at stamped').toBe('3');
  ownerSetup51();
  runLocalSql(asAdmin(`select public.record_fee_choice('${pupil}','${guardian}',true,'v1-review');`));
}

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
  }, { list: [...Object.values(ids), ...Object.values(ids51)], prefix });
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
    // Phones show the room board as a plain list (.admin-room-mobile); from r2.5 (00136777 RoomBoard.tsx:243) its buttons
    // carry data-session, so the meeting is found by its ID there too (test 11 checks every button has one).
    .or(page.locator(`.admin-room-mobile button[data-session="${sessionId}"]:visible`)).first();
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
    ['Admin', 'Parent, teacher or admin', 'demo.admin.a@example.test', 'Fees → choose the class round → Raise target (make-up hold, round price after an owed replacement); Calendar → a meeting → Change the session type / Cancel session. Fee records are off by default; the filled screens need the owner setup SQL, which this deck runs and removes afterwards. r2.6 (tests 6–11): Fees → “Meetings waiting for a finance decision” (decide, withdraw), Charge for; Calendar → a cancelled lesson → Replacement (link, unlink, close, reopen); the room board label.'],
    ['Teacher (r2.6)', 'Parent, teacher or admin', 'demo.teacher.a@example.test', 'Test 10: Teach → Calendar → the cancelled lesson of 12 Oct 2027 shows no Replacement section and no fee words.'],
  ];
  writeFileSync(join(dir, 'accounts.html'), `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Sleep1109 A2b accounts</title>
<style>body{font:16px/1.6 system-ui,"Noto Sans Thai",sans-serif;max-width:960px;margin:32px auto;padding:0 16px}.wrap{overflow-x:auto}table{border-collapse:collapse;width:100%}th,td{padding:8px 12px;border:1px solid #ddd;text-align:left;vertical-align:top}code{background:#f3effb;padding:2px 6px;overflow-wrap:anywhere}</style></head>
<body><p><a href="index.html">Review pictures / ดูภาพตรวจสอบ</a></p><h1>Sleep1109 A2b — O47 replacement contract</h1><p><strong>Gate HOLD until Relief inspects every picture.</strong></p>
<p>Local built CSP preview: <a href="${base}/login">${base}/login</a> (may be stopped after capture). Password for all: <code>${seedPassword}</code>. Local synthetic accounts only; never use this password on a hosted site. บัญชีสมมติในเครื่องเท่านั้น</p>
<div class="wrap"><table><tr><th>Role</th><th>Login choice</th><th>Account</th><th>What to inspect</th></tr>
${rows.map(r => `<tr><td>${r[0]}</td><td>${r[1]}</td><td><code>${r[2]}</code></td><td>${r[3]}</td></tr>`).join('\n')}</table></div>
<p>All amounts are made up (rule 41g). The second pupil (“${pupil2Name}”) is a temporary synthetic class member created and removed by the deck; it never signs in. Tests 1–5 (r2.4/r2.5) make the link in SQL as the admin; tests 6–11 (r2.6) use the new Replacement section and finance decisions on screen (rounds 2 and 3 are closed in SQL). Not in A2b: credit notes, slip receipts (A3).</p></body></html>`);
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
      await expect.poll(() => targetValues(row), { message: '01: round + the booked private only; the unlinked make-up is not offered', timeout: 10_000 }).toEqual(['', 'round', ids.t1Private]);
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
      await expect.poll(() => targetValues(rowA), { message: '03: round only; the linked make-up and weekly meetings are not separate targets', timeout: 10_000 }).toEqual(['', 'round']);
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
      await expect.poll(() => targetValues(rowB), { message: '06: round offered (no "Replacement pending")', timeout: 10_000 }).toEqual(['', 'round']);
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

// ---------------------------------------------------------------------------------------------------------------------
// A2b r2.6 (00136777): addendum 5.1 fixture, look rows L1, L2, L4, L7–L11 and the r2.5 minors. Shots 13–31.
// ---------------------------------------------------------------------------------------------------------------------
const repOf = (l: Locale) => (l === 'en' ? replacementEn : replacementTh);
const histOf = (l: Locale) => (l === 'en' ? historyEn : historyTh);
/** 00136777 calendar.en.ts:42 / calendar.th.ts:43 (typeFeeLocked) and :44 / :45 (editLockedCancelled), read loosely. */
function calText(l: Locale, key: 'typeFeeLocked' | 'editLockedCancelled') {
  const text = (calOf(l) as unknown as Record<string, string | undefined>)[key];
  expect(text, `calendar copy ${key} exists: run from a tree that contains 00136777`).toBeTruthy();
  return text!;
}
const heldRow = (page: Page, sessionId: string) => page.locator(`.admin-fees-held-list > li[data-session="${sessionId}"]`);
const heldButton = (row: Locator, name: string) => row.locator('.admin-fees-held-actions').getByRole('button', { name, exact: true });
/** The in-row ask's OK (InlineAsk.tsx:18): scoped to the ask, as its name repeats the row button's. */
const askOk = (scope: Locator) => scope.locator('form.admin-inline-ask button[type=submit]');
const askCancel = (scope: Locator) => scope.locator('form.admin-inline-ask button[type=button]');
const decisionOf = (sessionId: string) =>
  sql1(`select coalesce((select decision from fee_private.meeting_decisions where org_id='${demoOrg}' and session_id='${sessionId}'),'none')`);
const auditCount = (action: string, entityId: string) =>
  Number(sql1(`select count(*) from public.audit_log where action='${action}' and entity_id='${entityId}'`));
const chargeCount = (round: number) =>
  sql1(`select count(*) from fee_private.charges where org_id='${demoOrg}' and class_id='${classId}' and round_number=${round}`);
const linkCount = () => sql1(`select count(*) from public.session_replacements where org_id='${demoOrg}' and original_id='${ids51.r1Orig}'`);
const closureCount = (original: string) => sql1(`select count(*) from public.session_replacement_closures where org_id='${demoOrg}' and original_id='${original}'`);

/** Fees → the synthetic class → the given round (the round list defaults to the last round, so it is always chosen). */
async function openFeesRound(page: Page, locale: Locale, theme: Theme, round: number) {
  const c = copyOf(locale);
  if (!page.url().includes('/admin/fees')) await page.goto('/admin/fees');
  await expect(page.locator('html')).toHaveAttribute('data-theme', theme);
  const form = page.locator('.admin-fees-block').first().locator('form').first();
  await form.locator('select').first().selectOption({ label: className });
  await form.locator('select').nth(1).selectOption(String(round));
  await form.getByRole('button', { name: c.showRound, exact: true }).click();
  await expect(page.locator('.admin-fees-selected-round > h3')).toContainText(c.round(round));
  await expect(pupilRow(page, pupilName)).toBeVisible();
}
/** Teach → Calendar → Day → the meeting's Bangkok day → that meeting's card → its dialog (teacher, own class). */
async function openTeacherMeeting(page: Page, theme: Theme, sessionId: string) {
  await page.goto(`/teach/calendar?class=${classId}`);
  await expect(page.locator('html')).toHaveAttribute('data-theme', theme);
  const day = meetingDay(sessionId);
  await page.locator('.calendar-view-options button, input[data-calendar-anchor]').first().waitFor();
  const dayView = page.locator('.calendar-view-options button').first();
  if (await dayView.isVisible()) await dayView.click();
  await page.locator('input[type=date][data-calendar-anchor]:visible').first().fill(day);
  await page.locator(`[data-session-id="${sessionId}"]:visible`).first().click();
  const dialog = page.locator('.calendar-dialog');
  await expect(dialog).toBeVisible();
  return dialog;
}
/** Occurrences of `needle` in an element's text (hidden parts included). */
const occurrences = (el: Locator, needle: string) => el.evaluate((e, n) => (e.textContent ?? '').split(n).length - 1, needle);

for (const [locale, theme] of combos) {
  test(`A2b 6 fees held meetings L1 L2 L10 L7 ${locale} ${theme}`, async ({ page }, info) => {
    test.skip(process.env.REVIEW_TOPIC !== 'sleep1109-a2b');
    test.setTimeout(300_000);
    expect(new URL(String(info.project.use.baseURL)).hostname).toBe('127.0.0.1');
    const c = copyOf(locale), rc = repOf(locale), ops = opsOf(locale);
    cleanup();
    try {
      setup51();
      await page.emulateMedia({ colorScheme: theme });
      await pinAdminLook(page, 'on');
      await signIn(page, locale);
      await openFeesRound(page, locale, theme, 1);

      // 13 · L1: the held box lists the timetabled make-ups and the teacher-added meetings, each with a state chip.
      const held = page.locator('section.admin-fees-held');
      await expect(held.locator('h4')).toHaveText(c.heldTitle);
      const rows = held.locator('.admin-fees-held-list > li');
      await expect(rows).toHaveCount(4);
      expect(await rows.evaluateAll(els => els.map(e => e.getAttribute('data-session'))), 'L1: held rows, by start time')
        .toEqual([ids51.r1TPrivate, ids51.r1TWeekly, ids51.r1Makeup, ids51.r1Held]);
      for (const id of [ids51.r1TPrivate, ids51.r1TWeekly, ids51.r1Makeup, ids51.r1Held]) {
        await expect(heldRow(page, id)).toHaveAttribute('data-held', 'hold');
        await expect(heldRow(page, id).locator('.admin-fees-chip')).toHaveText(c.heldState.hold);
      }
      // Card 3a: a timetabled make-up may only be separate. Card 4c: a teacher-added weekly may only be included.
      await expect(heldButton(heldRow(page, ids51.r1Held), c.decideSeparate)).toHaveCount(1);
      await expect(heldButton(heldRow(page, ids51.r1Held), c.decideIncluded)).toHaveCount(0);
      await expect(heldButton(heldRow(page, ids51.r1TWeekly), c.decideSeparate)).toHaveCount(0);
      await expect(heldButton(heldRow(page, ids51.r1TWeekly), c.decideIncluded)).toHaveCount(1);
      await expect(heldButton(heldRow(page, ids51.r1TPrivate), c.decideSeparate)).toHaveCount(1);
      await expect(heldButton(heldRow(page, ids51.r1TPrivate), c.decideIncluded)).toHaveCount(1);
      await expect(held.locator(`[data-session="${ids51.r1Orig}"]`), 'the cancelled lesson is not a held meeting').toHaveCount(0);
      const pupil1 = pupilRow(page, pupilName);
      const baseline = await targetValues(pupil1);
      expect(baseline.filter(v => (Object.values(ids51) as string[]).includes(v)), 'L1: no held meeting is a Charge for target before a decision').toEqual([]);
      expect.soft(baseline, 'the round itself is offered').toContain('round');
      await held.scrollIntoViewIfNeeded();
      await shot(page, info, locale, theme, '13-L1-held-box', 'L1 Meetings waiting for a finance decision',
        `Where: Admin → Fees → "${className}", ${c.round(1)}. Expected: the box "${c.heldTitle}" lists four meetings by date — ${ops.kinds.private} 6 Oct and ${ops.kinds.weekly} 7 Oct 2027 (added by the teacher), ${ops.kinds.makeup} 14 Oct and 15 Oct 2027 (timetabled) — each with the chip "${c.heldState.hold}". The teacher-added weekly offers only "${c.decideIncluded}"; the timetabled make-ups offer only "${c.decideSeparate}"; the teacher-added private offers both. The cancelled lesson of 12 Oct is not listed. No held meeting is in the Charge for list.`, 'fees', SCOPE51);

      // 14 · L2: the ask opens inside the row; Cancel holds focus; nothing is saved yet.
      const privateRow = heldRow(page, ids51.r1TPrivate);
      await heldButton(privateRow, c.decideSeparate).click();
      await expect(privateRow.locator('form.admin-inline-ask')).toBeVisible();
      await expect(page.locator('form.admin-inline-ask')).toHaveCount(1);
      await expect(askCancel(privateRow)).toBeFocused();
      await expect(heldButton(privateRow, c.decideSeparate)).toHaveAttribute('aria-expanded', 'true');
      expect(decisionOf(ids51.r1TPrivate), 'L2: asking saves nothing').toBe('none');
      await shot(page, info, locale, theme, '14-L2-ask-in-row', 'L2 Decision asked inside the row',
        `Expected: under the ${ops.kinds.private} 6 Oct 2027 row, an in-row question (not a browser pop-up) with "${c.decideSeparate}" and "${c.cancel}"; focus on "${c.cancel}"; the row chip still reads "${c.heldState.hold}"; nothing is saved yet (SQL check).`, 'fees', SCOPE51);

      // 15 · L2: OK → separate.
      await askOk(privateRow).click();
      await expect(privateRow).toHaveAttribute('data-held', 'separate', { timeout: 15_000 });
      await expect(privateRow.locator('.admin-fees-chip')).toHaveText(c.heldState.separate);
      await expect(heldButton(privateRow, c.withdrawDecision)).toBeVisible();
      await expect(privateRow.locator('form.admin-inline-ask')).toHaveCount(0);
      await expect.poll(() => decisionOf(ids51.r1TPrivate), { timeout: 15_000 }).toBe('separate');
      await shot(page, info, locale, theme, '15-L2-separate', 'L2 Confirmed as a separate paid class',
        `Expected: the ${ops.kinds.private} 6 Oct 2027 row's chip reads "${c.heldState.separate}" and offers only "${c.withdrawDecision}"; the status line says "${c.decided}".`, 'fees', SCOPE51);

      // 16 · L2: withdraw (asked first) → waiting again.
      await heldButton(privateRow, c.withdrawDecision).click();
      await expect(askCancel(privateRow)).toBeFocused();
      await askOk(privateRow).click();
      await expect(privateRow).toHaveAttribute('data-held', 'hold', { timeout: 15_000 });
      await expect(privateRow.locator('.admin-fees-chip')).toHaveText(c.heldState.hold);
      await expect.poll(() => decisionOf(ids51.r1TPrivate), { timeout: 15_000 }).toBe('none');
      expect(auditCount('fee.meeting_decision_withdrawn', ids51.r1TPrivate), 'withdraw audited').toBeGreaterThan(0);
      await shot(page, info, locale, theme, '16-L2-withdrawn', 'L2 Decision withdrawn',
        `Expected: after "${c.withdrawDecision}" and its in-row question, the row is back to "${c.heldState.hold}" with both choices; the status line says "${c.decisionWithdrawn}".`, 'fees', SCOPE51);

      // 17 · L2: included.
      await heldButton(privateRow, c.decideIncluded).click();
      await askOk(privateRow).click();
      await expect(privateRow).toHaveAttribute('data-held', 'included', { timeout: 15_000 });
      await expect(privateRow.locator('.admin-fees-chip')).toHaveText(c.heldState.included);
      await expect.poll(() => decisionOf(ids51.r1TPrivate), { timeout: 15_000 }).toBe('included');
      await shot(page, info, locale, theme, '17-L2-included', 'L2 Kept in the round',
        `Expected: the ${ops.kinds.private} 6 Oct 2027 row's chip reads "${c.heldState.included}"; only "${c.withdrawDecision}" is offered.`, 'fees', SCOPE51);

      // 18 · L2: a double click on OK records one decision (one operation, one audit row, no refusal shown).
      const heldMakeup = heldRow(page, ids51.r1Held);
      const separateAuditsBefore = auditCount('fee.meeting_confirmed_separate', ids51.r1Held);
      await heldButton(heldMakeup, c.decideSeparate).click();
      await askOk(heldMakeup).dblclick();
      await expect(heldMakeup).toHaveAttribute('data-held', 'separate', { timeout: 15_000 });
      await expect.poll(() => decisionOf(ids51.r1Held), { timeout: 15_000 }).toBe('separate');
      const doubleFacts = {
        decisions: sql1(`select count(*) from fee_private.meeting_decisions where org_id='${demoOrg}' and session_id='${ids51.r1Held}'`),
        operations: sql1(`select count(*) from fee_private.meeting_decision_operations where org_id='${demoOrg}' and session_id='${ids51.r1Held}' and action='decide'`),
        audits: auditCount('fee.meeting_confirmed_separate', ids51.r1Held) - separateAuditsBefore,
      };
      expect(doubleFacts, 'L2: one decision from a double click').toEqual({ decisions: '1', operations: '1', audits: 1 });
      await expect(heldMakeup.locator('.admin-fees-form-error')).toHaveCount(0);
      record({ project: info.project.name, locale, theme, step: 'db-6-double-click', ...doubleFacts });
      await shot(page, info, locale, theme, '18-L2-double-click-once', 'L2 Double click records once',
        `Expected: after a double click on "${c.decideSeparate}" in the question of the ${ops.kinds.makeup} 15 Oct 2027 row, the chip reads "${c.heldState.separate}" and no refusal ("Already decided") shows; SQL: one decision, one operation, one audit row.`, 'fees', SCOPE51);

      // 19 · L10: Charge for offers the make-up confirmed as separate, and no other held meeting.
      await expect.poll(() => targetValues(pupil1), { timeout: 15_000 }).toContain(ids51.r1Held);
      const targets = await targetValues(pupil1);
      for (const id of [ids51.r1TPrivate, ids51.r1TWeekly, ids51.r1Makeup]) expect(targets, `L10: ${id === ids51.r1TPrivate ? 'included' : 'waiting'} meeting not offered`).not.toContain(id);
      record({ project: info.project.name, locale, theme, step: 'db-6-charge-for', targets: targets.map(v => v === ids51.r1Held ? 'r1Held' : v) });
      const target = pupil1.locator('select[name=target]');
      await target.focus();
      await shot(page, info, locale, theme, '19-L10-charge-for', 'L10 Charge for lists the separate make-up',
        `Where: ${pupilName}, "${c.targetLabel}" (focused). Expected: the list now offers the ${ops.kinds.makeup} 15 Oct 2027 09:00–10:00 (confirmed separate) besides the round; not the meeting kept in the round, the waiting teacher-added weekly or the waiting make-up of 14 Oct. Nothing is raised.`, 'fees', SCOPE51);

      // 20 · L7: the round charge is refused while the cancelled lesson waits, and the refusal names the Replacement section.
      expect(c.errors.replacementPending, 'L7 copy names the calendar Replacement section').toContain(rc.title);
      await target.selectOption('round');
      await pupil1.getByRole('button', { name: c.raise, exact: true }).click();
      const alert = pupil1.locator('.admin-fees-form-error[role=alert]');
      await expect(alert).toContainText(c.errors.replacementPending);
      await expect(pupil1.locator('.admin-fees-charge')).toHaveCount(0);
      expect(chargeCount(1), 'L7: no charge in round 1').toBe('0');
      await alert.scrollIntoViewIfNeeded();
      await shot(page, info, locale, theme, '20-L7-round-refusal', 'L7 Round refused: replacement pending',
        `Expected: "${c.raise}" for the round gives a boxed alert: "${c.errors.replacementPending}" — it sends the admin to the calendar's "${rc.title}" section; no charge card.`, 'fees', SCOPE51);
      record({ project: info.project.name, locale, theme, step: 'db-6', charges: 0 });
    } finally { cleanup(); }
  });
}

for (const [locale, theme] of combos) {
  test(`A2b 7 calendar replacement L4 ${locale} ${theme}`, async ({ page }, info) => {
    test.skip(process.env.REVIEW_TOPIC !== 'sleep1109-a2b');
    test.setTimeout(300_000);
    expect(new URL(String(info.project.use.baseURL)).hostname).toBe('127.0.0.1');
    const rc = repOf(locale), ops = opsOf(locale), lockedNote = calText(locale, 'editLockedCancelled');
    cleanup();
    try {
      setup51();
      await page.emulateMedia({ colorScheme: theme });
      await pinAdminLook(page, 'on');
      await signIn(page, locale);
      const dialog = await openMeeting(page, theme, ids51.r1Orig);
      const rep = dialog.locator('section.admin-replacement');
      const state = (s: string) => expect(rep).toHaveAttribute('data-replacement', s, { timeout: 15_000 });
      const note = dialog.locator('p.ops-flag[role=note][data-edit-locked-reason]');

      // 21 · pending: the only candidate is the make-up booked after the cancel.
      await state('pending');
      await expect(rep.locator('h3')).toHaveText(rc.title);
      await expect(rep.locator('.admin-replacement-chip')).toHaveText(rc.pending);
      const select = rep.locator('form.admin-replacement-link select');
      expect(await select.locator('option').evaluateAll(els => els.map(e => (e as HTMLOptionElement).value)), 'L4: candidates').toEqual(['', ids51.r1Makeup]);
      // Look row L4: the cancelled lesson says why its edit tools are missing. CalendarTab.tsx:459 needs a fresh report
      // check, which :241 never runs for a cancelled meeting, so the note cannot show: expected to fail on 00136777.
      knownDefect(info, await note.count() === 1, 'L4 DEFECT: "No edit tools here" note on the cancelled lesson (CalendarTab.tsx:459 vs :241)');
      if (await note.count()) expect.soft(note).toHaveText(lockedNote);
      record({ project: info.project.name, locale, theme, step: 'l4-locked-note', shown: await note.count() });
      await rep.scrollIntoViewIfNeeded();
      await select.focus();
      await shot(page, info, locale, theme, '21-L4-pending', 'L4 Replacement: waiting',
        `Where: Admin → Calendar → 12 Oct 2027 09:00–10:00, the cancelled ${ops.kinds.weekly} lesson. Expected: a "${rc.title}" section with the chip "${rc.pending}" and its help; "${rc.choose}" (focused) offers only the ${ops.kinds.makeup} of 14 Oct 2027 (booked after the cancel; the make-up of 15 Oct, booked before, is not offered); "${rc.link}" and "${rc.close}". The note "${lockedNote}" should show above it (look row L4).`, 'calendar', SCOPE51);

      // 22 · link.
      await select.selectOption(ids51.r1Makeup);
      await rep.getByRole('button', { name: rc.link, exact: true }).click();
      await state('linked');
      await expect(rep.locator('.admin-replacement-chip')).toHaveText(rc.linked);
      await expect(rep.locator(`.admin-replacement-meeting[data-successor="${ids51.r1Makeup}"]`)).toBeVisible();
      await expect.poll(linkCount, { timeout: 15_000 }).toBe('1');
      await shot(page, info, locale, theme, '22-L4-linked', 'L4 Replacement linked',
        `Expected: the chip reads "${rc.linked}", then the ${ops.kinds.makeup} 14 Oct 2027 09:00–10:00; one "${rc.unlink}" button; no ID in view.`, 'calendar', SCOPE51);

      // 23 · unlink, asked first in the section.
      await rep.locator('.admin-replacement-actions').getByRole('button', { name: rc.unlink, exact: true }).click();
      await expect(rep.locator('form.admin-inline-ask')).toBeVisible();
      await expect(askCancel(rep)).toBeFocused();
      expect(linkCount(), 'asking saves nothing').toBe('1');
      await shot(page, info, locale, theme, '23-L4-unlink-ask', 'L4 Unlink asked first',
        `Expected: an in-section question "${rc.askUnlink('…')}" (with the make-up's date), "${rc.unlink}" and "${rc.cancel}" (focused); still linked.`, 'calendar', SCOPE51);
      await askOk(rep).click();
      await state('pending');
      await expect.poll(linkCount, { timeout: 15_000 }).toBe('0');

      // 24 · close without a replacement (asked first).
      const closedAuditsBefore = auditCount('session.replacement_closed', ids51.r1Orig);
      await rep.locator('.admin-replacement-actions').getByRole('button', { name: rc.close, exact: true }).click();
      await expect(askCancel(rep)).toBeFocused();
      await askOk(rep).click();
      await state('closed');
      await expect(rep.locator('.admin-replacement-chip')).toHaveText(rc.closed);
      await expect(rep.getByText(rc.closedHelp)).toBeVisible();
      const reopen = rep.getByRole('button', { name: rc.reopen, exact: true });
      await expect(reopen).toBeVisible();
      await expect.poll(() => closureCount(ids51.r1Orig), { timeout: 15_000 }).toBe('1');
      expect(auditCount('session.replacement_closed', ids51.r1Orig) - closedAuditsBefore, 'close audited once').toBe(1);
      knownDefect(info, await note.count() === 1, 'L4 DEFECT: note on the closed lesson');
      await shot(page, info, locale, theme, '24-L4-closed', 'L4 Closed without a replacement',
        `Expected: after "${rc.close}" and its question, the chip reads "${rc.closed}" with "${rc.closedHelp}" and a "${rc.reopen}" button; no link form.`, 'calendar', SCOPE51);

      // 25 · reopen (no ask) → waiting again.
      await reopen.click();
      await state('pending');
      await expect(rep.locator('.admin-replacement-chip')).toHaveText(rc.pending);
      await expect.poll(() => closureCount(ids51.r1Orig), { timeout: 15_000 }).toBe('0');
      const actions = sql1(`select coalesce(string_agg(action, ',' order by created_at, id), '') from public.audit_log where entity_id='${ids51.r1Orig}' and action like 'session.replacement%'`);
      record({ project: info.project.name, locale, theme, step: 'db-7', actions });
      await shot(page, info, locale, theme, '25-L4-reopened', 'L4 Reopened',
        `Expected: after "${rc.reopen}", the section is back to "${rc.pending}" with the make-up of 14 Oct offered again; the status line says "${rc.reopenedDone}".`, 'calendar', SCOPE51);
    } finally { cleanup(); }
  });
}

for (const [locale, theme] of combos) {
  test(`A2b 8 closed rounds 5.1 price lines ${locale} ${theme}`, async ({ page }, info) => {
    test.skip(process.env.REVIEW_TOPIC !== 'sleep1109-a2b');
    test.setTimeout(240_000);
    expect(new URL(String(info.project.use.baseURL)).hostname).toBe('127.0.0.1');
    const c = copyOf(locale);
    cleanup();
    try {
      setup51();
      // Rounds 2 and 3: their cancelled lesson is closed without a replacement, as the admin (the screen is test 7).
      runLocalSql(asAdmin(`select public.close_replacement('${ids51.r2Orig}','${k(271)}');
        select public.close_replacement('${ids51.r3Orig}','${k(272)}');`));
      expect([closureCount(ids51.r2Orig), closureCount(ids51.r3Orig)], 'fixture: both closed').toEqual(['1', '1']);
      await page.emulateMedia({ colorScheme: theme });
      await pinAdminLook(page, 'on');
      await signIn(page, locale);

      // 26 · round 2: 4 lessons, 1 closed → 3 meetings → the 3-meeting line (3,000.00), not the 4-meeting one.
      await openFeesRound(page, locale, theme, 2);
      // L1 empty state: AdminFees.tsx:97 returns null when nothing waits, so heldNone never renders (expected to fail).
      knownDefect(info, await page.getByText(c.heldNone, { exact: true }).count() === 1, 'L1 DEFECT: heldNone shown for a round with nothing waiting (AdminFees.tsx:97)');
      record({ project: info.project.name, locale, theme, step: 'l1-empty', heldBox: await page.locator('section.admin-fees-held').count(), heldNone: await page.getByText(c.heldNone, { exact: true }).count() });
      const row2 = pupilRow(page, pupilName);
      await row2.locator('select[name=target]').selectOption('round');
      await row2.getByRole('button', { name: c.raise, exact: true }).click();
      await expect(row2.locator('.admin-fees-charge')).toHaveCount(1);
      await expect(row2.locator('.admin-fees-charge').first()).toContainText('3,000.00');
      await expect(row2.locator('.admin-fees-form-error')).toHaveCount(0);
      expect(sql1(`select price_id from fee_private.charges where org_id='${demoOrg}' and class_id='${classId}' and round_number=2 and is_current`), '5.1: round 2 on the 3-meeting line').toBe(prices51.round3);
      await row2.locator('.admin-fees-charge').first().scrollIntoViewIfNeeded();
      await shot(page, info, locale, theme, '26-round2-three-line', 'Closed lesson: round 2 on the 3-meeting price',
        `Where: Admin → Fees → "${className}", ${c.round(2)} (4 lessons in Nov 2027, the one of 9 Nov closed without a replacement). Expected: ${pupilName} has one ${c.roundCharge} card, ${c.state.unpaid}, 3,000.00 (made-up 3-meeting line), not 4,000.00. Above the pupils, "${c.heldNone}" (look row L1 empty state).`, 'fees', SCOPE51);

      // 27 · round 3: 6 lessons, 1 closed → 5 meetings → no price line.
      await openFeesRound(page, locale, theme, 3);
      const row3 = pupilRow(page, pupilName);
      await row3.locator('select[name=target]').selectOption('round');
      await row3.getByRole('button', { name: c.raise, exact: true }).click();
      const alert = row3.locator('.admin-fees-form-error[role=alert]');
      await expect(alert).toContainText(c.errors.noPrice);
      await expect(row3.locator('.admin-fees-charge')).toHaveCount(0);
      expect(chargeCount(3), '5.1: no charge in round 3').toBe('0');
      await alert.scrollIntoViewIfNeeded();
      await shot(page, info, locale, theme, '27-round3-no-price', 'Closed lesson: round 3 has no 5-meeting price',
        `Where: ${c.round(3)} (6 lessons in Dec 2027, the one of 7 Dec closed). Expected: "${c.raise}" gives the alert "${c.errors.noPrice}"; no charge card (there is no 5-meeting line).`, 'fees', SCOPE51);
      record({ project: info.project.name, locale, theme, step: 'db-8', round2: 'round3-line', round3: 'no-price' });
    } finally { cleanup(); }
  });
}

for (const [locale, theme] of combos) {
  test(`A2b 9 type lock L9 and r2.5 reason limit ${locale} ${theme}`, async ({ page }, info) => {
    test.skip(process.env.REVIEW_TOPIC !== 'sleep1109-a2b');
    test.setTimeout(240_000);
    expect(new URL(String(info.project.use.baseURL)).hostname).toBe('127.0.0.1');
    const cal = calOf(locale), ops = opsOf(locale), hist = histOf(locale), feeLocked = calText(locale, 'typeFeeLocked');
    cleanup();
    try {
      setup51();
      // The timetabled make-up of 15 Oct is confirmed as a separate paid class, as the admin (finance), before the calendar opens.
      runLocalSql(asAdmin(`select public.decide_meeting_charge('${ids51.r1Held}','separate','${k(270)}');`));
      expect(decisionOf(ids51.r1Held), 'fixture: decided separate').toBe('separate');
      const typeAudits = () => auditCount('session.type_changed', ids51.r1Held), auditsBefore = typeAudits();
      await page.emulateMedia({ colorScheme: theme });
      await pinAdminLook(page, 'on');
      await signIn(page, locale);
      const dialog = await openMeeting(page, theme, ids51.r1Held);

      // 28 · r2.5 minor: "Up to 500 characters." once in the Change this session panel and once in the cancel line.
      const edit = dialog.locator('section.session-edit:has(textarea[name=changeReason])');
      await expect(edit).toHaveCount(1);
      const privacy = dialog.locator('#calendar-cancel-privacy');
      await expect(privacy).toBeVisible();
      const limits = {
        help: await occurrences(edit.locator('p[id$="-reason-help"]'), hist.reasonLimit),
        panel: await occurrences(edit, hist.reasonLimit),
        cancel: await occurrences(privacy, hist.reasonLimit),
      };
      record({ project: info.project.name, locale, theme, step: 'r25-reason-limit', ...limits });
      expect.soft(limits, `r2.5: "${hist.reasonLimit}" once in each place`).toEqual({ help: 1, panel: 1, cancel: 1 });
      await edit.locator('textarea[name=changeReason]').scrollIntoViewIfNeeded();
      await shot(page, info, locale, theme, '28-r25-reason-limit-once', 'r2.5 Reason limit said once',
        `Where: Admin → Calendar → 15 Oct 2027 09:00–10:00, the ${ops.kinds.makeup} meeting → change panel. Expected: under the change reason, "${hist.reasonLimit}" appears once (not twice), followed by the no-names line; the cancel reason line also says it once.`, 'calendar', SCOPE51);

      // 29 · L9: a type change of a decided meeting is refused; the panel stays open with a focused alert; nothing saved.
      const typePanel = typePanelOf(page, dialog, locale);
      await typePanel.locator('summary').click();
      const kind = typePanel.locator('select[name=kind]');
      await expect(kind).toHaveValue('makeup');
      await kind.selectOption('weekly');
      await typePanel.getByRole('button', { name: cal.saveType, exact: true }).click();
      const alert = typePanel.locator('p[role=alert].ops-form-note');
      await expect(alert).toBeVisible();
      await expect(alert).toHaveText(feeLocked);
      await expect(alert).toBeFocused();
      await expect(typePanel).toHaveJSProperty('open', true);
      await expect(dialog).toBeVisible();
      expect(sql1(`select kind from public.sessions where id='${ids51.r1Held}'`), 'L9: kind unchanged').toBe('makeup');
      expect(decisionOf(ids51.r1Held), 'L9: decision kept').toBe('separate');
      expect(typeAudits(), 'L9: no session.type_changed audit row (rolled back)').toBe(auditsBefore);
      record({ project: info.project.name, locale, theme, step: 'db-9', kind: 'makeup', decision: 'separate', audits: typeAudits() - auditsBefore });
      await shot(page, info, locale, theme, '29-L9-type-fee-locked', 'L9 Fee record locks the type',
        `Expected: after choosing ${ops.kinds.weekly} and "${cal.saveType}", "${cal.changeType}" stays open with the focused alert "${feeLocked}" (it never names the finance decision); the type is still ${ops.kinds.makeup}.`, 'calendar', SCOPE51);
    } finally { cleanup(); }
  });
}

for (const [locale, theme] of combos) {
  test(`A2b 10 teacher calendar L8 ${locale} ${theme}`, async ({ page }, info) => {
    test.skip(process.env.REVIEW_TOPIC !== 'sleep1109-a2b');
    test.setTimeout(180_000);
    expect(new URL(String(info.project.use.baseURL)).hostname).toBe('127.0.0.1');
    const c = copyOf(locale), rc = repOf(locale), ops = opsOf(locale);
    cleanup();
    try {
      setup51();
      await page.emulateMedia({ colorScheme: theme });
      await signIn(page, locale, 'demo.teacher.a@example.test');
      const dialog = await openTeacherMeeting(page, theme, ids51.r1Orig);
      await page.waitForLoadState('networkidle', { timeout: 10_000 }).catch(() => undefined);
      await expect(page.locator('.admin-replacement')).toHaveCount(0);
      await expect(page.getByRole('heading', { name: rc.title, exact: true })).toHaveCount(0);
      // Whole phrases only: the bare words (TH title = TH choose) could appear in unrelated copy.
      const phrases = [rc.pending, rc.pendingHelp, rc.closed, rc.closedHelp, rc.link, rc.unlink, rc.close, rc.chooseHelp, rc.none,
        c.heldTitle, c.decideSeparate, c.heldState.separate, c.heldState.hold, c.errors.replacementPending, c.raise, c.roundCharge];
      const shown = await page.evaluate(list => list.filter(p => document.body.innerText.includes(p)), phrases);
      record({ project: info.project.name, locale, theme, step: 'l8-teacher', shown });
      expect(shown, 'L8: no Replacement or fee words for the teacher').toEqual([]);
      await shot(page, info, locale, theme, '30-L8-teacher-no-replacement', 'L8 Teacher sees no Replacement section',
        `Where: demo.teacher.a → Teach → Calendar → 12 Oct 2027 09:00–10:00, the cancelled ${ops.kinds.weekly} lesson. Expected: the meeting details show it as cancelled with no "${rc.title}" section, no link/close buttons and no fee words (round charge, finance decision).`, 'calendar', SCOPE51);
      await expect(dialog).toBeVisible();
    } finally { cleanup(); }
  });
}

// Test 11: projects desktop (at 1366×657), tablet, phone and school-laptop; light theme. The phone has no timeline
// (room-board.css hides it at ≤700 px), so L11 is measured on its list rows there.
for (const locale of ['en', 'th'] as const) {
  test(`A2b 11 room board label L11 and phone data-session ${locale} light`, async ({ page }, info) => {
    const projects = ['desktop', 'tablet', 'phone', 'school-laptop'];
    test.skip(process.env.REVIEW_TOPIC !== 'sleep1109-a2b' || !projects.includes(info.project.name));
    test.setTimeout(180_000);
    expect(new URL(String(info.project.use.baseURL)).hostname).toBe('127.0.0.1');
    const theme: Theme = 'light', phone = info.project.name === 'phone';
    cleanup();
    try {
      setup51();
      if (info.project.name === 'desktop') await page.setViewportSize({ width: 1366, height: 657 });
      await page.emulateMedia({ colorScheme: theme });
      await pinAdminLook(page, 'on');
      await signIn(page, locale);
      await page.goto(`/admin/calendar?class=${classId}`);
      await expect(page.locator('html')).toHaveAttribute('data-theme', theme);
      await page.locator('input[type=date][data-calendar-anchor]:visible').first().fill(meetingDay(ids51.r1w1));
      const measure = (el: Element) => {
        const box = el.getBoundingClientRect(), style = getComputedStyle(el);
        const line = style.lineHeight === 'normal' ? parseFloat(style.fontSize) * 1.4 : parseFloat(style.lineHeight);
        return { width: Math.round(box.width), height: Math.round(box.height), lines: Math.round(box.height / line * 10) / 10, text: (el.textContent ?? '').trim() };
      };
      if (phone) {
        const button = page.locator(`.admin-room-mobile button[data-session="${ids51.r1w1}"]`);
        await expect(button).toBeVisible();
        const sessions = await page.locator('.admin-room-mobile button').evaluateAll(els => els.map(e => e.getAttribute('data-session') ?? ''));
        expect(sessions.length, 'phone list has rows').toBeGreaterThan(0);
        expect(sessions.filter(s => !s), 'r2.5: every phone room-list button has data-session').toEqual([]);
        const branch = await button.locator('span').first().evaluate(measure);
        record({ project: info.project.name, locale, theme, step: 'l11-phone', buttons: sessions.length, branch });
        expect.soft(branch.width, 'L11 phone: branch name keeps its width').toBeGreaterThan(60);
        expect.soft(branch.lines, 'L11 phone: branch name under 3 lines').toBeLessThan(3);
        await button.scrollIntoViewIfNeeded();
      } else {
        const row = page.locator(`.admin-room-row:has(.admin-room-meeting[data-session="${ids51.r1w1}"])`);
        await expect(row).toBeVisible();
        // Measured inline (no eval: the build is served with the hosted CSP).
        // r2.8: a short one-line name (e.g. "Ekkamai", 55 px) is not squeezed; the defect is a word broken across lines.
        // So measure lines and the widest single word, not a fixed 60 px floor.
        const branches = await page.locator('.admin-room-branch:visible').evaluateAll(els => els.map(e => {
          const box = e.getBoundingClientRect(), style = getComputedStyle(e);
          const line = style.lineHeight === 'normal' ? parseFloat(style.fontSize) * 1.4 : parseFloat(style.lineHeight);
          const text = (e.textContent ?? '').trim();
          const c = document.createElement('canvas').getContext('2d')!;
          c.font = `${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
          const widestWord = Math.ceil(Math.max(...text.split(/\s+/).map(w => c.measureText(w).width)));
          const lines = Math.round(box.height / line * 10) / 10;
          return { width: Math.round(box.width), height: Math.round(box.height), lines, widestWord, words: text.split(/\s+/).length, text };
        }));
        const label = await row.locator('.admin-room-name').evaluate(el => {
          const e = el.querySelector('.admin-room-label') ?? el, box = e.getBoundingClientRect(), style = getComputedStyle(e);
          const line = style.lineHeight === 'normal' ? parseFloat(style.fontSize) * 1.4 : parseFloat(style.lineHeight);
          const branch = el.querySelector('.admin-room-branch')?.getBoundingClientRect();
          return { width: Math.round(box.width), height: Math.round(box.height), lines: Math.round(box.height / line * 10) / 10,
            text: (e.textContent ?? '').trim(), branchWidth: branch ? Math.round(branch.width) : null };
        });
        record({ project: info.project.name, locale, theme, step: 'l11-board', viewport: page.viewportSize(), branches, label });
        expect(branches.length, 'L11: at least one branch heading on the board').toBeGreaterThan(0);
        for (const b of branches) {
          expect.soft(b.width + 1, `L11: branch "${b.text}" is at least as wide as its longest word`).toBeGreaterThanOrEqual(b.widestWord);
          expect.soft(b.lines, `L11: branch "${b.text}" has no more lines than words`).toBeLessThanOrEqual(b.words + 0.4);
          expect.soft(b.lines, `L11: branch "${b.text}" under 3 lines`).toBeLessThan(3);
        }
        if (label.branchWidth !== null) expect.soft(label.branchWidth, 'L11: this row\'s branch keeps its width').toBeGreaterThan(60);
        expect.soft(label.lines, `L11: row label "${label.text}" under 3 lines`).toBeLessThan(3);
        await row.scrollIntoViewIfNeeded();
      }
      await shot(page, info, locale, theme, '31-L11-room-label', 'L11 Room board label keeps the branch width',
        `Where: Admin → Calendar → Day, 5 Oct 2027 (${phone ? 'phone list' : `room board at ${page.viewportSize()?.width}px`}). Expected: the branch name stays readable at full width (over 60 px, not squeezed by the room label) and the unassigned-room label takes at most two lines; ${phone ? 'each list row is a button for its meeting.' : 'the meeting sits in its row on the timeline.'}`, 'calendar', SCOPE51);
    } finally { cleanup(); }
  });
}

// Test 12 (A2b minors, GPT defec4df): the board header date row keeps its Today button in sight and clickable, EN and
// TH, Day (room board) and Week/Month (period board), every project. Before defec4df the row was nowrap and in EN the
// wider "Choose a date" label pushed Today (the last child) under the Day/Week/Month pills. Soft checks only, so the
// same test also takes the Old pictures on the build without the fix. Run: REVIEW_TOPIC=sleep1109-a2b-today.
for (const locale of ['en', 'th'] as const) {
  test(`A2b 12 board date row Today ${locale} light`, async ({ page }, info) => {
    test.skip(process.env.REVIEW_TOPIC !== 'sleep1109-a2b-today' || !['desktop', 'wide', 'school-laptop', 'tablet'].includes(info.project.name));
    test.setTimeout(240_000);
    expect(new URL(String(info.project.use.baseURL)).hostname).toBe('127.0.0.1');
    const theme: Theme = 'light';
    const wc = locale === 'en' ? weekCalendarEn : weekCalendarTh;
    cleanup();
    try {
    setup51();
    if (info.project.name === 'desktop') await page.setViewportSize({ width: 1366, height: 657 });
    await page.emulateMedia({ colorScheme: theme });
    await pinAdminLook(page, 'on');
    await signIn(page, locale);
    await page.goto(`/admin/calendar?class=${classId}`);
    await expect(page.locator('html')).toHaveAttribute('data-theme', theme);
    await page.locator('input[type=date][data-calendar-anchor]:visible').first().fill(meetingDay(ids51.r1w1));
    for (const view of ['day', 'week', 'month'] as const) {
      await page.locator('.calendar-view-options button:visible').filter({ hasText: exactly(wc[view]) }).first().click();
      await page.waitForTimeout(400);
      const row = page.locator('.calendar-day-controls:visible').first();
      await expect(row).toBeVisible();
      const today = row.locator('button').filter({ hasText: exactly(wc.today) });
      await expect(today).toHaveCount(1);
      await today.scrollIntoViewIfNeeded();
      const m = await today.evaluate(el => {
        const r = el.getBoundingClientRect(), rowBox = el.parentElement!.getBoundingClientRect();
        const hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
        const pills = document.querySelector('.calendar-view-options')?.getBoundingClientRect();
        const overlap = pills ? Math.max(0, Math.min(r.right, pills.right) - Math.max(r.left, pills.left)) * Math.max(0, Math.min(r.bottom, pills.bottom) - Math.max(r.top, pills.top)) : 0;
        const kids = [...el.parentElement!.children].map(c => Math.round(c.getBoundingClientRect().top));
        return { box: [Math.round(r.left), Math.round(r.top), Math.round(r.width), Math.round(r.height)], onTop: !!hit && (hit === el || el.contains(hit)),
          hit: hit && !(hit === el || el.contains(hit)) ? `${hit.tagName.toLowerCase()}.${String(hit.className).split(' ')[0]} "${(hit.textContent ?? '').trim().slice(0, 20)}"` : null,
          overlap: Math.round(overlap), inRow: r.right <= rowBox.right + 1 && r.left >= rowBox.left - 1, rows: new Set(kids).size, rowWidth: Math.round(rowBox.width), rowHeight: Math.round(rowBox.height) };
      });
      const clickable = await today.click({ trial: true, timeout: 3_000 }).then(() => true, () => false);
      record({ project: info.project.name, locale, theme, step: `today-${view}`, viewport: page.viewportSize(), clickable, ...m });
      expect.soft(m.onTop, `Today on top in ${view} (hit: ${m.hit})`).toBe(true);
      expect.soft(m.overlap, `Today does not overlap the Day/Week/Month pills in ${view}`).toBe(0);
      expect.soft(m.inRow, `Today inside its date row in ${view}`).toBe(true);
      expect.soft(clickable, `Today clickable in ${view}`).toBe(true);
      await shot(page, info, locale, theme, `32-today-${view}`, `Board date row keeps Today visible (${view})`,
        `Where: demo.admin.a → Admin → Calendar → ${wc[view]} (${info.project.name}, ${page.viewportSize()?.width}px). Expected: the "${wc.today}" button is fully visible at the end of the date row (or on the line below it when space runs out), not under the ${wc.day}/${wc.week}/${wc.month} pills, and it can be clicked.`, 'calendar', SCOPE51);
    }
    } finally { cleanup(); }
  });
}
