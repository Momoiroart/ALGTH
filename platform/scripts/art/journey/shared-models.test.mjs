import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { expect, it } from 'vitest';
import { AnimationMixer, Box3, Vector3 } from '../../../apps/web/node_modules/three/build/three.module.js';
import { GLTFLoader } from '../../../apps/web/node_modules/three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from '../../../apps/web/node_modules/three/examples/jsm/libs/meshopt_decoder.module.js';

const root=new URL('../../../packages/lantern-art/assets/models/',import.meta.url);
const pins=JSON.parse(readFileSync(new URL('manifest.json',root)));
const read=name=>{const bytes=readFileSync(new URL(name,root)),n=bytes.readUInt32LE(12);return {bytes,doc:JSON.parse(bytes.subarray(20,20+n)),bin:bytes.subarray(28+n)};};
function geometryOnly({doc,bin}){
 doc=structuredClone(doc);delete doc.images;delete doc.textures;delete doc.samplers;doc.materials=[];
 for(const mesh of doc.meshes)for(const p of mesh.primitives)delete p.material;
 doc.extensionsRequired=(doc.extensionsRequired??[]).filter(e=>!['KHR_texture_basisu','EXT_texture_webp'].includes(e));
 const raw=Buffer.from(JSON.stringify(doc)),json=Buffer.alloc(Math.ceil(raw.length/4)*4,32);json.set(raw);
 const b=Buffer.alloc(28+json.length+bin.length);b.write('glTF');b.writeUInt32LE(2,4);b.writeUInt32LE(b.length,8);b.writeUInt32LE(json.length,12);b.write('JSON',16);json.copy(b,20);b.writeUInt32LE(bin.length,20+json.length);b.write('BIN\0',24+json.length);bin.copy(b,28+json.length);return b.buffer;
}
it.each(Object.values(pins.models))('$file matches the shared provenance and contains no ETC1S atlas',row=>{
 const a=read(row.file);expect(a.bytes.length).toBe(row.bytes);expect(createHash('sha256').update(a.bytes).digest('hex')).toBe(row.sha256);
 expect(a.doc.images.every(i=>i.mimeType==='image/webp')).toBe(true);
 expect(a.doc.meshes.flatMap(m=>m.primitives).reduce((n,p)=>n+a.doc.accessors[p.indices].count/3,0)).toBe(row.triangles);
});
it('retains locomotion and reaction clips on one finite stable skeleton',async()=>{
 await MeshoptDecoder.ready;const gltf=await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(geometryOnly(read('explorer.glb')),'');
 expect(read('explorer.glb').bytes.length).toBeLessThan(350*1024);
 const names=gltf.animations.map(a=>a.name);for(const name of ['idle','wave','walk','run','look','fits'])expect(names).toContain(name);
 const mixer=new AnimationMixer(gltf.scene),point=new Vector3();
 for(const name of ['walk','run']){
  const clip=gltf.animations.find(a=>a.name===name),action=mixer.clipAction(clip);action.play();let first,last,travel=0;
  for(let k=0;k<=20;k++){
   mixer.setTime(clip.duration*k/20);gltf.scene.updateMatrixWorld(true);const bounds=new Box3();
   gltf.scene.traverse(o=>{if(o.isMesh){o.skeleton?.update();for(let i=0;i<o.geometry.attributes.position.count;i++)bounds.expandByPoint(o.getVertexPosition(i,point).applyMatrix4(o.matrixWorld));}});
   expect(bounds.getSize(new Vector3()).length()).toBeLessThan(4);expect(bounds.min.toArray().every(Number.isFinite)).toBe(true);
   const foot=gltf.scene.getObjectByName('LeftFoot').getWorldPosition(new Vector3());if(last)travel+=foot.distanceTo(last);last=foot.clone();if(k===0)first=foot.clone();
  }
  expect(travel,`${name} moves the leg`).toBeGreaterThan(.1);expect(first.distanceTo(last),`${name} returns to loop start`).toBeLessThan(.06);mixer.stopAllAction();
 }
 mixer.uncacheRoot(gltf.scene);
});
