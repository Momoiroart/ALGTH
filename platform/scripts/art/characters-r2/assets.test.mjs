// Decode the shipped compressed assets, without a GPU or browser acceptance claim.
import { readFileSync, readdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { it, expect } from 'vitest';
import { Box3, Vector3, AnimationMixer, LoopOnce, Raycaster, DoubleSide, Group } from '../../../apps/web/node_modules/three/build/three.module.js';
import { dressStations, MEADOW_SLIME_SPOTS } from '../../../apps/web/src/features/auth/journey/stationLife.ts';
import { STOP_MODELS } from '../../../apps/web/src/features/auth/journey/assetManager.ts';
import { ROUTE_TRIANGLE_RESERVE } from '../../../apps/web/src/features/auth/journey/scene.ts';
import { MODEL_NAMES, MODEL_FILES } from '../../../apps/web/src/features/auth/journey/models.ts';
import { GLTFLoader } from '../../../apps/web/node_modules/three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from '../../../apps/web/node_modules/three/examples/jsm/libs/meshopt_decoder.module.js';
const root = new URL('../../../apps/web/src/features/auth/journey/assets/', import.meta.url);
const legacy = new URL('../../../art/legacy-inputs/journey/', import.meta.url);
const manifest = JSON.parse(readFileSync(new URL('characters-r2/manifest.json', root), 'utf8'));
const expected = { wun: ['celebrate','count','fits','focus','hop','idle','look','wave'], tumtum: ['celebrate','fits','idle','look','plant','walk','wave'], tao: ['act','celebrate','fits','focus','idle','load','look','timetable','wave'], mok: ['celebrate','fits','focus','hold','idle','look'] };
it('changes Wun texture encoding without changing its R9 geometry, normals, skin or clips',()=>{
 const asset=glb('characters-r2/wun.glb'),pin=manifest.assets.find(row=>row.file==='wun.glb');
 expect(asset.doc.images[0].mimeType).toBe('image/webp');
 expect(textureSize(asset,asset.doc.images[0])).toEqual([1024,1024]);
 const view=asset.doc.bufferViews[asset.doc.images[0].bufferView];expect(view.byteOffset??0).toBe(0);
 const repair=JSON.parse(readFileSync(new URL('characters-r2/normals-r12.json',root),'utf8')).wun;
 const nonTexture=asset.bin.subarray(Math.ceil(view.byteLength/4)*4,repair.baselineBinaryBytes);
 expect(nonTexture.length).toBe(101572);
 expect(createHash('sha256').update(nonTexture).digest('hex')).toBe('64d55ec54dfaff2a36bbe2a1f5c395e211011e261c9f131af05989a11e4b5e34');
 expect(pin.geometryAnimationSha256).toBe('64d55ec54dfaff2a36bbe2a1f5c395e211011e261c9f131af05989a11e4b5e34');
});
function glb(path,base=root) {
 const file=path.startsWith('shared/') ? new URL('../../../packages/lantern-art/assets/models/'+path.slice(7),import.meta.url) : new URL(path,base);
 const bytes=readFileSync(file),n=bytes.readUInt32LE(12);
 expect(bytes.readUInt32LE(8)).toBe(bytes.length);
 return {bytes,doc:JSON.parse(bytes.toString('utf8',20,20+n)),bin:bytes.subarray(28+n)};
}
function geometryOnly({doc,bin}) {
 doc=structuredClone(doc);delete doc.images;delete doc.textures;delete doc.samplers;doc.materials=[];
 for(const m of doc.meshes)for(const p of m.primitives)delete p.material;
 doc.extensionsRequired=(doc.extensionsRequired??[]).filter(e=>!['KHR_texture_basisu','EXT_texture_webp'].includes(e));
 const raw=Buffer.from(JSON.stringify(doc)),json=Buffer.alloc(Math.ceil(raw.length/4)*4,32);json.set(raw);
 const b=Buffer.alloc(28+json.length+bin.length);b.write('glTF');b.writeUInt32LE(2,4);b.writeUInt32LE(b.length,8);
 b.writeUInt32LE(json.length,12);b.write('JSON',16);json.copy(b,20);b.writeUInt32LE(bin.length,20+json.length);b.write('BIN\0',24+json.length);bin.copy(b,28+json.length);
 return b.buffer.slice(b.byteOffset,b.byteOffset+b.length);
}
function bounds(root) {
 root.updateMatrixWorld(true);const b=new Box3(),v=new Vector3();
 root.traverse(o=>{if(o.isMesh){o.skeleton?.update();for(let i=0;i<o.geometry.attributes.position.count;i++)b.expandByPoint(o.getVertexPosition(i,v).applyMatrix4(o.matrixWorld));}});
 return b;
}
function textureSize(a, image) {
 const v=a.doc.bufferViews[image.bufferView],b=a.bin.subarray(v.byteOffset??0,(v.byteOffset??0)+v.byteLength);
 if(image.mimeType==='image/png') {
  expect(b.subarray(0,8).toString('hex')).toBe('89504e470d0a1a0a');
  expect(b.readUInt32BE(8)).toBe(13);expect(b.toString('ascii',12,16)).toBe('IHDR');
  return [b.readUInt32BE(16),b.readUInt32BE(20)];
 }
 if(image.mimeType==='image/ktx2') {
  expect(b.subarray(0,12).toString('hex')).toBe('ab4b5458203230bb0d0a1a0a');return [b.readUInt32LE(20),b.readUInt32LE(24)];
 }
 expect(image.mimeType).toBe('image/webp');expect(b.toString('ascii',0,4)).toBe('RIFF');expect(b.toString('ascii',8,12)).toBe('WEBP');
 const type=b.toString('ascii',12,16);
 if(type==='VP8X')return [1+b.readUIntLE(24,3),1+b.readUIntLE(27,3)];
 if(type==='VP8L'){const bits=b.readUInt32LE(21);return [1+(bits&0x3fff),1+((bits>>>14)&0x3fff)];}
 expect(type).toBe('VP8 ');return [b.readUInt16LE(26)&0x3fff,b.readUInt16LE(28)&0x3fff];
}
it('gives Wun a continuously receding lower chest without the former belly shelf',async()=>{
 await MeshoptDecoder.ready;
 const model=await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(geometryOnly(glb('characters-r2/wun.glb')),'');
 model.scene.updateMatrixWorld(true);
 model.scene.traverse(o=>{if(o.isMesh){o.material.side=DoubleSide;o.skeleton?.update();}});
 // Sample the actual shipped skin below the smile, left of the separate basket.
 // The old cylindrical warp bulged forward again between .35 and .55m.
 for(const x of [-.25,-.125,0]) {
  const depths=[.35,.40,.45,.50,.55,.60].map(y=>{
   const hit=new Raycaster(new Vector3(x,y,3),new Vector3(0,0,-1)).intersectObject(model.scene,true)[0];
   expect(hit,`front surface at ${x},${y}`).toBeDefined();return hit.point.z;
  });
  expect(depths[0]-depths[4],`rounded chest at x=${x}`).toBeGreaterThan(.012);
  for(let i=1;i<depths.length;i++)expect(depths[i]-depths[i-1],`no forward shelf at x=${x}, sample ${i}`).toBeLessThan(.003);
 }
});
it('keeps shipped friends on their islands after cloning, outlining and animating',async()=>{
 await MeshoptDecoder.ready;
 const assets=Object.fromEntries(await Promise.all(MODEL_NAMES.map(async name=>{
  const asset=glb(MODEL_FILES[name]);
  return [name,await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(geometryOnly(asset),'')];
 })));
 const islands=Array.from({length:6},(_,i)=>{const g=new Group();g.position.set(i%2?7.5:-7.5,0,-20*i);return g;});
 const boat=new Group(),world=new Group();world.add(...islands,boat);
 const life=dressStations(assets,islands,boat,g=>g,()=>{});
 for(const index of [1,2,3,4]){
  life.tick(1,.2,index,false,null,null,[]);
  if(index===2)life.tick(1,.2,index,false,2,{station:2,count:5,completed:10,running:false,run:1},[]);
  if(index===3)life.tick(1,.2,index,false,3,{station:3,count:5,completed:0,running:true,run:1},[]);
  islands[index].updateMatrixWorld(true);
  const b=bounds(life.actors[index]),center=b.getCenter(new Vector3());
  expect(center.distanceTo(islands[index].position)).toBeLessThan(5);
  expect(b.getSize(new Vector3()).y).toBeGreaterThan(1);
  expect(b.getSize(new Vector3()).y).toBeLessThan(3);
  for(const child of index===1?life.slimes:[]){
   const s=bounds(child);expect(s.getSize(new Vector3()).y).toBeGreaterThan(.6);expect(s.getSize(new Vector3()).y).toBeLessThan(1.1);
  }
  expect(bounds(life.traveller).getSize(new Vector3()).y).toBeLessThan(1.5);
  if(index===1) {
   // Actual skinned Wun must not occlude any small face from the three delivered camera angles.
   const actor=life.actors[index];actor.traverse(o=>{if(o.isMesh)o.material.side=DoubleSide;});
   for(const offset of [[4.5,1.8,7.5],[3.2,.8,10.5],[2.4,.6,4.8]]) {
    const eye=islands[index].position.clone().add(new Vector3(-.8+offset[0],1.35+offset[1],1.2+offset[2]));
    for(const slime of life.slimes){
     const face=slime.getWorldPosition(new Vector3()).add(new Vector3(0,.58,.12));
     const distance=eye.distanceTo(face),ray=new Raycaster(eye,face.clone().sub(eye).normalize(),0,distance-.05);
     expect(ray.intersectObject(actor,true),`Wun covers slime face from ${offset}`).toHaveLength(0);
    }
   }
   // Feet, not just actor centers, must remain on the authored grass after restaging.
   const ground=assets.meadow.scene;ground.updateMatrixWorld(true);
   for(const [x,z] of MEADOW_SLIME_SPOTS)for(let k=0;k<12;k++){
    const angle=k*Math.PI/6,ray=new Raycaster(new Vector3(x+Math.cos(angle)*.3,5,z+Math.sin(angle)*.3),new Vector3(0,-1,0));
    const hit=ray.intersectObject(ground,true)[0];expect(hit).toBeDefined();expect(Math.abs(hit.point.y-.27)).toBeLessThan(.015);
   }
  }
  for(const outlined of [false,true]){
   islands.forEach((island,i)=>{island.visible=i===index;});
   life.setOutlines(outlined);let triangles=0;
   world.traverseVisible(o=>{if(o.isMesh)triangles+=(o.geometry.index?.count??o.geometry.attributes.position.count)/3*(o.isInstancedMesh?o.count:1);});
   // The real scene-graph test verifies this route/effect reserve for each stop.
   expect(triangles+ROUTE_TRIANGLE_RESERVE).toBeLessThan(outlined?120000:60000);
  }
 }
 life.dispose();
});
// The live Tumtum and Mok are the 26 Nov redesign (Owner-accepted cute cast). They carry their own contract below;
// the legacy r2 rows keep the original pins so their history tests stay meaningful.
const redesignRows=manifest.redesign??[];
it('lists every live redesign model the journey loads',()=>{
 const live=Object.values(MODEL_FILES).filter(file=>file.includes('-redesign.glb')).map(file=>file.split('/').pop()).sort();
 expect(redesignRows.map(row=>row.file).sort()).toEqual(live);
});
it.each(redesignRows)('$file fits the per-model budget and keeps its identity motion',async row=>{
 const asset=glb('characters-r2/'+row.file),{bytes,doc}=asset,name=row.file.replace('-redesign.glb','');
 expect(createHash('sha256').update(bytes).digest('hex')).toBe(row.sha256);
 expect(bytes.length).toBeLessThan(500*1024);expect(bytes.length).toBe(row.bytes);
 expect(doc.materials).toHaveLength(1);expect(doc.meshes.flatMap(m=>m.primitives)).toHaveLength(1);
 const triangles=doc.meshes.flatMap(m=>m.primitives).reduce((sum,p)=>sum+doc.accessors[p.indices].count/3,0);
 expect(triangles).toBe(row.triangles);expect(triangles).toBeLessThanOrEqual(16000);
 for(const image of doc.images??[]) for(const side of textureSize(asset,image)) expect(side).toBeLessThanOrEqual(1024);
 await MeshoptDecoder.ready;
 const model=await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(geometryOnly(asset),'');
 const rest=bounds(model.scene).getSize(new Vector3());
 if(name==='mok'){
  // Mok floats as one group by design (provenance: no paid humanoid rig).
  expect(doc.skins??[]).toHaveLength(0);expect(model.animations).toHaveLength(0);return;
 }
 expect(model.animations.map(a=>a.name).sort()).toEqual(expected[name]);
 expect(doc.skins).toHaveLength(1);expect(doc.skins[0].joints).toHaveLength(24);
 const mixer=new AnimationMixer(model.scene);
 for(const clip of model.animations){
  mixer.stopAllAction();const action=mixer.clipAction(clip);action.setLoop(LoopOnce,1);action.clampWhenFinished=true;action.play();
  for(let i=0;i<=16;i++){mixer.setTime(clip.duration*i/16);const b=bounds(model.scene);
   expect([...b.min,...b.max].every(Number.isFinite),`${name}/${clip.name}/${i}`).toBe(true);
   expect(b.getSize(new Vector3()).length(),`${name}/${clip.name}/${i} no gross stretch`).toBeLessThan(rest.length()*1.7);}
 }
 mixer.stopAllAction();mixer.uncacheRoot(model.scene);
});
it.each(manifest.assets)('$file retains identity clips, compact textures, volume and bounded skin deformation',async row=>{
 const asset=glb('characters-r2/'+row.file),{bytes,doc,bin}=asset,name=row.file.slice(0,-4);
 expect(createHash('sha256').update(bytes).digest('hex')).toBe(row.sha256);
 expect(bytes.length).toBeLessThan(500*1024);expect(bytes.length).toBe(row.bytes);
 expect(doc.images).toHaveLength(1);expect(doc.materials).toHaveLength(1);
 expect(doc.meshes.flatMap(m=>m.primitives)).toHaveLength(1);
 const triangles=doc.meshes.flatMap(m=>m.primitives).reduce((sum,p)=>sum+doc.accessors[p.indices].count/3,0);
 expect(triangles).toBe(row.triangles);expect(triangles).toBeLessThanOrEqual(16000);
 expect(doc.extensionsRequired).toContain('EXT_meshopt_compression');expect(doc.extensionsRequired).toContain(doc.images[0].mimeType==='image/webp'?'EXT_texture_webp':'KHR_texture_basisu');
 expect(textureSize(asset,doc.images[0])).toEqual([1024,1024]);
 await MeshoptDecoder.ready;
 const model=await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(geometryOnly(asset),'');
 expect(model.animations.map(a=>a.name).sort()).toEqual(expected[name]);
 const rest=bounds(model.scene),size=rest.getSize(new Vector3());expect(size.z/size.x).toBeGreaterThan(.40);
 expect(size.y).toBeGreaterThan(1.3);expect(size.y).toBeLessThan(2);
 if(name==='mok'){expect(doc.skins??[]).toHaveLength(0);return;}
 expect(doc.skins).toHaveLength(1);
 if(name==='tao'||name==='tumtum')expect(doc.skins[0].joints).toHaveLength(24);
 const mixer=new AnimationMixer(model.scene),hips=model.scene.getObjectByName('Hips');
 for(const clip of model.animations) {
  mixer.stopAllAction();const action=mixer.clipAction(clip);action.setLoop(LoopOnce,1);action.clampWhenFinished=true;action.play();
  let first,last;const positions=[];
  for(let i=0;i<=16;i++) {
   mixer.setTime(clip.duration*i/16);const b=bounds(model.scene),s=b.getSize(new Vector3());
   expect([...b.min,...b.max].every(Number.isFinite)).toBe(true);
   expect(s.length()).toBeLessThan(size.length()*1.7);expect(b.min.y,`${name}/${clip.name}/${i}/16 floor`).toBeGreaterThan(-.2);
   if(hips)positions.push(hips.getWorldPosition(new Vector3()));
   if(i===0)first=b;if(i===16)last=b;
  }
  if(name==='tumtum') {
   expect(Math.max(...positions.map(p=>p.x))-Math.min(...positions.map(p=>p.x))).toBeLessThan(.005);
   expect(Math.max(...positions.map(p=>p.z))-Math.min(...positions.map(p=>p.z))).toBeLessThan(.005);
   expect(first.min.distanceTo(last.min)).toBeLessThan(.02);expect(first.max.distanceTo(last.max)).toBeLessThan(.02);
  }
 }
 if(name==='wun') {
  mixer.stopAllAction();mixer.clipAction(model.animations.find(c=>c.name==='hop')).play();
  const body=model.scene.getObjectByName('body');mixer.setTime(0);model.scene.updateMatrixWorld(true);const start=body.getWorldPosition(new Vector3());
  mixer.setTime(.4);model.scene.updateMatrixWorld(true);expect(body.getWorldPosition(new Vector3()).y-start.y).toBeGreaterThan(.2);
 }
 mixer.stopAllAction();mixer.uncacheRoot(model.scene);
});
it('accounts separately for the initial stop and the complete optional tour including all fallback art',()=>{
 const models=Object.fromEntries(MODEL_NAMES.map(name=>[name,glb(MODEL_FILES[name]).bytes.length]));
 const imageBytes=(folder)=>readdirSync(new URL(folder+'/',root)).filter(name=>name.endsWith('.webp')).reduce((sum,name)=>sum+readFileSync(new URL(folder+'/'+name,root)).length,0);
 const reserve=527333+57529+800*1024;
 const stills=imageBytes('../../../../../../../packages/lantern-art/assets/revised-stills'), maps=imageBytes('island-world-r12'), signin=imageBytes('signin-islands');
 const full=Object.values(models).reduce((sum,n)=>sum+n,0)+stills+maps+signin+reserve;
 const initial=models.boat+models.traveller+models.route+models.dock+stills+readFileSync(new URL('island-world-r12/dock.webp',root)).length+reserve;
 expect(initial,'initial boat/traveller/route/dock, decoder+JS reserve and immediate picture').toBeLessThan(2.5*1024*1024);
 expect(full,'complete tour includes every optional GLB, fallback/map/sign-in image and decoder+JS reserve').toBeLessThan(5*1024*1024);
 for(const names of STOP_MODELS)expect(names.reduce((sum,name)=>sum+models[name],0)).toBeLessThan(2*1024*1024);
});
it('retains the historical traveller with pinned atlas, animation data and stable feet',async()=>{
 const pin=JSON.parse(readFileSync(new URL('traveller/manifest.json',legacy),'utf8'));
 const asset=glb('traveller/traveller.glb',legacy);
 expect(createHash('sha256').update(asset.bytes).digest('hex')).toBe(pin.sha256);
 expect(asset.bytes.length).toBe(pin.bytes);expect(asset.bytes.length).toBeLessThan(350*1024);
 expect(asset.doc.images).toHaveLength(1);
 expect(asset.doc.images[0].mimeType).toBe('image/webp');
 expect(textureSize(asset,asset.doc.images[0])).toEqual([1024,1024]);
 // The former 384px ETC1S atlas visibly contaminated face/shirt UV borders.
 // Encoding the texture must not change a byte of the compressed skin or clips.
 const v=asset.doc.bufferViews[asset.doc.images[0].bufferView];
 expect(v.byteOffset??0).toBe(0);
 const imageEnd=Math.ceil(((v.byteOffset??0)+v.byteLength)/4)*4;
 const originalSkinAndClips='7bb4b2c0f1880d47667fb51b92d9827e6ace69e784911219120b289cbbdb8a0e';
 const repair=pin.normalRepair;
 expect(repair.sourceSha256).toBe('14c26fbab4c2e687a81d8b69409050825767383cc2fba169490c5b471e75cf4a');
 expect(repair.originalBinaryBytes).toBe(210844);
 expect(createHash('sha256').update(asset.bin.subarray(0,210844)).digest('hex')).toBe('e4080b5ddfa587177a20a6092fe9d7d5c795fad96cb8613176bdda6051b93c0c');
 expect(createHash('sha256').update(asset.bin.subarray(imageEnd,210844)).digest('hex')).toBe(originalSkinAndClips);
 expect(pin.geometryAnimationSha256).toBe(originalSkinAndClips);
 // Traveller-only filtering changes metadata, never texture/model/normal bytes.
 expect(asset.doc.samplers).toEqual([{magFilter:9729,minFilter:9729}]);
 expect(createHash('sha256').update(asset.bin.subarray(0,pin.reactionA1.originalBinaryBytes)).digest('hex')).toBe('517dd49ef90010d23e9447b8fa6b6dedf8372ae27785a2b6f3114f053fdb6b3a');
 expect(pin.samplerRepair.wholeBinaryByteIdentical).toBe(true);
 // Restore the explicit normal/sampler changes to reconstruct every old position,
 // UV, joint, skin, animation, material and node binding; no hidden rebinding.
 const original=structuredClone(asset.doc);
 original.accessors.length=pin.reactionA1.originalAccessorCount;
 original.bufferViews.length=pin.reactionA1.originalBufferViewCount;
 original.animations.length=pin.reactionA1.originalAnimationCount;
 delete original.meshes[0].weights;delete original.meshes[0].extras;delete original.meshes[0].primitives[0].targets;
 expect(original.accessors).toHaveLength(57);expect(original.bufferViews).toHaveLength(12);
 original.meshes[0].primitives[0].attributes.NORMAL=1;
 original.samplers[0].minFilter=9987; // Restore the one separately qualified sampler change.
 original.accessors.length=56;original.bufferViews.length=11;original.buffers[0].byteLength=210844;
 expect(createHash('sha256').update(JSON.stringify(original)).digest('hex')).toBe('474994f55c76bfca15b56b94b02645d7b64d2f174ab6ec930d1483c28f21df6e');
 await MeshoptDecoder.ready;
 const model=await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(geometryOnly(asset),'');
 const baseline=await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(geometryOnly({doc:original,bin:asset.bin.subarray(0,210844)}),'');
 const meshes=[];model.scene.traverse(o=>{if(o.isMesh)meshes.push(o);});
 const prior=[];baseline.scene.traverse(o=>{if(o.isMesh)prior.push(o);});
 expect(meshes).toHaveLength(1);let changed=0;const changedIds=new Set(),groups=new Map();
 const normal=meshes[0].geometry.attributes.normal,old=prior[0].geometry.attributes.normal;
 const attrs=meshes[0].geometry.attributes;
 for(let i=0;i<normal.count;i++){
  const key=['position','skinIndex','skinWeight'].flatMap(name=>Array.from({length:attrs[name].itemSize},(_,c)=>attrs[name].getComponent(i,c))).join(',');
  if(!groups.has(key))groups.set(key,[]);groups.get(key).push(i);
 }
 expect(normal.array).toBeInstanceOf(Float32Array);
 for(let i=0;i<normal.count;i++){
  const n=new Vector3().fromBufferAttribute(normal,i),before=new Vector3().fromBufferAttribute(old,i).normalize();
  expect([n.x,n.y,n.z].every(Number.isFinite)).toBe(true);expect(Math.abs(n.length()-1)).toBeLessThan(.015);
  if(n.clone().normalize().distanceTo(before)>1e-4){changed++;changedIds.add(i);expect(Math.abs(n.length()-1)).toBeLessThan(1e-6);expect(n.dot(before)).toBeGreaterThan(Math.cos(Math.PI/6));}
 }
 expect(changed).toBe(1820);
 for(const ids of groups.values())if(ids.some(i=>changedIds.has(i))){
  const mean=ids.reduce((sum,i)=>sum.add(new Vector3().fromBufferAttribute(old,i).normalize()),new Vector3()).normalize();
  for(const i of ids)expect(new Vector3().fromBufferAttribute(normal,i).normalize().distanceTo(mean)).toBeLessThan(1e-4);
 }
 baseline.scene.traverse(o=>{if(o.isMesh){o.geometry.dispose();o.material.dispose();}});
 expect(model.animations.map(a=>a.name).sort()).toEqual(['act','celebrate','fits','focus','idle','look','wave']);
 const box=new Box3().setFromObject(model.scene),scale=1.15/box.getSize(new Vector3()).y;
 model.scene.scale.multiplyScalar(scale);model.scene.position.y-=box.min.y*scale;
 const rest=bounds(model.scene),height=rest.getSize(new Vector3()).y;
 expect(rest.min.y).toBeCloseTo(0,2);expect(height).toBeCloseTo(1.15,2);
 const boat=await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(geometryOnly(glb('runtime/boat.glb')),'');
 boat.scene.rotation.y=Math.PI;boat.scene.updateMatrixWorld(true);
 boat.scene.traverse(o=>{if(o.isMesh)o.material.side=DoubleSide;});
 const floor=new Raycaster(new Vector3(0,3,-.12),new Vector3(0,-1,0)).intersectObject(boat.scene,true)[0];
 expect(floor.point.y).toBeCloseTo(.265,2);
 const mixer=new AnimationMixer(model.scene);
 for(const clip of model.animations){
  mixer.stopAllAction();const action=mixer.clipAction(clip).setLoop(LoopOnce,1);action.clampWhenFinished=true;action.play();
  for(let i=0;i<=16;i++){
   mixer.setTime(clip.duration*i/16);const box=bounds(model.scene);
   const maxLift=['idle','wave'].includes(clip.name)?.06:.55;
   expect(Math.abs(box.min.y-rest.min.y)*1.15/height,`${clip.name} remains inside grounded/bounce envelope`).toBeLessThan(maxLift);
   expect(box.getSize(new Vector3()).x*1.15/height).toBeLessThan(1.5);
  }
 }
 mixer.stopAllAction();mixer.uncacheRoot(model.scene);
});

it('keeps each visible stop below the conservative 24MiB GPU texture cap', () => {
 for(let stop=0;stop<6;stop++) {
  const files=['boat','traveller','route',...STOP_MODELS[stop]].map(name=>MODEL_FILES[name]);
  let bytes=0;
  for(const path of files) { const a=glb(path); for(const image of a.doc.images??[]) { const [width,height]=textureSize(a,image);bytes+=width*height*4*4/3; } }
  expect(bytes+256*1024,`stop ${stop} resident textures, mipmaps and FX/bone reserve`).toBeLessThan(24*1024*1024);
 }
});

it('pins revised friend pictures to the exact 3D identities used at runtime',()=>{
 const stills=JSON.parse(readFileSync(new URL('../../../../../../../packages/lantern-art/assets/revised-stills/manifest.json',root),'utf8'));
 expect(stills.assets.map(a=>a.file).sort()).toEqual(['mok.webp','tao.webp','tumtum.webp','wun.webp','young.webp']);
 for(const row of stills.assets){
  const png=readFileSync(new URL('../../../../../../../packages/lantern-art/assets/revised-stills/'+row.file,root));
  expect(createHash('sha256').update(png).digest('hex')).toBe(row.sha256);
  const currentHash=createHash('sha256').update(readFileSync(new URL(row.source,root))).digest('hex');
  const sourceManifest=JSON.parse(readFileSync(new URL(row.source.replace(/[^/]+$/, 'manifest.json'),root),'utf8'));
  const reaction=(sourceManifest.assets?.find(asset=>row.source.endsWith('/'+asset.file))??sourceManifest).reactionA1;
  // Stills retain their original render provenance. Appended clips and Mok's
  // facial expressions do not claim that these pictures were rendered anew.
  // A still re-rendered from the live model (27 Nov parity pass) pins that model's hash instead.
  expect([reaction?.sourceSha256??currentHash,currentHash]).toContain(row.sourceSha256);
  expect(png.toString('ascii',0,4)).toBe('RIFF');
  expect(png.toString('ascii',8,12)).toBe('WEBP');
  expect(png.length).toBeLessThan(25*1024);
 }
});

it('preserves the archived station origin and its derived still fingerprint',()=>{
 const pin=JSON.parse(readFileSync(new URL('train-r2/station-manifest.json',root),'utf8'));
 expect(pin.triangles).toBeLessThan(7000);
 const still=JSON.parse(readFileSync(new URL('train-r2/station-still.json',root),'utf8'));
 expect(still.sourceSha256).toBe(pin.sha256);
 expect(createHash('sha256').update(readFileSync(new URL('train-r2/'+still.file,root))).digest('hex')).toBe(still.sha256);
 for(const source of pin.sources)expect(createHash('sha256').update(readFileSync(new URL('../../../'+source.file,import.meta.url))).digest('hex')).toBe(source.sha256);
});

it('preserves the revised slime volume, local clips and grounded hop',async()=>{
 const asset=glb('slime-r2/young.glb'),pin=JSON.parse(readFileSync(new URL('slime-r2/manifest.json',root),'utf8'));
 expect(createHash('sha256').update(asset.bytes).digest('hex')).toBe(pin.sha256);
 expect(pin.credits.consumed).toBe(30);expect(pin.triangles).toBeLessThanOrEqual(3600);
 await MeshoptDecoder.ready;
 const model=await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(geometryOnly(asset),'');
 expect(model.animations.map(a=>a.name).sort()).toEqual(['fits','hop','idle','look','wave']);
 const rest=bounds(model.scene),size=rest.getSize(new Vector3());
 expect(size.y).toBeCloseTo(1.15,1);expect(size.z/size.x).toBeGreaterThan(.45);
 const mixer=new AnimationMixer(model.scene);mixer.clipAction(model.animations.find(a=>a.name==='hop')).play();
 mixer.setTime(.4);expect(bounds(model.scene).min.y-rest.min.y).toBeGreaterThan(.15);
 mixer.setTime(.799);expect(Math.abs(bounds(model.scene).min.y-rest.min.y)).toBeLessThan(.03);
 mixer.stopAllAction();mixer.uncacheRoot(model.scene);
});

it('repairs only qualified normal regions while preserving every original payload and descriptor', async () => {
 await MeshoptDecoder.ready;
 const pins=JSON.parse(readFileSync(new URL('characters-r2/normals-r12.json',root),'utf8'));
 const hash=b=>createHash('sha256').update(b).digest('hex');
 for(const name of ['wun','tao','tumtum']) {
  const a=glb(`characters-r2/${name}.glb`),p=pins[name],d=structuredClone(a.doc);
  const reaction=manifest.assets.find(row=>row.file===name+'.glb').reactionA1;
  expect(reaction?.sourceSha256??hash(a.bytes)).toBe(p.sha256);
  if(reaction){
   d.accessors.length=reaction.originalAccessorCount;
   d.bufferViews.length=reaction.originalBufferViewCount;
   d.animations.length=reaction.originalAnimationCount;
   d.buffers[0].byteLength=reaction.originalBinaryBytes;
   delete d.meshes[0].weights;delete d.meshes[0].extras;delete d.meshes[0].primitives[0].targets;
  }
  expect(hash(a.bin.subarray(0,p.baselineBinaryBytes))).toBe(p.baselineBinarySha256);
  const n=d.accessors.at(-1),v=d.bufferViews[n.bufferView],e=v.extensions.EXT_meshopt_compression;
  expect(n.componentType).toBe(5122);expect(n.normalized).toBe(true);expect(v.byteStride).toBe(8);
  expect(e.byteOffset).toBe(p.baselineBinaryBytes);
  const bytes=new Uint8Array(n.count*8);
  MeshoptDecoder.decodeGltfBuffer(bytes,n.count,8,a.bin.subarray(e.byteOffset,e.byteOffset+e.byteLength),'ATTRIBUTES',e.filter);
  expect(hash(bytes)).toBe(p.normalPayloadSha256);
  const data=new DataView(bytes.buffer);let mean=0;
  for(let i=0;i<n.count;i++) {const length=Math.hypot(...[0,2,4].map(o=>data.getInt16(i*8+o,true)/32767));expect(Number.isFinite(length)).toBe(true);expect(length).toBeGreaterThan(.99);expect(length).toBeLessThan(1.01);mean+=length;}
  expect(mean/n.count).toBeCloseTo(1,2);
  d.meshes[0].primitives[0].attributes.NORMAL=p.baselineNormalAccessor;
  d.accessors.length=p.baselineAccessorCount;d.bufferViews.length=p.baselineViewCount;d.buffers.length=p.baselineBufferCount;d.buffers[0].byteLength=p.baselineBuffer0Bytes;
  expect(hash(JSON.stringify(d))).toBe(p.baselineDocumentSha256);
  // This covers POSITION/UV/indices/morphs/skin/clip/sampler/texture bytes and descriptors,
  // not merely matching a triangle count or an animation name.
  expect(p.int16ComponentErrorMaximum).toBeLessThanOrEqual(1/32767/2+1e-12);
 }
});

it('gives Mok three bounded facial expressions while preserving a single textured cloud mesh',async()=>{
 await MeshoptDecoder.ready;
 const model=await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(geometryOnly(glb('characters-r2/mok.glb')),'');
 const meshes=[];model.scene.traverse(o=>{if(o.isMesh)meshes.push(o);});
 expect(meshes).toHaveLength(1);
 expect(Object.keys(meshes[0].morphTargetDictionary).sort()).toEqual(['calm','happy','look']);
 const rest=bounds(model.scene),mixer=new AnimationMixer(model.scene);
 for(const clip of model.animations){
  mixer.stopAllAction();mixer.clipAction(clip).play();
  for(let i=0;i<9;i++){
   mixer.setTime(clip.duration*i/8);const box=bounds(model.scene);
   expect([...box.min,...box.max].every(Number.isFinite)).toBe(true);
   expect(box.getSize(new Vector3()).length()).toBeLessThan(rest.getSize(new Vector3()).length()*1.2);
  }
 }
});

it('adds only a grounded Tumtum celebration while retaining every source byte and clip',()=>{
 const a=glb('characters-r2/tumtum.glb'),pin=manifest.assets.find(x=>x.file==='tumtum.glb').reactionA1,d=structuredClone(a.doc),clip=d.animations.find(x=>x.name==='celebrate');
 expect(clip.channels).toHaveLength(5);expect(clip.channels.every(c=>c.target.path==='rotation'&&!['Hips','Armature'].includes(d.nodes[c.target.node].name))).toBe(true);
 expect(createHash('sha256').update(a.bin.subarray(0,pin.originalBinaryBytes)).digest('hex')).toBe(pin.sourceBinarySha256);
 d.animations.length=pin.originalAnimationCount;d.accessors.length=pin.originalAccessorCount;d.bufferViews.length=pin.originalBufferViewCount;d.buffers[0].byteLength=pin.originalBinaryBytes;
 expect(createHash('sha256').update(JSON.stringify(d)).digest('hex')).toBe(pin.sourceDocumentSha256);
 const lesson=readFileSync(new URL('../../../courses/posn/src/components/scenes/garden-assets/tumtum.glb',import.meta.url));expect(lesson.equals(a.bytes)).toBe(true);
});
