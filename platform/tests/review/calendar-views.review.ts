import { test, expect, type Page, type TestInfo, type Locator } from '@playwright/test';
import { weekFixture, signIn, shot, text, weekPage, noHorizontalScroll, revealInGrid, bangkokDay, type Locale } from './calendar-review-helpers';
import { demoOrg, runLocalSql } from '../support/local-db';
import { pinAdminLook } from '../support/admin-look';
// The old admin look on purpose: Y3 made the new look the default (admin-default-home.spec.ts covers it).
test.beforeEach(({ page }) => pinAdminLook(page, 'off'));

// Owner's one-time QA exception, TEAM_CHAT 2026-10-06 21:32. Real synthetic demo reads.
// No existing row is changed. Exact-ID fixture cleanup runs even when an assertion fails.
// No booking, report or learning write through the browser. Dark mode is a labelled CSS-token check.
const scope = 'Evidence scope: local synthetic demo; live sign-in and RLS reads, temporary exact-ID rooms/classes/meetings removed after this test. Browser emulation, not physical devices.';
const black = async (loc: Locator) => {
  await expect(loc).toHaveAttribute('data-cancelled', 'true');
  expect(await loc.evaluate(el => getComputedStyle(el).backgroundColor)).toBe('rgb(0, 0, 0)');
};
const readableControl = async (loc: Locator) => {
  const contrast=await loc.evaluate(el=>{
    const style=getComputedStyle(el);
    const luminance=(value:string)=>value.match(/[\d.]+/g)!.slice(0,3).map(Number).map(v=>v/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4).reduce((sum,v,i)=>sum+v*[.2126,.7152,.0722][i],0);
    const a=luminance(style.color), b=luminance(style.backgroundColor);
    return (Math.max(a,b)+.05)/(Math.min(a,b)+.05);
  });
  expect(contrast,'calendar control text contrast').toBeGreaterThanOrEqual(4.5);
};
const snap = async (page: Page, info: TestInfo, locale: Locale, id: string, title: string, where: string, expected: string, keys: {loc: Locator; label: string}[]) => {
  // Capture-only return: rerun affected role scenarios while replacing only the
  // named image steps in the same source-tree pack. Assertions still all run.
  const only=process.env.REVIEW_ONLY_STEPS?.split(',');
  if(only && !only.includes(id)) return;
  await noHorizontalScroll(page, id);
  await shot(page, info, locale, id, title, `Location: ${where}. Inspect: ${keys.map(k => k.label).join(', ')}. Expected: ${expected}. ${scope}`, keys);
};
const cancel = (id: string) => runLocalSql(`update public.sessions set status='cancelled',cancel_reason='Synthetic review: room maintenance' where id='${id}';`);
const dateCell = (page: Page, date: string) => page.locator('.calendar-date').filter({has:page.locator(`time[datetime="${date}"]`)});

for (const locale of ['en','th'] as const) {
  for (const role of ['admin','teacher'] as const) test(`${locale} ${role} Day Month Week and date pickers`, async ({page}, info) => {
    test.skip(process.env.REVIEW_TOPIC !== 'calendar-views'); test.setTimeout(180_000);
    const f=weekFixture(info,locale), t=text(locale), w=weekPage(page,t,f), base=role==='admin'?'/admin':'/teach';
    const offset=role==='admin'?'0':'1';
    f.cleanup();
    try {
      f.create(); cancel(f.id('iso'));
      await signIn(page,locale,`demo.${role}.a@example.test`);
      const count=role==='admin'?17:8;
      await w.openWeek(base,f.days[1],count);
      const legend=page.locator('.calendar-legend').first();
      await expect(legend.locator('li')).toHaveCount(6);
      await expect(legend.locator('i').first()).toHaveCSS('width','20px');
      await expect(w.block('On').locator('.calendar-branch-label')).not.toBeEmpty();
      await expect(w.block('On')).toHaveAttribute('data-branch','online');
      await black(w.block('iso'));
      if(role==='teacher') { await expect(w.block('m90')).toHaveCount(0); await expect(w.block('TZ')).toHaveCount(0); }
      if(w.wide()) {
        await revealInGrid([w.block('m60'),w.block('iso')]);
        const h=await w.block('m60').evaluate(el=>el.getBoundingClientRect().height);
        expect(h).toBeCloseTo(90,0);
        const fits=await w.block('m60').evaluate(el=>{
          const bottom=el.getBoundingClientRect().bottom;
          return [...el.querySelectorAll('.calendar-branch-label,.week-block-content > strong,.week-block-time')].every(child=>child.getBoundingClientRect().bottom<=bottom);
        });
        expect(fits,'branch, class and clock fit the 60-minute block').toBe(true);
      }
      await snap(page,info,locale,`${offset}1-week`,`${role}: Week`,`${base}/calendar → Week, ${f.days[1]}`,
        'Stronger branch and Online tints with solid named bands, six large labelled legend swatches, cancelled class black with a word/icon; true-duration grid on PC/tablet and a day list on phone; teacher only sees own meetings',
        [{loc:legend,label:'branch and cancellation legend'},{loc:w.row('iso'),label:'black cancelled 12:00 class'}]);
      await w.viewButton(t.week.day).click();
      const rows=page.locator('.dense-day-session'), cancelled=rows.filter({hasText:'12:00'});
      await expect(rows).toHaveCount(role==='admin'?4:2); await black(cancelled);
      const dayGrid=page.locator('[data-day-only] .week-time-grid');
      await expect(dayGrid).toBeVisible(); await expect(dayGrid.locator('.week-day-column')).toHaveCount(1);
      await expect(dayGrid.locator('.week-block')).toHaveCount(role==='admin'?4:2);
      await expect(dayGrid.locator(`[data-session-id="${f.id('m60')}"]`)).toHaveCSS('height','90px');
      await black(dayGrid.locator(`[data-session-id="${f.id('iso')}"]`));
      await snap(page,info,locale,`${offset}2-day`,`${role}: Day`,`${base}/calendar → Day, ${f.days[1]}`,
        'Week-style single-day timetable at every viewport, true-duration side-by-side blocks, readable list and resource lanes; black cancellation',
        [{loc:dayGrid.locator(`[data-session-id="${f.id('m60')}"]`),label:'Day timetable block'},{loc:rows.first(),label:'first class and status'},{loc:cancelled,label:'cancelled class'}]);
      await w.viewButton(t.week.month).click();
      const cell=dateCell(page,f.days[1]);
      await expect(cell).toContainText(role==='admin'?'4':'2');
      await expect(cell).toHaveAttribute('aria-label',new RegExp(t.week.cancelled));
      await expect(cell.locator('.calendar-cancelled-count')).toBeVisible();
      await snap(page,info,locale,`${offset}3-month`,`${role}: Month`,`${base}/calendar → Month, ${f.days[1]}`,
        'Full-width Month board with strongly coloured, branch-labelled Week-style class blocks and at most three per day; View all or the date opens the complete Day timetable; cancelled count remains visible',
        [{loc:page.locator('.session-calendar .calendar-heading'),label:'month navigation'},{loc:cell.locator('..'),label:'day cell with class blocks and overflow'}]);
      await cell.focus(); await page.keyboard.press('Enter');
      await expect(page.locator('.calendar-day-controls input')).toBeFocused();
      await expect(page.locator('[data-day-only] .week-time-grid')).toBeVisible();
      await w.viewButton(t.week.month).click(); await cell.focus();
      await page.locator('html').evaluate(el=>el.setAttribute('data-theme','dark'));
      await readableControl(page.locator('.dense-day-total'));
      await readableControl(page.locator('.day-view-switch [aria-pressed=true]'));
      await readableControl(page.locator('.calendar-view-options [aria-pressed=true]'));
      await expect(cell.locator('.calendar-cancelled-count')).toBeVisible();
      await snap(page,info,locale,`${offset}4-dark`,`${role}: dark palette`,`${base}/calendar → Month; review-only dark token override`,
        'Dark surfaces preserve readable branch labels, black cancellation and visible keyboard focus; staff have no theme-setting control yet',
        [{loc:cell.locator('..'),label:'focused selected date and class blocks'}]);
      await page.locator('html').evaluate(el=>el.removeAttribute('data-theme'));
      if(role==='admin' && info.project.name==='desktop') {
        await page.setViewportSize({width:2560,height:1440});
        await w.viewButton(t.week.week).click(); await revealInGrid([w.block('m60')]);
        await snap(page,info,locale,'08-wide-2560','Admin: wide monitor','/admin/calendar → Week at 2560px',
          'Week grid, shared legend and readable class list use the available space',
          [{loc:page.locator('.week-toolbar'),label:'week toolbar'},{loc:legend,label:'colour legend'},{loc:w.block('m60'),label:'class block'}]);
        await page.setViewportSize({width:1440,height:900});
      }
      await page.goto(`${base}/logs`);
      const picker=page.locator('.report-workspace .session-calendar');
      await expect(picker).toBeVisible(); await expect(picker.locator('.calendar-legend li')).toHaveCount(6);
      await snap(page,info,locale,`${offset}5-log-picker`,`${role}: teaching-log date picker`,`${base}/logs`,
        'The small picker uses the same six-item branch/cancellation legend and date controls; no report is submitted',
        [{loc:picker.locator('.calendar-heading'),label:'picker heading'},{loc:picker.locator('.calendar-legend'),label:'shared calendar legend'},{loc:picker.locator('.calendar-date').first(),label:'date selection'}]);
      await page.goto(`${base}/logs?extra=today`);
      await page.locator('.report-custom-form details').filter({has:page.locator('.session-calendar')}).locator('summary').click();
      const urgent=page.locator('.report-custom-form .session-calendar');
      await expect(urgent).toBeVisible(); await expect(urgent.locator('.calendar-legend li')).toHaveCount(6);
      await snap(page,info,locale,`${offset}6-urgent-picker`,`${role}: urgent class picker`,`${base}/logs?extra=today`,
        'Urgent-class date picker shares the palette and legend; this check does not create a class or booking',
        [{loc:urgent.locator('.calendar-heading'),label:'urgent date picker'},{loc:urgent.locator('.calendar-legend'),label:'branch and cancelled legend'}]);
      if(role==='admin') {
        await page.goto('/admin/calendar');
        const irregular=page.locator('.irregular-booking'); await irregular.locator('summary').click();
        await irregular.locator(':scope > label select').selectOption(f.classes.a.id);
        const small=irregular.locator('.session-calendar'); await expect(small).toBeVisible();
        await expect(small.locator('.calendar-legend li')).toHaveCount(6);
        await snap(page,info,locale,'07-irregular-picker','Admin: irregular booking picker','/admin/calendar → irregular booking',
          'Multi-date picker shares the palette; selection adds a local draft row only and can be toggled off',
          [{loc:small.locator('.calendar-heading'),label:'booking date picker'},{loc:small.locator('.calendar-legend'),label:'shared legend'}]);
        const first=small.locator('.calendar-date').first(); await first.click(); await expect(first).toHaveAttribute('aria-pressed','true');
        await first.click(); await expect(first).toHaveAttribute('aria-pressed','false');
      }
      await page.goto('/learn/schedule'); await expect(page.locator('.student-schedule')).toHaveCount(0);
    } finally { f.cleanup(); }
  });

  for (const role of ['parent','student'] as const) test(`${locale} ${role} schedule Week Month privacy and responsive states`, async ({page},info) => {
    test.skip(process.env.REVIEW_TOPIC !== 'calendar-views'); test.setTimeout(180_000);
    const f=weekFixture(info,locale), offset=role==='parent'?'2':'3'; f.cleanup();
    try {
      f.create(); cancel(f.id('iso'));
      runLocalSql(`insert into public.class_members(org_id,class_id,student_id) values ${['a','b','c','d'].flatMap(key=>['00000000-0000-4000-8000-000000000004','00000000-0000-4000-8000-000000000005'].map(student=>`('${demoOrg}','${f.classes[key as keyof typeof f.classes].id}','${student}')`)).join(',')};`);
      const selectedColumns:string[]=[], visibleIds=new Set<string>();
      page.on('response',async response=>{
        const url=new URL(response.url()); if(!url.pathname.endsWith('/rest/v1/sessions')) return;
        selectedColumns.push(url.searchParams.get('select')??'');
        try { const rows=await response.json(); if(Array.isArray(rows)) rows.forEach(row=>visibleIds.add(row.id)); } catch {}
      });
      await signIn(page,locale,role==='student'?'demo.student.ready':'demo.parent.a@example.test');
      if(role==='student') await page.goto('/learn/schedule');
      const cal=page.locator('#family-calendar'); await expect(cal).toBeVisible();
      const modes=cal.locator('.sched-view button'); await expect(modes.nth(role==='parent'?1:0)).toHaveAttribute('aria-pressed','true');
      await modes.nth(0).click();
      const today=new Date(`${bangkokDay(0)}T00:00:00Z`); const sunday=today.getTime()-today.getUTCDay()*86400_000;
      const steps=Math.round((Date.parse(`${f.days[0]}T00:00:00Z`)-sunday)/(7*86400_000));
      for(let i=0;i<steps;i++) await cal.locator('.fam-calendar-nav').nth(1).click();
      const list=cal.locator('.sched-list button').filter({hasText:'Review Week'});
      await expect(list).toHaveCount(15);
      const cancelled=list.filter({hasText:'12:00–13:00'}); await black(cancelled);
      await expect(cal.locator('.calendar-legend li')).toHaveCount(6);
      await expect(list.filter({hasText:f.classes.d.name})).toHaveAttribute('data-branch','online');
      expect(visibleIds.has(f.id('Q')),'unlinked archived class never returned by RLS').toBe(false);
      expect(visibleIds.has(f.id('TZ')),'unlinked active class never returned by RLS').toBe(false);
      if(role==='student') expect(selectedColumns.every(c=>!c.includes('cancel_reason')),'learner never requests free-text reason').toBe(true);
      const width=await cal.evaluate(el=>el.clientWidth);
      if(width<620) await expect(cal.locator('.sched-grid')).toBeHidden(); else {
        await expect(cal.locator('.sched-grid')).toBeVisible();
        expect(await cal.locator('.sched-block').first().getAttribute('tabindex')).toBe('-1');
      }
      for(const button of await list.all()) expect((await button.boundingBox())!.height).toBeGreaterThanOrEqual(44);
      await snap(page,info,locale,`${offset}1-week`,`${role}: Week schedule`,`${role==='student'?'/learn/schedule':'/family'} → Week, ${f.days[1]}`,
        'Own linked classes only; stronger branch/Online colours and named bands and black cancelled class; narrow calendar shows a readable list, wide learner calendar also shows a duration grid',
        [{loc:cal.locator('.calendar-legend'),label:'six-item legend'},{loc:cancelled,label:'cancelled class in the week list'}]);
      if(role==='student' && info.project.name==='desktop') await snap(page,info,locale,'37-duration-grid','Student: duration grid','/learn/schedule → Week',
        'Seven day columns and proportionate 60/90/120 minute blocks; the grid is mouse-only and the list provides one keyboard stop per meeting',
        [{loc:cal.locator('.sched-grid .sched-head'),label:'seven-day header'},{loc:cal.locator('.sched-block').first(),label:'first proportionate class block'}]);
      await cancelled.focus(); await page.keyboard.press('Enter');
      const dialog=page.locator('.fam-calendar-dialog'); await expect(dialog).toBeVisible();
      if(role==='parent') await expect(dialog).toContainText('Synthetic review: room maintenance');
      else await expect(dialog).not.toContainText('Synthetic review: room maintenance');
      await snap(page,info,locale,`${offset}2-details`,`${role}: cancelled class details`,'selected cancelled class → details',
        role==='parent'?'Parent can read the synthetic cancellation reason, date, duration and cancelled status':'Learner sees date, duration and cancelled status; no staff cancellation-reason row is requested or displayed',
        [{loc:dialog,label:'class heading and meeting details'}]);
      await page.keyboard.press('Escape'); await expect(dialog).toBeHidden(); await expect(cancelled).toBeFocused();
      await modes.nth(1).click();
      // A week can span two months. Month keeps the anchor weekday, so explicitly
      // navigate to the month containing the Monday cancellation under inspection.
      if(bangkokDay(steps*7).slice(0,7)!==f.days[1].slice(0,7)) await cal.locator('.fam-calendar-nav').first().click();
      const monthCancelled=cal.locator('.fam-calendar-list [data-cancelled=true]').first(); await black(monthCancelled);
      await snap(page,info,locale,`${offset}3-month`,`${role}: Month schedule`,'same calendar → Month',
        'Same branch palette and black cancellation; large month-list buttons remain usable on phones',
        [{loc:cal.locator('.fam-calendar-bar'),label:'month controls'},{loc:monthCancelled,label:'cancelled class in month list'}]);
      await page.locator('html').evaluate(el=>el.setAttribute('data-theme','dark'));
      await black(monthCancelled);
      await snap(page,info,locale,`${offset}4-dark`,`${role}: dark calendar`,'Month with review-only dark token override',
        'Black cancellation and branch colours stay readable on dark surfaces; no profile setting is changed',
        [{loc:monthCancelled,label:'dark-theme cancelled class'}]);
      await page.locator('html').evaluate(el=>el.removeAttribute('data-theme'));
      let fail=true;
      await page.route('**/rest/v1/sessions?**',route=>fail?route.fulfill({status:503,json:{message:'Synthetic review outage'}}):route.continue());
      await modes.nth(0).click(); await cal.locator('.fam-calendar-nav').nth(1).click();
      await expect(cal.locator('[role=alert]')).toBeVisible({timeout:20000});
      await snap(page,info,locale,`${offset}5-retry`,`${role}: recoverable read failure`,'Week → next week; simulated session-read failure',
        'A clear translated error and Retry replace stale schedule content; this failure is injected only into the browser response',
        [{loc:cal.locator('[role=alert]'),label:'error and Retry'}]);
      fail=false; await cal.locator('[role=alert] button').click(); await expect(cal.locator('[role=alert]')).toHaveCount(0);
      await page.unroute('**/rest/v1/sessions?**');
      if(info.project.name==='phone') {
        await page.setViewportSize({width:320,height:844}); await noHorizontalScroll(page,'320px schedule');
        await snap(page,info,locale,`${offset}6-phone-320`,`${role}: narrow phone`,'schedule at 320px width',
          'Navigation and calendar controls remain within the page with no horizontal overflow',
          [{loc:cal.locator('.sched-view'),label:'Week/Month controls'},{loc:cal.locator('.calendar-legend'),label:'wrapping legend'}]);
      }
    } finally { f.cleanup(); }
  });
}
