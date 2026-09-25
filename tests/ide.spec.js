import {openLesson,closePanels,showCode,openPanel} from './workbench-helpers.js';
import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { readFile } from 'node:fs/promises';

test.setTimeout(90000);
const editor = page => page.getByRole('textbox', { name:'Python code editor' });
const output = page => page.getByRole('region', { name:'Python output',exact:true });
async function setCode(page, code) { await editor(page).fill(code); await page.keyboard.press('Escape'); }
async function run(page) { await page.getByRole('button', {name:'Run code',exact:true}).click(); await expect(page.getByText('Run finished',{exact:true})).toBeVisible({timeout:45000}); }
const getDrafts = page => page.evaluate(() => JSON.parse(localStorage.getItem('momoiro.code.v1') || '{}'));

test('real Python executes lesson starter, loops, branches and selected sensor readings', async ({page}) => {
  await page.goto('/studio?id=hello-robot');
  // A cold development server transforms the lazy editor modules on first use.
  await expect(editor(page)).toBeVisible({ timeout: 30000 });
  await expect(editor(page)).toContainText('print_data');
  await run(page);
  await openPanel(page,'Results');
  await expect(page.getByRole('region', {name:'Final robot result',exact:true})).toContainText('Ready');
  await closePanels(page);
  await setCode(page, 'total = sum(i * i for i in range(5))\nd = get_US_distance()\nif d < 200:\n    print("near", total)\nelse:\n    print("far", total)\nprint_data(total)');
  await openPanel(page,'Inputs');
  await page.getByLabel('Obstacle distance (mm)').selectOption('150');await closePanels(page);
  await run(page); await expect(output(page)).toContainText('near 30');
  await openPanel(page,'Inputs');await page.getByLabel('Obstacle distance (mm)').selectOption('300');await closePanels(page);
  await expect(output(page)).not.toContainText('near 30');
  await run(page); await expect(output(page)).toContainText('far 30');
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('momoiro.progress.v1')))).toEqual({});
});

test('syntax and unsupported API failures are honest and recoverable with line navigation', async ({page}) => {
  await page.goto('/studio');
  await setCode(page, 'print("first")\nif True print("bad")');
  await page.getByRole('button',{name:'Run code',exact:true}).click();
  await expect(page.getByRole('alert')).toContainText('SyntaxError',{timeout:45000});
  await page.getByRole('button',{name:'Go to line 2',exact:true}).click();
  await expect(editor(page)).toBeFocused();
  await setCode(page, 'import nonexistent_buggy_hardware');
  await page.getByRole('button',{name:'Run code',exact:true}).click();
  await expect(page.getByRole('alert')).toContainText(/ModuleNotFoundError|not supported|not provided/,{timeout:45000});
  await setCode(page, 'print("Recovered", 6 * 7)'); await run(page);
  await expect(output(page)).toContainText('Recovered 42');
});

test('stop and execution timeout terminate runaway Python and permit a new run', async ({page}) => {
  await page.goto('/studio');
  await setCode(page, 'while True:\n    pass');
  await page.getByRole('button',{name:'Run code',exact:true}).click();
  await expect(page.getByText('Running your simulation...',{exact:true})).toBeVisible({timeout:45000});
  await page.getByRole('button',{name:'Stop',exact:true}).click();
  await expect(page.getByText('Run stopped',{exact:true})).toBeVisible();
  await page.getByRole('button',{name:'Run code',exact:true}).click();
  await expect(page.getByText('Run timed out',{exact:true})).toBeVisible({timeout:45000});
  await setCode(page, 'print("Still alive")'); await run(page);
  await expect(output(page)).toHaveText('Still alive');
});

test('drafts persist separately by lesson and preview cannot read or overwrite learner code', async ({page}) => {
  await page.goto('/studio?id=hello-robot');
  await setCode(page, 'print("my hello draft")');
  await page.getByLabel('Your coding project').selectOption('light-up-your-code');
  await setCode(page, 'print("my light draft")');
  await page.reload(); await expect(editor(page)).toContainText('my light draft');
  await page.getByLabel('Your coding project').selectOption('hello-robot');
  await expect(editor(page)).toContainText('my hello draft');
  const before = await getDrafts(page);
  await page.goto('/studio?id=hello-robot&preview=1');
  await expect(editor(page)).not.toContainText('my hello draft');
  await setCode(page,'print("preview experiment")');
  expect(await getDrafts(page)).toEqual(before);
  await page.evaluate(() => {history.pushState({},'', '/studio?id=hello-robot');dispatchEvent(new PopStateEvent('popstate'));});
  await expect(editor(page)).toContainText('my hello draft');
  expect((await getDrafts(page))['hello-robot'].code).toBe(before['hello-robot'].code);
});

test('reset and import require confirmation, downloaded Python matches the draft', async ({page}) => {
  await page.goto('/studio?id=hello-robot');
  await setCode(page,'print("Keep this draft")');
  await openPanel(page,'Tools');
  await page.getByRole('button',{name:'Reset draft',exact:true}).click();
  await page.getByRole('button',{name:'Keep my draft',exact:true}).click();
  await expect(editor(page)).toContainText('Keep this draft');
  await page.getByRole('button',{name:'Reset draft',exact:true}).click();
  await page.getByRole('button',{name:'Replace draft',exact:true}).click();
  await expect(editor(page)).toContainText('display("heart")');
  const code='print("Imported program", 42)\n';
  await page.getByLabel('Import Python file').setInputFiles({name:'my-program.py',mimeType:'text/x-python',buffer:Buffer.from(code)});
  await page.getByRole('button',{name:'Replace draft',exact:true}).click();
  await expect(editor(page)).toContainText('Imported program');
  const downloadEvent=page.waitForEvent('download');
  await page.getByRole('button',{name:'Download Python',exact:true}).first().click();
  const download=await downloadEvent;
  expect(download.suggestedFilename()).toBe('hello-robot.py');
  expect(await readFile(await download.path(),'utf8')).toBe(code);
  await page.getByLabel('Import Python file').setInputFiles({name:'wrong.txt',mimeType:'text/plain',buffer:Buffer.from('bad')});
  await expect(page.getByRole('alert')).toContainText('Choose a .py file');
  await expect(editor(page)).toContainText('Imported program');
});

for (const name of ['Space','Ocean','Sunshine','Berry']) {
  test(`${name} studio is accessible and keyboard/mobile friendly`,async({page})=>{
    await page.goto('/studio?id=hello-robot');
    await page.getByRole('button',{name:'Choose your theme'}).click();
    await page.getByRole('dialog',{name:'Make it your space'}).getByRole('button',{name,exact:true}).click();
    await page.keyboard.press('Escape');
    await editor(page).focus(); await page.keyboard.press('Tab');
    await expect(editor(page)).not.toBeFocused();
    await expect(page.getByRole('button',{name:'Indent',exact:true})).toBeFocused();
    expect((await new AxeBuilder({page}).withTags(['wcag2a','wcag2aa','wcag21aa']).analyze()).violations).toEqual([]);
    await page.screenshot({path:`test-results/studio-${name.toLowerCase()}-desktop.png`,fullPage:true,animations:'disabled'});
    await page.setViewportSize({width:375,height:812});
    expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);
    expect((await new AxeBuilder({page}).withTags(['wcag2a','wcag2aa','wcag21aa']).analyze()).violations).toEqual([]);
    await page.screenshot({path:`test-results/studio-${name.toLowerCase()}-mobile.png`,fullPage:true,animations:'disabled'});
  });
}

test('lesson opens the IDE and returns to the same lesson with progress unchanged', async ({page})=>{
  await page.goto('/lesson?id=hello-robot');await openLesson(page);
  await page.getByRole('button',{name:'Got it. Next step'}).click();
  const before=await page.evaluate(()=>localStorage.getItem('momoiro.progress.v1'));
  await closePanels(page);await openPanel(page,'Tools');await page.getByRole('button',{name:'Open full studio',exact:true}).click();
  await expect(page).toHaveURL(/\/studio\?id=hello-robot/);
  await expect(editor(page)).toContainText('display');
  await page.getByRole('button',{name:'Back to learning',exact:true}).click();
  await expect(page.locator('.reading-panel h2')).toHaveText('Trace a worked example');
  expect(await page.evaluate(()=>localStorage.getItem('momoiro.progress.v1'))).toBe(before);
});

test('malformed simulation state fails safely and forged worker messages cannot bypass timeout',async({page})=>{
  await page.goto('/studio');
  await setCode(page,'_sim_state = {}');
  await page.getByRole('button',{name:'Run code',exact:true}).click();
  await expect(page.getByRole('alert')).toBeVisible({timeout:45000});
  await setCode(page,'import js\njs.postMessage(None)\nwhile True:\n    js.postMessage(js.JSON.parse(\'{"type":"running"}\'))');
  await page.getByRole('button',{name:'Run code',exact:true}).click();
  await expect(page.getByText('Run timed out',{exact:true})).toBeVisible({timeout:45000});
  await setCode(page,'print("Safe recovery")');await run(page);
  await expect(output(page)).toHaveText('Safe recovery');
});


test('console output is bounded and changing projects cancels old results', async ({page}) => {
  await page.goto('/studio');
  await setCode(page, 'for i in range(120):\n    print(i)'); await run(page);
  expect((await output(page).innerText()).split('\n')).toHaveLength(100);
  await expect(page.getByText('Output shortened after 100 lines or 16,000 characters.')).toBeVisible();
  await setCode(page, 'while True:\n    pass');
  await page.getByRole('button',{name:'Run code',exact:true}).click();
  await expect(page.getByText('Running your simulation...',{exact:true})).toBeVisible({timeout:45000});
  await page.getByLabel('Your coding project').selectOption('hello-robot');
  await expect(page.getByText('Ready when you are',{exact:true})).toBeVisible();
  await setCode(page, 'print("New project")'); await run(page);
  await expect(output(page)).toHaveText('New project');
});

test('a runtime download failure preserves the draft and a retry recovers', async ({page}) => {
  await page.goto('/studio');
  await setCode(page, 'print("Keep my program")');
  await page.route('**/python/pyodide.mjs', route=>route.abort());
  await page.getByRole('button',{name:'Run code',exact:true}).click();
  await expect(page.getByText('Something to fix',{exact:true})).toBeVisible({timeout:45000});
  await expect(editor(page)).toContainText('Keep my program');
  await page.unroute('**/python/pyodide.mjs');
  await run(page); await expect(output(page)).toHaveText('Keep my program');
});
