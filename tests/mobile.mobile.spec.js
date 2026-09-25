import {openLesson,closePanels,showCode,showPane,resetReplay,openPanel} from './workbench-helpers.js';
import {test,expect} from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
const editor=page=>page.getByRole('textbox',{name:'Python code editor'});
async function codeMode(page){await showCode(page);await expect(editor(page)).toBeVisible();await expect(editor(page)).toBeFocused();}
async function helper(page,name){await page.getByRole('group',{name:'Code helpers'}).getByRole('button',{name,exact:true}).tap();}

// Real engines and touch events, but not a physical device's keyboard, memory or thermal limits.
test('touch lesson runs real Python and retains its draft after reload',async({page})=>{
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto('/lesson?id=hello-robot');await codeMode(page);
  const code='import math\nprint(math.factorial(5))\nprint_data("Mobile ready")';
  await editor(page).fill(code);
  await expect.poll(()=>editor(page).innerText()).toBe(code);
  await page.keyboard.press('Escape');
  await page.getByRole('button',{name:'Run code',exact:true}).tap();
  await expect(page.getByText('Run finished',{exact:true})).toHaveCount(1,{timeout:90000});await showCode(page);
  await expect(page.getByRole('region',{name:'Python output',exact:true})).toHaveText('120');
  await openPanel(page,'Results');
  await expect(page.getByRole('img',{name:'Simulated screen: Mobile ready',exact:true})).toBeVisible();
  await closePanels(page);
  await showPane(page,'Robot');
  const playground=page.getByRole('region',{name:'Robot playground',exact:true});
  const watch=playground.getByRole('button',{name:'Watch run',exact:true});if(await watch.isVisible())await watch.tap();await expect(watch).toBeVisible({timeout:15000});
  await playground.getByText('Inspect robot',{exact:true}).click();
  await expect(playground.getByRole('region',{name:'Replay state'})).toContainText('Mobile ready');
  await playground.getByLabel('Robot view',{exact:true}).selectOption('mat');await expect(playground.getByRole('img',{name:'Robot practice mat',exact:true})).toBeVisible();await playground.getByLabel('Robot view',{exact:true}).selectOption('board');await playground.getByText('Close robot details',{exact:true}).click();await expect(playground.getByRole('img',{name:'Robot board replay',exact:true})).toBeVisible();
  await expect(page).toHaveURL(/\/lesson\?id=hello-robot$/);
  await showCode(page);await openPanel(page,'Tools');await page.getByRole('radio',{name:'Real robot',exact:true}).tap();await closePanels(page);await showPane(page,'Robot');
  await expect(page.getByRole('region',{name:'Robot upload guide',exact:true})).toContainText('Not uploaded');
  await expect(page.getByRole('region',{name:'Robot playground',exact:true})).toHaveCount(0);
  await showCode(page);await page.getByRole('button',{name:'Prepare for robot',exact:true}).tap();
  await expect(page.getByRole('region',{name:'Robot upload guide',exact:true})).toBeFocused();
  await showCode(page);await openPanel(page,'Tools');await page.getByRole('radio',{name:'Web simulator',exact:true}).tap();await closePanels(page);
  await expect(page.getByRole('region',{name:'Python output',exact:true})).toHaveText('120');
  await page.reload();await codeMode(page);await expect(editor(page)).toContainText('math.factorial(5)');
  expect(errors).toEqual([]);
});

test('touch helpers support pairs, undo, redo, indentation and new lines',async({page,browserName})=>{
  await page.goto('/lesson?id=hello-robot');await codeMode(page);
  await editor(page).fill('print');await expect(editor(page)).toHaveText('print');await page.keyboard.press('Escape');await editor(page).press('End');
  await helper(page,'Parentheses');await page.keyboard.insertText('123');
  await expect(editor(page)).toHaveText('print(123)');
  await helper(page,'Undo');await expect(editor(page)).not.toHaveText('print(123)');
  await helper(page,'Redo');await expect(editor(page)).toHaveText('print(123)');
  await editor(page).fill('print');await expect(editor(page)).toHaveText('print');await page.keyboard.press('Escape');await editor(page).press('End');await helper(page,'Quotes');await page.keyboard.insertText('hello');
  await expect(editor(page)).toHaveText('print"hello"');
  await editor(page).fill('if True:');await expect(editor(page)).toHaveText('if True:');await page.keyboard.press('Escape');await editor(page).press('End');await helper(page,'New line');await page.keyboard.insertText('print(1)');
  await expect(editor(page)).toHaveText('if True:    print(1)');
  await helper(page,'Outdent');
  expect(await editor(page).evaluate(el=>el.innerText)).toBe('if True:\nprint(1)');
  await editor(page).press('Home');await helper(page,'Indent');
  expect(await editor(page).evaluate(el=>el.innerText)).toBe('if True:\n    print(1)');
  await editor(page).fill('selected');await expect(editor(page)).toHaveText('selected');
  await editor(page).press(browserName==='webkit'?'Meta+A':'Control+A');expect(await page.evaluate(()=>window.getSelection().toString())).toBe('selected');await helper(page,'Parentheses');await expect(editor(page)).toHaveText('(selected)');
  await editor(page).fill('print(1)\nprint(2)');await expect(editor(page)).toHaveText('print(1)print(2)');
  await editor(page).press(browserName==='webkit'?'Meta+A':'Control+A');await helper(page,'Indent');
  expect(await editor(page).evaluate(el=>el.innerText)).toBe('    print(1)\n    print(2)');
  await helper(page,'Outdent');expect(await editor(page).evaluate(el=>el.innerText)).toBe('print(1)\nprint(2)');
  await helper(page,'Undo');expect(await editor(page).evaluate(el=>el.innerText)).toBe('    print(1)\n    print(2)');
});

test('touch navigation, reachable lesson switch and themed layout remain accessible',async({page},testInfo)=>{
  const themes=['Space','Ocean','Sunshine','Berry','Space'];
  const names=['iPhone 13','iPhone 13 landscape','iPad (gen 7)','iPad (gen 7) landscape','Pixel 7'];
  await page.goto('/lesson?id=hello-robot');
  await expect(page.getByRole('button',{name:'Open navigation',exact:true})).toBeVisible();
  await expect(page.locator('.sidebar .nav-link').first()).not.toBeVisible();
  await page.getByRole('button',{name:'Open navigation',exact:true}).tap();
  await expect(page.locator('.sidebar')).toHaveClass(/mobile-open/);
  await expect(page.locator('.mobile-menu').filter({has:page.locator('svg')})).toBeVisible();
  await expect(page.locator('.sidebar .nav-link').first()).toBeVisible();
  await page.locator('.mobile-menu').filter({has:page.locator('svg')}).tap();
  await expect(page.locator('.sidebar .nav-link').first()).not.toBeVisible();
  await page.getByRole('button',{name:'Choose your theme'}).tap();
  await page.getByRole('dialog',{name:'Make it your space'}).getByRole('button',{name:themes[names.indexOf(testInfo.project.name)],exact:true}).tap();
  await page.keyboard.press('Escape');await codeMode(page);
  await page.getByRole('region',{name:'Python output',exact:true}).scrollIntoViewIfNeeded();
  const toggle=page.getByRole('button',{name:'Code tools',exact:true});await toggle.scrollIntoViewIfNeeded();
  const rect=await toggle.boundingBox();expect(rect.y).toBeGreaterThanOrEqual(0);expect(rect.y+rect.height).toBeLessThanOrEqual(page.viewportSize().height);
  await openLesson(page);await expect(page.locator('#lesson-instructions')).toBeVisible();
  await closePanels(page);await codeMode(page);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);
  expect((await new AxeBuilder({page}).withTags(['wcag2a','wcag2aa','wcag21aa']).analyze()).violations).toEqual([]);
  await page.evaluate(()=>{document.activeElement.blur();window.scrollTo(0,0);});
  await page.screenshot({path:testInfo.outputPath('mobile-workspace.png'),fullPage:true});
});
