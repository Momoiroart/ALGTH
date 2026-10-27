import { openSignIn, revealSignIn } from './support/sign-in';
import {test,expect} from '@playwright/test';
import {runLocalSql,seedPassword} from './support/local-db';
import { pinAdminLook } from './support/admin-look';
// The old admin look on purpose: Y3 made the new look the default (admin-default-home.spec.ts covers it).
test.beforeEach(({ page }) => pinAdminLook(page, 'off'));

test('admin creates a teacher and the new login works',async({page},info)=>{
  test.setTimeout(90000);
  const email=`browser-teacher-${Date.now()}-${info.project.name}@example.test`;
  let createdId='';
  try {
    await openSignIn(page);await page.locator('.language-switch select').selectOption('en');
    await page.locator('.auth-kind button').nth(1).click();await page.locator('#login-identifier').fill('demo.admin.a@example.test');
    await page.locator('#login-password').fill(seedPassword);await page.locator('form .auth-primary').click();await page.waitForURL(/\/admin$/);
    await page.goto('/admin/classes');const panel=page.locator('details').filter({has:page.locator('summary').filter({hasText:'Create a teacher account'})});
    await panel.locator('summary').click();await panel.getByLabel('Teacher name').fill('Synthetic browser teacher');await panel.getByLabel('Teacher email').fill(email);
    const response=page.waitForResponse(r=>r.url().endsWith('/functions/v1/provision-teacher')&&r.request().method()==='POST');
    await panel.getByRole('button',{name:'Create teacher',exact:true}).click();const result=await response;const body=await result.json();
    createdId=body.card?.user_id??'';expect(result.status()).toBe(200);expect(createdId).toMatch(/^[\da-f-]{36}$/);
    await expect(panel.getByRole('heading',{name:'Teacher account created'})).toBeVisible();const password=await panel.locator('code').innerText();
    expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);
    await page.screenshot({path:info.outputPath('admin-create-teacher.png'),fullPage:true,mask:[panel.locator('code')]});
    await panel.getByRole('button',{name:'Clear login details'}).click();await expect(panel.locator('code')).toHaveCount(0);
    await page.locator('.account-signout').click();await revealSignIn(page);await page.locator('.auth-kind button').nth(1).click();
    await page.locator('#login-identifier').fill(email);await page.locator('#login-password').fill(password);await page.locator('form .auth-primary').click();
    // Since C4 a new staff account starts on its card password: choose a new one first, then the teacher home.
    await page.waitForURL(/\/account\/password$/);
    await page.locator('#current-password').fill(password);await page.locator('#new-password').fill('Synthetic-browser-river-lamp');await page.locator('#confirm-password').fill('Synthetic-browser-river-lamp');
    await page.locator('.staff-password-actions .auth-primary').click();await expect(page.locator('.staff-password-done[role=status]')).toBeVisible();
    await page.getByRole('button',{name:'Continue'}).click();
    await page.waitForURL(/\/teach$/);await expect(page.locator('.school-today-jumps a')).toHaveCount(4);await expect(page.locator('.role-switch')).toHaveCount(0);
  }finally{if(createdId){runLocalSql(`delete from auth.refresh_tokens where user_id='${createdId}';delete from auth.users where id='${createdId}';`)}}
});
