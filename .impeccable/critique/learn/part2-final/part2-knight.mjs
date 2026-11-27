import { chromium } from '@playwright/test';
const base='http://127.0.0.1:5240', dir='C:/prototype1/.worktrees/relief-tester/.scratch/part2-repro/';
const b=await chromium.launch({channel:'msedge'});
try{ for (const [w,h] of [[1440,900],[390,844]]) {
 const c=await b.newContext({viewport:{width:w,height:h},isMobile:w<800,hasTouch:w<800});await c.addInitScript(()=>localStorage.setItem('algorithmics.language','en'));const p=await c.newPage();
 await p.goto(base+'/login');const bd=p.locator('.journey-board .journey-primary');if(await bd.isVisible().catch(()=>false))await bd.click();
 await p.locator('[data-journey-sign-in]').click();await p.locator('#login-identifier').fill('demo.student.ready');await p.locator('#login-password').fill('LocalDemo!2026');await p.locator('form .auth-primary').click();await p.waitForURL('**/learn');
 await p.goto(base+'/learn/courses');await p.waitForTimeout(2000);
 const strip=await p.evaluate(()=>{const e=[...document.querySelectorAll('*')].find(x=>x.scrollWidth>x.clientWidth+4&&getComputedStyle(x).overflowX!=='visible'&&x.querySelector('img'));return e?{cls:e.className,sw:e.scrollWidth,cw:e.clientWidth}:null});
 const knight=p.getByText('Coding Knight',{exact:true}).first();await knight.click();await p.waitForTimeout(1500);
 await p.screenshot({path:dir+`courses-knight-selected-${w}.png`,fullPage:true});
 const thumbs=await p.evaluate(()=>[...document.images].filter(i=>/knight/.test(i.currentSrc)).map(i=>{const r=i.getBoundingClientRect();return{src:i.currentSrc.split('/').pop(),w:Math.round(r.width),h:Math.round(r.height),nat:i.naturalWidth}}));
 console.log(w,JSON.stringify({strip,thumbs}));
 const setoff=p.getByRole('button',{name:/Set off/i}).first(); if(await setoff.isVisible().catch(()=>false)){await setoff.click();await p.waitForTimeout(2500);await p.screenshot({path:dir+`knight-course-${w}.png`,fullPage:true});console.log(w,'course url',new URL(p.url()).pathname+new URL(p.url()).search, JSON.stringify(await p.evaluate(()=>[...document.images].filter(i=>i.getBoundingClientRect().width>0).map(i=>({s:i.currentSrc.split('/').pop().slice(0,40),ok:i.naturalWidth>0,w:Math.round(i.getBoundingClientRect().width)})))));}
 await c.close();}}finally{await b.close()}
