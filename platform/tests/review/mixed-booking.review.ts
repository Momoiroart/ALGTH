import {test,expect} from '@playwright/test';
import {demoOrg,runLocalSql,readLocalSql} from '../support/local-db';
import {shot,signIn,revealInGrid} from './calendar-review-helpers';
import {weekCalendarEn} from '../../apps/web/src/i18n/week-calendar.en';
import {weekCalendarTh} from '../../apps/web/src/i18n/week-calendar.th';
import {opsEn} from '../../apps/web/src/i18n/ops.en';
import {opsTh} from '../../apps/web/src/i18n/ops.th';
import {irregularBookingEn} from '../../apps/web/src/i18n/irregular-booking.en';
import {irregularBookingTh} from '../../apps/web/src/i18n/irregular-booking.th';
import {classRegisterEn} from '../../apps/web/src/i18n/class-register.en';
import {classRegisterTh} from '../../apps/web/src/i18n/class-register.th';
import {auditActionNamesEn,auditActionNamesTh} from '../../apps/web/src/i18n/audit-actions';
import { pinAdminLook } from '../support/admin-look';
// The old admin look on purpose: Y3 made the new look the default (admin-default-home.spec.ts covers it).
test.beforeEach(({ page }) => pinAdminLook(page, 'off'));

// Owner-authorized local QA, exclusive window; exact synthetic IDs, no seeded learning writes.
const k=(n:number)=>`8b070000-0000-4000-8000-${String(n).padStart(12,'0')}`;
const teacher='00000000-0000-4000-8000-000000000002';
const prefix='QA Mixed';
function seed(){
 expect(readLocalSql(`select count(*) from public.classes where id='${k(10)}';`)).toBe('0');
 runLocalSql(`insert into public.rooms(id,org_id,name,branch,allow_shared) values
 ('${k(20)}','${demoOrg}','QA Mixed Samyan','Samyan',false),('${k(21)}','${demoOrg}','QA Mixed Pinklao','Pinklao',false);
 insert into public.classes(id,org_id,name,teacher_id,status,branch,starts_on) values
 ('${k(10)}','${demoOrg}','QA Mixed Python','${teacher}','active','Samyan','2028-07-01'),
 ('${k(11)}','${demoOrg}','QA Mixed Visual','${teacher}','active','Samyan','2028-07-01'),
 ('${k(12)}','${demoOrg}','QA Mixed Travel','${teacher}','active','Pinklao','2028-07-01'),
 ('${k(13)}','${demoOrg}','QA Mixed Archived','${teacher}','archived','Samyan','2020-01-01');
 insert into public.classes(id,org_id,name,teacher_id,status,starts_on)
 select ('8b070000-0000-4000-8000-'||lpad(n::text,12,'0'))::uuid,'${demoOrg}','QA Mixed register '||n,'${teacher}','active','2028-07-01' from generate_series(300,400) n;
 insert into public.sessions(id,org_id,class_id,room_id,teacher_id,starts_at,ends_at,pay_kind,course_levels) values
 ('${k(30)}','${demoOrg}','${k(10)}','${k(20)}','${teacher}','2028-07-10 09:00+07','2028-07-10 10:30+07','regular','{python-start}'),
 ('${k(31)}','${demoOrg}','${k(10)}','${k(20)}','${teacher}','2028-07-11 09:00+07','2028-07-11 10:30+07','regular','{python-start}'),
 ('${k(32)}','${demoOrg}','${k(12)}','${k(21)}','${teacher}','2028-07-12 09:00+07','2028-07-12 10:00+07','regular','{python-start}');`);
}
function cleanup(){runLocalSql(`
 create temporary table owned_classes as select id from public.classes where id in ('${k(10)}','${k(11)}','${k(12)}','${k(13)}') or id in(select ('8b070000-0000-4000-8000-'||lpad(n::text,12,'0'))::uuid from generate_series(300,400)n);
 do $$ begin if exists(select 1 from public.classes where id in(select id from owned_classes) and (org_id<>'${demoOrg}' or name not like 'QA Mixed %')) then raise exception 'Fixture identity mismatch'; end if; end $$;
 -- Append-only synthetic audit events remain; remove only fixture domain rows.
 delete from public.session_booking_batches where org_id='${demoOrg}' and (payload->>'class')::uuid in(select id from owned_classes);
 delete from public.sessions where org_id='${demoOrg}' and class_id in(select id from owned_classes);
 delete from public.classes where org_id='${demoOrg}' and id in(select id from owned_classes);
 delete from public.rooms where org_id='${demoOrg}' and id in('${k(20)}','${k(21)}');
`);}
for(const locale of ['en','th'] as const) test(`mixed booking, travel and class register ${locale}`,async({page},info)=>{
 test.setTimeout(180000);page.setDefaultTimeout(15000);seed();
 const c=locale==='en'?irregularBookingEn:irregularBookingTh, r=locale==='en'?classRegisterEn:classRegisterTh;
 const snap=async(id:string,title:string,check:string,selectors: [string,any][])=>{
   expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);
   await shot(page,info,locale,id,title,'Location: Admin Calendar / Class database. Inspect: '+title+'. Expected: '+check+' Evidence scope: actual local synthetic fixtures, removed after capture; append-only audit retained.',selectors.map(([label,loc])=>({label,loc})));
 };
 try{
  await signIn(page,locale,'demo.admin.a@example.test');await page.goto('/admin/calendar');
  const panel=page.locator('.irregular-booking');await panel.locator('summary').click();
  await panel.locator(':scope > label select').selectOption(k(11));
  const def=(name:string)=>panel.locator(`[data-booking-default="${name}"]`);
  await expect(def('time')).toBeEnabled();await def('room').selectOption(k(20));
  await def('shareRoom').check();await def('mixedPay').selectOption('highest');
  await panel.locator('.calendar-month-control input').fill('2028-07');
  for(const day of ['10','11']) await panel.locator(`.calendar-date:has(time[datetime="2028-07-${day}"])`).click();
  const rows=panel.locator('.irregular-meetings > li');await expect(rows).toHaveCount(2);
  await rows.nth(1).locator('input[type=time]').fill('10:15');
  await def('time').fill('11:00');await panel.locator('[data-bulk-field=time]').check();
  await panel.getByRole('button',{name:c.bulkApply(2),exact:true}).click();
  await expect(rows.nth(1).locator('input[type=time]')).toHaveValue('11:00');
  await snap('01-bulk','1. Bulk settings and Undo','Admin > Calendar > Choose meeting dates. Only checked settings copy to all selected dates. Undo restores individual values.',[['bulk settings',panel.locator('.irregular-bulk h3')],['Apply and Undo',panel.locator('.irregular-bulk-actions')]]);
  await panel.getByRole('button',{name:c.bulkUndo,exact:true}).click();
  await expect(rows.nth(1).locator('input[type=time]')).toHaveValue('10:15');
  await expect(panel.locator('.irregular-bulk-status')).toBeFocused();
  await rows.nth(1).locator('select[name=meetingMixedPay]').selectOption('separate');
  await snap('02-manual','2. Individual settings remain flexible','The second meeting keeps 10:15 and separate pay; the first keeps 10:00 and highest pay. Both explicitly share only their selected meeting.',[['second meeting time',rows.nth(1).locator('input[type=time]')],['second meeting pay choice',rows.nth(1).locator('select[name=meetingMixedPay]')]]);
  await panel.getByRole('button',{name:c.check,exact:true}).click();
  const feedback=panel.locator('.irregular-feedback');await expect(feedback).toContainText(c.ready);
  await expect(feedback).toContainText(c.mixedHighest);await expect(feedback).toContainText(c.mixedSeparate);
  await snap('03-preview','3. Both mixed pay choices are ready','Preview names the existing class and partial overlap. Highest once and separate pay are explicit; the old unavailable message is absent.',[['mixed preview',feedback.locator('section').first()],['second mixed preview',feedback.locator('section').nth(1)]]);
  let lost=false;await page.route('**/rest/v1/rpc/book_session_batch',async route=>{if(!lost){lost=true;await route.fetch();await route.abort('failed');}else await route.continue();});
  await panel.getByRole('button',{name:c.book(2),exact:true}).click();await expect(feedback).toContainText(c.uncertain);
  await snap('04-retry','4. Lost reply can be retried safely','The server saved the batch, but this test intentionally drops its response. Retry confirms the same receipt without creating duplicate meetings.',[['retry message',feedback],['retry button',panel.getByRole('button',{name:c.retry,exact:true})]]);
  await panel.getByRole('button',{name:c.retry,exact:true}).click();await expect(feedback).toContainText(c.saved(2));
  expect(readLocalSql(`select count(*) from public.sessions where class_id='${k(11)}';`)).toBe('2');
  expect(readLocalSql(`select string_agg(mixed_pay_mode,',' order by starts_at) from public.sessions where class_id='${k(11)}';`)).toBe('highest,separate');
  expect(readLocalSql(`select count(*) from public.rooms where id='${k(20)}' and allow_shared;`)).toBe('0');
  await snap('05-saved','5. Two meetings booked once','Successful retry leaves exactly two new meetings. Room-wide sharing is still off; only the selected bookings carry permission.',[['success receipt',feedback]]);
  await page.unroute('**/rest/v1/rpc/book_session_batch');
  await panel.getByRole('button',{name:c.another,exact:true}).click();
  await def('time').fill('12:00');await def('mixedPay').selectOption('');await def('shareRoom').uncheck();
  await panel.locator('.calendar-date:has(time[datetime="2028-07-12"])').click();
  await panel.getByRole('button',{name:c.check,exact:true}).click();
  await expect(panel.locator('.irregular-travel')).toContainText('120');
  await expect(panel.getByRole('button',{name:c.book(1),exact:true})).toBeDisabled();
  await snap('06-travel','6. Two-hour travel warning','Pinklao ends at 10:00; Samyan starts at 12:00. The 120-minute warning requires admin acknowledgment before booking.',[['travel warning',panel.locator('.irregular-travel h3')],['acknowledgment',panel.locator('.irregular-travel label')]]);
  await panel.locator('.irregular-travel input').check();await panel.getByRole('button',{name:c.book(1),exact:true}).click();await expect(feedback).toContainText(c.saved(1));
  await page.goto('/admin/class-database');
  const register=page.locator('.class-register');await register.locator('input[type=search]').fill(prefix);
  await expect(register.locator('.register-results').first()).toContainText('105');
  await register.locator('[data-life=planned]').first().click();await expect(register.locator('.register-results').first()).toContainText('104');
  await expect(register.locator('.register-list > li')).toHaveCount(25);
  await register.locator('.register-pagination').first().getByRole('button',{name:r.next,exact:true}).click();
  await expect(register.locator('.register-pagination span').first()).toBeFocused();
  await snap('07-register','7. Preplanned classes and paging','Class database lists all 104 future-start fixture classes across five pages, rather than truncating at 100. Archived class is excluded from this filter.',[['lifecycle filters',register.locator('.register-lifecycle button[data-life=planned]')],['page result',register.locator('.register-results').first()]]);
  await register.locator('[data-life=all]').first().click();await register.locator('input[type=search]').fill('QA Mixed Visual');
  const opener=register.locator(`[data-record-id="${k(11)}"]`);await opener.click();
  await expect(register.locator('.register-dossier h2')).toBeFocused();await expect(register.locator('.register-history > li')).toHaveCount(3);
  await snap('08-history','8. Class history','The class record shows all three newly booked meetings, dates, teacher and room. History limitations are stated; no earlier records are invented.',[['history explanation',register.locator('.register-history-note')],['meeting record',register.locator('.register-history > li').first()]]);
  await register.getByRole('button',{name:r.changes,exact:true}).click();await expect(register.locator('.register-history')).toContainText((locale==='en'?auditActionNamesEn:auditActionNamesTh)['sessions.batch_booked']);
  await snap('09-audit','9. Recorded changes','The real batch-booking audit entries appear in this class record.',[['booking event',register.locator('.register-history > li').first()]]);
  await register.getByRole('button',{name:r.back,exact:true}).click();await expect(opener).toBeFocused();
  await register.locator('input[type=search]').fill('QA Mixed no match');await expect(register.locator('.register-empty')).toBeVisible();
  await snap('10-empty','10. Clear empty state','An unmatched search shows a helpful empty state and Clear filters. It does not look like a loading failure.',[['empty state',register.locator('.register-empty')]]);
  const week=locale==='en'?weekCalendarEn:weekCalendarTh,ops=locale==='en'?opsEn:opsTh;
  const meeting=readLocalSql(`select id from public.sessions where class_id='${k(11)}' order by starts_at limit 1;`);
  for(const role of ['admin','teacher'] as const){
   const ctx=role==='teacher'?await page.context().browser()!.newContext({...info.project.use,baseURL:`http://127.0.0.1:${process.env.PW_PORT||5181}` } as any):null;
   const screen=ctx?await ctx.newPage():page;
   try{
    if(ctx)await signIn(screen,locale,'demo.teacher.a@example.test');
    await screen.goto(role==='admin'?'/admin/calendar':'/teach/calendar');
    await screen.locator('.calendar-view-options').getByRole('button',{name:week.week,exact:true}).click();
    await screen.locator('.week-filters input[type=date]').fill('2028-07-10');
    const block=info.project.name==='phone'?screen.locator('.week-list-meeting').filter({hasText:'QA Mixed Visual'}):screen.locator(`.week-block[data-session-id="${meeting}"]`);
    await expect(block).toContainText(ops.mixedClass);if(info.project.name!=='phone')await revealInGrid([block]);
    await block.click();const dialog=screen.locator('dialog[open]');await expect(dialog).toContainText(ops.mixedHighest);
    await shot(screen,info,locale,role==='admin'?'11-admin-calendar':'12-teacher-calendar',role==='admin'?'11. Admin mixed meeting details':'12. Teacher mixed meeting details','Location: Calendar > Week > saved mixed meeting. Inspect: pay policy and shared room. Expected: saved highest policy is visible; individual move controls are unavailable for group members. Evidence scope: temporary synthetic fixtures.',[{label:'pay policy',loc:dialog.getByText(ops.mixedHighest,{exact:true})},{label:'group move explanation',loc:dialog.getByText(ops.mixedMove,{exact:true})}]);
   }finally{if(ctx)await ctx.close();}
  }
  await page.goto('/admin/class-database');await expect(page.locator('.register-list')).toBeVisible();
  let failRead=true;await page.route('**/rest/v1/classes?*',async route=>failRead?route.fulfill({status:503,json:{message:'Synthetic read failure'}}):route.continue());
  await page.locator('.register-actions').first().getByRole('button',{name:r.refresh,exact:true}).click();
  await expect(page.locator('.register-error')).toContainText(r.refreshError);
  await snap('13-retry-record','13. Class register recovers from a failed refresh','A deliberately failed read keeps the previous directory with an out-of-date warning. Retry restores the result and focus.',[['read failure and Retry',page.locator('.register-error')]]);
  failRead=false;await page.locator('.register-error').getByRole('button',{name:r.retry,exact:true}).click();
  await expect(page.locator('.register-error')).toHaveCount(0);await expect(page.locator('.register-heading h2')).toBeFocused();
  await page.unroute('**/rest/v1/classes?*');
 }finally{await page.close();cleanup();}
});
