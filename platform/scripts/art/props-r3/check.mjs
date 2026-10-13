// Fast isolated asset contract, no browser, database or live-account writes.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { GLTFLoader } from '../../../apps/web/node_modules/three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from '../../../apps/web/node_modules/three/examples/jsm/libs/meshopt_decoder.module.js';
import { Box3, Vector3, Raycaster } from '../../../apps/web/node_modules/three/build/three.module.js';
const root=new URL('../../../apps/web/src/features/auth/journey/assets/props-r3/',import.meta.url);
const manifest=JSON.parse(readFileSync(new URL('manifest.json',root),'utf8'));
const islands=['dock','meadow','garden','train','fog','beacon'];
const parts=['station-building','canopy','detector','plants','signal'];
assert.deepEqual(Object.keys(manifest.assets),[...islands,'station-library']);
await MeshoptDecoder.ready;
let delivered=0;
for(const [name,row] of Object.entries(manifest.assets)){
 const bytes=readFileSync(new URL(row.file,root));const json=JSON.parse(bytes.toString('utf8',20,20+bytes.readUInt32LE(12)));
 assert.equal(bytes.readUInt32LE(8),bytes.length);assert.equal(bytes.length,row.bytes);
 assert.equal(createHash('sha256').update(bytes).digest('hex'),row.sha256);
 const primitives=json.meshes.flatMap(m=>m.primitives);
 assert.equal(primitives.reduce((n,p)=>n+json.accessors[p.indices].count/3,0),row.triangles);
 assert.equal(json.images?.length??0,0);assert.equal(json.textures?.length??0,0);
 assert.ok(json.extensionsRequired.includes('EXT_meshopt_compression'));
 assert.equal(primitives.length,name==='station-library'?5:2);
 assert.ok(row.triangles<(name==='train'?7000:11000));
 const loaded=await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.length),'');
 loaded.scene.updateMatrixWorld(true);const bounds=new Box3();const point=new Vector3();let meshes=0;
 loaded.scene.traverse(o=>{
  if(!o.isMesh)return;meshes++;
  const positions=o.geometry.attributes.position;
  for(let i=0;i<positions.count;i++){
   point.fromBufferAttribute(positions,i).applyMatrix4(o.matrixWorld);
   assert.ok(point.toArray().every(Number.isFinite),name+' finite vertices');bounds.expandByPoint(point);
  }
  if(o.material.name==='painted-props')assert.ok(o.geometry.getAttribute('color'),name+' vertex palette');
 });
 assert.equal(meshes,name==='station-library'?5:2);
 assert.ok(bounds.min.y>=-.6&&bounds.max.y<5.1,name+' finite vertical footprint');
 if(name==='station-library'){
  assert.equal(json.materials.length,1);
  for(const part of parts){
   const node=loaded.scene.getObjectByName(part);assert.ok(node,'missing '+part);
   let count=0;node.traverse(o=>{if(o.isMesh){count++;assert.ok(o.geometry.getAttribute('color'));}});
   assert.equal(count,1,part+' must contain one coloured mesh');
  }
 }else{
  delivered+=bytes.length;assert.ok(bounds.min.x>-5.3&&bounds.max.x<5.3,name+' x footprint');
  assert.ok(bounds.min.z>-4.5&&bounds.max.z<4.6,name+' z footprint');
  if(name==='garden')for(let row=0;row<3;row++){
   const hits=new Raycaster(new Vector3(1.2,4,.95-row*1.2),new Vector3(0,-1,0)).intersectObject(loaded.scene,true);
   assert.ok(hits.length);assert.ok(Math.abs(hits[0].point.y-(.445+row*.09))<.035,'planting surface row '+row);
  }
 }
 console.log(name,`${row.triangles} triangles`,`${bytes.length} B`,`${meshes} meshes`,JSON.stringify([bounds.min.toArray(),bounds.max.toArray()]));
}
assert.ok(delivered<450000);
const lessonRoot=new URL('../../../courses/posn/src/components/scenes/island-assets/',import.meta.url);
const lessonProvenance=JSON.parse(readFileSync(new URL('provenance.json',lessonRoot),'utf8'));
for(const name of ['station-library.glb','station-library-low.glb']){
 const bytes=readFileSync(new URL(name,lessonRoot));
 const hash=createHash('sha256').update(bytes).digest('hex');
 assert.equal(hash,manifest.assets['station-library'].sha256,name+' must use the same repaired roof in lessons and login');
 assert.equal(hash,lessonProvenance.files[name].sha256);
 assert.equal(bytes.length,lessonProvenance.files[name].bytes);
}
console.log('PASS: six-island delivery',delivered,'bytes; named library, matching lesson copies and planting surfaces verified.');
