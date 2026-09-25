import {test,expect} from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import {openLesson,closePanels,showCode,showPane,openPanel} from './workbench-helpers.js';
test.setTimeout(90000);
const editor=page=>page.getByRole('textbox',{name:'Python code editor'});
const playground=page=>page.getByRole('region',{name:'Robot playground',exact:true});

test('desktop defaults to a large editor and terminal beside the simulation',async({page})=>{
  await page.setViewportSize({width:1440,height:1000});await page.goto('/lesson?id=hello-robot');
  await expect(editor(page)).toBeVisible({timeout:30000});await expect(playground(page)).toBeVisible();
  await expect(page.getByRole('region',{name:'Lesson guide',exact:true})).not.toBeVisible();
  const code=await page.getByRole('region',{name:'Python workspace',exact:true}).boundingBox();
  const sim=await playground(page).boundingBox();const terminal=await page.getByRole('region',{name:'Run output',exact:true}).boundingBox();
  expect(code.x+code.width).toBeLessThanOrEqual(sim.x+2);expect(Math.abs(code.y-sim.y)).toBeLessThan(80);
  expect(terminal.x).toBeGreaterThanOrEqual(code.x);expect(terminal.x+terminal.width).toBeLessThanOrEqual(code.x+code.width+1);
  expect((await page.locator('.cm-scroller').boundingBox()).height).toBeGreaterThanOrEqual(240);
  expect((await playground(page).getByRole('img',{name:'Robot board replay',exact:true}).boundingBox()).height).toBeGreaterThanOrEqual(240);
});

test('side panels toggle in one click, escape restores focus and drafts and run output survive',async({page})=>{
  await page.goto('/studio');await showCode(page);await editor(page).fill('print(41)');
  await page.getByRole('button',{name:'Run code',exact:true}).click();await expect(page.getByText('Run finished',{exact:true})).toBeVisible({timeout:45000});
  await editor(page).evaluate(el=>el.dataset.identity='retained');
  const before=await page.evaluate(()=>localStorage.getItem('momoiro.code.v1'));
  for(const name of ['Hints','Tools','Inputs','Results']){
    const trigger=page.getByRole('button',{name,exact:true});await trigger.click();
    const panel=page.getByRole('region',{name,exact:true});await expect(panel).toBeVisible();await expect(trigger).toHaveAttribute('aria-expanded','true');
    await trigger.click();await expect(panel).not.toBeVisible();await trigger.click();
    await panel.getByRole('button',{name:'Close studio panel',exact:true}).focus();await page.keyboard.press('Escape');
    await expect(panel).not.toBeVisible();await expect(trigger).toBeFocused();
    await expect(editor(page)).toHaveAttribute('data-identity','retained');await expect(editor(page)).toHaveText('print(41)');
    await expect(page.getByRole('region',{name:'Python output',exact:true})).toHaveText('41');
  }
  expect(await page.evaluate(()=>localStorage.getItem('momoiro.code.v1'))).toBe(before);
});

for(const width of [375,810])test(`lesson side panel preserves reading and coding at ${width}px`,async({page})=>{
  await page.setViewportSize({width,height:900});await page.goto('/lesson?id=hello-robot');await showCode(page);
  await editor(page).fill('print("retained lesson draft")');await page.keyboard.press('Escape');
  await openLesson(page);await expect(page.getByRole('region',{name:'Lesson guide',exact:true})).toBeVisible();
  await page.getByRole('button',{name:'Got it. Next step',exact:true}).click();
  await expect(page.locator('.reading-panel h2')).toHaveText('Trace a worked example');
  expect((await new AxeBuilder({page}).withTags(['wcag2a','wcag2aa','wcag21aa']).analyze()).violations).toEqual([]);
  await page.getByRole('button',{name:'Close lesson guide',exact:true}).click();
  // Advancing remounts the old mission opener; focus returns to a visible fallback.
  await expect(page.getByRole('button',{name:width<700?'Hints':'Code tools',exact:true})).toBeFocused();
  await showCode(page);await expect(editor(page)).toContainText('retained lesson draft');await showPane(page,'Robot');await expect(playground(page)).toBeVisible();
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);
  await openPanel(page,'Hints');expect((await new AxeBuilder({page}).withTags(['wcag2a','wcag2aa','wcag21aa']).analyze()).violations).toEqual([]);
});
