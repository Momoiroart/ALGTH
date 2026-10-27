import { openSignIn } from './support/sign-in';
import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { fixtureId, demoOrg, runLocalSql, seedPassword } from './support/local-db';
import { pinAdminLook } from './support/admin-look';
// The old admin look on purpose: Y3 made the new look the default (admin-default-home.spec.ts covers it).
test.beforeEach(({ page }) => pinAdminLook(page, 'off'));

const teacher='00000000-0000-4000-8000-000000000002';
const other='00000000-0000-4000-8000-000000000003';
const student='00000000-0000-4000-8000-000000000004';
async function login(page:Page,email:string,locale:'en'|'th'='en') {
  await openSignIn(page); await page.locator('.language-switch select').selectOption(locale);
  await page.locator('.auth-kind button').nth(1).click();
  await page.locator('#login-identifier').fill(email);await page.locator('#login-password').fill(seedPassword);
  await page.locator('form .auth-primary').click();await page.waitForURL(/\/(teach|admin|family)$/);
}
async function accessible(page:Page) {
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);
  expect((await new AxeBuilder({page}).include('.ops-page').withTags(['wcag2a','wcag2aa','wcag21aa']).analyze()).violations).toEqual([]);
}
for(const locale of ['en','th'] as const)for(const role of ['teacher','admin'] as const) {
  test(`${locale} ${role} dashboard directs work and calendar fits`,async({page},info)=>{
    await login(page,`demo.${role}.a@example.test`,locale);
    // The admin home is the grouped AdminHub (1af791bb): planning, people and records; the teacher keeps 4 task cards.
    if(role==='admin')await expect(page.locator('.admin-hub-groups > section')).toHaveCount(3);else await expect(page.locator('.school-today-jumps a')).toHaveCount(4);
    await accessible(page);
    await page.screenshot({path:info.outputPath(`${locale}-${role}-home.png`),fullPage:true});
    await page.goto(role==='admin'?'/admin/calendar':'/teach/calendar');
    await expect(page.locator('.session-calendar')).toBeVisible();
    await expect(page.locator('.calendar-weekdays span')).toHaveCount(7);await accessible(page);
    await page.screenshot({path:info.outputPath(`${locale}-${role}-calendar.png`),fullPage:true});
  });
}

test('calendar, past reports, approval, income and assignments use real local data',async({page},info)=>{
  test.setTimeout(120000);
  const slot=['desktop','tablet','phone'].indexOf(info.project.name);
  const c=fixtureId('ca100000',910+slot), c2=fixtureId('ca100000',920+slot);
  const s=fixtureId('5f100000',910+slot), s2=fixtureId('5f100000',920+slot), s3=fixtureId('5f100000',930+slot);
  const title=`Workflow fixture ${info.project.name}`;
  const day=String(5+slot).padStart(2,'0');
  const cleanup=()=>runLocalSql(`delete from public.teaching_logs where session_id in ('${s}','${s2}','${s3}'); delete from public.sessions where id in ('${s}','${s2}','${s3}'); delete from public.classes where id in ('${c}','${c2}');`);
  cleanup();
  try {
    runLocalSql(`insert into public.classes(id,org_id,name,teacher_id) values('${c}','${demoOrg}','${title}','${teacher}'),('${c2}','${demoOrg}','Other ${title}','${other}');
      insert into public.class_members(org_id,class_id,student_id,joined_at) values('${demoOrg}','${c}','${student}','2026-03-01T00:00:00Z');
      insert into public.sessions(id,org_id,class_id,teacher_id,starts_at,ends_at,course_levels) values
      ('${s}','${demoOrg}','${c}','${teacher}','2026-03-${day}T03:00:00Z','2026-03-${day}T04:30:00Z',array['coding-knight']),
      ('${s2}','${demoOrg}','${c2}','${other}','2026-03-${day}T03:00:00Z','2026-03-${day}T04:30:00Z',array['coding-knight']);`);
    await login(page,'demo.teacher.a@example.test');
    await page.goto(`/teach/calendar?class=${c}`);await page.locator('input[type=month]').fill('2026-03');
    await page.locator(`.calendar-date time[datetime="2026-03-${day}"]`).click();
    // Day cards show the class code, never the class name (cd6b3eae): find them by session.
    const session=page.locator(`.dense-day-session[data-session-id="${s}"]:visible`);await session.click();
    await expect(page.locator('.calendar-dialog')).toBeVisible();await expect(page.locator('.calendar-dialog')).toContainText('Demo Teacher A');
    await page.keyboard.press('Escape');await expect(page.locator('.calendar-dialog')).not.toBeVisible();
    await page.goto(`/teach/logs?class=${c}`);
    const form=page.locator('details.ops-panel').filter({has:page.getByLabel('Lessons covered (lesson slug or ID)')}).first();
    await expect(form).toBeVisible();await form.getByLabel('Note').fill('Synthetic workflow report');
    await form.getByRole('button',{name:'Submit for approval'}).click();await expect(page.locator('.ops-message')).toHaveText('Saved');
    await page.screenshot({path:info.outputPath('teacher-past-report.png'),fullPage:true});
    await page.locator('.account-signout').click();await login(page,'demo.admin.a@example.test');
    await page.goto('/admin/logs');const report=page.locator('.ops-review').filter({hasText:title});
    await expect(report).toHaveCount(1);await report.getByRole('button',{name:'Approve',exact:true}).click();await expect(page.locator('.ops-message')).toHaveText('Saved');
    await page.goto(`/admin/pay?class=${c}`);const group=page.locator('.report-group').filter({hasText:title});await group.locator('summary').click();
    await expect(group.locator('.ops-badge')).toHaveAttribute('data-status','approved');await expect(group).toContainText('Synthetic workflow report');
    await page.screenshot({path:info.outputPath('admin-grouped-report.png'),fullPage:true});
    await page.goto(`/admin/classes?class=${c}`);
    const manage=page.locator('details').filter({has:page.locator('summary').filter({hasText:'Teacher and student assignments'})});await manage.locator('summary').click();
    await manage.locator('select[name=student]').selectOption('00000000-0000-4000-8000-000000000005');
    await manage.getByRole('button',{name:'Add to class',exact:true}).click();await expect(page.locator('.ops-message')).toHaveText('Saved');
    const added=page.locator('#accounts tbody tr').filter({hasText:'Demo Student Ready'});await expect(added).toHaveCount(1);
    page.once('dialog',dialog=>dialog.accept());await added.getByRole('button',{name:'Remove from this class'}).click();await expect(added).toHaveCount(0);
    await page.screenshot({path:info.outputPath('admin-class-assignments.png'),fullPage:true});
    await manage.locator('select[name=teacher]').selectOption(other); // the label now also holds W3's teacher help text
    await manage.locator('select[name=status]').selectOption('paused');
    await manage.getByRole('button',{name:'Save class settings'}).click();await expect(page.locator('.ops-message')).toHaveText('Saved');
    await expect(page.locator('.ops-class-heading .ops-badge')).toHaveText('Paused');
    await page.goto(`/admin/calendar?class=${c}`);await page.locator('input[type=month]').fill('2026-03');
    await page.locator(`.calendar-date time[datetime="2026-03-${day}"]`).click();
    await page.locator(`.dense-day-session[data-session-id="${s}"]:visible`).click();await expect(page.locator('.calendar-dialog')).toContainText('Demo Teacher A');
    await page.keyboard.press('Escape');await page.goto('/admin/calendar');await page.locator('input[type=month]').fill('2026-03');
    await page.locator(`.calendar-date time[datetime="2026-03-${day}"]`).click();
    await expect(page.locator(`.dense-day-session[data-session-id="${s}"]:visible, .dense-day-session[data-session-id="${s2}"]:visible`)).toHaveCount(2);
    await page.screenshot({path:info.outputPath('admin-concurrent-calendar.png'),fullPage:true});
    // A second original-teacher meeting remains reportable after the default
    // teacher changes; the old teacher does not regain management access.
    runLocalSql(`insert into public.sessions(id,org_id,class_id,teacher_id,starts_at,ends_at,course_levels) values('${s3}','${demoOrg}','${c}','${teacher}','2026-03-20T03:00:00Z','2026-03-20T04:30:00Z',array['coding-knight']);`);
    await page.locator('.account-signout').click();await login(page,'demo.teacher.a@example.test');
    await page.goto(`/teach/logs?class=${c}`);
    await expect(page.locator('.ops-page .report-picker select').first()).toHaveValue(c);
    const late=page.locator('details.ops-panel').filter({has:page.getByLabel('Lessons covered (lesson slug or ID)')}).first();
    await expect(late).toContainText('Demo Student A');await late.getByLabel('Note').fill('Report after teacher reassignment');
    await late.getByRole('button',{name:'Submit for approval'}).click();await expect(page.locator('.ops-message')).toHaveText('Saved');
    await page.goto('/teach/classes');await expect(page.locator('select[name=class] option').filter({hasText:title})).toHaveCount(0);
    await page.locator('.account-signout').click();await login(page,'demo.parent.a@example.test');await page.goto('/admin/calendar');
    await expect(page.locator('.session-calendar')).toHaveCount(0);
  } finally {cleanup()}
});

