import {test,expect} from '@playwright/test';

async function openColors(page){
  await page.getByRole('button',{name:'Choose your theme'}).click();
  const dialog=page.getByRole('dialog',{name:'Make it your space'});
  await dialog.getByRole('button',{name:'My colors'}).click();
  return dialog;
}
async function setColors(dialog,main='#00ff00',background='#ff0000'){
  await dialog.getByLabel(/^Main color/).fill(main);
  await dialog.getByLabel(/^Background tint/).fill(background);
}
const rootValue=(page,name)=>page.evaluate(name=>document.documentElement.style.getPropertyValue(name),name);

test('custom colors apply, survive reload, and presets remove overrides',async({page})=>{
  await page.goto('/');let dialog=await openColors(page);
  await setColors(dialog);await dialog.getByRole('button',{name:'Apply my colors'}).click();
  await expect(page.locator('html')).toHaveAttribute('data-palette','custom');
  const accent=await rootValue(page,'--accent');expect(accent).toMatch(/^#[0-9a-f]{6}$/);
  expect(await page.evaluate(()=>JSON.parse(localStorage.getItem('momoiro.custom-theme.v1')))).toEqual({main:'#00ff00',background:'#ff0000'});
  await page.reload();await expect(page.locator('html')).toHaveAttribute('data-palette','custom');expect(await rootValue(page,'--accent')).toBe(accent);
  dialog=await openColors(page);await expect(dialog.getByLabel(/^Main color/)).toHaveValue('#00ff00');
  await dialog.getByRole('button',{name:'Ocean',exact:true}).click();
  await expect(page.locator('html')).toHaveAttribute('data-palette','ocean');expect(await rootValue(page,'--accent')).toBe('');expect(await rootValue(page,'--paper')).toBe('');
  await page.reload();await expect(page.locator('html')).toHaveAttribute('data-palette','ocean');
});

test('preview and reset leave active palette unchanged until apply',async({page})=>{
  await page.goto('/');let dialog=await openColors(page);await setColors(dialog,'#123456','#654321');
  await expect(page.locator('html')).toHaveAttribute('data-palette','space');expect(await rootValue(page,'--accent')).toBe('');
  await dialog.getByRole('button',{name:'Close themes'}).click();await page.reload();dialog=await openColors(page);
  await expect(dialog.getByLabel(/^Main color/)).toHaveValue('#7d42ce');
  await setColors(dialog,'#123456','#654321');await dialog.getByRole('button',{name:'Apply my colors'}).click();const applied=await rootValue(page,'--accent');
  await dialog.getByRole('button',{name:'Reset custom colors'}).click();await expect(dialog.getByLabel(/^Main color/)).toHaveValue('#7d42ce');expect(await rootValue(page,'--accent')).toBe(applied);
});

test('invalid saved palette data is normalized without CSS injection',async({page})=>{
  await page.addInitScript(()=>{localStorage.setItem('momoiro.theme.v1',JSON.stringify('custom'));localStorage.setItem('momoiro.custom-theme.v1',JSON.stringify({main:'red; display:none',background:null}));});
  await page.goto('/');const dialog=await openColors(page);
  await expect(dialog.getByLabel(/^Main color/)).toHaveValue('#7d42ce');await expect(dialog.getByLabel(/^Background tint/)).toHaveValue('#ddc9f6');
  expect(await rootValue(page,'--accent')).toMatch(/^#[0-9a-f]{6}$/);expect(await page.evaluate(()=>document.documentElement.style.display)).toBe('');
});

test('custom color dialog fits a narrow phone and keeps actions reachable',async({page})=>{
  await page.setViewportSize({width:360,height:740});await page.goto('/');const dialog=await openColors(page);
  await dialog.getByRole('button',{name:'Apply my colors'}).scrollIntoViewIfNeeded();await expect(dialog.getByRole('button',{name:'Apply my colors'})).toBeInViewport();
  const geometry=await dialog.evaluate(el=>({width:el.getBoundingClientRect().width,left:el.getBoundingClientRect().left,right:el.getBoundingClientRect().right,scrollWidth:el.scrollWidth,clientWidth:el.clientWidth}));
  expect(geometry.left).toBeGreaterThanOrEqual(0);expect(geometry.right).toBeLessThanOrEqual(360);expect(geometry.scrollWidth).toBeLessThanOrEqual(geometry.clientWidth+1);
  await page.screenshot({path:'test-results/themes/custom-theme-mobile.png'});
  await dialog.getByRole('button',{name:'Apply my colors'}).click();await expect(page.locator('html')).toHaveAttribute('data-palette','custom');await page.keyboard.press('Escape');await expect(dialog).not.toBeVisible();await expect(page.getByRole('button',{name:'Choose your theme'})).toBeFocused();
});
