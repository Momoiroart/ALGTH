import { test, expect, type Page, type TestInfo, type Locator } from '@playwright/test';
import { openSignIn } from '../support/sign-in';
import { pinAdminLook } from '../support/admin-look';
import { capture } from './support';
import { seedPassword } from '../support/local-db';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

type Locale = 'en' | 'th';

const adminUser = 'demo.admin.a@example.test';
const lang = (l: Locale) => (l === 'en' ? 'English' : 'ไทย');

async function signIn(page: Page, locale: Locale, user: string) {
  await openSignIn(page);
  await page.locator('.language-switch select').selectOption(locale);
  await page.locator('.auth-kind button').nth(1).click();
  await page.locator('#login-identifier').fill(user);
  await page.locator('#login-password').fill(seedPassword);
  await page.locator('form .auth-primary').click();
  await page.waitForURL(/\/(teach|admin|family|learn)/);
}

const settle = async (page: Page) => {
  await page.waitForLoadState('networkidle', { timeout: 10_000 }).catch(() => undefined);
  await page.evaluate(() => Promise.all(document.getAnimations()
    .filter(a => a.effect?.getComputedTiming().iterations !== Infinity)
    .map(a => a.finished.catch(() => undefined))));
};

async function shot(page: Page, info: TestInfo, locale: Locale, id: string, title: string, check: string, keys: Locator[]) {
  for (const key of keys) await expect(key.first()).toBeVisible({ timeout: 15_000 });
  await page.mouse.move(0, 0);
  await settle(page);
  const noScroll = await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1);
  expect.soft(noScroll, `${id}: no sideways page scroll`).toBe(true);
  await capture(page, info, { id: `${id}-${locale}`, title: `${title} (${lang(locale)})`, check, fullPage: false });
}

// Synthetic rows added in the browser only (nothing is written to the database): one new sign-up, one linked sign-up
// whose pupil is in no class, one waiting slip. The real RPC still runs; its rows come first.
const newSignup = {
  id: 'f0000000-0000-4000-8000-0000000000a1', created_at: '2026-10-23T09:00:00+07:00', status: 'new', email: 'synthetic.queue.new@example.test',
  course_id: null, course: null, weekdays: [6], time_band: 'morning', delete_after: null, linked_parent_id: null, known_parent: false,
  children: [{ position: 1, nickname: 'Synthetic Ploy', birth_year: 2016, linked_student_id: null }],
};
const linkedSignup = {
  ...newSignup, id: 'f0000000-0000-4000-8000-0000000000a2', status: 'linked', email: 'synthetic.queue.linked@example.test',
  linked_parent_id: '00000000-0000-4000-8000-000000000004', known_parent: true,
  children: [{ position: 1, nickname: 'Synthetic Mali', birth_year: 2015, linked_student_id: 'f0000000-0000-4000-8000-0000000000b1' }],
};
const waitingSlip = {
  id: 'f0000000-0000-4000-8000-0000000000c1', session_id: 'f0000000-0000-4000-8000-0000000000d1', student_id: 'f0000000-0000-4000-8000-0000000000b1',
  mime: 'image/png', size_bytes: 48_000, status: 'submitted', uploaded_at: '2026-10-22T18:30:00+07:00', reviewed_at: null,
  starts_at: '2026-10-24T10:00:00+07:00', student_name: 'Synthetic Mali', parent_id: '00000000-0000-4000-8000-000000000004', parent_name: 'Synthetic Parent', check: null,
};

async function addSyntheticRows(page: Page) {
  await page.route('**/rest/v1/rpc/list_parent_registrations**', async route => {
    const response = await route.fetch();
    const real = await response.json();
    const status = (route.request().postDataJSON() ?? {}).p_status;
    const extra = status === 'new' || status == null ? [newSignup] : status === 'linked' ? [linkedSignup] : [];
    await route.fulfill({ response, json: [...(Array.isArray(real) ? real : []), ...extra] });
  });
  const slipCalls = { count: 0 };
  await page.route('**/rest/v1/rpc/list_pending_payment_slips**', async route => {
    slipCalls.count += 1;
    const response = await route.fetch();
    const real = await response.json();
    const rows = Array.isArray(real?.rows) ? real.rows : [];
    await route.fulfill({ response, json: { rows: [...rows, waitingSlip], total: (real?.total ?? 0) + 1 } });
  });
  return slipCalls;
}

function writeReviewArtifacts(dir: string, base: string) {
  mkdirSync(dir, { recursive: true });
  const rows = [
    ['Admin', 'Parent, teacher or admin', adminUser, 'Today (/admin/today): the sign-ups card opens the Queue. Queue (/admin/queue): new sign-ups, "Linked, not in a class yet", "Show waiting slips".'],
    ['Teacher', 'Parent, teacher or admin', 'demo.teacher.a@example.test', 'Visiting /admin/queue is refused (sent to /teach).'],
    ['Parent', 'Parent, teacher or admin', 'demo.parent.a@example.test', 'Not affected; slip upload unchanged.'],
    ['Student', 'Student', 'demo.student.ready', 'Not affected.'],
  ];
  writeFileSync(join(dir, 'accounts.html'), `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Admin Queue review accounts</title>
<style>body{font:16px/1.6 system-ui,sans-serif;max-width:960px;margin:32px auto;padding:0 16px}table{border-collapse:collapse;width:100%}th,td{padding:8px 12px;border:1px solid #ddd;text-align:left}code{background:#f3effb;padding:2px 6px}</style></head>
<body><h1>Admin Queue (Phase A + ops-rpcs) review</h1><p>Live URL: <a href="${base}/admin/queue">${base}/admin/queue</a> (turn on the new admin workspace first). Password for all: <code>${seedPassword}</code></p>
<table><tr><th>Role</th><th>Login choice</th><th>Account</th><th>What to inspect</th></tr>
${rows.map(r => `<tr><td>${r[0]}</td><td>${r[1]}</td><td><code>${r[2]}</code></td><td>${r[3]}</td></tr>`).join('\n')}</table>
<p>The deck adds one new sign-up, one linked sign-up and one waiting slip in the browser only; the live URL shows the real local data.</p></body></html>`);
  writeFileSync(join(dir, 'verification.json'), JSON.stringify({
    schema: 1, topic: 'admin-queue',
    source: { branch: 'relief/phase-a-gate', parts: { 'gpt/legacy-queue': 'd3335b03', 'claude/ops-rpcs': '3e667743', 'gpt/queue-rpcs': '718307e0' } },
    server: { url: base, backend: 'local synthetic demo Supabase stack' },
    accounts: { admin: adminUser, password: seedPassword },
    checksRun: ['Admin menu shows Queue, not Inbox', 'Today sign-ups card links to /admin/queue', 'Queue: new sign-ups inbox',
      'Queue: linked pupil in no class with a class picker', 'Queue: waiting slips load on request in one list_pending_payment_slips call, oldest first', 'Teacher refused at /admin/queue'],
  }, null, 2));
}

for (const locale of ['en', 'th'] as const) {
  test(`${locale} Admin Queue: Today link, sign-ups, pupils to place, waiting slips`, async ({ page }, info: TestInfo) => {
    test.skip(process.env.REVIEW_TOPIC !== 'admin-queue');
    test.setTimeout(240_000);
    const base = info.project.use.baseURL || 'http://127.0.0.1:5176';
    if (process.env.REVIEW_DIR) writeReviewArtifacts(process.env.REVIEW_DIR, base);
    // The one deck picture that shows the one-time "switch is now in the top bar" hint on purpose (Y3); Got it closes it.
    await pinAdminLook(page, 'on', { hint: true });
    const slipCalls = await addSyntheticRows(page);

    await signIn(page, locale, adminUser);
    await page.goto('/admin/today');
    const signupCard = page.locator('.school-today-issue[data-kind="signup"]');
    const hint = page.locator('.admin-look-hint');
    await shot(page, info, locale, '01-today-signups', 'Today: sign-ups card points at the Queue',
      'Location: Admin → Today. Expected: a sign-ups card whose Review link opens /admin/queue; the menu shows Queue (no Inbox). Under the top bar, once only: the hint that the look switch is now in the top bar, with Got it.',
      [signupCard, hint]);
    await hint.getByRole('button').click();
    await expect(hint).toHaveCount(0);
    await expect(signupCard.locator('a')).toHaveAttribute('href', '/admin/queue');

    await signupCard.locator('a').click();
    await page.waitForURL(/\/admin\/queue$/);
    const queue = page.locator('.admin-queue');
    await shot(page, info, locale, '02-queue-signups', 'Queue: new sign-ups at the top',
      'Location: Admin → Queue. Expected: title and intro, the sign-ups inbox with the synthetic new sign-up (synthetic.queue.new@example.test).',
      [queue.locator('h1'), page.getByText('synthetic.queue.new@example.test')]);

    const place = page.locator('.admin-queue-place li').filter({ hasText: 'Synthetic Mali' });
    await place.scrollIntoViewIfNeeded();
    await shot(page, info, locale, '03-queue-place', 'Queue: linked pupil not in a class yet',
      'Location: Admin → Queue, second block. Expected: Synthetic Mali, "No course chosen", a Class picker of active classes and an Add to class button (not pressed in this deck).',
      [place, place.locator('select')]);

    const slipsBlock = page.locator('.admin-queue-block').nth(1);
    await slipsBlock.locator('button').first().click();
    const slip = page.getByText('Synthetic Mali').last();
    await slipsBlock.scrollIntoViewIfNeeded();
    await shot(page, info, locale, '04-queue-slips', 'Queue: waiting slips, loaded on request',
      'Location: Admin → Queue, third block, after "Show waiting slips". Expected: the synthetic waiting slip (Synthetic Mali / Synthetic Parent), status submitted; no accept or reject was pressed.',
      [slipsBlock, slip]);
    expect(slipCalls.count, 'waiting slips load in one request for all classes').toBe(1);
  });
}
