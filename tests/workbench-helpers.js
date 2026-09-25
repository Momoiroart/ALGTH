import {expect} from '@playwright/test';
export async function openLesson(page){
  const button=page.getByRole('button',{name:'Lesson',exact:true});
  if(await page.locator('#lesson-instructions').count()){
    if(!(await page.locator('#lesson-instructions').isVisible())){await expect(button).toBeVisible({timeout:30000});await button.click();}
  }
}
export async function closePanels(page){
  const lesson=page.getByRole('button',{name:'Close lesson guide',exact:true});if(await lesson.isVisible())await lesson.click();
  const studio=page.getByRole('button',{name:'Close studio panel',exact:true});if(await studio.isVisible())await studio.click();
}
export async function showPane(page,name){await expect(page.locator('.child-workbench')).toBeVisible({timeout:30000});const tabs=page.getByRole('navigation',{name:'Workspace view',exact:true});if(await tabs.isVisible())await tabs.getByRole('button',{name,exact:true}).click();}
export async function showCode(page){await closePanels(page);await showPane(page,'Code');const editor=page.getByRole('textbox',{name:'Python code editor'});await expect(editor).toBeVisible({timeout:30000});await editor.focus();await expect(editor).toBeFocused();}
export async function openPanel(page,name){const trigger=page.getByRole('button',{name,exact:true});if(await trigger.getAttribute('aria-expanded')!=='true')await trigger.click();if(name==='Hints' && await page.locator('.visual-mission').count()){await expect(page.locator('.visual-hint-panel')).toBeVisible();return;}await expect(page.getByRole('region',{name,exact:true})).toBeVisible();}

export async function resetReplay(page){await showPane(page,'Robot');const pg=page.getByRole('region',{name:'Robot playground',exact:true});const pause=pg.getByRole('button',{name:'Pause replay',exact:true});if(await pause.isVisible())await pause.click();await pg.getByRole('button',{name:'Back to start',exact:true}).click();}
