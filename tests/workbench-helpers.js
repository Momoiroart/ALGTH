import {expect} from '@playwright/test';
export async function openLesson(page){
 if(await page.locator('#lesson-code-workspace').count()){await showPane(page,'Mission');await expect(page.locator('#lesson-instructions')).toBeVisible({timeout:30000});}
}
export async function closePanels(page){const studio=page.getByRole('button',{name:'Close studio panel',exact:true});if(await studio.isVisible())await studio.click();}
export async function showPane(page,name){await expect(page.locator('.child-workbench')).toBeVisible({timeout:30000});const tabs=page.getByRole('navigation',{name:'Workspace view',exact:true});if(await tabs.isVisible()){if(name==='Mission' && await page.locator('.minimal-workbench').count())name='Hints';await tabs.getByRole('button',{name,exact:true}).click();}}
export async function showCode(page){await closePanels(page);await showPane(page,'Code');const editor=page.getByRole('textbox',{name:'Python code editor'});await expect(editor).toBeVisible({timeout:30000});await editor.focus();await expect(editor).toBeFocused();}
export async function openPanel(page,name){
 await expect(page.locator('.child-workbench')).toBeVisible({timeout:30000});
 if(await page.locator('.minimal-workbench').count()){
  if(name==='Hints'){await showPane(page,'Mission');if(await page.locator('#lesson-instructions').count())await openLesson(page);else await expect(page.getByRole('region',{name:'Studio guide',exact:true})).toBeVisible();const hint=page.locator('.lesson-hint');if(await hint.count() && !await hint.evaluate(el=>el.open))await hint.locator('summary').click();return;}
  await showPane(page,name==='Tools'?'Code':'Robot');await expect(page.locator(name==='Tools'?'.studio-inline-tools':name==='Inputs'?'.studio-lab > .studio-destination':'.studio-live-result')).toBeVisible();return;
 }
 const trigger=page.getByRole('button',{name,exact:true});if(await trigger.getAttribute('aria-expanded')!=='true')await trigger.click();if(name==='Hints' && await page.locator('.visual-mission').count()){await expect(page.locator('.visual-hint-panel')).toBeVisible();return;}await expect(page.getByRole('region',{name,exact:true})).toBeVisible();
}
export async function selectStep(page,index){await openLesson(page);const select=page.locator('#lesson-guide-step');if(await select.count())await select.selectOption(String(index));else await page.locator('.step-sidebar button').nth(index).click();}
export async function resetReplay(page){await showPane(page,'Robot');const pg=page.getByRole('region',{name:'Robot playground',exact:true});const pause=pg.getByRole('button',{name:'Pause replay',exact:true});if(await pause.isVisible())await pause.click();const back=pg.getByRole('button',{name:'Back to start',exact:true});if(!await back.isVisible())await pg.getByRole('button',{name:'Inspect robot',exact:true}).click();await back.click();}
