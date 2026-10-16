import { test, expect } from '@playwright/test';
import { mkdirSync, writeFileSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { createHash } from 'node:crypto';
import { capture } from './support';
import { mockIslandWorld, SCOPE } from './island-world-r7-mocks';
import { revealSignIn } from '../support/sign-in';
import { studentEn } from '../../apps/web/src/i18n/student.en';
import { studentTh } from '../../apps/web/src/i18n/student.th';

const BASE = 'http://127.0.0.1:5231';
const modulePicker = process.env.REVIEW_TOPIC === 'module-map-navigation';
for (const locale of ['en', 'th'] as const) test(`course map navigation ${locale}`, async ({page, context}, info) => {
  test.skip(!['course-map-navigation','module-map-navigation'].includes(process.env.REVIEW_TOPIC ?? '')); test.setTimeout(120000);
  const dir = process.env.REVIEW_DIR!, t = locale === 'en' ? studentEn : studentTh;
  mkdirSync(dir, {recursive:true}); await mockIslandWorld(context, locale);
  const errors: string[] = []; page.on('pageerror', e => errors.push(String(e)));
  await page.emulateMedia({reducedMotion:'reduce'});
  const response = await page.goto(BASE+'/login?look=cel');
  const hash = (b: Buffer) => createHash('sha256').update(b).digest('hex');
  expect(hash(await response!.body())).toBe(hash(readFileSync('apps/web/dist/index.html')));
  await revealSignIn(page); await page.locator('#login-identifier').fill('demo.student.ready');
  await page.locator('#login-password').fill('LocalDemo!2026'); await page.locator('form .auth-primary').click();
  await expect(page).toHaveURL(/\/learn$/); await page.keyboard.press('Escape');
  await page.goto(BASE+'/learn/courses'); await page.emulateMedia({reducedMotion:'no-preference'});
  if(modulePicker) await page.locator('.course-chart-direct').last().click();
  const chart = page.locator(modulePicker ? '.module-navigation-chart' : '.course-chart'), canvas = chart.locator('.course-map-canvas');
  await expect(canvas).toHaveAttribute('data-ready','true',{timeout:45000});
  await chart.locator('.module-voyage-toolbar button[aria-pressed]').click();
  await canvas.evaluate(el => el.scrollIntoView({block:'start',behavior:'instant'}));
  const shot = async (id:string, title:string) => {
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth+1)).toBe(true);
    await capture(page,info,{id:id+'-'+locale,title,check:'Move/Rotate controls stay readable; islands retain the approved cel look. '+SCOPE,fullPage:false});
  };
  await expect(chart.locator('.module-voyage-markers button')).toHaveCount(modulePicker ? 3 : 2);
  await expect(chart.locator('.voyage-drag-hint')).toContainText(t.seaMapHint);
  await expect(canvas).toHaveCSS('touch-action','pan-y');
  let touchScroll = false;
  if(info.project.name !== 'desktop') {
    const touch = await context.newCDPSession(page), rect = (await canvas.boundingBox())!;
    const before = await page.evaluate(() => scrollY);
    const x = rect.x + rect.width*.5, y = Math.min(rect.y+rect.height*.6, 600);
    await touch.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]});
    for(let i=1;i<=8;i++) {
      await touch.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x,y:y-i*15}]});
      await page.waitForTimeout(20);
    }
    await touch.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
    await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(before+30);
    touchScroll = true; await touch.detach();
    await canvas.evaluate(el => el.scrollIntoView({block:'start',behavior:'instant'}));
    await chart.getByRole('button',{name:t.voyageReset,exact:true}).click();
  }
  await shot('01-overview',modulePicker ? 'Module island map' : 'Course sea map');
  const marker = chart.locator('.module-voyage-markers button').first();
  const initial = await marker.getAttribute('style');
  const box = (await canvas.boundingBox())!;
  await page.mouse.move(box.x+box.width*.5,box.y+box.height*.45);
  await page.mouse.down(); await page.mouse.move(box.x+box.width*.57,box.y+box.height*.41,{steps:8}); await page.mouse.up();
  await expect.poll(() => marker.getAttribute('style')).not.toBe(initial);
  await shot('02-pan','Drag moves the map');
  await chart.getByRole('button',{name:t.voyageReset,exact:true}).click();
  await expect(marker).toHaveAttribute('style',initial!);
  await chart.getByRole('button',{name:t.mapRotate,exact:true}).click();
  await expect(chart.getByRole('button',{name:t.mapRotate,exact:true})).toHaveAttribute('aria-pressed','true');
  for(let i=0;i<8;i++) await chart.getByRole('button',{name:t.voyageRight,exact:true}).click();
  if(!modulePicker) {
    await expect(chart.locator('.sea-map-columns')).toBeHidden();
    const compassAngle = await chart.locator('.sea-map-compass').evaluate(el => Number((el as SVGElement).style.transform.match(/rotate\(([-\d.]+)rad\)/)?.[1]));
    expect(compassAngle).toBeCloseTo(1.6, 2);
  }
  await shot('03-rotate','Rotate beyond the previous limit');
  await chart.getByRole('button',{name:t.voyageReset,exact:true}).click();
  await expect(marker).toHaveAttribute('style',initial!);
  await marker.click(); await expect(chart.locator('.sea-map-sail')).toBeVisible();
  await chart.locator('.sea-map-sail').click(); await expect(chart.locator('.module-enter')).toBeVisible();
  await shot('04-arrival','Choose an island and arrive');
  expect(errors).toEqual([]);
  writeFileSync(join(dir,`result-${info.project.name}-${locale}.json`),JSON.stringify({head:process.env.GATE_HEAD,scope:SCOPE,errors,pan:true,rotation:true,reset:true,arrival:true,emulatedTouchScroll:touchScroll,physicalTouch:false},null,2));
});
