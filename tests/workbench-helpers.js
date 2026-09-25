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
export async function showCode(page){await closePanels(page);const editor=page.getByRole('textbox',{name:'Python code editor'});await expect(editor).toBeVisible({timeout:30000});await editor.focus();await expect(editor).toBeFocused();}
export async function openPanel(page,name){const trigger=page.getByRole('button',{name,exact:true});if(await trigger.getAttribute('aria-expanded')!=='true')await trigger.click();await expect(page.getByRole('region',{name,exact:true})).toBeVisible();}
