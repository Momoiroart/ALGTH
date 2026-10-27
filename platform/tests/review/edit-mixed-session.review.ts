import {test,expect} from '@playwright/test';
import {demoOrg,runLocalSql,readLocalSql} from '../support/local-db';
import {shot,signIn,revealInGrid} from './calendar-review-helpers';
import {weekCalendarEn} from '../../apps/web/src/i18n/week-calendar.en';
import {weekCalendarTh} from '../../apps/web/src/i18n/week-calendar.th';
import {sessionEditEn} from '../../apps/web/src/i18n/session-edit.en';
import {sessionEditTh} from '../../apps/web/src/i18n/session-edit.th';
import { pinAdminLook } from '../support/admin-look';
// The old admin look on purpose: Y3 made the new look the default (admin-default-home.spec.ts covers it).
test.beforeEach(({ page }) => pinAdminLook(page, 'off'));

// Owner-authorized local QA, exclusive window; exact synthetic IDs, no seeded learning writes.
const k=(n:number)=>`8f070000-0000-4000-8000-${String(n).padStart(12,'0')}`;
const teacher='00000000-0000-4000-8000-000000000002';
function seed(){
 expect(readLocalSql(`select count(*) from public.classes where id='${k(10)}';`)).toBe('0');
 runLocalSql(`insert into public.rooms(id,org_id,name,branch,allow_shared) values
 ('${k(20)}','${demoOrg}','QA Edit Samyan','Samyan',false),('${k(21)}','${demoOrg}','QA Edit Pinklao','Pinklao',false);
 insert into public.classes(id,org_id,name,teacher_id,status,branch,starts_on) values
 ('${k(10)}','${demoOrg}','QA Edit Python','${teacher}','active','Samyan','2028-07-01'),
 ('${k(11)}','${demoOrg}','QA Edit Visual','${teacher}','active','Samyan','2028-07-01'),
 ('${k(12)}','${demoOrg}','QA Edit Travel','${teacher}','active','Pinklao','2028-07-01'),
 ('${k(13)}','${demoOrg}','QA Edit Archived','${teacher}','archived','Samyan','2020-01-01');
 insert into public.sessions(id,org_id,class_id,room_id,teacher_id,starts_at,ends_at,pay_kind,course_levels) values
 ('${k(30)}','${demoOrg}','${k(10)}','${k(20)}','${teacher}','2028-07-10 09:00+07','2028-07-10 10:30+07','regular','{python-start}'),
 ('${k(31)}','${demoOrg}','${k(11)}','${k(20)}','${teacher}','2028-07-10 13:00+07','2028-07-10 14:30+07','regular','{python-start}'),
 ('${k(32)}','${demoOrg}','${k(12)}','${k(21)}','${teacher}','2028-07-12 09:00+07','2028-07-12 10:00+07','regular','{python-start}');`);
}
function cleanup(){runLocalSql(`
 create temporary table owned_classes as select id from public.classes where id in ('${k(10)}','${k(11)}','${k(12)}','${k(13)}') ;
 do $$ begin if exists(select 1 from public.classes where id in(select id from owned_classes) and (org_id<>'${demoOrg}' or name not like 'QA Edit %')) then raise exception 'Fixture identity mismatch'; end if; end $$;
 -- Append-only synthetic audit events remain; remove only fixture domain rows.
 delete from public.session_booking_batches where org_id='${demoOrg}' and (payload->>'session') in('${k(31)}');
 delete from public.sessions where org_id='${demoOrg}' and class_id in(select id from owned_classes);
 delete from public.classes where org_id='${demoOrg}' and id in(select id from owned_classes);
 delete from public.rooms where org_id='${demoOrg}' and id in('${k(20)}','${k(21)}');
`);}
for(const locale of ['en','th'] as const) test(`edit into mixed class and clear labels ${locale}`,async({page},info)=>{
 test.setTimeout(180000);seed();page.setDefaultTimeout(15000);
 const c=locale==='en'?sessionEditEn:sessionEditTh,w=locale==='en'?weekCalendarEn:weekCalendarTh;
 const snap=async(id:string,title:string,check:string,keys:[string,any][])=>{
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);
  await shot(page,info,locale,id,title,'Location: Admin or teacher Calendar. Inspect: '+title+'. Expected: '+check+' Evidence scope: actual local synthetic fixtures, exact-ID cleanup; step 4 deliberately drops one saved response.',keys.map(([label,loc])=>({label,loc})));
 };
 const open=async(id:string,role='admin')=>{
  await page.goto(role==='admin'?'/admin/calendar':'/teach/calendar');
  await page.locator('.calendar-view-options').getByRole('button',{name:w.week,exact:true}).click();
  await page.locator('.week-filters input[type=date]').fill('2028-07-10');
  const block=info.project.name==='phone'?page.locator('.week-list-meeting').filter({hasText:id===k(31)?'QA Edit Visual':'QA Edit Python'}):page.locator(`.week-block[data-session-id="${id}"]`);
  if(info.project.name!=='phone')await revealInGrid([block]);await block.click();return page.locator('dialog[open]');
 };
 try{
  await signIn(page,locale,'demo.admin.a@example.test');let dialog=await open(k(31));
  const edit=dialog.locator('.session-edit');await edit.locator('summary').click();
  await edit.locator('[name=start]').fill('2028-07-10T09:30');await edit.locator('[name=end]').fill('2028-07-10T11:00');
  await edit.getByRole('button',{name:c.check,exact:true}).click();await expect(edit.locator('.session-edit-feedback li')).toHaveCount(2);
  await expect(edit.getByRole('button',{name:c.save,exact:true})).toHaveCount(0);
  await snap('01-conflict','1. Ordinary overlap remains blocked','Same teacher and private room conflicts need separate explicit approvals. Nothing has moved.',[['conflicts',edit.locator('.session-edit-feedback')]]);
  await edit.getByRole('button',{name:c.edit,exact:true}).click();await edit.locator('[name=shareRoom]').check();await edit.locator('[name=mixedPay]').selectOption('highest');
  await snap('02-choices','2. Explicit mixed and sharing choices','Sharing applies only to this meeting; highest once is separate from room sharing.',[['room sharing',edit.locator('.session-edit-options .ops-check')],['mixed pay',edit.locator('select[name=mixedPay]')]]);
  await edit.getByRole('button',{name:c.check,exact:true}).click();await expect(edit.locator('.session-edit-feedback')).toContainText(c.ready);await expect(edit.locator('.session-edit-feedback')).toContainText('QA Edit Python');
  await snap('03-preview','3. Review partial overlap before saving','The existing Python meeting is named and highest-once policy shown. The edit keeps the selected meeting identity.',[['ready preview',edit.locator('.session-edit-feedback')],['save',edit.getByRole('button',{name:c.save,exact:true})]]);
  let lost=false;await page.route('**/rest/v1/rpc/save_session_edit',async route=>{if(!lost){lost=true;await route.fetch();await route.abort('failed');}else await route.continue();});
  await edit.getByRole('button',{name:c.save,exact:true}).click();await expect(edit.locator('.session-edit-feedback')).toContainText(c.uncertain);
  await expect(edit.locator('[name=start]')).toBeDisabled();await expect(dialog.locator(':scope > header > button')).toBeDisabled();
  await snap('04-retry','4. Lost reply preserves the checked save','The server committed but this test drops the reply. Fields and Close lock; retry uses the same receipt and creates no duplicate.',[['retry feedback',edit.locator('.session-edit-feedback')],['retry',edit.getByRole('button',{name:c.retry,exact:true})]]);
  await edit.getByRole('button',{name:c.retry,exact:true}).click();await expect(page.locator('dialog[open]')).toHaveCount(0);await page.unroute('**/rest/v1/rpc/save_session_edit');
  expect(readLocalSql(`select count(*) from public.sessions where class_id='${k(11)}';`)).toBe('1');
  expect(readLocalSql(`select room_shared||'|'||mixed_pay_mode from public.sessions where id='${k(31)}';`)).toBe('true|highest');
  expect(readLocalSql(`select count(*) from public.rooms where id='${k(20)}' and allow_shared;`)).toBe('0');
  dialog=await open(k(31));await expect(dialog.locator('.calendar-booking-notice[data-booking=mixed]')).toContainText(c.mixedNotice);await expect(dialog.locator('.calendar-booking-notice[data-booking=shared]')).toContainText(c.sharedNotice);
  await snap('05-details','5. Prominent saved mixed and sharing notices','Purple Mixed class states the pay choice. Teal Shared room states its scope. Labels and icons carry meaning together.',[['mixed notice',dialog.locator('.calendar-booking-notice[data-booking=mixed]')],['shared notice',dialog.locator('.calendar-booking-notice[data-booking=shared]')]]);
  await dialog.locator(':scope > header > button').click();const block=info.project.name==='phone'?page.locator('.week-list-meeting').filter({hasText:'QA Edit Visual'}):page.locator(`.week-block[data-session-id="${k(31)}"]`);if(info.project.name!=='phone')await revealInGrid([block]);
  await expect(block.locator('[data-booking=mixed]:not(.week-booking-markers *)')).toContainText(c.highestBadge);await expect(block.locator('[data-booking=shared]:not(.week-booking-markers *)')).toContainText(c.sharedNotice);
  await snap('06-week','6. Week meeting badges','Persistent purple mixed and teal shared icons remain on compact blocks; the selected-day list shows full pay and sharing words.',info.project.name==='phone'?[['saved meeting',block]]:[['persistent grid indicators',block.locator('.week-booking-markers')],['full policy labels',page.locator('.week-list-meeting').filter({hasText:'QA Edit Visual'})]]);
  await page.locator('.calendar-view-options').getByRole('button',{name:w.month,exact:true}).click();await page.locator('.calendar-month-control input').fill('2028-07');
  const monthCard=page.locator('.calendar-session').filter({hasText:'QA Edit Visual'});
  await expect(monthCard.locator('[data-booking=mixed]')).toContainText(c.highestBadge);
  await snap('07-month','7. Month uses the same badges','Mixed and shared labels remain visible on the saved Month block.',[['Month card',monthCard]]);
  await page.locator('.calendar-view-options').getByRole('button',{name:w.day,exact:true}).click();
  await page.locator('.calendar-day-controls input[type=date]').fill('2028-07-10');
  const dayCard=page.locator('.dense-day-session').filter({hasText:'QA Edit Visual'});
  await snap('08-day','8. Day uses the same badges','Mixed highest once and Shared room are visible in the Day calendar.',[['Day card',dayCard]]);
  await page.context().clearCookies();await page.evaluate(()=>localStorage.clear());await signIn(page,locale,'demo.teacher.a@example.test');dialog=await open(k(31),'teacher');
  await expect(dialog.locator('.session-edit')).toHaveCount(0);
  await snap('09-teacher','9. Teacher sees the saved policy','Teacher can see the mixed-pay and shared-room notices, but cannot approve admin edits.',[['mixed notice',dialog.locator('.calendar-booking-notice[data-booking=mixed]')],['shared notice',dialog.locator('.calendar-booking-notice[data-booking=shared]')]]);
 }finally{await page.close();cleanup();}
});
