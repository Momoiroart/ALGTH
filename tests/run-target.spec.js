import {openLesson,closePanels,showCode,showPane,openPanel} from './workbench-helpers.js';
import {test,expect} from '@playwright/test';
import {readFile} from 'node:fs/promises';
import AxeBuilder from '@axe-core/playwright';
test.setTimeout(90000);
const editor=page=>page.getByRole('textbox',{name:'Python code editor'});
const guide=page=>page.getByRole('region',{name:'Robot upload guide',exact:true});
async function choose(page,name){if(await page.locator('.minimal-workbench').count())await openPanel(page,'Tools');await page.getByRole('radio',{name,exact:true}).check();await closePanels(page);}

test('run destination preserves code and valid results; robot export and shortcut never imply upload',async({page,context})=>{
  await context.grantPermissions(['clipboard-read','clipboard-write']);
  await page.goto('/lesson?id=hello-robot');await showCode(page);
  await openPanel(page,'Tools');await expect(page.getByRole('radio',{name:'Web simulator',exact:true})).toBeChecked();await closePanels(page);
  const progress=await page.evaluate(()=>localStorage.getItem('momoiro.progress.v1'));
  const code='print(6 * 7)\nprint_data("Destination test")';await editor(page).fill(code);await page.keyboard.press('Escape');
  await page.getByRole('button',{name:'Run code',exact:true}).click();
  await expect(page.getByText('Run finished',{exact:true})).toBeVisible({timeout:45000});
  await expect(page.getByRole('region',{name:'Python output',exact:true})).toHaveText('42');
  await editor(page).evaluate(el=>el.dataset.qaIdentity='same-editor');
  await choose(page,'Real robot');await expect(guide(page)).toBeVisible();
  await expect(editor(page)).toHaveAttribute('data-qa-identity','same-editor');
  await expect(editor(page)).toContainText('Destination test');
  await expect(guide(page)).toContainText('Not uploaded');
  await expect(page.getByRole('region',{name:'Robot playground',exact:true})).toHaveCount(0);
  const requests=[];page.on('request',r=>{if(r.url().includes('/python/'))requests.push(r.url());});
  await editor(page).focus();await page.keyboard.press('ControlOrMeta+Enter');
  await expect(guide(page)).toBeFocused();
  await expect(page.getByRole('button',{name:'Stop',exact:true})).toHaveCount(0);
  expect(requests).toEqual([]);
  await guide(page).getByRole('button',{name:'Copy for Walnut',exact:true}).click();
  expect((await page.evaluate(()=>navigator.clipboard.readText())).replace(/\r\n/g,'\n')).toBe(code);
  const event=page.waitForEvent('download');await guide(page).getByRole('button',{name:'Download for Walnut',exact:true}).click();
  const file=await event;expect(await readFile(await file.path(),'utf8')).toBe(code);
  await expect(guide(page)).toContainText('Not uploaded');
  expect(await page.evaluate(()=>localStorage.getItem('momoiro.progress.v1'))).toBe(progress);
  await choose(page,'Web simulator');
  await expect(page.getByRole('region',{name:'Python output',exact:true})).toHaveText('42');
  await expect(editor(page)).toHaveAttribute('data-qa-identity','same-editor');
  await choose(page,'Real robot');
  await page.getByRole('button',{name:'Prepare for robot',exact:true}).click();
  await expect(guide(page)).toBeFocused();
});

test('switching to robot during Python startup cancels that job and permits a fresh simulation',async({page})=>{
  let release;const gate=new Promise(resolve=>release=resolve);let intercepted;const seen=new Promise(resolve=>intercepted=resolve);
  // Delay the actual local runtime request, without fabricating Python or hardware results.
  await page.route('**/python/pyodide.mjs',async route=>{intercepted();await gate;await route.continue().catch(()=>{});});
  await page.goto('/studio?id=hello-robot');await editor(page).fill('print("Recovered")');await page.keyboard.press('Escape');
  await page.getByRole('button',{name:'Run code',exact:true}).click();await seen;
  await choose(page,'Real robot');await expect(guide(page)).toBeVisible();release();
  await page.unroute('**/python/pyodide.mjs');await choose(page,'Web simulator');
  await expect(page.getByRole('button',{name:'Run code',exact:true})).toBeVisible();
  await expect(page.getByRole('button',{name:'Stop',exact:true})).toHaveCount(0);
  await page.getByRole('button',{name:'Run code',exact:true}).click();
  await expect(page.getByText('Run finished',{exact:true})).toBeVisible({timeout:45000});
  await expect(page.getByRole('region',{name:'Python output',exact:true})).toHaveText('Recovered');
});

for(const [theme,width,height] of [['Ocean',375,812],['Berry',810,1080]]){
  test(`${theme} robot destination fits ${width}px and passes accessibility`,async({page})=>{
    await page.setViewportSize({width,height});await page.goto('/lesson?id=hello-robot');
    await page.getByRole('button',{name:'Choose your theme'}).click();await page.getByRole('dialog').getByRole('button',{name:theme,exact:true}).click();await page.keyboard.press('Escape');
    await showCode(page);await choose(page,'Real robot');await showPane(page,'Robot');
    await expect(guide(page)).toBeVisible();await expect(guide(page).getByRole('heading',{name:'Upload through Walnut',exact:true})).toBeVisible();
    expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);
    expect((await new AxeBuilder({page}).withTags(['wcag2a','wcag2aa','wcag21aa']).analyze()).violations).toEqual([]);
  });
}
