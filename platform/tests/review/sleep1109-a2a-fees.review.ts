import { test, expect, type Page, type TestInfo } from '@playwright/test';
import { appendFileSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { openSignIn } from '../support/sign-in';
import { pinAdminLook } from '../support/admin-look';
import { demoOrg, readLocalSql, runLocalSql, seedPassword } from '../support/local-db';
import { feesEn, feesTh } from '../../apps/web/src/features/operations/admin-v2/fees.i18n';
import { capture } from './support';

// Sleep1109 A2a gate (gpt/sleep1109-admin-meetings aba99e04): private/intro meeting charges inside an existing round.
// One synthetic class, round 1 = two weekly meetings, one booked private, one booked intro, one cancelled private and one
// teacher-added (unscheduled) private. The Raise target must offer the round and the two booked meetings only; raising
// each one removes it; the empty-meetings line appears only after everything is raised; no raw meeting ID is visible.
// Fee setup is the owner SQL with made-up values (rule 41g); every fee row and the class are removed after each test.
// One school fee switch, so tests run one at a time. Run: REVIEW_TOPIC=sleep1109-a2a REVIEW_DIR=<pack> npx playwright test
//   --config=playwright.sleep1109.config.ts --project=desktop --project=tablet --project=phone --workers=1
test.use({ screenshot: 'off', video: 'off', trace: 'off' });
type Locale = 'en' | 'th';
type Theme = 'light' | 'dark';
const copyOf = (l: Locale) => (l === 'en' ? feesEn : feesTh);
const admin = '00000000-0000-4000-8000-000000000001', teacher = '00000000-0000-4000-8000-000000000002';
const pupil = '00000000-0000-4000-8000-000000000004'; // Demo Student A, verified guardian Demo Parent A
const k = (n: number) => `fe5a2a00-0000-4000-8000-${String(n).padStart(12, '0')}`;
const className = 'A2a meetings class (synthetic)';
const SCOPE = 'Local synthetic demo stack on the freshly built CSP candidate; owner fee SQL with made-up values, removed after each test. Browser emulation, not hosted or physical-device evidence.';
const ids = { weekly1: k(40), weekly2: k(41), privateBooked: k(42), introBooked: k(43), privateCancelled: k(44), privateExtra: k(45) };

const clearFees = `delete from fee_private.receipts where org_id='${demoOrg}' and student_id='${pupil}';
  delete from fee_private.charges where org_id='${demoOrg}' and student_id='${pupil}' and chain_id<>id;
  delete from fee_private.charges where org_id='${demoOrg}' and student_id='${pupil}';
  delete from fee_private.choices where org_id='${demoOrg}' and student_id='${pupil}';
  delete from fee_private.prices where id in ('${k(60)}','${k(61)}');
  delete from fee_private.codes where org_id='${demoOrg}' and code in ('transfer','entered_wrong','bank_mismatch');
  delete from fee_private.notice_versions where org_id='${demoOrg}' and version='v1-review';
  delete from fee_private.finance_admins where org_id='${demoOrg}' and admin_id='${admin}';
  delete from fee_private.settings where org_id='${demoOrg}';`;
const cleanup = () => runLocalSql(`${clearFees}
  delete from public.sessions where class_id='${k(30)}'; delete from public.class_members where class_id='${k(30)}';
  delete from public.class_operational_courses where class_id='${k(30)}';
  delete from public.classes where id='${k(30)}'; delete from public.operational_courses where id='${k(20)}';`);
// Late-evening / early-morning UTC slots in September 2027, clear of seeded meetings.
const makeClass = () => runLocalSql(`insert into public.operational_courses(id,org_id,name,kind) values('${k(20)}','${demoOrg}','A2a meetings course (synthetic)','local');
  insert into public.classes(id,org_id,name,teacher_id,status) values('${k(30)}','${demoOrg}','${className}','${teacher}','active');
  insert into public.class_operational_courses(org_id,class_id,course_id) values('${demoOrg}','${k(30)}','${k(20)}');
  insert into public.class_members(org_id,class_id,student_id) values('${demoOrg}','${k(30)}','${pupil}');
  insert into public.sessions(id,org_id,class_id,teacher_id,starts_at,ends_at,kind,round_number,round_meeting_number) values
   ('${ids.weekly1}','${demoOrg}','${k(30)}','${teacher}','2027-09-04 16:00Z','2027-09-04 17:00Z','weekly',1,1),
   ('${ids.privateBooked}','${demoOrg}','${k(30)}','${teacher}','2027-09-05 02:00Z','2027-09-05 03:00Z','private',1,2),
   ('${ids.introBooked}','${demoOrg}','${k(30)}','${teacher}','2027-09-06 03:00Z','2027-09-06 04:00Z','intro',1,3),
   ('${ids.privateCancelled}','${demoOrg}','${k(30)}','${teacher}','2027-09-07 02:00Z','2027-09-07 03:00Z','private',1,4),
   ('${ids.weekly2}','${demoOrg}','${k(30)}','${teacher}','2027-09-11 16:00Z','2027-09-11 17:00Z','weekly',1,5);
  update public.sessions set status='cancelled' where id='${ids.privateCancelled}';
  insert into public.sessions(id,org_id,class_id,teacher_id,starts_at,ends_at,kind,round_number,round_meeting_number,unscheduled,created_by) values
   ('${ids.privateExtra}','${demoOrg}','${k(30)}','${teacher}','2027-09-08 02:00Z','2027-09-08 03:00Z','private',1,6,true,'${teacher}');`);
// Owner SQL (41i), made-up values only (rule 41g). fee_private.priced counts every booked, non-make-up meeting in the
// round, cancelled included (the open O47 question in A2b), so the round price is set for that count to let the round raise.
const ownerSetup = (booked: number) => runLocalSql(`insert into fee_private.settings(org_id,enabled) values('${demoOrg}',true);
  insert into fee_private.finance_admins(org_id,admin_id,can_correct) values('${demoOrg}','${admin}',true);
  insert into fee_private.codes(org_id,kind,code) values('${demoOrg}','method','transfer'),('${demoOrg}','reversal','entered_wrong'),('${demoOrg}','differs','bank_mismatch');
  insert into fee_private.notice_versions(org_id,version) values('${demoOrg}','v1-review');
  insert into fee_private.prices(id,org_id,course_id,unit,meetings,amount,valid_from) values
   ('${k(60)}','${demoOrg}','${k(20)}','round',${booked},2345.00,'2026-01-01'),
   ('${k(61)}','${demoOrg}','${k(20)}','meeting',null,456.00,'2026-01-01');`);

function record(data: Record<string, unknown>) {
  if (!process.env.REVIEW_DIR) return;
  mkdirSync(process.env.REVIEW_DIR, { recursive: true });
  appendFileSync(join(process.env.REVIEW_DIR, 'a2a-checks.jsonl'), `${JSON.stringify(data)}\n`);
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
/** Visible text and accessible names, attribute values excluded, must never show a fixture meeting ID. */
async function noRawIds(page: Page, step: string) {
  const leaked = await page.evaluate(list => {
    const text = document.body.innerText;
    const names = [...document.querySelectorAll('[aria-label],[title]')].map(e => `${e.getAttribute('aria-label') ?? ''} ${e.getAttribute('title') ?? ''}`).join(' ');
    return list.filter(id => text.includes(id) || names.includes(id) || text.includes(id.slice(0, 8)));
  }, Object.values(ids));
  expect.soft(leaked, `${step}: no raw meeting ID in visible text`).toEqual([]);
}
async function shot(page: Page, info: TestInfo, locale: Locale, theme: Theme, id: string, title: string, check: string) {
  await page.mouse.move(0, 0);
  await page.waitForLoadState('networkidle', { timeout: 10_000 }).catch(() => undefined);
  const noScroll = await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1);
  expect.soft(noScroll, `${id}: no sideways page scroll`).toBe(true);
  if (info.project.name === 'phone') {
    const small = await page.locator('.admin-fees button:visible, .admin-fees select:visible, .admin-fees input:not([type=radio]):visible')
      .evaluateAll(els => els.filter(e => e.getBoundingClientRect().height < 44).map(e => e.textContent || e.getAttribute('name') || e.tagName));
    expect.soft(small, `${id}: phone controls at least 44px tall`).toEqual([]);
  }
  await noRawIds(page, id);
  record({ project: info.project.name, locale, theme, step: id, noScroll });
  await capture(page, info, { id: `${id}-${locale}-${theme}`, title: `${title} · ${locale.toUpperCase()} · ${theme}`, check: `${check} Evidence: ${SCOPE}`, fullPage: false });
}
const targetValues = (page: Page) => page.locator('.admin-fees-pupils > li').first().locator('select[name=target] option')
  .evaluateAll(els => els.map(e => (e as HTMLOptionElement).value));

function writeAccounts(dir: string, base: string) {
  mkdirSync(dir, { recursive: true });
  const rows = [
    ['Student', 'Student → Sign in now', 'demo.student.ready', 'Not affected; cannot reach /admin.'],
    ['Parent', 'Parent, teacher or admin', 'demo.parent.a@example.test', 'Not affected; cannot reach /admin.'],
    ['Teacher', 'Parent, teacher or admin', 'demo.teacher.a@example.test', 'Not affected by A2a; /admin/fees keeps the role guard (fees deck 08).'],
    ['Admin', 'Parent, teacher or admin', 'demo.admin.a@example.test', 'Fees → choose the class round → Raise target. Fee records are off by default; the filled screens need the owner setup SQL, which this deck runs and removes afterwards.'],
  ];
  writeFileSync(join(dir, 'accounts.html'), `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Sleep1109 A2a accounts</title>
<style>body{font:16px/1.6 system-ui,"Noto Sans Thai",sans-serif;max-width:960px;margin:32px auto;padding:0 16px}.wrap{overflow-x:auto}table{border-collapse:collapse;width:100%}th,td{padding:8px 12px;border:1px solid #ddd;text-align:left;vertical-align:top}code{background:#f3effb;padding:2px 6px;overflow-wrap:anywhere}</style></head>
<body><p><a href="index.html">Review pictures / ดูภาพตรวจสอบ</a></p><h1>Sleep1109 A2a — meeting charges</h1><p><strong>Gate HOLD until Relief inspects every picture.</strong></p>
<p>Local built CSP preview: <a href="${base}/login">${base}/login</a> (may be stopped after capture). Password for all: <code>${seedPassword}</code>. Local synthetic accounts only; never use this password on a hosted site. บัญชีสมมติในเครื่องเท่านั้น</p>
<div class="wrap"><table><tr><th>Role</th><th>Login choice</th><th>Account</th><th>What to inspect</th></tr>
${rows.map(r => `<tr><td>${r[0]}</td><td>${r[1]}</td><td><code>${r[2]}</code></td><td>${r[3]}</td></tr>`).join('\n')}</table></div>
<p>All amounts are made up (rule 41g). Not in A2a: no-round, make-up and catch-up targets, server-side refusal of cancelled or teacher-added meetings (A2b), slip receipts (A3).</p></body></html>`);
}

test.describe.configure({ mode: 'serial' });
for (const [locale, theme] of [['en', 'light'], ['th', 'light'], ['en', 'dark'], ['th', 'dark']] as const) {
  test(`A2a meeting charges ${locale} ${theme}`, async ({ page }, info) => {
    test.skip(process.env.REVIEW_TOPIC !== 'sleep1109-a2a');
    test.setTimeout(240_000);
    if (process.env.REVIEW_DIR) writeAccounts(process.env.REVIEW_DIR, info.project.use.baseURL || '');
    const c = copyOf(locale), status = page.locator('.admin-fees-status');
    cleanup();
    try {
      makeClass();
      const booked = Number(readLocalSql(`select count(*) filter (where not unscheduled and kind not in ('makeup','catchup')) from public.sessions where class_id='${k(30)}' and round_number=1`));
      expect(booked, 'fixture: five booked meetings in round 1, the teacher extra excluded').toBe(5);
      ownerSetup(booked);
      await page.emulateMedia({ colorScheme: theme });
      await pinAdminLook(page, 'on');
      await signIn(page, locale);
      await page.goto('/admin/fees');
      await expect(page.locator('html')).toHaveAttribute('data-theme', theme);
      const form = page.locator('.admin-fees-block').first().locator('form').first();
      await form.locator('select').first().selectOption({ label: className });
      await form.getByRole('button', { name: c.showRound, exact: true }).click();
      const row = page.locator('.admin-fees-pupils > li').first();
      await row.getByRole('button', { name: c.recordChoice, exact: true }).click();
      await row.locator('input[value=yes]').check();
      await row.getByRole('button', { name: c.save, exact: true }).click();
      await expect(status).toHaveText(c.choiceSaved);

      const target = row.locator('select[name=target]');
      await expect(target).toBeVisible();
      expect(await targetValues(page), '01: round + booked private + booked intro only').toEqual(['', 'round', ids.privateBooked, ids.introBooked]);
      await expect(row).not.toContainText(c.noMeetings);
      await target.focus();
      await shot(page, info, locale, theme, '01-targets', 'Raise target before any charge',
        `Where: Admin → Fees → "${className}", ${c.round(1)}, Demo Student A. Expected: target list = "${c.roundCharge} · ${c.round(1)}", ${c.meetingKinds.private} 5 Sep 2027 09:00–10:00 and ${c.meetingKinds.intro} 6 Sep 2027 10:00–11:00 (Bangkok); the cancelled private (7 Sep) and the teacher-added extra (8 Sep) are NOT offered; no "${c.noMeetings}" line; focus ring on the target.`);

      await target.selectOption(ids.privateBooked);
      await expect(row.locator('.admin-fees-target-summary')).toContainText(c.meetingKinds.private);
      await expect(row.locator('.admin-fees-target-summary')).toContainText(c.bangkokTime);
      await expect(row.getByRole('button', { name: c.raiseMeeting, exact: true })).toBeEnabled();
      await shot(page, info, locale, theme, '02-private-chosen', 'Private meeting chosen',
        `Expected: summary under the target reads "${className} · ${c.round(1)} · ${c.meetingCharge} · ${c.meetingKinds.private} · <date> · 09:00–10:00 (${c.bangkokTime})"; the button reads "${c.raiseMeeting}".`);

      await row.getByRole('button', { name: c.raiseMeeting, exact: true }).click();
      await expect(status).toContainText(c.meetingKinds.private);
      await expect(row.locator('.admin-fees-charge')).toHaveCount(1);
      expect(await targetValues(page), '03: raised private meeting leaves the list').toEqual(['', 'round', ids.introBooked]);
      await row.locator('.admin-fees-charge').first().scrollIntoViewIfNeeded();
      await shot(page, info, locale, theme, '03-private-raised', 'Private meeting charge raised',
        `Expected: status "${c.savedTarget('…')}" names the private meeting; one charge card labelled with the meeting date/time (no ID), ${c.state.unpaid}, amount 456.00; the target list now holds the round and the intro only.`);

      await target.selectOption('round');
      await row.getByRole('button', { name: c.raise, exact: true }).click();
      await expect(row.locator('.admin-fees-charge')).toHaveCount(2);
      expect(await targetValues(page), '04: round raised, intro left').toEqual(['', ids.introBooked]);
      await expect(row).not.toContainText(c.noMeetings);

      await target.selectOption(ids.introBooked);
      await row.getByRole('button', { name: c.raiseMeeting, exact: true }).click();
      await expect(row.locator('.admin-fees-charge')).toHaveCount(3);
      await expect(row.locator('select[name=target]')).toHaveCount(0);
      await expect(row).toContainText(c.noMeetings);
      await row.getByText(c.noMeetings).scrollIntoViewIfNeeded();
      await shot(page, info, locale, theme, '04-all-raised', 'Round and both meetings raised',
        `Expected: three charge cards (round 2,345.00; private 456.00; intro 456.00), each ${c.state.unpaid}; the raise form is replaced by "${c.noMeetings}". Made-up values.`);

      await page.getByRole('button', { name: c.showOpen, exact: true }).click();
      const open = page.locator('.admin-fees-open > li').filter({ hasText: 'Demo Student A' });
      await expect(open).toHaveCount(3);
      await open.first().scrollIntoViewIfNeeded();
      await shot(page, info, locale, theme, '05-unpaid-list', 'Unpaid list with meeting labels',
        `Expected: "${c.openTitle}" lists Demo Student A three times: the round, the private meeting and the intro meeting, each with date/time in ${c.bangkokTime} and no ID.`);
      expect(readLocalSql(`select count(*) from fee_private.charges where org_id='${demoOrg}' and student_id='${pupil}' and session_id in ('${ids.privateCancelled}','${ids.privateExtra}')`), 'no charge on the cancelled or teacher-added meeting').toBe('0');
      record({ project: info.project.name, locale, theme, step: 'db', charges: readLocalSql(`select count(*) from fee_private.charges where org_id='${demoOrg}' and student_id='${pupil}'`) });
    } finally { cleanup(); }
  });
}
