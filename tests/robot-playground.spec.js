import {openLesson,closePanels,showCode,showPane,resetReplay,openPanel} from './workbench-helpers.js';
import {test,expect} from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
test.setTimeout(90000);
const playground=page=>page.getByRole('region',{name:'Robot playground',exact:true});
const editor=page=>page.getByRole('textbox',{name:'Python code editor'});
const replay=page=>page.getByRole('region',{name:'Replay state',exact:true});
const value=(page,name)=>replay(page).locator('dt').filter({hasText:new RegExp(`^${name}$`)}).locator('xpath=following-sibling::dd[1]');
const position=async page=>(await value(page,'Position').innerText()).match(/-?\d+(?:\.\d+)?/g).map(Number);
const program='display("heart")\nlight_on("front","green",30)\nmove("forward",20)\nturn(90)\nmove("forward",10)\nlight_off()\nprint_data("Done")';
async function inspect(page){await showPane(page,'Robot');const details=playground(page).locator('.playground-inspect');if((await details.getAttribute('open'))===null)await playground(page).getByText('Inspect robot',{exact:true}).click();}
async function run(page,code){await showCode(page);await editor(page).fill(code);await page.keyboard.press('Escape');await page.getByRole('button',{name:'Run code',exact:true}).click();await expect(page.getByText('Run finished',{exact:true})).toHaveCount(1,{timeout:45000});if(new URL(page.url()).pathname==='/studio')await resetReplay(page);await inspect(page);}
async function scrub(page,frame){const slider=playground(page).getByRole('slider',{name:'Replay action'});await slider.focus();if(Number(await slider.getAttribute('max'))===frame){await slider.press('End');return;}await slider.press('Home');for(let i=0;i<frame;i++)await slider.press('ArrowRight');}

test('actual Python action replay exposes intermediate poses, board state and scrubbing',async({page})=>{
  await page.goto('/studio?id=hello-robot');await run(page,program);
  await expect(playground(page).getByRole('button',{name:'Watch run',exact:true})).toBeVisible();
  expect(await position(page)).toEqual([0,0]);
  await playground(page).getByRole('button',{name:'Next action',exact:true}).click();await expect(value(page,'Screen')).toContainText('heart');
  await playground(page).getByRole('button',{name:'Next action',exact:true}).click();await expect(value(page,'Lights')).toContainText(/FL.*on/i);
  await scrub(page,3);expect(await position(page)).toEqual([0,20]);
  await scrub(page,4);await expect(value(page,'Heading')).toContainText('90');
  await scrub(page,5);expect(await position(page)).toEqual([10,20]);
  await playground(page).getByLabel('Robot view',{exact:true}).selectOption('board');
  await expect(playground(page).getByRole('img',{name:'Robot board replay',exact:true})).toBeVisible();
  await expect(playground(page).getByRole('img',{name:'Robot practice mat',exact:true})).toHaveCount(0);
  await scrub(page,6);await expect(value(page,'Lights')).not.toContainText(/FL.*on/i);
  await scrub(page,7);await expect(value(page,'Screen')).toContainText('Done');
  await playground(page).getByRole('button',{name:'Previous action',exact:true}).click();await expect(value(page,'Screen')).toContainText('heart');
  await playground(page).getByRole('button',{name:'Back to start',exact:true}).click();expect(await position(page)).toEqual([0,0]);
});

test('watch can pause and editing code invalidates the recorded replay',async({page})=>{
  await page.goto('/studio');await run(page,'move("forward",20)\nmove("forward",20)\nmove("forward",20)');
  await playground(page).getByLabel('Playback speed').selectOption('0.5');
  await playground(page).getByRole('button',{name:'Watch run',exact:true}).click();
  await expect.poll(async()=> (await position(page))[1]).toBeGreaterThan(0);
  await playground(page).getByRole('button',{name:'Pause replay',exact:true}).click();const paused=await position(page);
  await page.waitForTimeout(400);expect(await position(page)).toEqual(paused);
  await editor(page).fill('print("new draft")');
  await expect(playground(page).getByRole('button',{name:'Watch run',exact:true})).toBeDisabled();
});

test('reduced-motion replay jumps between recorded states without fractional movement',async({page})=>{
  await page.emulateMedia({reducedMotion:'reduce'});await page.goto('/studio');await run(page,'move("forward",20)\nmove("forward",20)');
  await playground(page).getByRole('button',{name:'Watch run',exact:true}).click();
  for(let i=0;i<8;i++){expect([0,20,40]).toContain((await position(page))[1]);await page.waitForTimeout(100);}
});

test('continuous motion invents no travel and a capped trace never jumps to its omitted final pose',async({page})=>{
  await page.goto('/studio');await run(page,'run("forward",30)\nget_US_distance()\nstop_moving()');
  await scrub(page,1);expect(await position(page)).toEqual([0,0]);await expect(value(page,'Motors')).toContainText(/Request: forward at 30/i);
  await scrub(page,3);expect(await position(page)).toEqual([0,0]);
  await run(page,'for n in range(205):\n    move("forward",1)');
  await expect(playground(page)).toContainText(/5.*(omitted|not shown|additional|dropped)|truncat/i);
  await scrub(page,200);expect(await position(page)).toEqual([0,200]);
  await expect(playground(page).getByRole('button',{name:'Next action',exact:true})).toBeDisabled();
});

test('moving demo replacement is confirmed and does not automatically run code',async({page})=>{
  await page.goto('/studio');await editor(page).fill('print("keep")');
  await inspect(page);await playground(page).getByRole('button',{name:'Load moving demo',exact:true}).click();
  await page.getByRole('button',{name:'Keep my draft',exact:true}).click();await expect(editor(page)).toHaveText('print("keep")');
  await inspect(page);await playground(page).getByRole('button',{name:'Load moving demo',exact:true}).click();await page.getByRole('button',{name:'Replace draft',exact:true}).click();
  await expect(editor(page)).toContainText('move(');await expect(page.getByRole('button',{name:'Stop',exact:true})).toHaveCount(0);
});

for(const [theme,width] of [['Ocean',375],['Berry',810]]){
  test(`${theme} enlarged playground is accessible at ${width}px`,async({page})=>{
    await page.setViewportSize({width,height:900});await page.goto('/lesson?id=hello-robot');
    await page.getByRole('button',{name:'Choose your theme'}).click();await page.getByRole('dialog').getByRole('button',{name:theme,exact:true}).click();await page.keyboard.press('Escape');
    await showCode(page);await showPane(page,'Robot');
    await openPanel(page,'Tools');await page.getByRole('button',{name:'Open full studio',exact:true}).click();await showPane(page,'Robot');await inspect(page);await playground(page).getByRole('button',{name:'Enlarge playground',exact:true}).click();
    const dialog=page.getByRole('dialog',{name:'Robot playground enlarged',exact:true});await expect(dialog).toBeVisible();
    await expect(dialog.getByRole('img',{name:'Robot board replay',exact:true})).toBeVisible();
    expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);
    expect((await new AxeBuilder({page}).withTags(['wcag2a','wcag2aa','wcag21aa']).analyze()).violations).toEqual([]);
    await dialog.getByRole('button',{name:'Close playground',exact:true}).click();await expect(dialog).not.toBeVisible();
  });
}

test('mobile lesson guide pauses replay without losing the workbench',async({page})=>{
  await page.setViewportSize({width:375,height:812});await page.goto('/lesson?id=hello-robot');
  await showCode(page);
  await run(page,'move("forward",20)\nmove("forward",20)\nmove("forward",20)');
  await expect.poll(async()=> (await position(page))[1]).toBeGreaterThan(0);
  await openLesson(page);
  await expect(page.getByRole('region',{name:'Lesson guide',exact:true})).toBeVisible();
  // Read the retained state directly while its accessible region is hidden.
  const hiddenPosition=()=>page.locator('.playground-state dt').filter({hasText:/^Position$/}).locator('xpath=following-sibling::dd[1]').innerText();
  const paused=await hiddenPosition();await page.waitForTimeout(500);
  expect(await hiddenPosition()).toBe(paused);
  await closePanels(page);await showPane(page,'Robot');
  await expect(playground(page).getByRole('button',{name:'Watch run',exact:true})).toBeVisible();
  await expect(playground(page).getByRole('button',{name:'Pause replay',exact:true})).toHaveCount(0);
  await expect(value(page,'Position')).toHaveText(paused);
});
