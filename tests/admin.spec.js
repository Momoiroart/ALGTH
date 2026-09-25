import { test, expect } from '@playwright/test';

test('teacher creates a class, filters it, and keeps it after reload', async ({page}) => {
 await page.goto('/admin/school/class');
 await page.getByRole('button',{name:'Create new class',exact:true}).click();
 const form=page.locator('.admin-create');
 await form.getByLabel('Class name',{exact:true}).fill('QA workshop');
 await form.getByLabel('Teacher',{exact:true}).fill('QA teacher');
 await form.getByRole('button',{name:'Save class',exact:true}).click();
 await expect(page.getByRole('status').filter({hasText:'created'})).toContainText('created');
 await page.reload();
 await page.getByLabel('Class or teacher',{exact:true}).fill('QA workshop');
 await page.getByRole('button',{name:'Search',exact:true}).click();
 await expect(page.getByRole('cell',{name:'QA workshop',exact:true})).toBeVisible();
 await expect(page.getByRole('cell',{name:'Workshop starters',exact:true})).toHaveCount(0);
 await page.getByLabel('Class or teacher',{exact:true}).fill('No such class');
 await page.getByRole('button',{name:'Search',exact:true}).click();
 await expect(page.getByText('No results. Try another filter.')).toBeVisible();
});

test('batch account changes persist and agree with the tracker', async ({page}) => {
 await page.goto('/admin/school/student');
 await expect(page.getByRole('button',{name:'Batch Close',exact:true})).toBeDisabled();
 await page.getByLabel('Select Mika (demo)',{exact:true}).check();
 await page.getByRole('button',{name:'Batch Close',exact:true}).click();
 await expect(page.getByRole('row').filter({hasText:'Mika (demo)'})).toContainText('Frozen');
 await page.reload();
 await expect(page.getByRole('row').filter({hasText:'Mika (demo)'})).toContainText('Frozen');
 await page.getByRole('button',{name:'Account Status Tracker',exact:true}).click();
 const row=page.getByRole('row').filter({hasText:'Workshop starters'});
 await expect(row.getByRole('cell').nth(3)).toHaveText('1');
 await expect(row.getByRole('cell').nth(4)).toHaveText('2');
 await page.getByRole('button',{name:'Account Management',exact:true}).click();
 await page.getByLabel('Select Mika (demo)',{exact:true}).check();
 await page.getByRole('button',{name:'Batch Open',exact:true}).click();
 await expect(page.getByRole('row').filter({hasText:'Mika (demo)'})).toContainText('Active');
});

test('assignment categories have honest empty states and admin routes support browser history',async({page})=>{
 await page.goto('/admin/school/homework');
 await expect(page.getByText('Select a class to see its assignments.')).toBeVisible();
 await page.getByRole('combobox',{name:'Class name',exact:true}).selectOption('class-1');
 await expect(page.getByText(/No Assignment Evaluation/)).toBeVisible();
 await page.getByRole('button',{name:'Extra Content',exact:true}).click();
 await page.getByText('Extend Homework',{exact:true}).click();
 await expect(page.getByText(/No extra content has been assigned/)).toBeVisible();
 await page.getByRole('button',{name:'Creative Project',exact:true}).click();
 await page.getByText('Creative Homework',{exact:true}).click();
 await expect(page.getByText(/No creative project has been assigned/)).toBeVisible();
 await page.getByRole('button',{name:'Course List',exact:true}).click();
 await expect(page).toHaveURL(/\/admin\/school\/course$/);
 await page.goBack();
 await expect(page.getByRole('heading',{name:'Assignment Evaluation',exact:true})).toBeVisible();
});
