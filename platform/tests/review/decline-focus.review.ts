import { openSignIn } from '../support/sign-in';
import { appendFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test, type Page } from '@playwright/test';
import { workflowEn } from '../../apps/web/src/i18n/workflow.en';
import { workflowTh } from '../../apps/web/src/i18n/workflow.th';
import { routeKeyset } from '../support/keyset-mock';
import { capture } from './support';
import { pinAdminLook } from '../support/admin-look';
// The old admin look on purpose: Y3 made the new look the default (admin-default-home.spec.ts covers it).
test.beforeEach(({ page }) => pinAdminLook(page, 'off'));

// Owner review pack for GPT's decline-retry focus (gpt/decline-retry-focus, Relief's 2 Oct 22:29 P3 1): an admin declines
// a class, the decline is saved but the refresh fails, and a warning offers Retry. Pressing Retry with the keyboard, now
// that the refresh works, brings focus to the class heading (it fell to the page before). From platform/ (PowerShell):
//   $env:REVIEW_TOPIC = 'decline-focus'; pnpm review decline-focus.review.ts
// Then, from a clean checkout of the deck commit: node scripts/review/verify-decline-focus-deck.mjs --pack <pack>
// --source <reviewed commit> [--merged-with <master>] [--capture "<run summary>"] [--typecheck-exit <code>].
// Run in a DB window: sign-in is live, as the local synthetic admin demo.admin.a@example.test; the class, its meetings and
// reports are mocked in the browser (the fixture of tests/class-decline.spec.ts), and every write is answered or blocked
// in the browser, so nothing is stored.
const topic = 'decline-focus';
const SCOPE = 'Evidence scope: live local sign-in as the synthetic admin demo.admin.a@example.test; the class, its meetings and its reports are browser-mocked (the class-decline.spec fixture); the decline write is answered in the browser and every other write is blocked, so nothing is stored. The failed refresh is a mocked 503 on the classes read.';

const org = '11111111-1111-4111-8111-111111111111';
const teacher = '00000000-0000-4000-8000-000000000002';
const otherTeacher = '00000000-0000-4000-8000-000000000003';
const pupil = '00000000-0000-4000-8000-000000000004';
const classId = 'ed830000-0000-4000-8000-000000000001';
const className = 'Synthetic decline class';
const sessions = ['ed831000-0000-4000-8000-000000000001', 'ed831000-0000-4000-8000-000000000002'];
const reason = 'Synthetic class no longer needed';
type Locale = 'en' | 'th';
type Actor = 'teacher' | 'admin';
type Failure = { code: string; message: string };

export async function fixture(page: Page, locale: Locale, actor: Actor) {
  await openSignIn(page);
  await page.locator('.language-switch select').selectOption(locale);
  await page.locator('.auth-kind button').nth(1).click();
  await page.locator('#login-identifier').fill('demo.' + actor + '.a@example.test');
  await page.locator('#login-password').fill('LocalDemo!2026');
  await page.locator('form .auth-primary').click();
  await page.waitForURL(actor === 'admin' ? /\/admin$/ : /\/teach$/);
  const state = {
    supported: true, declined: false, failure: null as Failure | null,
    protectedReturned: false,
    hold: false, release: undefined as (() => void) | undefined,
    failReadAfterCommit: false, failedReads: 0,
    calls: [] as Record<string, unknown>[], blocked: [] as string[],
  };
  const classRow = () => ({
    id: classId, org_id: org, name: className, teacher_id: teacher,
    status: state.declined ? 'archived' : 'active', needs_admin_review: true,
    ...(state.supported ? { declined_at: state.declined ? '2026-09-28T10:00:00Z' : null,
      decline_reason: state.declined ? reason : null, declined_by: state.declined ? '00000000-0000-4000-8000-000000000001' : null } : {}),
  });
  const meetings = () => sessions.map((id, index) => ({
    id, org_id: org, class_id: classId, teacher_id: teacher, room_id: null,
    starts_at: '2026-09-' + (20 + index) + 'T03:00:00Z', ends_at: '2026-09-' + (20 + index) + 'T04:00:00Z',
    status: state.declined && index === 0 ? 'cancelled' : 'scheduled',
    unscheduled: true, created_by: teacher, course_levels: [], pay_kind: 'regular',
  }));
  const reports = () => [
    { id: 'ed832000-0000-4000-8000-000000000001', session_id: sessions[0], author_id: teacher,
      status: state.declined ? 'rejected' : 'submitted', review_reason: state.declined ? reason : null },
    // Approved TA history protects this whole meeting, including the teacher's
    // submitted report, which the admin must still be able to review.
    { id: 'ed832000-0000-4000-8000-000000000002', session_id: sessions[1], author_id: teacher,
      status: state.protectedReturned ? 'rejected' : 'submitted', review_reason: state.protectedReturned ? 'Synthetic correction requested' : null },
    { id: 'ed832000-0000-4000-8000-000000000003', session_id: sessions[1], author_id: otherTeacher, status: 'approved', is_ta: true },
  ].map(row => ({ org_id: org, lessons: [], present: 1, total: 1, guests: 0, english: false, is_ta: false,
    created_at: '2026-09-22T03:00:00Z', updated_at: '2026-09-22T03:00:00Z', note: '', ...row }));
  const rows: Record<string, unknown[]> = {
    profiles: [{ id: teacher, org_id: org, display_name: 'Synthetic teacher', status: 'active' },
      { id: pupil, org_id: org, display_name: 'Synthetic pupil', status: 'active' }],
    user_roles: [{ user_id: teacher, org_id: org, role: 'teacher' }],
    student_profiles: [{ user_id: pupil, org_id: org, username: 'synthetic.pupil', must_change_password: false }],
    courses: [], course_versions: [], modules: [], lessons: [], class_courses: [],
    class_lesson_access: [], lesson_progress: [], rooms: [], attendance: [], pay_rates: [], payouts: [], audit_log: [],
  };
  await page.route('**/functions/v1/**', route => {
    state.blocked.push(route.request().method() + ' ' + new URL(route.request().url()).pathname);
    return route.abort();
  });
  await routeKeyset(page, '**/rest/v1/**', async route => {
    const request = route.request();
    const url = new URL(request.url());
    const table = url.pathname.split('/').at(-1)!;
    if (table === 'platform_health') return route.continue();
    // C4's named read-only RPC is a POST too (the admin's pending card passwords); every actual write stays blocked.
    if (table === 'staff_password_pending' && request.method() === 'POST') return route.fulfill({ json: [] });
    if (table === 'get_teaching_context') return route.fulfill({ json: { classes: [classRow()], profiles: [], class_members: [] } });
    if (table === 'teaching_log_evidence') return route.fulfill({ json: { matches: true, flags: [] } });
    if (request.method() === 'GET') {
      if (table === 'classes') {
        if (state.declined && state.failReadAfterCommit) {
          state.failedReads++;
          return route.fulfill({ status: 503, json: { message: 'Synthetic committed decline refresh failure' } });
        }
        return route.fulfill({ json: [classRow()] });
      }
      if (table === 'sessions') return route.fulfill({ json: meetings() });
      if (table === 'teaching_logs') return route.fulfill({ json: reports() });
      if (table === 'class_members') return route.fulfill({ json: actor === 'teacher' && state.declined ? []
        : [{ org_id: org, class_id: classId, student_id: pupil, joined_at: '2026-01-01T00:00:00Z' }] });
      // AuthProvider's narrow profile/role reads keep the real local demo actor.
      if ((table === 'profiles' || table === 'user_roles') && url.searchParams.get('select') !== '*') return route.continue();
      if (table in rows) return route.fulfill({ json: rows[table] });
      return route.continue();
    }
    if (table === 'decline_urgent_class') {
      const args = request.postDataJSON();
      state.calls.push(args);
      expect(args.p_class).toBe(classId);
      if (state.hold) await new Promise<void>(resolve => { state.release = resolve; });
      if (state.failure) return route.fulfill({ status: 409, json: state.failure });
      state.declined = true;
      return route.fulfill({ json: { class_id: classId, cancelled_count: 1, rejected_count: 1, preserved_count: 1 } });
    }
    if (request.method() === 'HEAD') return route.continue();
    state.blocked.push(request.method() + ' ' + url.pathname);
    return route.abort();
  });
  return state;
}


function evidence(record: object) {
  const dir = process.env.REVIEW_DIR;
  if (!dir) throw new Error('Run review packs with: pnpm review');
  mkdirSync(dir, { recursive: true });
  appendFileSync(join(dir, 'decline-checks.jsonl'), `${JSON.stringify(record)}\n`);
}
const focused = (page: Page) => page.evaluate(() => {
  const element = document.activeElement as HTMLElement | null;
  return element ? { tag: element.tagName.toLowerCase(), text: (element.textContent ?? '').trim().slice(0, 80), visible: element.matches(':focus-visible'), outline: getComputedStyle(element).outlineStyle } : null;
});

for (const locale of ['th', 'en'] as const) test(`decline-retry focus: ${locale}`, async ({ page }, info) => {
  test.skip(process.env.REVIEW_TOPIC !== topic, 'Run with REVIEW_TOPIC=decline-focus and only this review file');
  test.setTimeout(240_000);
  const t = locale === 'en' ? workflowEn : workflowTh;
  const language = locale === 'en' ? 'English' : 'Thai';
  const state = await fixture(page, locale, 'admin');
  await page.goto('/admin/classes?class=' + classId);
  await page.getByRole('button', { name: t.declineClass, exact: true }).click();
  const dialog = page.getByRole('dialog', { name: t.declineClass, exact: true });
  await dialog.getByRole('textbox', { name: t.declineReason, exact: true }).fill(reason);
  state.failReadAfterCommit = true;
  // The keyboard throughout: Enter submits the decline.
  await dialog.getByRole('button', { name: t.declineClass, exact: true }).press('Enter');
  await expect.poll(() => state.failedReads).toBeGreaterThan(0);
  const warning = page.locator('.ops-page > .ops-refresh-error');
  await expect(warning).toBeVisible({ timeout: 20_000 });
  const retry = warning.getByRole('button');
  await expect(retry).toBeFocused();
  const before = await focused(page);
  await warning.scrollIntoViewIfNeeded();
  await capture(page, info, { id: `01-refresh-failed-${locale}`, fullPage: false,
    title: `${language}: the decline is saved, the refresh failed`,
    check: `Location: /admin/classes, the synthetic class, after "${t.declineClass}" with a reason, while the refresh fails. Inspect: the warning at the top and its Retry button. Expected: the decline is saved once ("${t.declineSaved}"), the warning offers Retry, and Retry has the focus. ${SCOPE}` });

  // Retry, pressed with Enter, now that the refresh works: the warning and its button go, and the class heading takes
  // the focus (it fell to the page before GPT's fix).
  state.failReadAfterCommit = false;
  await retry.press('Enter');
  await expect(warning).toHaveCount(0);
  await expect(page.locator('.ops-class-declined')).toContainText(reason);
  const heading = page.getByRole('heading', { level: 2, name: className, exact: true });
  await expect(heading).toBeFocused();
  const after = await focused(page);
  await page.waitForTimeout(300);
  await expect(heading).toBeFocused();
  expect(state.calls).toEqual([{ p_class: classId, p_reason: reason }]);
  expect(state.blocked).toEqual([]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1), 'no sideways scroll').toBe(true);
  await capture(page, info, { id: `02-recovered-heading-${locale}`, fullPage: false,
    title: `${language}: after Retry, focus on the class heading`,
    check: `Location: the same page after pressing Enter on Retry, with the refresh working. Inspect: the class heading "${className}" and the declined note under it. Expected: the warning is gone; the class shows as declined with its reason; the keyboard focus is on the class heading (it fell to the page, <body>, before this change), so Tab goes on from the class; the decline was written once. ${SCOPE}` });
  evidence({ project: info.project.name, locale, before, after, calls: state.calls.length, blocked: state.blocked.length, status: 'passed' });
});
