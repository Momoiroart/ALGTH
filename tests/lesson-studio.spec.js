import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

test.setTimeout(90000);
const workspace = page => page.getByRole('region', { name:'Lesson code workspace',exact:true });
const editor = page => workspace(page).getByRole('textbox',{name:'Python code editor'});
const draft = page => page.evaluate(()=>JSON.parse(localStorage.getItem('momoiro.code.v1')||'{}'));
async function useCode(page,code){await page.getByRole('button',{name:'Try code here',exact:true}).click();await editor(page).fill(code);await page.keyboard.press('Escape');}

test('lesson runs real Python in place while keeping instructions and current step',async({page})=>{
  await page.setViewportSize({width:1440,height:1000});
  await page.goto('/lesson?id=hello-robot');
  await expect(workspace(page)).toBeVisible();
  await expect(page.locator('#lesson-instructions')).toBeVisible();
  await expect(page.getByRole('textbox',{name:'Python code editor'})).toHaveCount(1);
  const before=await page.evaluate(()=>localStorage.getItem('momoiro.progress.v1'));
  await useCode(page,'print(sum(n*n for n in range(6)))\nprint_data("My lesson")');
  await workspace(page).getByRole('button',{name:'Run code',exact:true}).click();
  await expect(workspace(page).getByText('Run finished',{exact:true})).toBeVisible({timeout:45000});
  await expect(workspace(page).getByRole('region',{name:'Python output',exact:true})).toHaveText('55');
  await expect(page).toHaveURL(/\/lesson\?id=hello-robot$/);
  expect(await page.evaluate(()=>localStorage.getItem('momoiro.progress.v1'))).toBe(before);
  await page.getByRole('button',{name:'Got it. Next step',exact:true}).click();
  await expect(page.locator('.reading-panel h2')).toHaveText('Trace a worked example');
  await expect(editor(page)).toContainText('My lesson');
  await expect(workspace(page).getByRole('region',{name:'Python output',exact:true})).toHaveText('55');
});

test('embedded draft survives reload and full studio round trip without changing lesson step',async({page})=>{
  await page.goto('/lesson?id=hello-robot');
  await page.getByRole('button',{name:'Got it. Next step',exact:true}).click();
  await useCode(page,'print("shared draft")');
  await page.reload();
  await expect(page.locator('.reading-panel h2')).toHaveText('Trace a worked example');
  await page.getByRole('button',{name:'Try code here',exact:true}).click();
  await expect(editor(page)).toContainText('shared draft');
  await workspace(page).getByRole('button',{name:'Open full studio',exact:true}).click();
  await expect(page).toHaveURL(/\/studio\?id=hello-robot/);
  await expect(page.getByRole('textbox',{name:'Python code editor'})).toContainText('shared draft');
  await page.getByRole('button',{name:'Back to learning',exact:true}).click();
  await expect(page.locator('.reading-panel h2')).toHaveText('Trace a worked example');
  await page.getByRole('button',{name:'Try code here',exact:true}).click();
  await expect(editor(page)).toContainText('shared draft');
});

test('embedded preview cannot read or overwrite learner draft during same-lesson mode switches',async({page})=>{
  await page.goto('/lesson?id=hello-robot');await useCode(page,'print("private learner draft")');
  const before=await draft(page);
  await page.evaluate(()=>{history.pushState({},'','/lesson?id=hello-robot&preview=1');dispatchEvent(new PopStateEvent('popstate'));});
  await page.getByRole('button',{name:'Try code here',exact:true}).click();
  await expect(editor(page)).not.toContainText('private learner draft');
  await editor(page).fill('print("preview draft")');
  expect(await draft(page)).toEqual(before);
  await page.evaluate(()=>{history.pushState({},'','/lesson?id=hello-robot');dispatchEvent(new PopStateEvent('popstate'));});
  await page.getByRole('button',{name:'Try code here',exact:true}).click();
  await expect(editor(page)).toContainText('private learner draft');
});

test('worked example and creation starter replacements require confirmation',async({page})=>{
  await page.setViewportSize({width:1024,height:900});
  await page.goto('/lesson?id=hello-robot&preview=1');await useCode(page,'print("keep me")');
  await workspace(page).getByRole('button',{name:'Use worked example',exact:true}).click();
  await page.getByRole('button',{name:'Keep my draft',exact:true}).click();
  await expect(editor(page)).toContainText('keep me');
  await workspace(page).getByRole('button',{name:'Use worked example',exact:true}).click();
  await page.getByRole('button',{name:'Replace draft',exact:true}).click();
  await expect(editor(page)).toContainText('display("heart")');
  await page.getByRole('button',{name:'Lesson',exact:true}).click();
  await page.locator('.step-sidebar button').nth(3).click();
  await page.getByRole('button',{name:'Try code here',exact:true}).click();
  await workspace(page).getByRole('button',{name:'Use challenge starter',exact:true}).click();
  await page.getByRole('button',{name:'Replace draft',exact:true}).click();
  await expect(editor(page)).toContainText('# Write three calls here.');
});

for(const theme of ['Space','Ocean','Sunshine','Berry']){
  test(`${theme} lesson workspace supports responsive controls and accessibility`,async({page})=>{
    await page.setViewportSize({width:1440,height:1000});
    await page.goto('/lesson?id=hello-robot');
    await page.getByRole('button',{name:'Choose your theme'}).click();
    await page.getByRole('dialog',{name:'Make it your space'}).getByRole('button',{name:theme,exact:true}).click();
    await page.keyboard.press('Escape');
    await expect(workspace(page)).toBeVisible();await expect(page.locator('#lesson-instructions')).toBeVisible();
    expect((await new AxeBuilder({page}).withTags(['wcag2a','wcag2aa','wcag21aa']).analyze()).violations).toEqual([]);
    await page.screenshot({path:`test-results/lesson-studio-${theme.toLowerCase()}-desktop.png`,fullPage:true,animations:'disabled'});
    await page.setViewportSize({width:375,height:812});
    await page.getByRole('button',{name:'Code & result',exact:true}).click();
    await expect(page.getByRole('button',{name:'Code & result',exact:true})).toHaveAttribute('aria-pressed','true');
    await expect(workspace(page)).toBeVisible();await expect(page.locator('#lesson-instructions')).not.toBeVisible();
    expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);
    await editor(page).focus();await page.keyboard.press('Tab');await expect(editor(page)).not.toBeFocused();
    expect((await new AxeBuilder({page}).withTags(['wcag2a','wcag2aa','wcag21aa']).analyze()).violations).toEqual([]);
    await page.evaluate(()=>{document.activeElement.blur();window.scrollTo(0,0);});
    await page.screenshot({path:`test-results/lesson-studio-${theme.toLowerCase()}-mobile.png`,fullPage:true,animations:'disabled'});
    await page.getByRole('button',{name:'Lesson',exact:true}).click();
    await expect(page.locator('#lesson-instructions')).toBeVisible();
    await expect(workspace(page)).not.toBeVisible();
  });
}

test('plan-only lessons retain their reader without a Python workspace',async({page})=>{
  for(const id of ['meet-your-buggy','ready-to-code','design-your-mission']){
    await page.goto(`/lesson?id=${id}&preview=1`);
    await expect(page.locator('.reading-panel')).toBeVisible();
    await expect(workspace(page)).toHaveCount(0);
    await expect(page.getByRole('button',{name:'Try code here',exact:true})).toHaveCount(0);
  }
});
test('embedded Python copies the current draft without awarding lesson progress',async({page,context})=>{
  await context.grantPermissions(['clipboard-read','clipboard-write']);
  await page.goto('/lesson?id=hello-robot');
  const code='print("Ready for my teacher")\nprint(2 + 3)';
  await useCode(page,code);
  const before=await page.evaluate(()=>localStorage.getItem('momoiro.progress.v1'));
  await workspace(page).getByText('Code tools',{exact:true}).click();
  await workspace(page).getByRole('button',{name:'Copy Python',exact:true}).click();
  expect((await page.evaluate(()=>navigator.clipboard.readText())).replace(/\r\n/g,'\n')).toBe(code);
  await expect(workspace(page).getByText('Python copied. Paste it into the matching robot workspace in Walnut Robotics with your teacher.',{exact:true})).toBeVisible();
  expect(await page.evaluate(()=>localStorage.getItem('momoiro.progress.v1'))).toBe(before);
});
