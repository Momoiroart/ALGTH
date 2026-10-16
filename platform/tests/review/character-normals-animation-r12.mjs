import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import { readFileSync,writeFileSync,mkdirSync } from 'node:fs';
const require=createRequire(new URL('../../package.json',import.meta.url));
const {chromium}=require('@playwright/test');
const base=resolve(process.argv[2]??'../../review/2026-10-13_character-surfaces-r12');mkdirSync(base+'/animation-comparison',{recursive:true});
let character='wun',variant='current';const browser=await chromium.launch({channel:'msedge'});
try{
const page=await browser.newPage({viewport:{width:700,height:650}});const errors=[];page.on('pageerror',e=>errors.push(String(e)));
await page.route('**/*',r=>/\/(auth|rest|functions|storage)\/v1\//.test(r.request().url())?r.abort():r.continue());
await page.route('**/characters-surface-r12',r=>r.fulfill({contentType:'text/html',body:'<!doctype html><html><body style="margin:0"></body></html>'}));
await page.route(/characters-r2\/(wun|tumtum|tao|mok)\.glb/,r=>new URL(r.request().url()).search?r.continue():r.fulfill({contentType:'model/gltf-binary',body:readFileSync(`${base}/${character}-${variant}.glb`)}));
await page.goto((process.env.DIAGNOSTIC_URL??'http://127.0.0.1:5232')+'/characters-surface-r12');
await page.evaluate(async()=>{
const THREE=await import('/node_modules/.vite/deps/three.js');const {loadModels}=await import('/src/features/auth/journey/models.ts');
const renderer=new THREE.WebGLRenderer({antialias:true});renderer.setSize(700,650);renderer.setPixelRatio(1);renderer.setClearColor('#dce7e8');document.body.append(renderer.domElement);
const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(38,700/650,.1,100);const key=new THREE.DirectionalLight('#fff0d1',2.4);key.position.set(-8,20,12);scene.add(key,new THREE.HemisphereLight('#d5e5f3','#5c6c67',2.2));let req,root,model,mixer,parts=[],temps=[];
window.loadCharacter=async name=>{root?.removeFromParent();temps.forEach(m=>m.dispose());temps=[];parts=[];req?.dispose();req=loadModels(renderer,[name]);model=(await req.promise)[name];root=model.scene;mixer=new THREE.AnimationMixer(root);root.traverse(n=>{if(n.isMesh)parts.push({node:n,painted:n.material});});scene.add(root);return{clips:model.animations.map(a=>a.name),materials:parts.map(p=>({type:p.painted.type,flatShading:p.painted.flatShading,normalMap:!!p.painted.normalMap,roughness:p.painted.roughness,metalness:p.painted.metalness,customShader:p.painted.onBeforeCompile.toString()}))};};
window.renderCharacter=(mode,angle,clipName,fraction)=>{mixer.stopAllAction();const clip=model.animations.find(c=>c.name===clipName);if(!clip)throw Error("Missing clip "+clipName);mixer.clipAction(clip).play();mixer.setTime(clip.duration*fraction);root.updateMatrixWorld(true);for(const{node,painted}of parts){if(mode==='paint')node.material=painted;else{const m=mode==='clay'?new THREE.MeshStandardMaterial({color:'#b8c4c5',roughness:.8,side:painted.side}):new THREE.MeshBasicMaterial({color:painted.color,map:painted.map,side:painted.side});temps.push(m);node.material=m;}}root.rotation.y=angle;const box=new THREE.Box3().setFromObject(root),c=box.getCenter(new THREE.Vector3()),s=box.getSize(new THREE.Vector3());camera.position.copy(c).add(new THREE.Vector3(s.y*.1,s.y*.06,s.y*2.5));camera.lookAt(c);renderer.render(scene,camera);return{triangles:renderer.info.render.triangles,calls:renderer.info.render.calls};};
});
const records=[];
for(character of ['wun','tao'])for(variant of ['current','masked-packed']){
const loaded=await page.evaluate(n=>window.loadCharacter(n),character);
for(const clip of loaded.clips)for(const fraction of [.25,.7]){const data=await page.evaluate(a=>window.renderCharacter(...a),['paint',-.45,clip,fraction]);const file=`${character}-${variant}-${clip}-${fraction}.png`;await page.screenshot({path:base+'/animation-comparison/'+file});records.push({character,variant,clip,fraction,file,...data,...loaded});}}
writeFileSync(base+'/animation-comparison/verification.json',JSON.stringify({scope:'Isolated original versus semantic masked-normal candidates; blocked APIs. No authentication or full-world acceptance claim.',lighting:'key2.4/hemi2.2 unchanged; identical sampled animation times',errors,records},null,2));
}finally{await browser.close();}
