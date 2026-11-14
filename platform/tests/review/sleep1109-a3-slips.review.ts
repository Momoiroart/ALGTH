import { test, expect, type Locator, type Page, type Route, type TestInfo } from '@playwright/test';
import { appendFileSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { openSignIn } from '../support/sign-in';
import { pinAdminLook } from '../support/admin-look';
import { demoOrg, readLocalSql, runLocalSql, seedPassword } from '../support/local-db';
import { feesEn, feesTh } from '../../apps/web/src/features/operations/admin-v2/fees.i18n';
import { capture } from './support';

// Sleep1109 A3 gate (gpt A3 399dc563, merged bd4c5436): Record money received from a typed amount or an accepted slip.
// One synthetic class, round 1 = two weekly meetings, one accepted slip with a valid made-up check on meeting 1.
// Flow: raise the round charge; record the slip with a LOST ANSWER (the request reaches the server, the browser gets a
// network failure) -> exactly one receipt, the slip leaves the list and the form says it is already recorded; typed
// 500.00 with a lost answer, then Save again -> still exactly one 500.00 receipt (same operation UUID replayed); typed
// 500.00 again with the same day and method after the confirmed save -> a SECOND receipt (new operation UUID).
// Owner fee SQL and slip rows are made-up values (rule 41g), removed after each test. No file is uploaded or read: the
// slip row names a path with no stored object. Run: REVIEW_TOPIC=sleep1109-a3 REVIEW_DIR=<pack> npx playwright test
//   --config=playwright.sleep1109.config.ts --project=desktop --project=tablet --project=phone --workers=1
test.use({ screenshot: 'off', video: 'off', trace: 'off' });
type Locale = 'en' | 'th';
type Theme = 'light' | 'dark';
const copyOf = (l: Locale) => (l === 'en' ? feesEn : feesTh);
const admin = '00000000-0000-4000-8000-000000000001', teacher = '00000000-0000-4000-8000-000000000002';
const pupil = '00000000-0000-4000-8000-000000000004'; // Demo Student A
const parent = '00000000-0000-4000-8000-000000000006'; // Demo Parent A, verified guardian of Demo Student A
const k = (n: number) => `fe5a3a00-0000-4000-8000-${String(n).padStart(12, '0')}`;
const className = 'A3 slips class (synthetic)';
const SCOPE = 'Local synthetic demo stack on the freshly built CSP candidate; owner fee SQL and slip rows with made-up values, removed after each test. Lost answers are simulated by letting the request reach the local server and failing it in the browser. Browser emulation, not hosted or physical-device evidence.';
const ids = { weekly1: k(40), weekly2: k(41), slip: k(50) };

const cleanup = () => runLocalSql(`delete from fee_private.receipts where org_id='${demoOrg}' and student_id='${pupil}' and reverses is not null;
  delete from fee_private.receipts where org_id='${demoOrg}' and student_id='${pupil}';
  delete from fee_private.charges where org_id='${demoOrg}' and student_id='${pupil}' and chain_id<>id;
  delete from fee_private.charges where org_id='${demoOrg}' and student_id='${pupil}';
  delete from fee_private.choices where org_id='${demoOrg}' and student_id='${pupil}';
  delete from fee_private.prices where id in ('${k(60)}','${k(61)}');
  delete from fee_private.codes where org_id='${demoOrg}' and code in ('transfer','entered_wrong','bank_mismatch');
  delete from fee_private.notice_versions where org_id='${demoOrg}' and version='v1-review';
  delete from fee_private.finance_admins where org_id='${demoOrg}' and admin_id='${admin}';
  delete from fee_private.settings where org_id='${demoOrg}';
  delete from slip_private.slips where id='${ids.slip}';
  delete from public.sessions where class_id='${k(30)}'; delete from public.class_members where class_id='${k(30)}';
  delete from public.class_operational_courses where class_id='${k(30)}';
  delete from public.classes where id='${k(30)}'; delete from public.operational_courses where id='${k(20)}';`);
const setup = () => runLocalSql(`insert into public.operational_courses(id,org_id,name,kind) values('${k(20)}','${demoOrg}','A3 slips course (synthetic)','local');
  insert into public.classes(id,org_id,name,teacher_id,status) values('${k(30)}','${demoOrg}','${className}','${teacher}','active');
  insert into public.class_operational_courses(org_id,class_id,course_id) values('${demoOrg}','${k(30)}','${k(20)}');
  insert into public.class_members(org_id,class_id,student_id) values('${demoOrg}','${k(30)}','${pupil}');
  insert into public.sessions(id,org_id,class_id,teacher_id,starts_at,ends_at,kind,round_number,round_meeting_number) values
   ('${ids.weekly1}','${demoOrg}','${k(30)}','${teacher}','2026-10-03 16:00Z','2026-10-03 17:00Z','weekly',1,1),
   ('${ids.weekly2}','${demoOrg}','${k(30)}','${teacher}','2026-10-10 16:00Z','2026-10-10 17:00Z','weekly',1,2);
  insert into fee_private.settings(org_id,enabled) values('${demoOrg}',true);
  insert into fee_private.finance_admins(org_id,admin_id,can_correct) values('${demoOrg}','${admin}',true);
  insert into fee_private.codes(org_id,kind,code) values('${demoOrg}','method','transfer'),('${demoOrg}','reversal','entered_wrong'),('${demoOrg}','differs','bank_mismatch');
  insert into fee_private.notice_versions(org_id,version) values('${demoOrg}','v1-review');
  insert into fee_private.prices(id,org_id,course_id,unit,meetings,amount,valid_from) values
   ('${k(60)}','${demoOrg}','${k(20)}','round',2,2345.00,'2026-01-01'),
   ('${k(61)}','${demoOrg}','${k(20)}','meeting',null,456.00,'2026-01-01');
  insert into slip_private.slips(org_id,id,session_id,student_id,parent_id,object_path,mime,size_bytes,status,uploaded_at,reviewed_by,reviewed_at) values
   ('${demoOrg}','${ids.slip}','${ids.weekly1}','${pupil}','${parent}','${k(51)}/${ids.slip}.png','image/png',1234,'accepted',
    now()-interval '2 days','${admin}',now()-interval '1 day');
  insert into slip_private.slip_checks(slip_id,org_id,verdict,amount,transferred_at,amount_match,receiver_match) values
   ('${ids.slip}','${demoOrg}','valid',1000.00,now()-interval '2 days',false,true);`);
const receipts = () => readLocalSql(`select coalesce(string_agg(amount::text||':'||coalesce(slip_id::text,'-'),',' order by recorded_at),'') from fee_private.receipts where org_id='${demoOrg}' and student_id='${pupil}'`);
const operations = () => Number(readLocalSql(`select count(distinct operation_id) from fee_private.receipts where org_id='${demoOrg}' and student_id='${pupil}'`));

function record(data: Record<string, unknown>) {
  if (!process.env.REVIEW_DIR) return;
  mkdirSync(process.env.REVIEW_DIR, { recursive: true });
  appendFileSync(join(process.env.REVIEW_DIR, 'a3-checks.jsonl'), `${JSON.stringify(data)}\n`);
}
async function signIn(page: Page, locale: Locale) {
  await openSignIn(page);
  expect(new URL(page.url()).hostname, 'Never enter demo credentials into a hosted page').toBe('127.0.0.1');
  await page.locator('.language-switch select').selectOption(locale);
  await page.locator('.auth-kind button').nth(1).click();
  await page.locator('#login-identifier').fill('demo.admin.a@example.test');
  await page.locator('#login-password').fill(seedPassword);
  await page.locator('form .auth-primary').click();
  await page.waitForURL(/\/(admin|teach|teacher|dashboard)/);
}
async function noRawIds(page: Page, step: string) {
  const leaked = await page.evaluate(list => {
    const text = document.body.innerText;
    const names = [...document.querySelectorAll('[aria-label],[title]')].map(e => `${e.getAttribute('aria-label') ?? ''} ${e.getAttribute('title') ?? ''}`).join(' ');
    return list.filter(id => text.includes(id) || names.includes(id) || text.includes(id.slice(0, 8)));
  }, Object.values(ids));
  expect.soft(leaked, `${step}: no raw meeting or slip ID in visible text`).toEqual([]);
}
/** Scrolls the part a step is about to the middle of the viewport (scrollIntoViewIfNeeded stops at the first visible pixel). */
async function center(target: Locator, block: ScrollLogicalPosition = 'center') {
  await target.evaluate((e, b) => e.scrollIntoView({ block: b, inline: 'nearest' }), block);
}
async function shot(page: Page, info: TestInfo, locale: Locale, theme: Theme, id: string, title: string, check: string) {
  await page.mouse.move(0, 0);
  await page.waitForLoadState('networkidle', { timeout: 10_000 }).catch(() => undefined);
  const noScroll = await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1);
  expect.soft(noScroll, `${id}: no sideways page scroll`).toBe(true);
  if (info.project.name === 'phone') {
    // A3-D5: the receipt-row Reverse/Check buttons sit outside the form, so measure every fee control, not only the form.
    const small = await page.locator('.admin-fees button:visible, .admin-fees select:visible, .admin-fees input:not([type=radio]):visible')
      .evaluateAll(els => els.filter(e => e.getBoundingClientRect().height < 44).map(e => e.textContent || e.getAttribute('name') || e.tagName));
    expect.soft(small, `${id}: phone controls at least 44px tall`).toEqual([]);
  }
  await noRawIds(page, id);
  record({ project: info.project.name, locale, theme, step: id, noScroll });
  await capture(page, info, { id: `${id}-${locale}-${theme}`, title: `${title} · ${locale.toUpperCase()} · ${theme}`, check: `${check} Evidence: ${SCOPE}`, fullPage: false });
}
/** The next record_fee_receipt request reaches the local server, then the browser sees a network failure: a lost answer. */
async function loseNextAnswer(page: Page) {
  let lost = false;
  const handler = async (route: Route) => {
    if (lost || route.request().method() !== 'POST') return route.continue();
    lost = true;
    await route.fetch();
    await route.abort('connectionreset');
  };
  await page.route('**/rest/v1/rpc/record_fee_receipt*', handler);
  return () => page.unroute('**/rest/v1/rpc/record_fee_receipt*', handler);
}

function writeAccounts(dir: string, base: string) {
  mkdirSync(dir, { recursive: true });
  const rows = [
    ['Student', 'Student → Sign in now', 'demo.qa.all', 'Not affected; cannot reach /admin.'],
    ['Parent', 'Parent, teacher or admin', 'demo.parent.a@example.test', 'Not affected by A3 (slip upload is unchanged).'],
    ['Teacher', 'Parent, teacher or admin', 'demo.teacher.a@example.test', 'Not affected; /admin/fees keeps the role guard.'],
    ['Admin', 'Parent, teacher or admin', 'demo.admin.a@example.test', 'Fees → choose the class round → a charge → Record money received → Typed by hand / An accepted slip. Fee records are off by default; the filled screens need the owner setup SQL and slip rows, which this deck adds and removes afterwards.'],
  ];
  writeFileSync(join(dir, 'accounts.html'), `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Sleep1109 A3 accounts</title>
<style>body{font:16px/1.6 system-ui,"Noto Sans Thai",sans-serif;max-width:960px;margin:32px auto;padding:0 16px}.wrap{overflow-x:auto}table{border-collapse:collapse;width:100%}th,td{padding:8px 12px;border:1px solid #ddd;text-align:left;vertical-align:top}code{background:#f3effb;padding:2px 6px;overflow-wrap:anywhere}</style></head>
<body><p><a href="index.html">Review pictures / ดูภาพตรวจสอบ</a></p><h1>Sleep1109 A3 — money received from a slip</h1><p><strong>Gate HOLD until Relief inspects every picture.</strong></p>
<p>Local built CSP preview: <a href="${base}/login">${base}/login</a> (stopped after capture). Password for all: <code>${seedPassword}</code>. Local synthetic accounts only; never use this password on a hosted site. บัญชีสมมติในเครื่องเท่านั้น</p>
<div class="wrap"><table><tr><th>Role</th><th>Login choice</th><th>Account</th><th>What to inspect</th></tr>
${rows.map(r => `<tr><td>${r[0]}</td><td>${r[1]}</td><td><code>${r[2]}</code></td><td>${r[3]}</td></tr>`).join('\n')}</table></div>
<p>All amounts are made up (rule 41g). Not in A3: server refusal of a slip from another charge (no server change in A3), O47 count rules (A2b).</p></body></html>`);
}

test.describe.configure({ mode: 'serial' });
for (const [locale, theme] of [['en', 'light'], ['th', 'light'], ['en', 'dark'], ['th', 'dark']] as const) {
  test(`A3 slip receipts ${locale} ${theme}`, async ({ page }, info) => {
    test.skip(process.env.REVIEW_TOPIC !== 'sleep1109-a3');
    test.setTimeout(240_000);
    if (process.env.REVIEW_DIR) writeAccounts(process.env.REVIEW_DIR, info.project.use.baseURL || '');
    const c = copyOf(locale), status = page.locator('.admin-fees-status');
    cleanup();
    try {
      setup();
      await page.emulateMedia({ colorScheme: theme });
      await pinAdminLook(page, 'on');
      await signIn(page, locale);
      await page.goto('/admin/fees');
      await expect(page.locator('html')).toHaveAttribute('data-theme', theme);
      const pick = page.locator('.admin-fees-block').first().locator('form').first();
      await pick.locator('select').first().selectOption({ label: className });
      await pick.getByRole('button', { name: c.showRound, exact: true }).click();
      const row = page.locator('.admin-fees-pupils > li').first();
      await row.getByRole('button', { name: c.recordChoice, exact: true }).click();
      await row.locator('input[value=yes]').check();
      await row.getByRole('button', { name: c.save, exact: true }).click();
      await expect(status).toHaveText(c.choiceSaved);
      await row.locator('select[name=target]').selectOption('round');
      await row.getByRole('button', { name: c.raise, exact: true }).click();
      const charge = row.locator('.admin-fees-charge').first();
      await expect(charge).toBeVisible();
      // The 41e trigger works out amount_match when a check is stored; the check above was stored before the charge, so
      // it reads "not checked". Store it again now, as "Check again" would, so the trigger compares 1000.00 with 2345.00.
      runLocalSql(`update slip_private.slip_checks set amount=amount where slip_id='${ids.slip}';`);
      expect(readLocalSql(`select coalesce(amount_match::text,'null') from slip_private.slip_checks where slip_id='${ids.slip}'`),
        'setup: the re-stored check compares the slip with the open round charge').toBe('false');

      // 01 the form before a source is chosen: nothing preselected, no amount fields.
      await charge.getByRole('button', { name: c.recordReceipt, exact: true }).click();
      const form = row.locator('form.admin-fees-receive');
      await expect(form).toBeVisible();
      expect(await form.locator('input[type=radio]:checked').count(), '01: no source preselected').toBe(0);
      await expect(form.locator('input[name=amount]')).toHaveCount(0);
      await center(form);
      await shot(page, info, locale, theme, '01-source-choice', 'Record money received: choose the source',
        `Where: Admin → Fees → "${className}", ${c.round(1)}, Demo Student A, round charge → "${c.recordReceipt}". Expected: "${c.sourceLegend}" with "${c.sourceManual}" and "${c.sourceSlip}", neither chosen; no amount, date or method field yet; Save is off.`);

      // 02 slip chosen: the accepted slip is listed, amount and date filled, the amount warning shows.
      await form.locator('input[value=slip]').check();
      const slipSelect = form.locator('select[name=slip]');
      await expect(slipSelect).toBeVisible();
      expect(await slipSelect.locator('option:not([disabled])').count(), '02: one usable accepted slip').toBe(1);
      await slipSelect.selectOption(ids.slip);
      await expect(form.locator('input[name=amount]')).toHaveValue('1000.00');
      await expect(form.locator('input[name=date]')).not.toHaveValue('');
      await expect(form.locator('.admin-fees-slip-notes')).toContainText(c.slipFilled);
      await expect(form.locator('.admin-fees-slip-notes')).toContainText(c.slipAmountDiffers);
      await center(form.locator('.admin-fees-slip-notes'));
      await slipSelect.evaluate(e => (e as HTMLElement).focus({ preventScroll: true }));
      await shot(page, info, locale, theme, '02-slip-chosen', 'Accepted slip chosen',
        `Expected: the slip list shows one slip "${c.slipOption('…', '1,000.00')}" (made-up); amount 1000.00 and the transfer date are filled; notes read "${c.slipFilled}" and the warning "${c.slipAmountDiffers}" (due 2,345.00). No slip ID visible.`);

      // 03 slip save with a lost answer: the server keeps one receipt; the form says the slip is already on a receipt.
      const restore = await loseNextAnswer(page);
      await form.locator('button[type=submit]').click();
      await expect(form.locator('.admin-fees-form-error')).toHaveText(c.receiptSlipRecorded);
      await restore();
      expect(receipts(), '03: the lost answer still recorded exactly one slip receipt').toBe(`1000.00:${ids.slip}`);
      await expect(form.locator('button[type=submit]')).toBeDisabled();
      await center(form.locator('.admin-fees-form-error'));
      await shot(page, info, locale, theme, '03-slip-lost-answer', 'Slip save, answer lost',
        `Expected: alert "${c.receiptSlipRecorded}"; Save is off (the slip left the list); the charge above shows 1,000.00 received "${c.fromSlip}". Database: exactly one receipt.`);
      await form.getByRole('button', { name: c.cancel, exact: true }).click();

      // 04 typed 500.00 with a lost answer, then Save again without changes: one receipt, same operation.
      await charge.getByRole('button', { name: c.recordReceipt, exact: true }).click();
      await form.locator('input[value=manual]').check();
      await expect(form.locator('input[name=amount]')).toHaveValue('1345.00');
      await form.locator('input[name=amount]').fill('500.00');
      const restore2 = await loseNextAnswer(page);
      await form.locator('button[type=submit]').click();
      await expect(form.locator('.admin-fees-form-error')).toHaveText(c.receiptSaveError);
      await restore2();
      await expect(form.locator('input[name=amount]')).toHaveValue('500.00');
      await center(form.locator('.admin-fees-form-error'));
      await shot(page, info, locale, theme, '04-typed-lost-answer', 'Typed 500.00, answer lost',
        `Expected: alert "${c.receiptSaveError}"; the typed values stay (500.00, today, transfer); the amount field is NOT marked invalid. Made-up values.`);
      await form.locator('button[type=submit]').click();
      await expect(form).toHaveCount(0);
      expect(receipts(), '04: Save again replayed the same operation: one 500.00 receipt').toBe(`1000.00:${ids.slip},500.00:-`);

      // 05 the same values again after a confirmed save: new money, a second 500.00 receipt.
      await charge.getByRole('button', { name: c.recordReceipt, exact: true }).click();
      await form.locator('input[value=manual]').check();
      await form.locator('input[name=amount]').fill('500.00');
      await form.locator('button[type=submit]').click();
      await expect(form).toHaveCount(0);
      expect(receipts(), '05: an equal second receipt is recorded as its own receipt').toBe(`1000.00:${ids.slip},500.00:-,500.00:-`);
      expect(operations(), '05: three receipts, three operations').toBe(3);
      await expect(charge.locator('.admin-fees-receipts > li')).toHaveCount(3);
      await center(charge.locator('.admin-fees-receipts'));
      await shot(page, info, locale, theme, '05-three-receipts', 'Slip + two equal typed receipts',
        `Expected: "${c.receipts}" lists 1,000.00 "${c.fromSlip}", then 500.00 and 500.00 typed by hand; the charge sums read received 2,000.00 and due 345.00. Made-up values.`);
      record({ project: info.project.name, locale, theme, step: 'db', receipts: receipts(), operations: operations() });
    } finally { await page.unrouteAll({ behavior: 'ignoreErrors' }).catch(() => undefined); cleanup(); }
  });
}
