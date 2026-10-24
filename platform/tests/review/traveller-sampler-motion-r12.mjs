// Traveller-only real-time sampler check; original images/mesh/skin/clips/normals remain identical.
import { chromium } from '@playwright/test';
import { readFileSync, mkdirSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
const base='D:/prototype1/review/2026-10-13_traveller-surface-r12',out=`${base}/sampler-motion`;mkdirSync(out,{recursive:true});
const files={current:`${base}/approved.glb`,noMip:`${base}/paint-candidate/no-mip.glb`};
const browser=await chromium.launch({channel:'msedge'}),records=[];
try{for(const [name,file] of Object.entries(files)){
 const context=await browser.newContext({viewport:{width:1000,height:720},recordVideo:{dir:out,size:{width:1000,height:720}}});const page=await context.newPage(),blocked=[];
 await page.route('**/*',route=>{if(/\/(auth|rest|functions|storage)\/v1\//.test(route.request().url())){blocked.push(route.request().url());return route.abort();}return route.continue();});
 await page.route('**/traveller-sampler-motion',route=>route.fulfill({contentType:'text/html',body:'<!doctype html><html><body style="margin:0"></body></html>'}));
 await page.route(/traveller\/traveller\.glb/,route=>new URL(route.request().url()).search?route.continue():route.fulfill({contentType:'model/gltf-binary',body:readFileSync(file)}));
 await page.goto('http://127.0.0.1:5232/traveller-sampler-motion');
 await page.evaluate(async()=>{
  const T=await import('/node_modules/.vite/deps/three.js'),{loadModels}=await import('/src/features/auth/journey/models.ts'),{dressVoyage}=await import('/src/features/auth/journey/stationLife.ts');
  const renderer=new T.WebGLRenderer({antialias:true});renderer.setSize(1000,720);renderer.setPixelRatio(1);renderer.setClearColor('#dce7e8');document.body.append(renderer.domElement);
  const request=loadModels(renderer,['boat','traveller']),models=await request.promise,scene=new T.Scene(),boat=new T.Group();scene.add(boat);const voyage=dressVoyage(models,boat);
  const key=new T.DirectionalLight('#fff0d1',2.4);key.position.set(-8,20,12);scene.add(key,new T.HemisphereLight('#d5e5f3','#5c6c67',2.2));const camera=new T.PerspectiveCamera(48,1000/720,.1,240);
  const target=new T.Vector3(0,.9,0);const view=(distance,angle)=>{camera.position.set(Math.sin(angle)*distance,2,Math.cos(angle)*distance);camera.lookAt(target);renderer.render(scene,camera);};
  window.still=(distance,angle)=>view(distance,angle);
  window.runMotion=()=>new Promise(resolve=>{let start,last;const gaps=[];function frame(now){start??=now;last??=now;const elapsed=(now-start)/1000,dt=Math.min((now-last)/1000,.1);gaps.push(now-last);last=now;voyage.tick(dt,1,false,elapsed>7);boat.position.y=.12+Math.sin(elapsed*1.7)*.055;boat.rotation.y=Math.sin(elapsed*.7)*.3;const distance=6.5+3.8*Math.sin(elapsed*.48);view(distance,.7+elapsed*.24);if(elapsed<10)requestAnimationFrame(frame);else resolve({seconds:elapsed,frames:gaps.length,maxFrameGap:Math.max(...gaps),triangles:renderer.info.render.triangles});}requestAnimationFrame(frame);});
  window.cleanup=()=>{voyage.dispose();request.dispose();renderer.dispose();};view(6.5,.7);
 });
 for(const [label,distance,angle] of [['voyage',6.5,.7],['distant',12,1.1],['oblique',4.8,1.4]]){await page.evaluate(a=>window.still(...a),[distance,angle]);await page.screenshot({path:`${out}/${name}-${label}.png`});}
 const motion=await page.evaluate(()=>window.runMotion());await page.screenshot({path:`${out}/${name}-arrived.png`});await page.evaluate(()=>window.cleanup());
 const video=page.video();await context.close();await video.saveAs(`${out}/${name}.webm`);if(blocked.length)throw Error('Unexpected API request');records.push({name,file,sha256:createHash('sha256').update(readFileSync(file)).digest('hex'),...motion});
}}finally{await browser.close();}
writeFileSync(`${out}/verification.json`,JSON.stringify({scope:'Guest-only isolated actual dressVoyage boat/idle/wave/bob; FOV48, camera distances roughly2.7-12 units and oblique angles. Real-time videos, no whole-app acceptance.',source:'platform/tests/review/traveller-sampler-motion-r12.mjs',records},null,2));
