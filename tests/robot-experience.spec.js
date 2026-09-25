import {openLesson,closePanels,showCode,showPane,resetReplay,openPanel} from './workbench-helpers.js';
import {test,expect} from '@playwright/test';

test.setTimeout(90000);
const playground=page=>page.getByRole('region',{name:'Robot playground',exact:true});
const editor=page=>page.getByRole('textbox',{name:'Python code editor'});
async function run(page,code){await showCode(page);await editor(page).fill(code);await page.keyboard.press('Escape');await page.getByRole('button',{name:'Run code',exact:true}).click();await expect(page.getByText('Run finished',{exact:true})).toHaveCount(1,{timeout:45000});await resetReplay(page);}
async function openInspector(page){await showPane(page,'Robot');const details=playground(page).locator('.playground-inspect');if(!await details.evaluate(el=>el.open))await playground(page).getByRole('button',{name:'Inspect robot',exact:true}).click();}
async function observeAudio(page,{hold=false}={}){
  await page.addInitScript(({hold})=>{
    const Native=window.AudioContext||window.webkitAudioContext;
    window.audioEvidence={contexts:[],starts:[],stops:[],peak:0,hold,pending:[],supported:!!Native};
    if(!Native)return;
    class ObservedAudio extends Native {
      constructor(...args){super(...args);window.audioEvidence.contexts.push(this);this.scope=super.createAnalyser();this.scope.fftSize=512;this.scope.connect(this.destination);const sample=()=>{const values=new Float32Array(512);this.scope.getFloatTimeDomainData(values);window.audioEvidence.peak=Math.max(window.audioEvidence.peak,...values.map(Math.abs));if(super.state!=='closed')requestAnimationFrame(sample);};requestAnimationFrame(sample);}
      get state(){return window.audioEvidence.hold?'suspended':super.state;}
      resume(){if(window.audioEvidence.hold)return new Promise(resolve=>window.audioEvidence.pending.push(()=>super.resume().then(resolve)));return super.resume();}
      createGain(){const node=super.createGain(),connect=node.connect.bind(node);node.connect=(target,...args)=>connect(target===this.destination?this.scope:target,...args);return node;}
      createOscillator(){const node=super.createOscillator(),start=node.start.bind(node),stop=node.stop.bind(node);node.start=(when)=>{window.audioEvidence.starts.push({frequency:node.frequency.value,when});return start(when);};node.stop=(when)=>{window.audioEvidence.stops.push({immediate:when===undefined,when});return stop(when);};return node;}
    }
    window.AudioContext=ObservedAudio;
    window.releaseAudio=()=>{window.audioEvidence.hold=false;for(const release of window.audioEvidence.pending.splice(0))release();};
  },{hold});
}

test('replica wheels turn in command directions and freeze when paused',async({page})=>{
  await page.goto('/studio');await run(page,'move("forward",20,speed=30)\nturn(90,speed=30)\nmove("left",10,speed=30)\nmove("forward",0)\nmove("forward",10,speed=0)');
  const pg=playground(page);await pg.getByLabel('Robot view',{exact:true}).selectOption('board');
  await pg.getByLabel('Playback speed').selectOption('0.5');
  const phases=()=>pg.locator('[data-wheel]').evaluateAll(nodes=>Object.fromEntries(nodes.map(n=>[n.dataset.wheel,Number(n.dataset.phase)])));
  await pg.getByRole('button',{name:'Watch run',exact:true}).click();
  await expect.poll(async()=>Math.abs((await phases()).FR)).toBeGreaterThan(3);
  await expect(pg.getByRole('group',{name:'Wheel activity'})).toContainText('Wheels turning');
  await pg.getByRole('button',{name:'Pause replay'}).click();const paused=await phases();await page.waitForTimeout(150);expect(await phases()).toEqual(paused);
  const slider=pg.getByRole('slider',{name:'Replay action'});await slider.focus();await slider.press('Home');await slider.press('ArrowRight');
  await pg.getByRole('button',{name:'Watch run',exact:true}).click();
  await expect(pg.locator('[data-wheel="FL"]')).toHaveAttribute('data-direction','1');
  await expect(pg.locator('[data-wheel="FR"]')).toHaveAttribute('data-direction','-1');
  await pg.getByRole('button',{name:'Pause replay'}).click();
  await slider.focus();await slider.press('End');await slider.press('ArrowLeft');
  const stopped=await phases();await pg.getByRole('button',{name:'Watch run',exact:true}).click();await page.waitForTimeout(150);
  expect(await phases()).toEqual(stopped);await expect(pg.getByRole('group',{name:'Wheel activity'})).toContainText('Wheels stopped');
  await run(page,'run("forward",30)');await slider.focus();await slider.press('End');
  await expect(pg.getByRole('group',{name:'Wheel activity'})).toContainText('Motion requested');
  const ended=await phases();await page.waitForTimeout(150);expect(await phases()).toEqual(ended);
});

test('sound previews produce audio or report unavailable, with safe replay and mute',async({page})=>{
  await observeAudio(page);await page.goto('/studio');
  await run(page,'play_sound("happy")\nmove("forward",20)\nplay_sound("alarm")');
  expect(await page.evaluate(()=>window.audioEvidence.contexts.length)).toBe(0);
  await openInspector(page);const pg=playground(page);
  await pg.getByRole('button',{name:'Preview selected sound'}).click();
  if(!await page.evaluate(()=>window.audioEvidence.supported)){await expect(pg.getByRole('status')).toContainText('Sound unavailable');await openPanel(page,'Inputs');await page.getByRole('radio',{name:'Real robot',exact:true}).check();await showPane(page,'Robot');await expect(page.getByRole('region',{name:'Robot upload guide'})).toBeVisible();return;}
  await expect.poll(()=>page.evaluate(()=>window.audioEvidence.peak),{intervals:[20,40,60]}).toBeGreaterThan(.0001);
  expect(await page.evaluate(()=>window.audioEvidence.starts.slice(0,4).map(s=>s.frequency))).toEqual([523,659,784,1047]);
  await pg.getByLabel('Playback speed').selectOption('0.5');await pg.getByRole('button',{name:'Watch run',exact:true}).click();
  await pg.getByLabel('Try a sound').selectOption('alarm');
  await page.evaluate(()=>{window.audioEvidence.peak=0;window.audioEvidence.stops=[];window.audioEvidence.starts=[];});
  await pg.getByRole('button',{name:'Preview selected sound'}).click();
  await expect(pg.getByRole('button',{name:'Watch run',exact:true})).toBeVisible();
  await expect.poll(()=>page.evaluate(()=>window.audioEvidence.peak),{intervals:[20,40,60]}).toBeGreaterThan(.0001);
  expect(await page.evaluate(()=>window.audioEvidence.starts.slice(-4).map(s=>s.frequency))).toEqual([880,440,880,440]);
  await pg.getByRole('switch',{name:'Sound previews'}).click();
  await expect(pg.getByRole('switch',{name:'Sound previews'})).not.toBeChecked();
  const count=await page.evaluate(()=>window.audioEvidence.starts.length);await page.waitForTimeout(200);expect(await page.evaluate(()=>window.audioEvidence.starts.length)).toBe(count);
  await openPanel(page,'Inputs');await page.getByRole('radio',{name:'Real robot',exact:true}).check();await showPane(page,'Robot');
  await expect.poll(()=>page.evaluate(()=>window.audioEvidence.contexts.every(context=>context.state==='closed'))).toBe(true);
});

test('editing cancels a pending preview or remains usable without audio support',async({page})=>{
  await observeAudio(page,{hold:true});await page.goto('/studio');await openInspector(page);
  await playground(page).getByRole('button',{name:'Preview selected sound'}).click();
  await showCode(page);await editor(page).fill('print("new draft")');await showPane(page,'Robot');
  if(!await page.evaluate(()=>window.audioEvidence.supported)){await expect(page.locator('.cm-content')).toHaveText('print("new draft")');await expect(playground(page).getByRole('status')).toContainText('Sound unavailable');return;}
  await page.evaluate(()=>window.releaseAudio());await page.waitForTimeout(100);
  expect(await page.evaluate(()=>window.audioEvidence.starts.length)).toBe(0);
  await playground(page).getByRole('button',{name:'Preview selected sound'}).click();
  await expect.poll(()=>page.evaluate(()=>window.audioEvidence.starts.length)).toBeGreaterThan(0);
});

for(const [width,height] of [[390,844],[810,1080],[1440,900]]){
  test(`code, robot and playback remain reachable at ${width} by ${height}`,async({page})=>{
    await page.setViewportSize({width,height});await page.goto('/lesson?id=hello-robot');
    await showCode(page);
    await expect(editor(page)).toBeVisible({timeout:30000});
    const controls=[editor(page),page.getByRole('button',{name:'Run code',exact:true}),playground(page).getByRole('button',{name:'Watch run',exact:true})];
    for(const [index,control] of controls.entries()){if(width<700){await showPane(page,index===2?'Robot':'Code');await control.scrollIntoViewIfNeeded();}const rect=await control.boundingBox();expect(rect.y).toBeGreaterThanOrEqual(0);expect(rect.y+rect.height).toBeLessThanOrEqual(height);}
    expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);
    await expect(playground(page).getByRole('switch',{name:'Sound previews',exact:true})).toBeVisible();
  });
}
