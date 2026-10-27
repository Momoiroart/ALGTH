import { test, expect, type Page, type TestInfo } from '@playwright/test';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { openSignIn } from '../support/sign-in';
import { pinAdminLook } from '../support/admin-look';
import { demoOrg, readLocalSql, runLocalSql, seedPassword } from '../support/local-db';
import { feesEn, feesTh } from '../../apps/web/src/features/operations/admin-v2/fees.i18n';
import { capture } from './support';

// Owner review pack: gate 3 fee screens (gpt/fee-screens 62f7a346, rule 41) at /admin/fees in the admin v2 workspace.
// Switch off → no Fees link and a note; then the Owner setup SQL (switch, finance grant, codes, notice, one round price,
// one discount; all values made up) → show a synthetic class round, record the guardian's yes (nothing preselected),
// raise the round charge with a discount, record part of the money, check it, list unpaid charges, reverse the receipt.
// A teacher at /admin/fees is sent away. One synthetic class; every fee row and the class are removed afterwards.
// Tests run one at a time (one school switch). Run: REVIEW_TOPIC=fees PLAYWRIGHT_BASE_URL=<preview> npx playwright test --config=playwright.fees.config.ts
type Locale = 'en' | 'th';
const lang = (l: Locale) => (l === 'en' ? 'English' : 'ไทย');
const copyOf = (l: Locale) => (l === 'en' ? feesEn : feesTh);
const admin = '00000000-0000-4000-8000-000000000001', teacher = '00000000-0000-4000-8000-000000000002';
const pupil = '00000000-0000-4000-8000-000000000004'; // Demo Student A, verified guardian Demo Parent A
const k = (n: number) => `fe500000-0000-4000-8000-${String(n).padStart(12, '0')}`;
const className = 'Fees review class (synthetic)';
const SCOPE = 'local synthetic demo stack; fee setup by owner SQL with made-up values, removed after each test.';

const clearFees = `delete from fee_private.receipts where org_id='${demoOrg}' and student_id='${pupil}';
  delete from fee_private.charges where org_id='${demoOrg}' and student_id='${pupil}' and chain_id<>id;
  delete from fee_private.charges where org_id='${demoOrg}' and student_id='${pupil}';
  delete from fee_private.choices where org_id='${demoOrg}' and student_id='${pupil}';
  delete from fee_private.prices where id='${k(60)}'; delete from fee_private.discounts where id='${k(70)}';
  delete from fee_private.codes where org_id='${demoOrg}' and code in ('transfer','entered_wrong','bank_mismatch');
  delete from fee_private.notice_versions where org_id='${demoOrg}' and version='v1-review';
  delete from fee_private.finance_admins where org_id='${demoOrg}' and admin_id='${admin}';
  delete from fee_private.settings where org_id='${demoOrg}';`;
const cleanup = () => runLocalSql(`${clearFees}
  delete from public.sessions where class_id='${k(30)}'; delete from public.class_members where class_id='${k(30)}';
  delete from public.classes where id='${k(30)}'; delete from public.operational_courses where id='${k(20)}';`);
// A class of one pupil whose round 1 has two weekly meetings (late evening, clear of seeded meetings).
const makeClass = () => runLocalSql(`insert into public.operational_courses(id,org_id,name,kind) values('${k(20)}','${demoOrg}','Fees review course (synthetic)','local');
  insert into public.classes(id,org_id,name,teacher_id,status) values('${k(30)}','${demoOrg}','${className}','${teacher}','active');
  insert into public.class_operational_courses(org_id,class_id,course_id) values('${demoOrg}','${k(30)}','${k(20)}');
  insert into public.class_members(org_id,class_id,student_id) values('${demoOrg}','${k(30)}','${pupil}');
  insert into public.sessions(id,org_id,class_id,teacher_id,starts_at,ends_at,kind,round_number) values
   ('${k(40)}','${demoOrg}','${k(30)}','${teacher}','2027-08-07 16:00Z','2027-08-07 17:00Z','weekly',1),
   ('${k(41)}','${demoOrg}','${k(30)}','${teacher}','2027-08-14 16:00Z','2027-08-14 17:00Z','weekly',1);`);
// Owner SQL (41i), made-up values only (rule 41g).
const ownerSetup = () => runLocalSql(`insert into fee_private.settings(org_id,enabled) values('${demoOrg}',true);
  insert into fee_private.finance_admins(org_id,admin_id,can_correct) values('${demoOrg}','${admin}',true);
  insert into fee_private.codes(org_id,kind,code) values('${demoOrg}','method','transfer'),('${demoOrg}','reversal','entered_wrong'),('${demoOrg}','differs','bank_mismatch');
  insert into fee_private.notice_versions(org_id,version) values('${demoOrg}','v1-review');
  insert into fee_private.prices(id,org_id,course_id,unit,meetings,amount,valid_from) values('${k(60)}','${demoOrg}','${k(20)}','round',2,1234.50,'2026-01-01');
  insert into fee_private.discounts(id,org_id,code,kind,value,valid_from) values('${k(70)}','${demoOrg}','FIX100','fixed',100,'2026-01-01');`);

async function signIn(page: Page, locale: Locale, user = 'demo.admin.a@example.test') {
  await openSignIn(page);
  await page.locator('.language-switch select').selectOption(locale);
  await page.locator('.auth-kind button').nth(1).click();
  await page.locator('#login-identifier').fill(user);
  await page.locator('#login-password').fill(seedPassword);
  await page.locator('form .auth-primary').click();
  await page.waitForURL(/\/(admin|teach|teacher|dashboard)/);
}
async function shot(page: Page, info: TestInfo, locale: Locale, id: string, title: string, check: string) {
  await page.mouse.move(0, 0);
  await page.waitForLoadState('networkidle', { timeout: 10_000 }).catch(() => undefined);
  const noScroll = await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1);
  expect.soft(noScroll, `${id}: no sideways page scroll`).toBe(true);
  if (info.project.name === 'phone') {
    const small = await page.locator('.admin-fees button:visible, .admin-fees select:visible, .admin-fees input:not([type=radio]):visible')
      .evaluateAll(els => els.filter(e => e.getBoundingClientRect().height < 44).map(e => e.textContent || e.getAttribute('name') || e.tagName));
    expect.soft(small, `${id}: phone controls at least 44px tall`).toEqual([]);
  }
  await capture(page, info, { id: `${id}-${locale}`, title: `${title} (${lang(locale)})`, check: `${check} Evidence: ${SCOPE}`, fullPage: false });
}
/** The sticky status line must not cover the control that has focus after a save. */
async function statusClear(page: Page, id: string) {
  const overlap = await page.evaluate(() => {
    // A control that is gone after the save leaves focus on <body>, which spans the page; only a real control counts.
    const a = document.activeElement;
    if (!a || a === document.body) return false;
    const s = document.querySelector('.admin-fees-status')?.getBoundingClientRect(), f = a.getBoundingClientRect();
    return !!s && f.height > 0 && s.height > 0 && f.bottom > s.top && f.top < s.bottom;
  });
  expect.soft(overlap, `${id}: status line clear of the focused control`).toBe(false);
}
function writeReviewArtifacts(dir: string, base: string) {
  mkdirSync(dir, { recursive: true });
  const rows = [
    ['Student', 'Student', 'demo.student.ready', 'Not affected; cannot reach /admin.'],
    ['Parent', 'Parent, teacher or admin', 'demo.parent.a@example.test', 'Not affected; cannot reach /admin.'],
    ['Teacher', 'Parent, teacher or admin', 'demo.teacher.a@example.test', '/admin/fees shows "This space is not available" with a link to Teaching; no Fees link.'],
    ['Admin', 'Parent, teacher or admin', 'demo.admin.a@example.test', 'Admin lands on the new look. To compare, press Old look / แบบเดิม in the top bar (on a phone or tablet it is the icon button next to Sign out); New look / แบบใหม่ brings the new look back. The Calendar keeps its own switch under the calendar. With fee records off (the default) there is no Fees link and /admin/fees shows the finance-only note. The filled screens need the owner setup SQL (switch, finance grant, codes, notice, price), which this deck runs and removes; it is not left on.'],
  ];
  writeFileSync(join(dir, 'accounts.html'), `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Fee screens review accounts</title>
<style>body{font:16px/1.6 system-ui,sans-serif;max-width:960px;margin:32px auto;padding:0 16px}table{border-collapse:collapse;width:100%}th,td{padding:8px 12px;border:1px solid #ddd;text-align:left}code{background:#f3effb;padding:2px 6px}</style></head>
<body><h1>Fee screens (rule 41) review</h1><p>Live URL: <a href="${base}/admin/fees">${base}/admin/fees</a>. Password for all: <code>${seedPassword}</code></p>
<table><tr><th>Role</th><th>Login choice</th><th>Account</th><th>What to inspect</th></tr>
${rows.map(r => `<tr><td>${r[0]}</td><td>${r[1]}</td><td><code>${r[2]}</code></td><td>${r[3]}</td></tr>`).join('\n')}</table>
<p>All amounts are made up (rule 41g). Not built (GPT): slip-to-receipt linking, per-meeting charges, an AdminHub link.</p></body></html>`);
  writeFileSync(join(dir, 'verification.json'), JSON.stringify({
    schema: 1, topic: 'fees', source: { branch: 'gpt/fee-screens', head: '62f7a346' },
    server: { url: base, backend: 'local synthetic demo Supabase stack; fee migrations applied forward-only' },
    checksRun: ['Switch off: no Fees link, finance-only note', 'Setup on: Fees link, round shown', 'Choice radios not preselected', 'Charge raised with a fixed discount (1,234.50 − 100 = 1,134.50)',
      'Part payment 500.00 → part paid, due 634.50', 'Bank check matched', 'Unpaid list shows the charge', 'Reversal → unpaid', 'Teacher at /admin/fees gets the role guard',
      'Phone controls ≥ 44px', 'Status line clear of the focused control', 'No sideways page scroll', 'All fee rows and the class removed afterwards'],
  }, null, 2));
}

test.describe.configure({ mode: 'serial' });
for (const locale of ['en', 'th'] as const) {
  test(`${locale} fee screens`, async ({ page }, info) => {
    test.skip(process.env.REVIEW_TOPIC !== 'fees');
    test.setTimeout(240_000);
    if (process.env.REVIEW_DIR) writeReviewArtifacts(process.env.REVIEW_DIR, info.project.use.baseURL || '');
    const c = copyOf(locale), status = page.locator('.admin-fees-status');
    cleanup();
    try {
      makeClass();
      await pinAdminLook(page, 'on');
      await signIn(page, locale);
      await page.goto('/admin/fees');
      await expect(page.locator('.admin-fees-note')).toHaveText(c.noAccess);
      await expect(page.locator('a[href="/admin/fees"]')).toHaveCount(0);
      await shot(page, info, locale, '01-off', 'Fee records off', 'Location: Admin → /admin/fees (new workspace), school switch off. Expected: the finance-only note; no Fees link in the menu.');

      ownerSetup();
      await page.reload();
      await expect(page.locator('a[href="/admin/fees"]').first()).toBeAttached();
      const form = page.locator('.admin-fees-block').first().locator('form').first();
      await form.locator('select').first().selectOption({ label: className });
      await form.getByRole('button', { name: c.showRound, exact: true }).click();
      const row = page.locator('.admin-fees-pupils > li').first();
      await expect(row.locator('.admin-fees-chip')).toHaveText(c.choiceNone);
      await shot(page, info, locale, '02-round', 'A class round, choice not asked', `Expected: Fees link in the menu; class "${className}", ${c.round(1)}; Demo Student A reads "${c.choiceNone}" with "${c.recordChoice}".`);

      await row.getByRole('button', { name: c.recordChoice, exact: true }).click();
      const radios = row.locator('input[type=radio][name=answer]');
      await expect(radios).toHaveCount(2);
      expect(await radios.evaluateAll(els => els.some(e => (e as HTMLInputElement).checked))).toBe(false);
      await shot(page, info, locale, '03-choice-form', 'Guardian choice form', `Expected: guardian Demo Parent A; "${c.yes}" and "${c.no}" with neither chosen (41d); notice version v1-review.`);
      await row.locator('input[value=yes]').check();
      await row.getByRole('button', { name: c.save, exact: true }).click();
      await expect(status).toHaveText(c.choiceSaved);
      await expect(row.locator('.admin-fees-chip').first()).toHaveText(c.choiceYes);

      await row.locator('select[name=discount]').selectOption('FIX100');
      await row.getByRole('button', { name: c.raise, exact: true }).click();
      await expect(status).toHaveText(c.raised);
      const charge = row.locator('.admin-fees-charge');
      await expect(charge.locator('.admin-fees-chip')).toHaveText(c.state.unpaid);
      await expect(charge.locator('.admin-fees-sums')).toContainText('1,134.50');
      await statusClear(page, '04-charge');
      await shot(page, info, locale, '04-charge', 'Round charge raised with a discount', `Expected: "${c.choiceYes}"; "${c.roundCharge} · ${c.discount('FIX100')}" ${c.state.unpaid}; ${c.amount} 1,134.50 (1,234.50 less 100), ${c.received} 0.00, ${c.due} 1,134.50. Values are made up.`);

      await charge.getByRole('button', { name: c.recordReceipt, exact: true }).click();
      await charge.locator('input[name=amount]').fill('500.00');
      await charge.getByRole('button', { name: c.save, exact: true }).click();
      await expect(status).toHaveText(c.receiptSaved);
      await expect(charge.locator('.admin-fees-head .admin-fees-chip')).toHaveText(c.state.part_paid);
      await expect(charge.locator('.admin-fees-sums')).toContainText('634.50');
      await statusClear(page, '05-part-paid');
      await shot(page, info, locale, '05-part-paid', 'Part of the money received', `Expected: ${c.state.part_paid}; ${c.received} 500.00, ${c.due} 634.50; one receipt line (500.00, today, transfer) with "${c.reverse}" and "${c.check}".`);

      const receipt = charge.locator('.admin-fees-receipts > li').first();
      await receipt.getByRole('button', { name: c.check, exact: true }).click();
      await receipt.locator('input[value=matched]').check();
      await receipt.getByRole('button', { name: c.save, exact: true }).click();
      await expect(status).toHaveText(c.checkSaved);
      await expect(receipt).toContainText(c.matched);

      await page.getByRole('button', { name: c.showOpen, exact: true }).click();
      const open = page.locator('.admin-fees-open > li').filter({ hasText: 'Demo Student A' });
      await expect(open).toHaveCount(1);
      await expect(open).toContainText('634.50');
      await open.scrollIntoViewIfNeeded();
      await shot(page, info, locale, '06-unpaid', 'Checked receipt and the unpaid list', `Expected: the receipt reads "${c.matched}"; "${c.openTitle}" lists Demo Student A · ${className} · ${c.round(1)}, ${c.due} 634.50, ${c.state.part_paid}.`);

      await receipt.getByRole('button', { name: c.reverse, exact: true }).click();
      await receipt.locator('select[name=reason]').selectOption('entered_wrong');
      await receipt.getByRole('button', { name: c.reverse, exact: true }).click();
      await expect(status).toHaveText(c.reverseSaved);
      await expect(charge.locator('.admin-fees-head .admin-fees-chip')).toHaveText(c.state.unpaid);
      await expect(charge.locator('.admin-fees-receipts > li')).toHaveCount(2);
      await charge.scrollIntoViewIfNeeded();
      await shot(page, info, locale, '07-reversed', 'Receipt reversed', `Expected: ${c.state.unpaid} again, ${c.due} 1,134.50; the receipt reads "${c.reversed}" and a "−500.00 ${c.reversal} · entered_wrong" line is added; nothing is deleted.`);
      expect(readLocalSql(`select count(*) from fee_private.receipts where org_id='${demoOrg}' and student_id='${pupil}'`)).toBe('2');
    } finally { cleanup(); }
  });

  test(`${locale} teacher gets the role guard at fees`, async ({ page }, info) => {
    test.skip(process.env.REVIEW_TOPIC !== 'fees');
    test.setTimeout(120_000);
    await signIn(page, locale, 'demo.teacher.a@example.test');
    await page.goto('/admin/fees');
    // The role guard answers in place (the URL stays): "This space is not available" with the teacher's own spaces.
    await expect(page.locator('main h1')).toBeVisible();
    await expect(page.locator('main a[href="/teach"]')).toBeVisible();
    await expect(page.locator('.admin-fees')).toHaveCount(0);
    await shot(page, info, locale, '08-teacher', 'Teacher opens /admin/fees', 'Location: teacher A types /admin/fees. Expected: the role guard \"This space is not available\" with a link to Teaching; no fee screen and no Fees link.');
  });
}
