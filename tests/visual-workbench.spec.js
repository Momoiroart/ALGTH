import {test,expect} from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import {showCode,showPane,openLesson,closePanels} from './workbench-helpers.js';
test.setTimeout(90000);
const editor=page=>page.getByRole('textbox',{name:'Python code editor'});
const mission=page=>page.getByRole('complementary',{name:'Visual mission',exact:true});
const pg=page=>page.getByRole('region',{name:'Robot playground',exact:true});
async function inViewport(page,locator){await expect(locator).toBeVisible();const b=await locator.boundingBox();expect(b.x).toBeGreaterThanOrEqual(0);expect(b.y).toBeGreaterThanOrEqual(0);expect(b.x+b.width).toBeLessThanOrEqual(page.viewportSize().width+1);expect(b.y+b.height).toBeLessThanOrEqual(page.viewportSize().height+1);}
for(const [width,height] of [[1366,768],[1440,900]])test(`code robot and visual mission fit together at ${width}x${height}`,async({page},info)=>{
 await page.setViewportSize({width,height});await page.goto('/lesson?id=hello-robot');await expect(editor(page)).toBeVisible({timeout:30000});
 for(const control of [editor(page),page.getByRole('button',{name:'Run code',exact:true}),page.getByRole('region',{name:'Run output',exact:true}),pg(page).getByRole('img',{name:'Robot board replay',exact:true}),pg(page).getByRole('button',{name:'Watch run',exact:true}),mission(page).getByRole('heading').first(),mission(page).getByRole('button',{name:'Visual hints',exact:true}),mission(page).getByRole('button',{name:'Next step',exact:true})])await inViewport(page,control);
 const code=await editor(page).boundingBox(),robot=await pg(page).boundingBox(),goal=await mission(page).boundingBox();expect(code.x+code.width).toBeLessThanOrEqual(robot.x+2);expect(robot.x+robot.width).toBeLessThanOrEqual(goal.x+2);
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);
 await page.screenshot({path:info.outputPath('three-pane.png'),fullPage:true});
});

test('visual clues and predictions preserve real Python output and drafts while next follows lesson progress',async({page})=>{
 await page.setViewportSize({width:1440,height:900});await page.goto('/lesson?id=hello-robot');await showCode(page);const code='print(6 * 7)\nmove("forward",20)';await editor(page).fill(code);await page.keyboard.press('Escape');await editor(page).evaluate(el=>el.dataset.retained='yes');
 await page.getByRole('button',{name:'Run code',exact:true}).click();await expect(page.getByText('Run finished',{exact:true})).toBeVisible({timeout:45000});await expect(page.getByRole('region',{name:'Python output',exact:true})).toHaveText('42');
 const before=await page.evaluate(()=>({progress:localStorage.getItem('momoiro.progress.v1'),draft:localStorage.getItem('momoiro.code.v1')}));
 await mission(page).getByRole('button',{name:'Visual hints',exact:true}).click();await expect(mission(page).locator('.visual-hint-panel')).toBeVisible();await expect(mission(page).getByRole('button',{name:'Hide visual hints',exact:true})).toHaveAttribute('aria-expanded','true');
 await mission(page).locator('.visual-prediction button').first().click();await expect(mission(page).getByRole('status')).toBeVisible();
 expect(await page.evaluate(()=>({progress:localStorage.getItem('momoiro.progress.v1'),draft:localStorage.getItem('momoiro.code.v1')}))).toEqual(before);
 await mission(page).getByRole('button',{name:'Next step',exact:true}).click();await expect(mission(page)).toContainText('2 / 4');await expect(editor(page)).toHaveAttribute('data-retained','yes');await expect(editor(page)).toHaveText(code.replaceAll('\n',''));await expect(page.getByRole('region',{name:'Python output',exact:true})).toHaveText('42');
 await openLesson(page);await expect(page.locator('.reading-panel h2')).toHaveText('Trace a worked example');await closePanels(page);await page.reload();await showCode(page);await expect(mission(page)).toContainText('2 / 4');await expect(editor(page)).toHaveText(code.replaceAll('\n',''));
});

for(const [theme,width,height] of [['Space',1366,768],['Ocean',1440,900],['Sunshine',810,1080],['Berry',390,844]])test(`${theme} visual workbench is accessible and preserves editing at ${width}px`,async({page},info)=>{
 await page.setViewportSize({width,height});await page.goto('/lesson?id=hello-robot');await page.getByRole('button',{name:'Choose your theme'}).click();await page.getByRole('dialog',{name:'Make it your space'}).getByRole('button',{name:theme,exact:true}).click();await page.keyboard.press('Escape');await showCode(page);
 await editor(page).fill('print("keep my idea")');await page.keyboard.press('Escape');await editor(page).evaluate(el=>el.dataset.retained='yes');
 await showPane(page,'Mission');await mission(page).getByRole('button',{name:'Visual hints',exact:true}).click();await expect(mission(page).locator('.visual-hint-panel')).toBeVisible();expect((await new AxeBuilder({page}).withTags(['wcag2a','wcag2aa','wcag21aa']).analyze()).violations).toEqual([]);
 await page.screenshot({path:info.outputPath('visual-hints.png'),fullPage:true});
 await showPane(page,'Robot');await expect(pg(page)).toBeVisible();if(width<700)await inViewport(page,pg(page).getByRole('button',{name:'Watch run',exact:true}));await showCode(page);await expect(editor(page)).toHaveAttribute('data-retained','yes');await expect(editor(page)).toHaveText('print("keep my idea")');await editor(page).press('Tab');await expect(editor(page)).not.toBeFocused();
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);
});

test('phone run opens the robot, switching panes pauses replay and preserves code and output',async({page})=>{
 await page.setViewportSize({width:390,height:844});await page.goto('/lesson?id=hello-robot');await showCode(page);const code='print(42)\nmove("forward",20)\nmove("forward",20)\nmove("forward",20)';await editor(page).fill(code);await page.keyboard.press('Escape');await page.getByRole('button',{name:'Run code',exact:true}).click();
 await expect(page.getByRole('navigation',{name:'Workspace view'}).getByRole('button',{name:'Robot',exact:true})).toHaveAttribute('aria-pressed','true',{timeout:45000});await expect(pg(page).getByRole('button',{name:'Pause replay',exact:true})).toBeVisible();
 await showCode(page);await expect(editor(page)).toHaveText(code.replaceAll('\n',''));await expect(page.getByRole('region',{name:'Python output',exact:true})).toHaveText('42');const position=()=>page.locator('.playground-state dt').filter({hasText:/^Position$/}).locator('xpath=following-sibling::dd[1]').textContent();const paused=await position();await page.waitForTimeout(250);expect(await position()).toBe(paused);await showPane(page,'Robot');await expect(pg(page).getByRole('button',{name:'Watch run',exact:true})).toBeVisible();expect(await position()).toBe(paused);
});

test('visual creation reflects the current task and quiz can reopen without completing the lesson',async({page})=>{
 await page.setViewportSize({width:1440,height:900});await page.goto('/lesson?id=hello-robot');await showCode(page);await editor(page).fill('print("my saved creation")');
 for(let step=0;step<3;step++)await mission(page).getByRole('button',{name:'Next step',exact:true}).click();
 await expect(mission(page).getByRole('heading',{name:'Make a quiet welcome',exact:true})).toBeVisible();await expect(mission(page)).toContainText('Use the supported square picture.');await expect(mission(page)).not.toContainText('Play happy');await expect(mission(page).locator('.visual-prediction')).toHaveCount(0);
 await mission(page).getByRole('button',{name:'Visual hints',exact:true}).click();await expect(mission(page)).not.toContainText('play_sound("happy")');
 await mission(page).getByRole('button',{name:'Try the challenge',exact:true}).click();await expect(page.getByRole('dialog')).toBeVisible();await page.getByRole('button',{name:'Keep my draft',exact:true}).click();await expect(editor(page)).toHaveText('print("my saved creation")');
 await mission(page).getByRole('button',{name:'Open quiz',exact:true}).click();await closePanels(page);await expect(mission(page).getByRole('heading',{name:'Ready for a quick check?',exact:true})).toBeVisible();await mission(page).getByRole('button',{name:'Open quiz',exact:true}).click();await expect(page.getByRole('region',{name:'Lesson guide',exact:true})).toBeVisible();await expect(page.getByRole('button',{name:'Check answer',exact:true})).toBeVisible();expect(await page.evaluate(()=>JSON.parse(localStorage.getItem('momoiro.progress.v1'))['hello-robot'].completed||false)).toBe(false);
});


test('phone guide returns keyboard focus to code and visual next focuses the visible task',async({page})=>{
 await page.setViewportSize({width:390,height:844});await page.goto('/lesson?id=hello-robot');await showCode(page);await editor(page).fill('print("keep keyboard focus")');await page.keyboard.press('Escape');await showPane(page,'Robot');await openLesson(page);await page.getByRole('button',{name:'Try code here',exact:true}).click();await expect(editor(page)).toBeVisible();await expect(editor(page)).toBeFocused();await expect(editor(page)).toHaveText('print("keep keyboard focus")');
 await showPane(page,'Mission');await mission(page).getByRole('button',{name:'Next step',exact:true}).click();await expect(mission(page).getByRole('heading').first()).toBeFocused();await expect(page.getByRole('region',{name:'Lesson guide',exact:true})).not.toBeVisible();
});
