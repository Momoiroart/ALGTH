import { openSignIn } from '../support/sign-in';
import { test, expect, type Locator, type Page, type TestInfo } from '@playwright/test';
import { demoOrg, fixtureId, fixtureUsername, readLocalSql, removeFixtureSql, runLocalSql, seedPassword, studentAccountSql } from '../support/local-db';
import { capture } from './support';
import { opsEn } from '../../apps/web/src/i18n/ops.en';
import { opsTh } from '../../apps/web/src/i18n/ops.th';
import { workflowEn } from '../../apps/web/src/i18n/workflow.en';
import { workflowTh } from '../../apps/web/src/i18n/workflow.th';
import { operationalCoursesEn } from '../../apps/web/src/i18n/operational-courses.en';
import { operationalCoursesTh } from '../../apps/web/src/i18n/operational-courses.th';
import { coursePayEn } from '../../apps/web/src/i18n/course-pay.en';
import { coursePayTh } from '../../apps/web/src/i18n/course-pay.th';
import { classDetailsEn } from '../../apps/web/src/i18n/class-details.en';
import { classDetailsTh } from '../../apps/web/src/i18n/class-details.th';
import { irregularBookingEn } from '../../apps/web/src/i18n/irregular-booking.en';
import { irregularBookingTh } from '../../apps/web/src/i18n/irregular-booking.th';
import { reportsEn } from '../../apps/web/src/i18n/reports.en';
import { reportsTh } from '../../apps/web/src/i18n/reports.th';
import { classBrowserEn } from '../../apps/web/src/i18n/class-browser.en';
import { classBrowserTh } from '../../apps/web/src/i18n/class-browser.th';
import { bulkAccessEn } from '../../apps/web/src/i18n/bulk-access.en';
import { bulkAccessTh } from '../../apps/web/src/i18n/bulk-access.th';
import { dayLanesEn } from '../../apps/web/src/i18n/day-lanes.en';
import { dayLanesTh } from '../../apps/web/src/i18n/day-lanes.th';
import { denseCalendarEn } from '../../apps/web/src/i18n/denseCalendar.en';
import { denseCalendarTh } from '../../apps/web/src/i18n/denseCalendar.th';
import { meetingReportsEn } from '../../apps/web/src/i18n/meeting-reports.en';
import { meetingReportsTh } from '../../apps/web/src/i18n/meeting-reports.th';
import { scheduleCopyEn } from '../../apps/web/src/i18n/schedule-copy.en';
import { scheduleCopyTh } from '../../apps/web/src/i18n/schedule-copy.th';
import { bookingClassTeacherEn } from '../../apps/web/src/i18n/booking-class-teacher.en';
import { bookingClassTeacherTh } from '../../apps/web/src/i18n/booking-class-teacher.th';
import { pinAdminLook } from '../support/admin-look';
// The old admin look on purpose: Y3 made the new look the default (admin-default-home.spec.ts covers it).
test.beforeEach(({ page }) => pinAdminLook(page, 'off'));

// Owner review pack for the teacher/admin workflow chain: W1-W6 (steps 01-16), then on relief/ops2 the W9 day lanes (17),
// W8 report summaries (18), the class-teacher offer while booking (19), W7 schedule copy while switched off (20) and
// GPT's workflow polish (21).
// Run only this pack, inside Relief's DB window: REVIEW_TOPIC=ops-workflow pnpm review ops-workflow.review.ts
// Every test writes temporary synthetic rows (names start "Review W…") and removes them by exact id or exact
// synthetic name in finally, pass or fail. Append-only audit rows stay. Existing demo rows are never changed.
type Locale = 'en' | 'th';
const teacherA = '00000000-0000-4000-8000-000000000002';
const teacherOther = '00000000-0000-4000-8000-000000000003';
const roomPk1 = 'b1000000-0000-4000-8000-000000000001';
const adminA = '00000000-0000-4000-8000-000000000001';
const demoPupils = ['00000000-0000-4000-8000-000000000004', '00000000-0000-4000-8000-000000000005'];
const scope = 'Temporary synthetic fixture rows (names start "Review W"), removed after the run; seeded demo accounts. Class lists and calendars also show the demo’s own retained rows (including two odd-looking class names created earlier on the demo, such as "6i6i76i76i"), which are not part of this change.';
/** The seeded demo base rate as each language formats it. */
// Since GPT's UI polish the shared baht formatter (narrowSymbol) shows ฿ in both languages.
const rateText = (l: Locale) => (l === 'en' ? '฿500.00 / 90 min' : '฿500.00 / 90 นาที');
test.describe.configure({ mode: 'serial' });

const text = (l: Locale) => ({
  ops: l === 'en' ? opsEn : opsTh, wf: l === 'en' ? workflowEn : workflowTh,
  course: l === 'en' ? operationalCoursesEn : operationalCoursesTh, pay: l === 'en' ? coursePayEn : coursePayTh,
  details: l === 'en' ? classDetailsEn : classDetailsTh, booking: l === 'en' ? irregularBookingEn : irregularBookingTh,
  reports: l === 'en' ? reportsEn : reportsTh, browser: l === 'en' ? classBrowserEn : classBrowserTh,
  bulk: l === 'en' ? bulkAccessEn : bulkAccessTh, lanes: l === 'en' ? dayLanesEn : dayLanesTh,
  dense: l === 'en' ? denseCalendarEn : denseCalendarTh, reportSummary: l === 'en' ? meetingReportsEn : meetingReportsTh,
  schedule: l === 'en' ? scheduleCopyEn : scheduleCopyTh, classTeacher: l === 'en' ? bookingClassTeacherEn : bookingClassTeacherTh,
});
const lang = (l: Locale) => (l === 'en' ? 'English' : 'ไทย');
const slotOf = (info: TestInfo, l: Locale) => ['desktop', 'tablet', 'phone'].indexOf(info.project.name) + (l === 'en' ? 0 : 3);
const sqlText = (value: string) => value.replace(/'/g, "''");
/** A Bangkok wall time on a day `offset` days from today, as an ISO instant (Bangkok is UTC+7, no DST). */
const bangkokAt = (offset: number, hhmm: string) => {
  const day = new Date(Date.now() + 7 * 3600_000 + offset * 86400_000).toISOString().slice(0, 10);
  return new Date(`${day}T${hhmm}:00+07:00`).toISOString();
};
/** The Bangkok calendar day `offset` days from today, as YYYY-MM-DD. */
const bangkokDay = (offset: number) => new Date(Date.now() + 7 * 3600_000 + offset * 86400_000).toISOString().slice(0, 10);
const escapeRe = (value: string) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
/** Day lanes scroll inside their own region on PC and tablet: bring a card (and its lane) into that region's view.
 * The phone layout (<640px) has no inner scroll, so nothing moves there. */
const reveal = (card: Locator) => card.evaluate(el => {
  const view = el.closest<HTMLElement>('.day-lanes-viewport'), row = el.closest<HTMLElement>('.day-lane-row');
  if (!view || !row || getComputedStyle(view).overflowX === 'visible') return;
  view.scrollLeft = Math.max(0, (el as HTMLElement).offsetLeft - 16);
  view.scrollTop = Math.max(0, row.offsetTop - 60);
});
/** On a PC the day list scrolls inside its own box; bring a row near the top of that box (below its sticky heading). */
const revealInList = (row: Locator) => row.evaluate(el => {
  const box = el.closest<HTMLElement>('.dense-day-groups');
  if (!box || getComputedStyle(box).overflowY === 'visible') return;
  box.scrollTop += el.getBoundingClientRect().top - box.getBoundingClientRect().top - 64;
});
const bangkokMonthShift = (months: number) => {
  const now = new Date(Date.now() + 7 * 3600_000);
  const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + months, 1));
  return d.toISOString().slice(0, 7);
};
const settle = async (page: Page) => {
  // Bounded: a background read can keep the network busy for minutes under load (Relief, 5 Oct).
  await page.waitForLoadState('networkidle', { timeout: 10_000 }).catch(() => undefined);
  await page.evaluate(() => Promise.all(document.getAnimations().filter(a => a.effect?.getComputedTiming().iterations !== Infinity).map(a => a.finished.catch(() => undefined))));
};

async function signIn(page: Page, locale: Locale, user: string) {
  await openSignIn(page);
  await page.locator('.language-switch select').selectOption(locale);
  await page.locator('.auth-kind button').nth(1).click();
  await page.locator('#login-identifier').fill(user);
  await page.locator('#login-password').fill(seedPassword);
  await page.locator('form .auth-primary').click();
  await page.waitForURL(/\/(teach|admin)$/);
}
type Key = { loc: Locator; label: string };
/** Viewport-only capture (fixed navigation is present). The step's key items are sorted by page position and grouped
 * greedily: scroll the first item of a group to the top of the visible frame (below a fixed header, above fixed phone
 * navigation; inside an open dialog, the dialog's own scroll area), then add following items while each is fully in
 * frame. One group = one screen; a step that needs more screens gets ids -a, -b, ... and "(1 of 2)" titles, and each
 * screen's check names what that screen shows. Every key item is asserted in the viewport before its capture. */
async function shot(page: Page, info: TestInfo, locale: Locale, id: string, title: string, check: string, keys: Key[]) {
  for (const key of keys) await expect(key.loc).toBeVisible();
  await settle(page);
  const handles = await Promise.all(keys.map(key => key.loc.elementHandle()));
  const order = await page.evaluate(els => els.map((el, index) => {
    const box = el!.getBoundingClientRect(), dialog = el!.closest('dialog[open]');
    return { index, top: dialog ? box.top - dialog.getBoundingClientRect().top + dialog.scrollTop : box.top + scrollY };
  }).sort((a, b) => a.top - b.top).map(item => item.index), handles);
  const sorted = order.map(index => ({ ...keys[index], handle: handles[index]! }));
  // Scroll one element to the top of its frame, or report whether it lies fully inside its frame.
  const frame = (el: Element, mode: string) => {
    const dialog = el.closest('dialog[open]');
    let top = 0, bottom = innerHeight;
    if (dialog) { const d = dialog.getBoundingClientRect(); top = d.top + 8; bottom = d.bottom - 8; }
    else for (const node of document.querySelectorAll('body *')) {
      const style = getComputedStyle(node);
      if (style.position !== 'fixed' && style.position !== 'sticky') continue;
      if (node.matches('.skip-link') || node.closest('dialog') || style.visibility === 'hidden' || style.display === 'none') continue;
      const r = node.getBoundingClientRect();
      if (!r.height || r.height > innerHeight * 0.4 || r.width < innerWidth * 0.5) continue;
      if (r.top <= 1 && r.bottom > 0) top = Math.max(top, r.bottom);
      if (r.bottom >= innerHeight - 1 && r.top < innerHeight) bottom = Math.min(bottom, r.top);
    }
    const box = el.getBoundingClientRect();
    if (mode === 'check') return box.top >= top - 1 && box.bottom <= bottom + 1;
    const delta = box.top - top - 12;
    if (dialog) dialog.scrollTop += delta; else scrollBy({ top: delta, behavior: 'instant' });
    return true;
  };
  const groups: (typeof sorted)[] = [];
  for (let i = 0; i < sorted.length;) {
    await sorted[i].handle.evaluate(frame, 'scroll');
    let j = i + 1;
    while (j < sorted.length && await sorted[j].handle.evaluate(frame, 'check')) j++;
    groups.push(sorted.slice(i, j)); i = j;
  }
  for (const [n, group] of groups.entries()) {
    await group[0].handle.evaluate(frame, 'scroll');
    await page.evaluate(() => { const active = document.activeElement; if (active instanceof HTMLElement && active.matches('.skip-link')) active.blur(); });
    await settle(page);
    for (const key of group) await expect(key.loc).toBeInViewport();
    const many = groups.length > 1, part = many ? `-${String.fromCharCode(97 + n)}` : '';
    const shows = `${many ? `Screen ${n + 1} of ${groups.length}` : 'This screen'} shows: ${group.map(key => key.label).join('; ')}.`;
    await capture(page, info, { id: `${id}${part}-${locale}`, title: `${title}${many ? ` (${n + 1} of ${groups.length})` : ''} (${lang(locale)})`, check: `${check} ${shows}`, fullPage: false });
  }
}
const noHorizontalScroll = async (page: Page) => expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);

for (const locale of ['en', 'th'] as const) {
  test(`${locale} W1/W2 course catalog, eligibility and pay defaults`, async ({ page }, info) => {
    test.skip(process.env.REVIEW_TOPIC !== 'ops-workflow', 'Run with REVIEW_TOPIC=ops-workflow and only this review file');
    test.setTimeout(150_000);
    const t = text(locale), slot = slotOf(info, locale), n = slot + 1;
    const restricted = fixtureId('c0a10001', 970 + slot), open = fixtureId('c0a10002', 970 + slot), cls = fixtureId('ca0a1000', 970 + slot);
    const restrictedName = `Review W1 restricted course ${n}`, openName = `Review W1 open course ${n}`, className = `Review W1 class ${n}`;
    const cleanup = () => runLocalSql(`delete from public.class_operational_courses where org_id='${demoOrg}' and class_id='${cls}';
      delete from public.classes where id='${cls}';
      delete from public.operational_course_teachers where org_id='${demoOrg}' and course_id in ('${restricted}','${open}');
      delete from public.operational_courses where id in ('${restricted}','${open}');`);
    cleanup();
    try {
      runLocalSql(`insert into public.operational_courses(id,org_id,name,kind,restrict_teachers) values
          ('${restricted}','${demoOrg}','${restrictedName}','custom',true),
          ('${open}','${demoOrg}','${openName}','algonova',false);
        update public.operational_courses set default_pay_kind='regular',default_course_levels=array['coding-knight'] where id='${open}';
        insert into public.operational_course_teachers(org_id,course_id,teacher_id) values('${demoOrg}','${restricted}','${teacherA}');
        insert into public.classes(id,org_id,name,teacher_id,code,branch) values('${cls}','${demoOrg}','${className}','${teacherA}','rvw1-${n}','Samyan');
        insert into public.class_operational_courses(org_id,class_id,course_id) values('${demoOrg}','${cls}','${restricted}');`);
      await signIn(page, locale, 'demo.admin.a@example.test');

      // 01 Catalog list, filtered to this run's two synthetic courses.
      await page.goto('/admin/courses');
      const catalog = page.locator('.ops-course-catalog');
      await catalog.locator('.course-catalog-filters input[type=search]').fill(`Review W1`);
      const rows = catalog.locator('.course-catalog-list > li');
      await expect(rows.filter({ hasText: restrictedName })).toContainText(t.course.teacherCount(1));
      await expect(rows.filter({ hasText: openName })).toContainText(t.course.everyone);
      await expect(rows.filter({ hasText: openName })).toContainText(rateText(locale));
      await noHorizontalScroll(page);
      await shot(page, info, locale, '01-course-catalog', 'Admin: course catalog',
        `Location: admin → ${t.course.tab} → type "Review W1" in "${t.course.search}". Inspect: the two course rows. Expected: "${restrictedName}" shows "${t.course.teacherCount(1)}"; "${openName}" shows "${t.course.everyone}" and its pay default (${t.pay.keyNames['coding-knight']}, ${rateText(locale)}); each row has Edit and Pay defaults buttons; no sideways scrolling. Evidence scope: ${scope}`,
        [{ loc: rows.filter({ hasText: restrictedName }), label: `the "${restrictedName}" row` }, { loc: rows.filter({ hasText: openName }), label: `the "${openName}" row with its pay default` }]);

      // 02 Course editor: selected teachers only, with the eligible teacher ticked.
      await rows.filter({ hasText: restrictedName }).getByRole('button', { name: t.course.editNamed(restrictedName) }).click();
      const editor = page.locator('dialog.course-editor[open]');
      await expect(editor.locator('select').nth(2)).toHaveValue('selected');
      await expect(editor.locator('.course-teacher-list label', { hasText: 'Demo Teacher A' }).locator('input')).toBeChecked();
      await expect(editor.locator('.course-teacher-list label', { hasText: 'Demo Teacher Other' }).locator('input')).not.toBeChecked();
      await shot(page, info, locale, '02-course-editor', 'Admin: who can teach a course',
        `Location: admin → ${t.course.tab} → "${t.course.edit}" on "${restrictedName}". Inspect: "${t.course.teachers}" and the teacher list. Expected: "${t.course.selected}" is chosen, the legend says "${t.course.teacherCount(1)}", Demo Teacher A is ticked and Demo Teacher Other is not; the help says assigned class teachers and upcoming meetings must stay eligible. Nothing is saved (closed with Cancel). Evidence scope: ${scope}`,
        [{ loc: editor.locator('header h2'), label: 'the dialog title' }, { loc: editor.locator('select').nth(2), label: `"${t.course.teachers}" set to "${t.course.selected}"` },
          { loc: editor.locator('.course-teachers legend'), label: `the legend "${t.course.teacherCount(1)}"` }, { loc: editor.locator('.course-teacher-list'), label: 'the teacher list with Demo Teacher A ticked' }]);
      await editor.getByRole('button', { name: t.course.cancel }).click();
      await expect(editor).toHaveCount(0);

      // 03 Course pay defaults (W2).
      await rows.filter({ hasText: openName }).getByRole('button', { name: t.pay.editNamed(openName) }).click();
      const payEditor = page.locator('dialog.course-editor[open]');
      await expect(payEditor.locator('select').first()).toHaveValue('regular');
      await expect(payEditor.locator('.course-teachers label', { hasText: t.pay.keyNames['coding-knight'] }).locator('input')).toBeChecked();
      await expect(payEditor.locator('.course-rate-summary').first()).toContainText('90');
      await shot(page, info, locale, '03-course-pay', 'Admin: course pay defaults',
        `Location: admin → ${t.course.tab} → "${t.pay.edit}" on "${openName}". Inspect: "${t.pay.kind}", the ticked course key and "${t.pay.base}". Expected: ${t.ops.payKinds.regular} with ${t.pay.keyNames['coding-knight']} ticked and a confirmed base rate of "${rateText(locale)}" (the seeded demo rate) for today's date; the note says existing meetings and approved pay keep their recorded inputs. Nothing is saved (closed with Cancel). Evidence scope: ${scope} The rate is retained demo data.`,
        [{ loc: payEditor.locator('header h2'), label: 'the dialog title' }, { loc: payEditor.locator('> p strong').first(), label: `the course name "${openName}"` },
          { loc: payEditor.locator('form select').first(), label: `"${t.pay.kind}" ${t.ops.payKinds.regular}` }, { loc: payEditor.locator('form .course-teachers'), label: `${t.pay.keyNames['coding-knight']} ticked` },
          { loc: payEditor.locator('.course-rate-summary').first(), label: `"${t.pay.base}" ${rateText(locale)}` }, { loc: payEditor.locator('form p.ops-muted').last(), label: 'the note on recorded inputs' }]);
      await payEditor.getByRole('button', { name: t.course.cancel }).click();
      await expect(payEditor).toHaveCount(0);

      // 04 Class side: the course is shown on the class, and an ineligible class teacher is refused by the server.
      await page.goto(`/admin/classes?class=${cls}`);
      const picker = page.locator('.class-course-picker');
      await expect(picker.locator('select')).toHaveValue(restricted);
      const manage = page.locator('details.ops-panel', { has: page.locator('summary', { hasText: t.wf.manageClass }) });
      await manage.locator('summary').click();
      await manage.locator('select[name=teacher]').selectOption(teacherOther);
      await manage.getByRole('button', { name: t.wf.saveClass }).click();
      const refusal = manage.locator('.ops-form-note[role=alert]');
      await expect(refusal).toHaveText(t.ops.courseTeacherIneligible);
      expect(readLocalSql(`select teacher_id from public.classes where id='${cls}'`)).toBe(teacherA);
      await shot(page, info, locale, '04-ineligible-teacher', 'Admin: a teacher off the course list is refused',
        `Location: admin → ${t.ops.tabs.classes} → "${className}" → "${t.wf.manageClass}" → choose Demo Teacher Other → "${t.wf.saveClass}". Inspect: the message under the form and "${t.course.assignment}" above. Expected: "${t.ops.courseTeacherIneligible}"; the class keeps Demo Teacher A (checked in the database after the refusal); "${t.course.assignment}" still shows "${restrictedName}". Evidence scope: ${scope} The refusal comes from the live database guard, not a browser mock.`,
        [{ loc: picker, label: `"${t.course.assignment}" showing "${restrictedName}"` }, { loc: manage.locator('div.ops-field', { has: page.locator('select[name=teacher]') }), label: `"${t.wf.assignedTeacher}" with Demo Teacher Other chosen (not saved)` },
          { loc: refusal, label: 'the refusal message' }]);
    } finally { cleanup(); }
  });

  test(`${locale} W3 name-first class, details and round meetings`, async ({ page }, info) => {
    test.skip(process.env.REVIEW_TOPIC !== 'ops-workflow', 'Run with REVIEW_TOPIC=ops-workflow and only this review file');
    test.setTimeout(150_000);
    const t = text(locale), slot = slotOf(info, locale), n = slot + 1;
    const className = `Review W3 class ${n}`;
    const cleanup = () => runLocalSql(`delete from public.teaching_logs where session_id in (select s.id from public.sessions s join public.classes c on c.id=s.class_id where c.org_id='${demoOrg}' and c.name='${sqlText(className)}');
      delete from public.sessions where class_id in (select id from public.classes where org_id='${demoOrg}' and name='${sqlText(className)}');
      delete from public.classes where org_id='${demoOrg}' and name='${sqlText(className)}';`);
    cleanup();
    try {
      await signIn(page, locale, 'demo.admin.a@example.test');
      await page.goto('/admin/classes');

      // 05 Quick create: a name first; optional setup folded away.
      const create = page.locator('details.ops-panel', { has: page.locator('.quick-class-form') });
      await create.locator('> summary').click();
      await create.locator('input[name=name]').fill(className);
      await create.locator('.quick-class-form details > summary').click();
      // W3 (Claude's 115900): no teacher is chosen; the class is saved with its name only.
      await expect(create.locator('select[name=teacher]')).toHaveValue('');
      await expect(create.locator('select[name=teacher] option:checked')).toHaveText(t.browser.noTeacher);
      await shot(page, info, locale, '05-quick-class', 'Admin: create a class from its name',
        `Location: admin → ${t.ops.tabs.classes} → "${t.ops.newClass}". Inspect: the short form. Expected: only "${t.ops.className}" is required; "${t.details.optional}" holds teacher (left at "${t.browser.noTeacher}"), code, branch, platform and the class start/end dates, with the note "${t.details.datesHelp}". "${t.ops.createClass}" saves the class with its name only and no teacher (checked in the database). Evidence scope: ${scope}`,
        [{ loc: create.locator('> summary'), label: `the "${t.ops.newClass}" heading` }, { loc: create.locator('input[name=name]'), label: `"${t.ops.className}", the only required field` },
          { loc: create.locator('.quick-class-form details > summary'), label: `"${t.details.optional}"` }, { loc: create.locator('select[name=teacher]'), label: `the teacher left at "${t.browser.noTeacher}"` },
          { loc: create.locator('.quick-class-form details p.ops-muted'), label: 'the note on class dates' },
          { loc: create.getByRole('button', { name: t.ops.createClass }), label: `the "${t.ops.createClass}" button` }]);
      await create.getByRole('button', { name: t.ops.createClass }).click();
      await expect(page).toHaveURL(/\/admin\/classes\?class=/);
      const classId = readLocalSql(`select id from public.classes where org_id='${demoOrg}' and name='${sqlText(className)}'`);
      expect(classId).toMatch(/^[0-9a-f-]{36}$/);
      expect(readLocalSql(`select coalesce(teacher_id::text,'none') from public.classes where id='${classId}'`)).toBe('none');

      // 05b The class list shows the new class with no teacher; opening it continues below.
      await page.goto('/admin/classes');
      const search = page.locator('.ops-class-browser input[type=search]');
      await search.fill(className);
      const row = page.locator('.class-browser-row', { hasText: className });
      await expect(row).toHaveCount(1);
      await expect(row.locator('.class-browser-time')).toContainText(t.browser.noTeacher);
      await shot(page, info, locale, '05b-no-teacher-row', 'Admin: the new class has no teacher yet',
        `Location: admin → ${t.ops.tabs.classes} → search "${className}". Inspect: the class row. Expected: one row for "${className}"; its teacher column says "${t.browser.noTeacher}"; 0 pupils. A class with no teacher is seen only by admins (database-tested by Relief: no teacher, pupil or parent can see it). Evidence scope: ${scope}`,
        [{ loc: search, label: 'the search with the class name' }, { loc: row, label: `the row with "${t.browser.noTeacher}"` }]);
      await row.locator('.class-browser-identity button').click();
      await expect(page).toHaveURL(new RegExp(`class=${classId}`));

      // 06 Class details: room, round and colour saved through the details editor.
      const panel = page.locator('.class-detail-panel');
      await expect(panel.locator('.class-info-line')).toContainText(className);
      await panel.getByRole('button', { name: t.details.edit }).click();
      await panel.locator('form select').first().selectOption(roomPk1);
      await panel.locator('form input[type=number]').fill('3');
      await panel.getByRole('button', { name: t.details.save }).click();
      await expect(panel.getByRole('status').filter({ hasText: t.details.saved })).toBeVisible();
      await expect(panel.locator('.class-detail-facts')).toContainText('PK.1');
      await expect(page.locator('.ops-class-facts')).toContainText(t.browser.noTeacher);
      await shot(page, info, locale, '06-class-details', 'Admin: class details after saving',
        `Location: admin → ${t.ops.tabs.classes} → "${className}" → "${t.details.edit}" → room PK.1, round 3 → "${t.details.save}". Inspect: "${t.details.title}". Expected: "${t.details.saved}"; "${t.details.round}" 3; "${t.details.room}" PK.1; "${t.details.colour}" "${t.details.noColour}"; the info line starts with the class name; the class facts line above says "${t.browser.noTeacher}" because the class has none ("${t.details.teacherUnavailable}" appears only when a set teacher's profile cannot be loaded). Evidence scope: ${scope} Saved through the live set_class_operations_details RPC with no class teacher.`,
        [{ loc: panel.locator('.class-info-line'), label: 'the info line with the class name' }, { loc: panel.getByRole('status').filter({ hasText: t.details.saved }), label: `"${t.details.saved}"` },
          { loc: panel.locator('.class-detail-facts'), label: 'round 3, room PK.1 and colour' }, { loc: page.locator('.ops-class-facts'), label: `the class facts with "${t.browser.noTeacher}"` }]);

      // 07 Round meetings: three future meetings booked in round 3 are numbered by date when the list opens.
      runLocalSql(`insert into public.sessions(org_id,class_id,teacher_id,starts_at,ends_at,course_levels) values
        ('${demoOrg}','${classId}','${teacherA}','${bangkokAt(40 + slot, '05:30')}','${bangkokAt(40 + slot, '07:00')}',array['coding-knight']),
        ('${demoOrg}','${classId}','${teacherA}','${bangkokAt(47 + slot, '05:30')}','${bangkokAt(47 + slot, '07:00')}',array['coding-knight']),
        ('${demoOrg}','${classId}','${teacherA}','${bangkokAt(54 + slot, '05:30')}','${bangkokAt(54 + slot, '07:00')}',array['coding-knight']);`);
      const disclosure = panel.locator('details.class-round-disclosure');
      await disclosure.locator('> summary').click();
      await expect(disclosure.locator('.class-meeting-list > li')).toHaveCount(3);
      await expect(disclosure.locator('.class-meeting-list > li').first()).toContainText(`${t.details.meeting} 1`);
      await expect(disclosure.locator('.class-meeting-list > li').last()).toContainText(`${t.details.meeting} 3`);
      await shot(page, info, locale, '07-round-meetings', 'Admin: meetings in the current round',
        `Location: admin → ${t.ops.tabs.classes} → "${className}" → "${t.details.meetings} · ${t.details.roundNumber(3)}". Inspect: the numbered list. Expected: ${t.details.meeting} 1, 2 and 3 in date order (one week apart, 05:30–07:00 Bangkok), each with weekday, date/time, its own meeting teacher Demo Teacher A (the class itself still has no teacher) and status; the note explains that make-ups count and cancelled meetings do not. Evidence scope: ${scope} The three meetings were inserted as fixtures; numbers come from the live class_round_meetings read.`,
        [{ loc: disclosure.locator('> summary'), label: `"${t.details.meetings} · ${t.details.roundNumber(3)}"` }, { loc: disclosure.locator('.class-meeting-list > li').first(), label: `${t.details.meeting} 1` },
          { loc: disclosure.locator('.class-meeting-list > li').last(), label: `${t.details.meeting} 3` }]);

      // 07b Manage class on a class with no teacher: "not assigned" and GPT's help on clearing a teacher.
      const manage = page.locator('details.ops-panel', { has: page.locator('summary', { hasText: t.wf.manageClass }) });
      await manage.locator('> summary').click();
      const teacherField = manage.locator('div.ops-field', { has: page.locator('select[name=teacher]') });
      const teacherHelp = manage.locator('small.ops-teacher-help');
      await expect(manage.locator('select[name=teacher]')).toHaveValue('');
      await expect(manage.locator('select[name=teacher] option:checked')).toHaveText(t.browser.noTeacher);
      await expect(teacherHelp).toHaveText(t.details.clearTeacherHelp);
      await shot(page, info, locale, '07b-manage-no-teacher', 'Admin: managing a class with no teacher',
        `Location: admin → ${t.ops.tabs.classes} → "${className}" → "${t.wf.manageClass}". Inspect: "${t.wf.assignedTeacher}". Expected: "${t.browser.noTeacher}" is selected, and the full-width help below the form fields says "${t.details.clearTeacherHelp}". Nothing is saved. A class still waiting for admin review keeps its teacher (that option is disabled there; not pictured). Evidence scope: ${scope}`,
        [{ loc: manage.locator('> summary'), label: `"${t.wf.manageClass}"` }, { loc: teacherField, label: `"${t.wf.assignedTeacher}" with "${t.browser.noTeacher}"` }, { loc: teacherHelp, label: 'the help on removing a teacher' }]);
    } finally { cleanup(); }
  });

  test(`${locale} W4 multi-date booking`, async ({ page }, info) => {
    test.skip(process.env.REVIEW_TOPIC !== 'ops-workflow', 'Run with REVIEW_TOPIC=ops-workflow and only this review file');
    test.setTimeout(150_000);
    const t = text(locale), slot = slotOf(info, locale), n = slot + 1;
    const cls = fixtureId('ca0a4000', 970 + slot), course = fixtureId('c0a40001', 970 + slot);
    const className = `Review W4 class ${n}`, courseName = `Review W4 course ${n}`;
    const month = bangkokMonthShift(2), days = [`${month}-06`, `${month}-13`, `${month}-21`];
    const cleanup = () => runLocalSql(`delete from public.session_booking_batches where org_id='${demoOrg}' and payload->>'class'='${cls}';
      delete from public.teaching_logs where session_id in (select id from public.sessions where class_id='${cls}');
      delete from public.sessions where class_id='${cls}';
      delete from public.class_operational_courses where org_id='${demoOrg}' and class_id='${cls}';
      delete from public.classes where id='${cls}';
      delete from public.operational_courses where id='${course}';`);
    cleanup();
    try {
      runLocalSql(`insert into public.operational_courses(id,org_id,name,kind) values('${course}','${demoOrg}','${courseName}','local');
        update public.operational_courses set default_pay_kind='regular',default_course_levels=array['coding-knight'] where id='${course}';
        insert into public.classes(id,org_id,name,teacher_id) values('${cls}','${demoOrg}','${className}','${teacherA}');
        insert into public.class_operational_courses(org_id,class_id,course_id) values('${demoOrg}','${cls}','${course}');
        insert into public.class_operations_details(org_id,class_id,current_round) values('${demoOrg}','${cls}',2);`);
      await signIn(page, locale, 'demo.admin.a@example.test');
      await page.goto('/admin/calendar');
      const booking = page.locator('details.irregular-booking');
      await booking.locator('> summary').click();
      await booking.locator('> label.ops-field select').selectOption(cls);
      const defaults = booking.locator('fieldset.ops-workspace').first();
      await expect(defaults.locator('input[type=time]').first()).toBeEnabled();
      await expect(booking.locator('.course-inherited-pay')).toContainText(courseName);
      await defaults.locator('input[type=time]').first().fill('06:15');
      const calendar = booking.locator('.session-calendar');
      // Navigation buttons: Previous month, Next month, This month.
      for (let i = 0; i < 2; i++) await calendar.locator('.calendar-navigation button').nth(1).click();
      for (const day of days) await calendar.locator(`.calendar-date:has(time[datetime="${day}"])`).click();
      await expect(booking.locator('.irregular-meetings > li')).toHaveCount(3);

      // 08 Dates picked across a month, each with its own editable row.
      await shot(page, info, locale, '08-booking-dates', 'Admin: choose meeting dates',
        `Location: admin → ${t.ops.tabs.calendar} → "${t.booking.title}" → class "${className}" → start time 06:15 → days 6, 13 and 21 of ${month}. Inspect: the ticked days and "${t.booking.selected(3)}". Expected: three numbered meetings (${t.booking.item(1)}–${t.booking.item(3)}) in date order, each with its own time, length, teacher (Demo Teacher A) and room; pay shows "${courseName} · ${t.pay.inherited}". Nothing is booked yet. Evidence scope: ${scope}`,
        [{ loc: booking.locator('.course-inherited-pay'), label: `the pay line "${courseName} · ${t.pay.inherited}"` }, { loc: calendar.locator('.calendar-navigation'), label: `the month (${month})` },
          ...days.map(day => ({ loc: calendar.locator(`.calendar-date:has(time[datetime="${day}"])`), label: `ticked day ${day.slice(8)}` })),
          { loc: booking.locator('.irregular-booking-layout h3'), label: `"${t.booking.selected(3)}"` },
          { loc: booking.locator('.irregular-meetings > li').first(), label: t.booking.item(1) }, { loc: booking.locator('.irregular-meetings > li').last(), label: t.booking.item(3) }]);

      // 09 Preview: conflicts checked on the server before anything is written.
      await booking.getByRole('button', { name: t.booking.check }).click();
      const feedback = booking.locator('.irregular-feedback');
      await expect(feedback).toContainText(t.booking.ready);
      await expect(feedback).toHaveAttribute('data-feedback', 'ready');
      await expect(feedback).toContainText(t.details.roundNumber(2));
      expect(readLocalSql(`select count(*) from public.sessions where class_id='${cls}'`)).toBe('0');
      await shot(page, info, locale, '09-booking-preview', 'Admin: check dates before booking',
        `Location: same screen → "${t.booking.check}". Inspect: the message under the list and the buttons. Expected: "${t.booking.ready}", "${t.booking.previewHelp}" and "${t.details.roundNumber(2)}" (the class's current round); buttons "${t.booking.edit}" and "${t.booking.book(3)}". The database still has no meeting for this class (checked). Evidence scope: ${scope} Checked by the live preview_session_batch RPC.`,
        [{ loc: feedback, label: 'the check result with the round and the Edit / Book buttons' }]);

      // 10 Booked: one atomic batch, numbered in round 2.
      await booking.getByRole('button', { name: t.booking.book(3) }).click();
      await expect(feedback.getByRole('status')).toHaveText(t.booking.saved(3));
      await expect(feedback).toHaveAttribute('data-feedback', 'success');
      expect(readLocalSql(`select string_agg(round_number||'.'||round_meeting_number||':'||pay_kind||':'||array_to_string(course_levels,','),' ' order by starts_at) from public.sessions where class_id='${cls}'`))
        .toBe('2.1:regular:coding-knight 2.2:regular:coding-knight 2.3:regular:coding-knight');
      await shot(page, info, locale, '10-booking-done', 'Admin: three meetings booked at once',
        `Location: same screen → "${t.booking.book(3)}". Inspect: the confirmation. Expected: "${t.booking.saved(3)}" and "${t.booking.another}". In the database (checked): three meetings in round 2 numbered 1–3 by date, each Regular · Coding Knight from the course default. Evidence scope: ${scope} Written by the live book_session_batch RPC; the meetings and their receipt are removed after the run.`,
        [{ loc: feedback.getByRole('status'), label: `"${t.booking.saved(3)}"` }, { loc: feedback, label: 'the confirmation area' }]);
    } finally { cleanup(); }
  });

  test(`${locale} W6 report several days across months`, async ({ page }, info) => {
    test.skip(process.env.REVIEW_TOPIC !== 'ops-workflow', 'Run with REVIEW_TOPIC=ops-workflow and only this review file');
    test.setTimeout(150_000);
    const t = text(locale), slot = slotOf(info, locale), n = slot + 1;
    const cls = fixtureId('ca0a6000', 970 + slot), className = `Review W6 class ${n}`;
    // Past meetings in the previous two Bangkok months, early morning so they never overlap the demo teacher's classes.
    const late = bangkokMonthShift(-1), early = bangkokMonthShift(-2);
    const meetings = [`${early}-08`, `${early}-22`, `${late}-12`];
    const cleanup = () => runLocalSql(`delete from public.teaching_logs where session_id in (select id from public.sessions where class_id='${cls}');
      delete from public.sessions where class_id='${cls}';
      delete from public.classes where id='${cls}';`);
    cleanup();
    try {
      runLocalSql(`insert into public.classes(id,org_id,name,teacher_id) values('${cls}','${demoOrg}','${className}','${teacherA}');
        insert into public.sessions(org_id,class_id,teacher_id,starts_at,ends_at,course_levels) values
        ${meetings.map(day => `('${demoOrg}','${cls}','${teacherA}','${day}T05:30:00+07:00','${day}T07:00:00+07:00',array['coding-knight'])`).join(',\n')};`);
      await signIn(page, locale, 'demo.teacher.a@example.test');
      await page.goto('/teach/logs');
      await page.locator('.report-picker select').first().selectOption(cls);
      const days = page.locator('.report-days');
      await days.locator(`.calendar-date:has(time[datetime="${meetings[2]}"])`).click();
      await days.locator('.calendar-navigation button').first().click();
      await days.locator(`.calendar-date:has(time[datetime="${meetings[0]}"])`).click();
      await days.locator(`.calendar-date:has(time[datetime="${meetings[1]}"])`).click();
      const picked = page.locator('.report-picked');
      await expect(picked.locator('.report-selection-list > li')).toHaveCount(3);
      await expect(picked.locator('.report-picked-count')).toHaveText(`${t.reports.picked}: 3`);

      // 11 Three meetings from two months in one list, each with its own report form.
      await shot(page, info, locale, '11-report-selection', 'Teacher: report several days at once',
        `Location: teacher → ${t.ops.tabs.logs} → "${t.reports.selectClass}" "${className}" → tap day 12 of ${late}, then the previous month → days 8 and 22 of ${early}. Inspect: "${t.reports.selectSession}". Expected: "${t.reports.picked}: 3"; the list shows the three meetings in date order across both months, each with a remove (×) button; ticked days carry ✓ and the legend "${t.reports.selectedDayLegend}"; one report form per meeting below. Nothing is submitted. Evidence scope: ${scope}`,
        [{ loc: page.locator('.report-selection-legend'), label: `the legend "${t.reports.selectedDayLegend}"` },
          ...meetings.slice(0, 2).map(day => ({ loc: days.locator(`.calendar-date:has(time[datetime="${day}"])`), label: `ticked day ${day.slice(8)} of ${early}` })),
          { loc: picked.locator('.report-picked-count'), label: `"${t.reports.picked}: 3"` }, { loc: picked.locator('.report-selection-list'), label: 'the three meetings with × buttons' }]);

      // 12 Removing one meeting changes only the list.
      await picked.getByRole('button', { name: new RegExp(`^${t.reports.removePicked}`) }).first().click();
      await expect(picked.locator('.report-selection-list > li')).toHaveCount(2);
      await expect(picked.locator('.report-picked-count')).toHaveText(`${t.reports.picked}: 2`);
      await expect(picked.locator('.report-picked-count')).toBeFocused();
      await shot(page, info, locale, '12-report-remove', 'Teacher: remove one meeting from the list',
        `Location: same screen → × on the first meeting. Inspect: the count and list. Expected: "${t.reports.picked}: 2", the earliest meeting is gone from the list, and the help says "${t.reports.selectionHelp}" Nothing is submitted. Keyboard focus moves to the count: the test checks this (toBeFocused); it is not visible in the picture. Evidence scope: ${scope}`,
        [{ loc: picked.locator('.report-picked-count'), label: `"${t.reports.picked}: 2"` }, { loc: picked.locator('.report-selection-list'), label: 'the two remaining meetings' }]);
    } finally { cleanup(); }
  });

  test(`${locale} W5 bulk lesson access`, async ({ page }, info) => {
    test.skip(process.env.REVIEW_TOPIC !== 'ops-workflow', 'Run with REVIEW_TOPIC=ops-workflow and only this review file');
    test.setTimeout(180_000);
    const t = text(locale), slot = slotOf(info, locale), n = slot + 1;
    const cls = fixtureId('ca0a5000', 970 + slot), className = `Review W5 class ${n}`;
    // The demo's Luau course and its current version (22 lessons in 6 modules); the fixture class links to it.
    const course = 'd1000000-0000-4000-8000-000000000001', version = 'd1000000-0000-4000-8000-000000000101';
    const lessonsOf = (moduleOrder: number) => readLocalSql(`select string_agg(l.id::text, ',' order by l.sort_order, l.id) from public.lessons l
      join public.modules m on m.id=l.module_id where l.course_id='${course}' and m.sort_order=${moduleOrder}`).split(',');
    const states = (ids: string[]) => readLocalSql(`select string_agg(coalesce(a.state,'none')||':'||coalesce(a.open_at::text,'-'), ' ' order by x.ord)
      from unnest(array['${ids.join("','")}']::uuid[]) with ordinality x(id, ord) left join public.class_lesson_access a on a.class_id='${cls}' and a.lesson_id=x.id`);
    const cleanup = () => runLocalSql(`delete from public.class_lesson_access where class_id='${cls}';
      delete from public.class_courses where class_id='${cls}';
      delete from public.class_members where class_id='${cls}';
      delete from public.sessions where class_id='${cls}';
      delete from public.classes where id='${cls}';`);
    cleanup();
    try {
      runLocalSql(`insert into public.classes(id,org_id,name,teacher_id,code,branch) values('${cls}','${demoOrg}','${className}','${teacherA}','rvw5-${n}','Samyan');
        insert into public.class_courses(org_id,class_id,course_id,version_id) values('${demoOrg}','${cls}','${course}','${version}');`);
      const module2 = lessonsOf(2), module3 = lessonsOf(3), module4 = lessonsOf(4);
      expect(module2).toHaveLength(3);
      await signIn(page, locale, 'demo.admin.a@example.test');
      await page.goto(`/admin/classes?class=${cls}`);
      const panel = page.locator('.ops-bulk-access');
      await panel.locator('select').selectOption(`${course}:${version}`);
      const groups = panel.locator('.ops-bulk-module');
      await expect(groups).toHaveCount(6);
      const status = panel.locator('p[role=status]').first();
      await expect(status).toHaveText(t.bulk.selected(0));
      await noHorizontalScroll(page);

      // 13 The bulk panel: one course, lessons grouped by module, each with its current state.
      await shot(page, info, locale, '13-bulk-panel', 'Admin: change several lessons at once',
        `Location: admin → ${t.ops.tabs.classes} → class "${className}" → "${t.ops.lessonAccess}" → "${t.bulk.title}" → "${t.bulk.course}" Luau. Inspect: the selection area. Expected: "${t.bulk.selectAll}", then six module groups (Foundations preview, Module 1–5), each with its own tick box and every lesson showing its state ("${t.bulk.states.locked}" for this new class); "${t.bulk.selected(0)}"; "${t.bulk.open}" and "${t.bulk.hide}" stay disabled until something is selected; the per-lesson controls are under "${t.bulk.individual}". Evidence scope: ${scope} The class is linked to the demo's own Luau course and version; its access rows are removed after the run.`,
        [{ loc: panel.locator('h4').first(), label: `"${t.bulk.title}"` }, { loc: panel.locator('select'), label: 'the course choice (Luau)' },
          { loc: panel.locator('.ops-bulk-tools'), label: `"${t.bulk.selectAll}"` }, { loc: groups.nth(1), label: 'a module group with its lessons and states' },
          { loc: status, label: `"${t.bulk.selected(0)}"` }, { loc: panel.getByRole('button', { name: t.bulk.open, exact: true }), label: `"${t.bulk.open}" (disabled)` }]);

      // 14 Open a whole module: counted confirmation, then the receipt.
      await groups.nth(2).locator('legend input[type=checkbox]').check();
      await expect(status).toHaveText(t.bulk.selected(3));
      await panel.getByRole('button', { name: t.bulk.open, exact: true }).click();
      const confirm = panel.locator('.ops-bulk-confirm');
      await expect(confirm.locator('h4')).toBeFocused();
      await expect(confirm.locator('h4')).toHaveText(t.bulk.confirmTitle);
      await shot(page, info, locale, '14-bulk-open-confirm', 'Admin: confirm opening a module',
        `Location: same panel → tick "Module 2" (its three lessons) → "${t.bulk.open}". Inspect: the confirmation. Expected: heading "${t.bulk.confirmTitle}" (keyboard focus moves to it), the counted question for 3 lessons of the course, "${t.bulk.preserve}", and "${t.bulk.cancel}" / "${t.bulk.confirm}". Nothing is saved yet. Evidence scope: ${scope}`,
        [{ loc: groups.nth(2), label: 'Module 2 ticked (3 lessons)' }, { loc: confirm, label: `the "${t.bulk.confirmTitle}" box with the count` }]);
      await confirm.getByRole('button', { name: t.bulk.confirm, exact: true }).click();
      await expect(status).toHaveText(t.bulk.saved(3, 0));
      expect(states(module2)).toBe(module2.map(() => 'open:-').join(' '));
      await expect(groups.nth(2).locator('.ops-bulk-lesson small').first()).toContainText(t.bulk.states.open);
      await shot(page, info, locale, '14-bulk-open-saved', 'Admin: three lessons opened in one change',
        `Location: same panel → "${t.bulk.confirm}". Inspect: the result line and Module 2. Expected: "${t.bulk.saved(3, 0)}"; Module 2's three lessons now show "${t.bulk.states.open}" and the selection is cleared. In the database (checked): the three access rows are open with no opening date. Evidence scope: ${scope} Written by the live set_class_lesson_access_bulk RPC (one audit row; access rows removed after the run).`,
        [{ loc: status, label: `"${t.bulk.saved(3, 0)}"` }, { loc: groups.nth(2), label: `Module 2 lessons "${t.bulk.states.open}"` }]);

      // 15 A lesson changes behind the screen: the change is refused, nothing is written, the admin reviews and resends.
      const [a, b] = module3;
      await groups.nth(3).locator('.ops-bulk-lesson input').nth(0).check();
      await groups.nth(3).locator('.ops-bulk-lesson input').nth(1).check();
      await expect(status).toHaveText(t.bulk.selected(2));
      runLocalSql(`insert into public.class_lesson_access(org_id,class_id,course_id,lesson_id,state) values('${demoOrg}','${cls}','${course}','${b}','open');`);
      await panel.getByRole('button', { name: t.bulk.hide, exact: true }).click();
      await confirm.getByRole('button', { name: t.bulk.confirm, exact: true }).click();
      await expect(panel.locator('[role=alert]').first()).toHaveText(t.bulk.changed);
      expect(states([a, b])).toBe('none:- open:-');
      await panel.getByRole('button', { name: t.bulk.reload, exact: true }).click();
      const review = panel.locator('.ops-bulk-confirm');
      await expect(review.locator('h4')).toHaveText(t.bulk.reviewTitle);
      await expect(review.locator('h4')).toBeFocused();
      await expect(groups.nth(3).locator('.ops-bulk-changed')).toHaveText(t.bulk.changedItem);
      await shot(page, info, locale, '15-bulk-stale-review', 'Admin: a lesson changed before saving',
        `Location: same panel → tick the first two lessons of "Module 3" → someone else opens the second one (here: a direct database change) → "${t.bulk.hide}" → "${t.bulk.confirm}" → "${t.bulk.reload}". Inspect: the marked lesson and the review box. Expected: the save was refused with "${t.bulk.changed}" and nothing was written (checked in the database); after refreshing, the second lesson carries "${t.bulk.changedItem}", the box "${t.bulk.reviewTitle}" has keyboard focus with "${t.bulk.reviewHelp}" and the button "${t.bulk.useLatest(2)}". Evidence scope: ${scope} The behind-the-screen change is a temporary synthetic row.`,
        [{ loc: groups.nth(3).locator('.ops-bulk-changed'), label: `"${t.bulk.changedItem}" on the second lesson` }, { loc: review, label: `"${t.bulk.reviewTitle}" with "${t.bulk.useLatest(2)}"` }]);
      await review.getByRole('button', { name: t.bulk.useLatest(2), exact: true }).click();
      await panel.getByRole('button', { name: t.bulk.hide, exact: true }).click();
      await confirm.getByRole('button', { name: t.bulk.confirm, exact: true }).click();
      await expect(status).toHaveText(t.bulk.saved(2, 0));
      expect(states([a, b])).toBe('hidden:- hidden:-');
      await shot(page, info, locale, '15-bulk-stale-saved', 'Admin: resend with the latest values',
        `Location: same panel → "${t.bulk.useLatest(2)}" → "${t.bulk.hide}" → "${t.bulk.confirm}". Inspect: the result line. Expected: having seen the other person's change, the admin hides both on purpose: "${t.bulk.saved(2, 0)}"; both lessons show "${t.bulk.states.hidden}". In the database (checked): both rows hidden. Evidence scope: ${scope}`,
        [{ loc: status, label: `"${t.bulk.saved(2, 0)}"` }, { loc: groups.nth(3), label: `Module 3 with two lessons "${t.bulk.states.hidden}"` }]);
      await page.locator('.account-signout').click();

      // 16 The class's own teacher has the same panel for their class.
      await signIn(page, locale, 'demo.teacher.a@example.test');
      await page.goto(`/teach/classes?class=${cls}`);
      await panel.locator('select').selectOption(`${course}:${version}`);
      await groups.nth(4).locator('.ops-bulk-lesson input').first().check();
      await panel.getByRole('button', { name: t.bulk.hide, exact: true }).click();
      await confirm.getByRole('button', { name: t.bulk.confirm, exact: true }).click();
      await expect(status).toHaveText(t.bulk.saved(1, 0));
      expect(states([module4[0]])).toBe('hidden:-');
      await shot(page, info, locale, '16-bulk-teacher', 'Teacher: the same panel for their own class',
        `Location: teacher (Demo Teacher A, this class's teacher) → ${t.ops.tabs.classes} → "${className}" → "${t.ops.lessonAccess}" → Luau → tick the first lesson of "Module 4" → "${t.bulk.hide}" → "${t.bulk.confirm}". Inspect: the panel and the result. Expected: the teacher sees the same "${t.bulk.title}" panel, Module 2 still "${t.bulk.states.open}" from the admin's change, and "${t.bulk.saved(1, 0)}". Other teachers, parents and pupils do not get this panel (checked in pgTAP, not pictured). Evidence scope: ${scope}`,
        [{ loc: panel.locator('h4').first(), label: `"${t.bulk.title}"` }, { loc: groups.nth(4), label: `Module 4, first lesson "${t.bulk.states.hidden}"` }, { loc: status, label: `"${t.bulk.saved(1, 0)}"` }]);
    } finally { cleanup(); }
  });

  test(`${locale} W9 busy day by room, teacher and list`, async ({ page }, info) => {
    test.skip(process.env.REVIEW_TOPIC !== 'ops-workflow', 'Run with REVIEW_TOPIC=ops-workflow and only this review file');
    test.setTimeout(240_000);
    const t = text(locale), slot = slotOf(info, locale), n = slot + 1;
    // One far-future Bangkok day per project and language: the six runs never share a day or a teacher's hour.
    const day = bangkokDay(400 + slot);
    const classes = ['a', 'b', 'c'].map((x, i) => ({ id: fixtureId(`ca0a900${i + 1}`, 970 + slot), code: `rvw9${x}-${n}`, name: `Review W9 class ${x.toUpperCase()} ${n}` }));
    const rooms = [
      { id: fixtureId('b0a90001', 970 + slot), name: `Review W9 SY-A ${n}`, branch: 'Samyan', shared: false },
      { id: fixtureId('b0a90002', 970 + slot), name: `Review W9 SY-shared ${n}`, branch: 'Samyan', shared: true },
      { id: fixtureId('b0a90003', 970 + slot), name: `Review W9 PK-A ${n}`, branch: 'Pinklao', shared: false },
      { id: fixtureId('b0a90004', 970 + slot), name: `Review W9 PK-B ${n}`, branch: 'Pinklao', shared: false },
    ];
    type Meeting = { key?: string; room: number; teacher: string; cls: number; from: string; to: string; cancelled?: boolean };
    // 22 meetings, 08:00-21:00 Bangkok, for the demo's three active teachers (Demo Teacher A, Demo Teacher Other and
    // Demo Admin A). Every teacher and private room is free of overlaps, as the database requires.
    const plan: Meeting[] = [
      // Samyan SY-A (private): Demo Teacher A all day; 10:30-12:00 and 12:00-13:30 touch but do not overlap.
      { room: 0, teacher: teacherA, cls: 0, from: '08:00', to: '09:30' },
      { key: 'adjFirst', room: 0, teacher: teacherA, cls: 0, from: '10:30', to: '12:00' },
      { key: 'adjSecond', room: 0, teacher: teacherA, cls: 1, from: '12:00', to: '13:30' },
      { key: 'clashA', room: 0, teacher: teacherA, cls: 0, from: '14:00', to: '15:30' },
      { room: 0, teacher: teacherA, cls: 2, from: '16:00', to: '17:30' },
      { room: 0, teacher: teacherA, cls: 0, from: '17:30', to: '19:00' },
      // Samyan SY-shared (sharing allowed): two different teachers overlap 09:30-10:30.
      { key: 'sharedFirst', room: 1, teacher: teacherOther, cls: 1, from: '09:00', to: '10:30' },
      { key: 'sharedSecond', room: 1, teacher: adminA, cls: 2, from: '09:30', to: '11:00' },
      { room: 1, teacher: teacherOther, cls: 2, from: '13:00', to: '14:30' },
      { room: 1, teacher: teacherOther, cls: 1, from: '15:00', to: '16:30' },
      { room: 1, teacher: adminA, cls: 0, from: '18:00', to: '19:30' },
      { room: 1, teacher: adminA, cls: 1, from: '19:30', to: '21:00' },
      // Pinklao PK-A (private).
      { room: 2, teacher: adminA, cls: 1, from: '08:00', to: '09:30' },
      { room: 2, teacher: adminA, cls: 0, from: '11:00', to: '12:30' },
      // 60 minutes, saved for Demo Admin A; the browser's copy gives it to Demo Teacher A (see the route below).
      { key: 'clashB', room: 2, teacher: adminA, cls: 2, from: '14:30', to: '15:30' },
      { room: 2, teacher: teacherOther, cls: 0, from: '17:00', to: '18:30' },
      { room: 2, teacher: teacherA, cls: 1, from: '19:00', to: '20:30' },
      // Pinklao PK-B (private): a cancelled 60-minute meeting over Demo Teacher A's 10:30 blocks nothing.
      { key: 'cancelled', room: 3, teacher: teacherA, cls: 2, from: '10:00', to: '11:00', cancelled: true },
      { room: 3, teacher: teacherOther, cls: 1, from: '11:00', to: '12:30' },
      { room: 3, teacher: adminA, cls: 1, from: '13:00', to: '14:30' },
      { room: 3, teacher: adminA, cls: 2, from: '16:00', to: '17:30' },
      { room: 3, teacher: teacherOther, cls: 2, from: '19:30', to: '21:00' },
    ];
    const ids = plan.map((_, i) => fixtureId(`5e09${String(i + 1).padStart(4, '0')}`, 970 + slot));
    const id = (key: string) => ids[plan.findIndex(m => m.key === key)];
    const at = (hhmm: string) => `${day}T${hhmm}:00+07:00`;
    const quoted = (values: string[]) => values.map(value => `'${value}'`).join(',');
    const classIds = quoted(classes.map(c => c.id));
    const cleanup = () => runLocalSql(`delete from public.teaching_logs where session_id in (select id from public.sessions where id in (${quoted(ids)}) or class_id in (${classIds}));
      delete from public.sessions where id in (${quoted(ids)}) or class_id in (${classIds});
      delete from public.classes where id in (${classIds});
      delete from public.rooms where id in (${quoted(rooms.map(r => r.id))});`);
    const injected = 'The teacher overlap cannot be stored: the database refuses one teacher in two overlapping meetings (sessions_teacher_free). For these pictures only, the browser’s copy of the calendar read gives the 14:30–15:30 Pinklao meeting (saved for Demo Admin A) to Demo Teacher A; nothing is written.';
    cleanup();
    try {
      runLocalSql(`insert into public.rooms(id,org_id,name,branch,capacity,active,allow_shared) values
        ${rooms.map(r => `('${r.id}','${demoOrg}','${r.name}','${r.branch}',12,true,${r.shared})`).join(',\n')};
        insert into public.classes(id,org_id,name,code,teacher_id) values
        ${classes.map(c => `('${c.id}','${demoOrg}','${c.name}','${c.code}','${teacherA}')`).join(',\n')};
        insert into public.sessions(id,org_id,class_id,teacher_id,room_id,starts_at,ends_at,status,cancel_reason) values
        ${plan.map((m, i) => `('${ids[i]}','${demoOrg}','${classes[m.cls].id}','${m.teacher}','${rooms[m.room].id}','${at(m.from)}','${at(m.to)}','${m.cancelled ? 'cancelled' : 'scheduled'}',${m.cancelled ? "'Review W9 synthetic cancellation'" : 'null'})`).join(',\n')};`);
      await signIn(page, locale, 'demo.admin.a@example.test');
      const clash = id('clashB');
      await page.route('**/rest/v1/rpc/get_calendar_sessions**', async route => {
        const response = await route.fetch();
        const rows: unknown = await response.json();
        await route.fulfill({ response, json: Array.isArray(rows) ? rows.map(row => row?.id === clash ? { ...row, teacher_id: teacherA } : row) : rows });
      });
      await page.goto('/admin/calendar');
      const calendar = page.locator('.ops-calendar-layout .session-calendar');
      await calendar.locator('.calendar-month-control input').fill(day.slice(0, 7));
      await calendar.locator(`.calendar-date:has(time[datetime="${day}"])`).click();
      const agenda = page.locator('.dense-day-agenda');
      await expect(agenda.locator('.dense-day-total strong')).toHaveText(String(plan.length));
      const views = agenda.locator('.day-view-switch');
      const branch = agenda.locator('.dense-day-branch select');
      const conflictTotal = agenda.locator('.day-conflict-total');
      const cardSelector = (key: string) => `.day-lane-card[data-session-id="${id(key)}"]`;
      const card = (key: string) => agenda.locator(cardSelector(key));
      // A `has` locator is matched inside each row, so it must be a bare selector, not one rooted at the agenda.
      const sameLane = (first: string, second: string) => agenda.locator('.day-lane-row', { has: page.locator(cardSelector(first)) }).locator(cardSelector(second));
      const top = async (loc: Locator) => (await loc.boundingBox())!.y;
      // At 640px and wider the lanes are a timeline; on phones each lane is a list of cards in time order.
      const wide = (page.viewportSize()?.width ?? 0) >= 640;
      const phoneNote = wide ? '' : ' On a phone each lane is a list of cards in time order, so "one row" is checked as "the same room lane".';

      // 17a Rooms: the first lane view picks a branch; meetings that touch at 12:00 share one row.
      await views.getByRole('button', { name: t.lanes.rooms, exact: true }).click();
      await expect(branch).toHaveValue('branch:samyan');
      await expect(conflictTotal).toHaveText(t.lanes.conflicts(1));
      await expect(sameLane('adjFirst', 'adjSecond')).toHaveCount(1);
      if (wide) expect(Math.abs(await top(card('adjSecond')) - await top(card('adjFirst')))).toBeLessThan(1);
      for (const key of ['adjFirst', 'adjSecond']) await expect(card(key).locator('.day-conflict')).toHaveCount(0);
      await page.mouse.move(0, 0);
      await reveal(card('adjFirst'));
      await shot(page, info, locale, '17a-lanes-adjacent', 'Admin: a busy day by room, meetings back to back',
        `Location: admin → ${t.ops.tabs.calendar} → month ${day.slice(0, 7)} → day ${day} (${plan.length} synthetic meetings) → "${t.lanes.rooms}". Inspect: the branch, the warning line and room "${rooms[0].name}". Expected: the first lane view chooses "${t.dense.branchNames['branch:samyan']}"; "${t.lanes.conflicts(1)}" counts the meetings shown (GPT 4d246d35): the Samyan half of the teacher clash, whose partner is in Pinklao (17d); in "${rooms[0].name}" the 10:30–12:00 and 12:00–13:30 meetings sit on one row (same top edge, checked) with no warning, because an end time that meets the next start time is not an overlap.${phoneNote} Cards show the class code, times, status and "${t.lanes.none}". Evidence scope: ${scope} ${injected}`,
        [{ loc: branch, label: `"${t.dense.branch}" ${t.dense.branchNames['branch:samyan']}` }, { loc: conflictTotal, label: `"${t.lanes.conflicts(1)}"` },
          { loc: card('adjFirst'), label: '10:30–12:00' }, { loc: card('adjSecond'), label: '12:00–13:30, on the same row' }]);

      // 17b A true overlap in a room that allows sharing: a second row, marked as allowed.
      await expect(sameLane('sharedFirst', 'sharedSecond')).toHaveCount(1);
      for (const key of ['sharedFirst', 'sharedSecond']) {
        await expect(card(key).locator('.day-lane-flags')).toContainText(t.lanes.shared);
        await expect(card(key).locator('.day-conflict')).toHaveCount(0);
      }
      if (wide) expect(await top(card('sharedSecond'))).toBeGreaterThan(await top(card('sharedFirst')) + 40);
      await reveal(card('sharedFirst'));
      await shot(page, info, locale, '17b-lanes-shared-room', 'Admin: two classes share an allowed room',
        `Location: same view, room "${rooms[1].name}" (sharing allowed). Inspect: the 09:00–10:30 (Demo Teacher Other) and 09:30–11:00 (Demo Admin A) meetings. Expected: they really overlap, so the second sits on its own row under the first; both say "${t.lanes.shared}" and neither has a warning: different teachers may share an allowed room.${phoneNote} Evidence scope: ${scope}`,
        [{ loc: card('sharedFirst'), label: `09:00–10:30 "${t.lanes.shared}"` }, { loc: card('sharedSecond'), label: `09:30–11:00 on a second row, "${t.lanes.shared}"` }]);

      // 17c A cancelled 60-minute meeting keeps its marker on a compact card.
      await branch.selectOption('branch:pinklao');
      await expect(card('adjFirst')).toHaveCount(0);
      const cancelled = card('cancelled'), cancelMark = cancelled.locator('.day-lane-status[data-status=cancelled]');
      await expect(cancelled).toHaveAttribute('data-compact', 'true');
      await expect(cancelMark).toHaveText(t.lanes.cancelled);
      await expect(cancelMark.locator('svg')).toBeVisible();
      await expect(cancelled.locator('.day-conflict')).toHaveCount(0);
      await expect(cancelled).not.toBeFocused();
      await page.mouse.move(0, 0);
      await reveal(cancelled);
      await shot(page, info, locale, '17c-lanes-cancelled-compact', 'Admin: a short cancelled meeting',
        `Location: same view → "${t.dense.branch}" ${t.dense.branchNames['branch:pinklao']}, room "${rooms[3].name}". Inspect: the 10:00–11:00 card. Expected: a 60-minute meeting is a compact card at "${t.lanes.normal}" scale; without focus or hover it still shows the crossed-circle icon and "${t.lanes.cancelled}"; it has no warning although it overlaps Demo Teacher A's 10:30 meeting, because a cancelled meeting blocks nothing. Course, room and teacher stay in the card's spoken name and appear on focus or hover (not pictured).${wide ? '' : ' On a phone the card is shown in full.'} Evidence scope: ${scope}`,
        [{ loc: branch, label: `"${t.dense.branch}" ${t.dense.branchNames['branch:pinklao']}` }, { loc: cancelled, label: `the compact card with "${t.lanes.cancelled}"` }]);

      // 17d A prohibited teacher overlap on a compact card; its partner is in Samyan, filtered out.
      const clashCard = card('clashB'), clashFlag = clashCard.locator('.day-conflict');
      await expect(clashCard).toHaveAttribute('data-compact', 'true');
      await expect(clashFlag).toHaveText(t.lanes.teacherConflict);
      await expect(clashFlag.locator('svg')).toBeVisible();
      await expect(card('clashA')).toHaveCount(0);
      await expect(conflictTotal).toHaveText(t.lanes.conflicts(1));
      await expect(clashCard).not.toBeFocused();
      await page.mouse.move(0, 0);
      await reveal(clashCard);
      await shot(page, info, locale, '17d-lanes-teacher-clash', 'Admin: a teacher booked twice at once',
        `Location: same view, room "${rooms[2].name}". Inspect: the 14:30–15:30 card and the warning line. Expected: the compact 60-minute card shows the warning icon and "${t.lanes.teacherConflict}" before focus or hover; its partner (Demo Teacher A, 14:00–15:30 in Samyan) is filtered out by the branch, yet the flag stays, because conflicts are checked across the whole day, and the line says "${t.lanes.conflicts(1)}" for the one meeting shown. Evidence scope: ${scope} ${injected}`,
        [{ loc: conflictTotal, label: `"${t.lanes.conflicts(1)}"` }, { loc: clashCard, label: `the compact card with "${t.lanes.teacherConflict}"` }]);

      // 17e Teachers: Demo Teacher A's lane shows both overlapping meetings on separate rows.
      await branch.selectOption('');
      await views.getByRole('button', { name: t.lanes.teachers, exact: true }).click();
      await expect(branch).toHaveValue('');
      const laneA = agenda.locator('.day-lane-row', { has: page.locator('.day-lane-label', { hasText: 'Demo Teacher A' }) });
      for (const key of ['clashA', 'clashB']) await expect(laneA.locator(`[data-session-id="${id(key)}"] .day-conflict`)).toHaveText(t.lanes.teacherConflict);
      if (wide) expect(await top(card('clashB'))).toBeGreaterThan(await top(card('clashA')) + 40);
      await page.mouse.move(0, 0);
      await reveal(card('clashA'));
      await shot(page, info, locale, '17e-lanes-teachers', 'Admin: the same day by teacher',
        `Location: same day → "${t.dense.branch}" ${t.dense.allBranches} → "${t.lanes.teachers}". Inspect: Demo Teacher A's lane. Expected: one lane per teacher, labelled with the teacher's name; in Demo Teacher A's lane the 14:00–15:30 (Samyan) and 14:30–15:30 (Pinklao) meetings sit on separate rows and both say "${t.lanes.teacherConflict}". The cancelled 10:00 meeting is in this lane too, without a warning.${wide ? '' : ' On a phone the lane lists its cards in time order.'} Evidence scope: ${scope} ${injected}`,
        [{ loc: laneA.locator('.day-lane-label'), label: 'the lane "Demo Teacher A"' }, { loc: card('clashA'), label: `14:00–15:30 "${t.lanes.teacherConflict}"` },
          { loc: card('clashB'), label: `14:30–15:30 "${t.lanes.teacherConflict}"` }]);

      // 17f List: every meeting in time order by branch, with the same flags.
      await views.getByRole('button', { name: t.lanes.list, exact: true }).click();
      await expect(agenda.locator('.dense-day-session')).toHaveCount(plan.length);
      const clashRows = agenda.locator('.dense-day-session:has(.day-conflict)');
      await expect(clashRows).toHaveCount(2);
      const cancelledRow = agenda.locator('.dense-day-session[data-status=cancelled]');
      await expect(cancelledRow).toHaveCount(1);
      await expect(cancelledRow.locator('.dense-day-badge').first()).toHaveText(t.dense.cancelled);
      const samyanCount = plan.filter(m => m.room < 2).length, pinklaoCount = plan.length - samyanCount;
      // On a PC the list scrolls inside its own box (65% of the window high); bring each marked row into it.
      await revealInList(clashRows.first());
      await shot(page, info, locale, '17f-lanes-list', 'Admin: the same day as a list',
        `Location: same day → "${t.lanes.list}". Inspect: the total, the warning line and the marked Samyan row. Expected: "${plan.length} ${t.dense.sessions}" in two branch groups (${t.dense.branchNames['branch:samyan']} ${samyanCount}, ${t.dense.branchNames['branch:pinklao']} ${pinklaoCount}); the 14:00 Samyan row says "${t.lanes.teacherConflict}". Evidence scope: ${scope} ${injected}`,
        [{ loc: agenda.locator('.dense-day-total'), label: `${plan.length} ${t.dense.sessions}` }, { loc: conflictTotal, label: `"${t.lanes.conflicts(2)}"` },
          { loc: clashRows.first(), label: `14:00 Samyan "${t.lanes.teacherConflict}"` }]);
      await revealInList(cancelledRow);
      await shot(page, info, locale, '17g-lanes-list-pinklao', 'Admin: the list, Pinklao',
        `Location: same list, the ${t.dense.branchNames['branch:pinklao']} group. Inspect: the marked rows. Expected: the 10:00 row says "${t.dense.cancelled}" with no warning; the 14:30 row says "${t.lanes.teacherConflict}". Evidence scope: ${scope} ${injected}`,
        [{ loc: cancelledRow, label: `10:00 "${t.dense.cancelled}"` }, { loc: clashRows.last(), label: `14:30 "${t.lanes.teacherConflict}"` }]);
    } finally { cleanup(); }
  });

  test(`${locale} W8 report counts on a meeting`, async ({ page }, info) => {
    test.skip(process.env.REVIEW_TOPIC !== 'ops-workflow', 'Run with REVIEW_TOPIC=ops-workflow and only this review file');
    test.setTimeout(150_000);
    const t = text(locale), slot = slotOf(info, locale), n = slot + 1;
    const cls = fixtureId('ca0a8000', 970 + slot), session = fixtureId('5e080000', 970 + slot), log = fixtureId('1a080000', 970 + slot);
    // Two demo pupils come present through class_members rows; a third, synthetic pupil is absent.
    const pupil = fixtureId('5d080000', 970 + slot), pupilName = `Review W8 pupil ${n}`;
    const className = `Review W8 class ${n}`, code = `rvw8-${n}`;
    // A finished meeting 9-14 days ago, 04:00-05:30 Bangkok, clear of the other steps' meetings for Demo Teacher A.
    const day = bangkokDay(-(9 + slot));
    const cleanup = () => runLocalSql(`delete from public.attendance where log_id='${log}';
      delete from public.teaching_logs where id='${log}' or session_id in (select id from public.sessions where class_id='${cls}');
      delete from public.sessions where class_id='${cls}';
      delete from public.class_members where class_id='${cls}';
      delete from public.classes where id='${cls}';
      ${removeFixtureSql(pupil)}`);
    cleanup();
    try {
      runLocalSql(`${studentAccountSql(pupil, fixtureUsername('w8pupil', slot), pupilName, false)}
        insert into public.classes(id,org_id,name,code,teacher_id) values('${cls}','${demoOrg}','${className}','${code}','${teacherA}');
        insert into public.class_members(org_id,class_id,student_id,joined_at) values
        ${[...demoPupils, pupil].map(student => `('${demoOrg}','${cls}','${student}','2026-01-01T00:00:00Z')`).join(',')};
        insert into public.sessions(id,org_id,class_id,teacher_id,starts_at,ends_at,course_levels) values('${session}','${demoOrg}','${cls}','${teacherA}','${day}T04:00:00+07:00','${day}T05:30:00+07:00',array['coding-knight']);
        insert into public.teaching_logs(id,org_id,session_id,author_id,total,present,guests,status,submitted_at) values('${log}','${demoOrg}','${session}','${teacherA}',3,2,0,'submitted',now());
        insert into public.attendance(org_id,log_id,student_id,present) values
        ('${demoOrg}','${log}','${demoPupils[0]}',true),('${demoOrg}','${log}','${demoPupils[1]}',true),('${demoOrg}','${log}','${pupil}',false);`);
      await signIn(page, locale, 'demo.admin.a@example.test');
      await page.goto('/admin/calendar');
      const calendar = page.locator('.ops-calendar-layout .session-calendar');
      await calendar.locator('.calendar-month-control input').fill(day.slice(0, 7));
      await calendar.locator(`.calendar-date:has(time[datetime="${day}"])`).click();
      const row = page.locator('.dense-day-agenda .dense-day-session', { hasText: code });
      await expect(row).toHaveCount(1);
      const indicator = row.locator('.day-report-indicator');
      await expect(indicator).toHaveText(`${t.reportSummary.statuses.submitted} · ${t.lanes.absent}: 1`);
      await expect(row).not.toContainText(pupilName);

      // 18a The day list carries the report status and the absent count only.
      await shot(page, info, locale, '18a-report-day-row', 'Admin: a reported meeting in the day list',
        `Location: admin → ${t.ops.tabs.calendar} → month ${day.slice(0, 7)} → day ${day} → "${t.lanes.list}". Inspect: the ${code} row (04:00–05:30). Expected: "${t.reportSummary.statuses.submitted} · ${t.lanes.absent}: 1"; no pupil name anywhere in the row. Evidence scope: ${scope} The report is a synthetic submitted row by Demo Teacher A with three attendance rows (Demo Student A and Demo Student Ready present through temporary class_members rows; a temporary synthetic pupil absent).`,
        [{ loc: row, label: `the ${code} row` }, { loc: indicator, label: `"${t.reportSummary.statuses.submitted} · ${t.lanes.absent}: 1"` }]);

      // 18b The meeting dialog: counts only, and a link to the original report.
      await row.click();
      const dialog = page.locator('dialog.calendar-dialog[open]');
      const summary = dialog.locator('.meeting-reports').first();
      const counts = summary.locator('.meeting-report-counts > div');
      await expect(counts).toHaveCount(4);
      for (const [i, value] of ['2', '1', '0', '0'].entries()) await expect(counts.nth(i).locator('dd')).toHaveText(value);
      await expect(summary.locator('.meeting-report-label strong')).toHaveText(`${t.reportSummary.report} 1`);
      await expect(summary.locator('.meeting-report-label .ops-badge')).toHaveText(t.reportSummary.statuses.submitted);
      const open = summary.getByRole('link', { name: new RegExp(`^${escapeRe(`${t.reportSummary.open} 1 · `)}\\S`) });
      await expect(open).toHaveText(`${t.reportSummary.open} 1`);
      await expect(open).toHaveAttribute('href', `/admin/logs?report=${log}`);
      for (const name of [pupilName, 'Demo Student']) await expect(summary).not.toContainText(name);
      await shot(page, info, locale, '18b-report-summary', 'Admin: attendance counts on the meeting',
        `Location: same day → the ${code} row. Inspect: "${t.reportSummary.title}" in the meeting dialog. Expected: "${t.reportSummary.report} 1" "${t.reportSummary.statuses.submitted}"; "${t.reportSummary.present}" 2, "${t.reportSummary.absent}" 1, "${t.reportSummary.unrecorded}" 0, "${t.reportSummary.guests}" 0; no author or pupil names or comments; the link "${t.reportSummary.open} 1" (its spoken name adds the meeting's date and time, checked) leads to the original report. Evidence scope: ${scope} Counts come from the live meeting_report_summaries read.`,
        [{ loc: summary.locator('h4'), label: `"${t.reportSummary.title}"` }, { loc: summary.locator('.meeting-report-counts'), label: 'counts 2 / 1 / 0 / 0' }, { loc: open, label: `"${t.reportSummary.open} 1"` }]);
    } finally { cleanup(); }
  });

  test(`${locale} booking offers a class teacher`, async ({ page }, info) => {
    test.skip(process.env.REVIEW_TOPIC !== 'ops-workflow', 'Run with REVIEW_TOPIC=ops-workflow and only this review file');
    test.setTimeout(150_000);
    const t = text(locale), slot = slotOf(info, locale), n = slot + 1;
    const cls = fixtureId('ca0a9100', 970 + slot), className = `Review W booking class ${n}`;
    const teacherOf = () => readLocalSql(`select coalesce(teacher_id::text,'none') from public.classes where id='${cls}'`);
    const cleanup = () => runLocalSql(`delete from public.session_booking_batches where org_id='${demoOrg}' and payload->>'class'='${cls}';
      delete from public.teaching_logs where session_id in (select id from public.sessions where class_id='${cls}');
      delete from public.sessions where class_id='${cls}';
      delete from public.class_operations_details where class_id='${cls}';
      delete from public.classes where id='${cls}';`);
    cleanup();
    try {
      runLocalSql(`insert into public.classes(id,org_id,name) values('${cls}','${demoOrg}','${className}');`);
      expect(teacherOf()).toBe('none');
      await signIn(page, locale, 'demo.admin.a@example.test');
      await page.goto('/admin/calendar');
      const booking = page.locator('details.irregular-booking');
      await booking.locator('> summary').click();
      const classSelect = booking.locator('> label.ops-field select');
      await classSelect.selectOption(cls);
      const offer = booking.locator('.booking-class-teacher');
      await expect(offer.locator('h4')).toHaveText(t.classTeacher.label);
      await expect(offer.locator('strong')).toHaveText(t.classTeacher.warning);
      await expect(offer.locator('p').first()).toHaveText(t.classTeacher.help);
      const choice = offer.locator('select');
      await expect(choice).toHaveValue('');
      await expect(choice.locator('option:checked')).toHaveText(t.classTeacher.choose);
      const save = offer.getByRole('button', { name: t.classTeacher.save, exact: true });
      await expect(save).toBeDisabled();
      const meetingTeacher = booking.locator('fieldset.ops-workspace').first().locator('label.ops-field').first();
      await expect(meetingTeacher.locator('select')).toHaveValue('');
      await expect(meetingTeacher.locator('select option:checked')).toHaveText(t.details.unassigned);
      expect(teacherOf()).toBe('none');
      expect(readLocalSql(`select count(*) from public.sessions where class_id='${cls}'`)).toBe('0');

      // 19 A class without a class teacher: the warning and the offer, before anything is booked.
      await shot(page, info, locale, '19-booking-class-teacher', 'Admin: booking a class that has no class teacher',
        `Location: admin → ${t.ops.tabs.calendar} → "${t.booking.title}" → class "${className}". Inspect: "${t.classTeacher.label}" and the defaults below it. Expected: "${t.classTeacher.warning}" with "${t.classTeacher.help}"; the choice starts at "${t.classTeacher.choose}" and "${t.classTeacher.save}" stays disabled until a teacher is chosen; the meeting teacher in "${t.booking.defaults}" is a separate field ("${t.details.unassigned}"). Nothing is saved or booked (checked: still no class teacher and no meetings). Evidence scope: ${scope}`,
        [{ loc: classSelect, label: `the class "${className}"` }, { loc: offer.locator('h4'), label: `"${t.classTeacher.label}"` }, { loc: offer.locator('strong'), label: `"${t.classTeacher.warning}"` },
          { loc: choice, label: `"${t.classTeacher.choose}"` }, { loc: save, label: `"${t.classTeacher.save}" (disabled)` }, { loc: meetingTeacher, label: `the meeting teacher "${t.details.unassigned}"` }]);
    } finally { cleanup(); }
  });

  test(`${locale} W7 schedule copy while switched off`, async ({ page }, info) => {
    test.skip(process.env.REVIEW_TOPIC !== 'ops-workflow', 'Run with REVIEW_TOPIC=ops-workflow and only this review file');
    test.setTimeout(150_000);
    const t = text(locale), slot = slotOf(info, locale), n = slot + 1;
    const cls = fixtureId('ca0a7000', 970 + slot), className = `Review W7 class ${n}`;
    const cleanup = () => runLocalSql(`delete from public.teaching_logs where session_id in (select id from public.sessions where class_id='${cls}');
      delete from public.sessions where class_id='${cls}';
      delete from public.class_operations_details where class_id='${cls}';
      delete from public.classes where id='${cls}';`);
    cleanup();
    try {
      // The school switch is off on the demo (W7 seeds no settings row); the deck never turns it on.
      expect(readLocalSql(`select count(*) from schedule_export_private.settings where enabled`)).toBe('0');
      runLocalSql(`insert into public.classes(id,org_id,name,code,teacher_id) values('${cls}','${demoOrg}','${className}','rvw7-${n}','${teacherA}');
        insert into public.class_operations_details(org_id,class_id,current_round) values('${demoOrg}','${cls}',1);
        insert into public.sessions(org_id,class_id,teacher_id,starts_at,ends_at,course_levels) values
        ('${demoOrg}','${cls}','${teacherA}','${bangkokAt(70 + slot, '19:00')}','${bangkokAt(70 + slot, '20:30')}',array['coding-knight']),
        ('${demoOrg}','${cls}','${teacherA}','${bangkokAt(77 + slot, '19:00')}','${bangkokAt(77 + slot, '20:30')}',array['coding-knight']);`);
      await signIn(page, locale, 'demo.admin.a@example.test');
      await page.goto(`/admin/classes?class=${cls}`);
      const disclosure = page.locator('.class-detail-panel details.class-round-disclosure');
      await disclosure.locator('> summary').click();
      await expect(disclosure.locator('.class-meeting-list > li')).toHaveCount(2);
      const share = disclosure.locator('.schedule-copy');
      const check = share.getByRole('button', { name: t.schedule.open, exact: true });
      await expect(check).toBeEnabled();
      await expect(share.locator('p.ops-muted')).toHaveText(t.schedule.requiresSetup);

      // 20a The round's schedule check, before asking.
      await shot(page, info, locale, '20a-schedule-closed', 'Admin: LINE schedule check on a class round',
        `Location: admin → ${t.ops.tabs.classes} → "${className}" → "${t.details.meetings} · ${t.details.roundNumber(1)}". Inspect: the schedule button under the heading. Expected: "${t.schedule.open}" with "${t.schedule.requiresSetup}"; no schedule text is shown. Evidence scope: ${scope} Two synthetic meetings in round 1. The school switch is off (checked in the database).`,
        [{ loc: disclosure.locator('> summary'), label: `"${t.details.meetings} · ${t.details.roundNumber(1)}"` }, { loc: check, label: `"${t.schedule.open}"` }, { loc: share.locator('p.ops-muted'), label: `"${t.schedule.requiresSetup}"` }]);

      // 20b Asking while the school switch is off: the server refuses and no text appears.
      await check.click();
      const refusal = share.getByRole('alert');
      await expect(refusal).toHaveText(t.schedule.errors.disabled);
      await expect(refusal).toBeFocused();
      await expect(share.locator('pre, textarea')).toHaveCount(0);
      await expect(share.getByRole('button', { name: t.schedule.copy, exact: true })).toHaveCount(0);
      await shot(page, info, locale, '20b-schedule-off', 'Admin: schedule sharing is not enabled',
        `Location: same round → "${t.schedule.open}". Inspect: the opened box. Expected: "${t.schedule.title}", "${t.schedule.help}", then "${t.schedule.errors.disabled}" (keyboard focus moves to it, checked); no schedule preview, text box, "${t.schedule.copy}" or "${t.schedule.select}" button (checked). Evidence scope: ${scope} The refusal is the live class_schedule_copy answer (schedule_export_disabled) with the switch off.`,
        [{ loc: share.locator('h4'), label: `"${t.schedule.title}"` }, { loc: refusal, label: `"${t.schedule.errors.disabled}"` }]);

      // 20c After closing, the button says sharing is not enabled yet.
      await share.getByRole('button', { name: t.schedule.close, exact: true }).click();
      const recheck = share.getByRole('button', { name: t.schedule.notEnabled, exact: true });
      await expect(recheck).toBeFocused();
      await expect(share.locator('p.ops-muted')).toHaveText(t.schedule.checkAgain);
      await expect(share.locator('pre, textarea')).toHaveCount(0);
      await shot(page, info, locale, '20c-schedule-recheck', 'Admin: check again later',
        `Location: same round → "${t.schedule.close}". Inspect: the button. Expected: it now reads "${t.schedule.notEnabled}" with "${t.schedule.checkAgain}" and has keyboard focus (checked); pressing it asks the server again; nothing turns sharing on. Evidence scope: ${scope}`,
        [{ loc: recheck, label: `"${t.schedule.notEnabled}"` }, { loc: share.locator('p.ops-muted'), label: `"${t.schedule.checkAgain}"` }]);
    } finally { cleanup(); }
  });

  test(`${locale} polish: no-teacher filter and booking results`, async ({ page }, info) => {
    test.skip(process.env.REVIEW_TOPIC !== 'ops-workflow', 'Run with REVIEW_TOPIC=ops-workflow and only this review file');
    test.setTimeout(180_000);
    const t = text(locale), slot = slotOf(info, locale), n = slot + 1;
    const untaught = fixtureId('ca0a2100', 970 + slot), taught = fixtureId('ca0a2101', 970 + slot), course = fixtureId('c0a21001', 970 + slot);
    const untaughtName = `Review W polish class ${n}`, taughtName = `Review W polish taught class ${n}`, courseName = `Review W polish course ${n}`;
    // A different day per run, three months ahead (W4 books two months ahead).
    const month = bangkokMonthShift(3), bookDay = `${month}-${String(3 + slot * 4).padStart(2, '0')}`;
    const both = `'${untaught}','${taught}'`;
    const booked = () => readLocalSql(`select count(*) from public.sessions where class_id='${taught}'`);
    const cleanup = () => runLocalSql(`delete from public.session_booking_batches where org_id='${demoOrg}' and payload->>'class' in (${both});
      delete from public.teaching_logs where session_id in (select id from public.sessions where class_id in (${both}));
      delete from public.sessions where class_id in (${both});
      delete from public.class_operational_courses where org_id='${demoOrg}' and class_id in (${both});
      delete from public.class_operations_details where class_id in (${both});
      delete from public.classes where id in (${both});
      delete from public.operational_courses where id='${course}';`);
    cleanup();
    try {
      runLocalSql(`insert into public.operational_courses(id,org_id,name,kind) values('${course}','${demoOrg}','${courseName}','local');
        update public.operational_courses set default_pay_kind='regular',default_course_levels=array['coding-knight'] where id='${course}';
        insert into public.classes(id,org_id,name) values('${untaught}','${demoOrg}','${untaughtName}');
        insert into public.classes(id,org_id,name,teacher_id) values('${taught}','${demoOrg}','${taughtName}','${teacherA}');
        insert into public.class_operational_courses(org_id,class_id,course_id) values('${demoOrg}','${taught}','${course}');
        insert into public.class_operations_details(org_id,class_id,current_round) values('${demoOrg}','${taught}',1);`);
      await signIn(page, locale, 'demo.admin.a@example.test');
      await page.goto('/admin/classes');
      const search = page.locator('.ops-class-browser input[type=search]');
      await search.fill('Review W polish');
      const rows = page.locator('.class-browser-row');
      await expect(rows).toHaveCount(2);
      const teacherFilter = page.locator('.class-browser-filters select', { has: page.locator('option', { hasText: t.browser.noTeacher }) });
      await teacherFilter.selectOption({ label: t.browser.noTeacher });
      await expect(rows).toHaveCount(1);
      await expect(rows.first()).toContainText(untaughtName);
      await expect(rows.first().locator('.class-browser-time')).toContainText(t.browser.noTeacher);
      const range = page.locator('.class-browser-results-heading p[role=status]');
      await expect(range).toHaveText(t.browser.range(1, 1, 1));

      // 21a The class list's teacher filter finds classes with no teacher.
      await shot(page, info, locale, '21a-no-teacher-filter', 'Admin: find classes with no teacher',
        `Location: admin → ${t.ops.tabs.classes} → search "Review W polish" (2 classes) → "${t.browser.teacher}" "${t.browser.noTeacher}". Inspect: the filters and the result. Expected: "${t.browser.range(1, 1, 1)}"; only "${untaughtName}" remains, its teacher column says "${t.browser.noTeacher}"; "${taughtName}" (Demo Teacher A) is filtered out; "${t.browser.clear}" resets the filters. Evidence scope: ${scope}`,
        [{ loc: search, label: 'the search "Review W polish"' }, { loc: teacherFilter, label: `"${t.browser.noTeacher}"` }, { loc: range, label: `"${t.browser.range(1, 1, 1)}"` }, { loc: rows.first(), label: `"${untaughtName}" with "${t.browser.noTeacher}"` }]);

      // 21b Choose meeting dates: a booked result is a success callout.
      await page.goto('/admin/calendar');
      const booking = page.locator('details.irregular-booking');
      await booking.locator('> summary').click();
      await booking.locator('> label.ops-field select').selectOption(taught);
      await expect(booking.locator('.booking-class-teacher')).toHaveCount(0);
      const defaults = booking.locator('fieldset.ops-workspace').first();
      await expect(defaults.locator('input[type=time]').first()).toBeEnabled();
      await expect(booking.locator('.course-inherited-pay')).toContainText(courseName);
      await defaults.locator('input[type=time]').first().fill('06:15');
      const picker = booking.locator('.session-calendar');
      // Navigation buttons: Previous month, Next month, This month.
      for (let i = 0; i < 3; i++) await picker.locator('.calendar-navigation button').nth(1).click();
      const dayCell = picker.locator(`.calendar-date:has(time[datetime="${bookDay}"])`);
      await dayCell.click();
      await expect(booking.locator('.irregular-meetings > li')).toHaveCount(1);
      const feedback = booking.locator('.irregular-feedback');
      await booking.getByRole('button', { name: t.booking.check }).click();
      await expect(feedback).toHaveAttribute('data-feedback', 'ready');
      await booking.getByRole('button', { name: t.booking.book(1) }).click();
      await expect(feedback.getByRole('status')).toHaveText(t.booking.saved(1));
      await expect(feedback).toHaveAttribute('data-feedback', 'success');
      await expect(feedback).toBeFocused();
      expect(booked()).toBe('1');
      const another = booking.getByRole('button', { name: t.booking.another, exact: true });
      await shot(page, info, locale, '21b-booking-success', 'Admin: a booked result',
        `Location: admin → ${t.ops.tabs.calendar} → "${t.booking.title}" → class "${taughtName}" → start 06:15 → day ${bookDay} → "${t.booking.check}" → "${t.booking.book(1)}". Inspect: the result box. Expected: a success callout in the primary colour with "${t.booking.saved(1)}"; keyboard focus moves to it (checked); "${t.booking.another}" below. In the database (checked): one meeting. Evidence scope: ${scope} Written by the live book_session_batch RPC.`,
        [{ loc: feedback, label: `the success callout "${t.booking.saved(1)}"` }, { loc: another, label: `"${t.booking.another}"` }]);

      // 21c The same date again: Demo Teacher A is already booked, so the check refuses it in the danger style.
      await another.click();
      await dayCell.click();
      await expect(booking.locator('.irregular-meetings > li')).toHaveCount(1);
      await booking.getByRole('button', { name: t.booking.check }).click();
      await expect(feedback).toHaveAttribute('data-feedback', 'error');
      await expect(feedback.locator('li').first()).toContainText(t.booking.issues['teacher-conflict']);
      await expect(feedback).toBeFocused();
      await expect(booking.getByRole('button', { name: t.booking.book(1) })).toHaveCount(0);
      expect(booked()).toBe('1');
      await shot(page, info, locale, '21c-booking-danger', 'Admin: a refused date',
        `Location: same panel → "${t.booking.another}" → day ${bookDay} again → "${t.booking.check}". Inspect: the result box. Expected: a danger callout (red border and tint, unlike 21b) listing "${t.booking.item(1)}: ${t.booking.issues['teacher-conflict']}" and "${t.booking.previewHelp}"; keyboard focus moves to it (checked); there is no Book button, only "${t.booking.edit}". The database still has one meeting (checked). Evidence scope: ${scope} The conflict comes from the live preview_session_batch RPC.`,
        [{ loc: feedback, label: `the danger callout "${t.booking.issues['teacher-conflict']}"` }, { loc: booking.getByRole('button', { name: t.booking.edit, exact: true }), label: `"${t.booking.edit}"` }]);
    } finally { cleanup(); }
  });
}
