// Real compressed geometry in Three, not GPU/browser or visual approval.
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { it, expect } from 'vitest';
import { Box3, Vector3, Raycaster, DoubleSide, AnimationMixer } from '../../../apps/web/node_modules/three/build/three.module.js';
import { GLTFLoader } from '../../../apps/web/node_modules/three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from '../../../apps/web/node_modules/three/examples/jsm/libs/meshopt_decoder.module.js';
import { mergeGeometries } from '../../../apps/web/node_modules/three/examples/jsm/utils/BufferGeometryUtils.js';
const platform = new URL('../../../', import.meta.url);
const pack = JSON.parse(readFileSync(new URL('art/overnight/pack.json', platform), 'utf8'));
const hash = bytes => createHash('sha256').update(bytes).digest('hex');
function inspect(bytes) {
  const n=bytes.readUInt32LE(12), doc=JSON.parse(bytes.toString('utf8',20,20+n)), bin=bytes.subarray(28+n);
  expect(bytes.readUInt32LE(8)).toBe(bytes.length); return {doc,bin};
}
function geometryOnly({doc,bin}) {
  doc=structuredClone(doc);delete doc.images;delete doc.textures;delete doc.samplers;doc.materials=[];
  for(const m of doc.meshes)for(const p of m.primitives)delete p.material;
  doc.extensionsRequired=doc.extensionsRequired?.filter(x=>!['KHR_texture_basisu','EXT_texture_webp'].includes(x));
  const raw=Buffer.from(JSON.stringify(doc)), json=Buffer.alloc(Math.ceil(raw.length/4)*4,32);json.set(raw);
  const b=Buffer.alloc(28+json.length+bin.length);b.write('glTF');b.writeUInt32LE(2,4);b.writeUInt32LE(b.length,8);
  b.writeUInt32LE(json.length,12);b.write('JSON',16);json.copy(b,20);b.writeUInt32LE(bin.length,20+json.length);b.write('BIN\0',24+json.length);bin.copy(b,28+json.length);
  return b.buffer.slice(b.byteOffset,b.byteOffset+b.length);
}
function textureSize({doc,bin}) {
 const img=doc.images[0];expect(img.uri).toBeUndefined();const v=doc.bufferViews[img.bufferView],b=bin.subarray(v.byteOffset??0,(v.byteOffset??0)+v.byteLength);
 if(img.mimeType==='image/ktx2')return [b.readUInt32LE(20),b.readUInt32LE(24)];
 expect(img.mimeType).toBe('image/webp');expect(b.toString('ascii',0,4)).toBe('RIFF');expect(b.toString('ascii',8,12)).toBe('WEBP');
 const type=b.toString('ascii',12,16);
 if(type==='VP8 ')return [b.readUInt16LE(26)&16383,b.readUInt16LE(28)&16383];
 if(type==='VP8X')return [b.readUIntLE(24,3)+1,b.readUIntLE(27,3)+1];
 expect(type).toBe('VP8L');const n=b.readUInt32LE(21);return [(n&16383)+1,((n>>>14)&16383)+1];
}
it.each(pack.assets)('$name preserves full depth, finite geometry and one atlas under its budget',async row=>{
  const bytes=readFileSync(new URL(row.path,platform));expect(hash(bytes)).toBe(row.sha256);expect(bytes.length).toBe(row.bytes);
  const asset=inspect(bytes),{doc,bin}=asset;
  expect(doc.images).toHaveLength(1);expect(doc.materials).toHaveLength(1);
  expect(textureSize(asset).every(n=>n>0&&n<=1024)).toBe(true);
  expect(doc.meshes.reduce((sum,m)=>sum+m.primitives.length,0)).toBe(1);
  const tris=doc.meshes.flatMap(m=>m.primitives).reduce((sum,p)=>sum+doc.accessors[p.indices].count/3,0);
  expect(tris).toBe(row.triangles);expect(tris).toBeLessThanOrEqual(row.maxTriangles);
  expect(bytes.length).toBeLessThan(row.maxKiB*1024);
  await MeshoptDecoder.ready;
  const model=await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(geometryOnly(asset),'');
  model.scene.updateMatrixWorld(true);const bounds=new Box3().setFromObject(model.scene),size=bounds.getSize(new Vector3());
  expect(size.x).toBeCloseTo(row.width,2);expect(size.z/size.x).toBeGreaterThan(row.minDepthRatio);expect(Math.abs(bounds.min.y)).toBeLessThan(.005);
  model.scene.traverse(o=>{expect(o.matrixWorld.elements.every(Number.isFinite)).toBe(true);if(o.isMesh)for(const a of Object.values(o.geometry.attributes))expect(Array.from(a.array).every(Number.isFinite)).toBe(true);});
  if(row.name==='detector') {
    // A generated back plane would silently fill the apparent passage.
    model.scene.traverse(o=>{if(o.isMesh)o.material.side=DoubleSide;});
    for(const x of [-.8,0,.8])for(const y of [.25,.45]) {
      const ray=new Raycaster(new Vector3(x,size.y*y,bounds.max.z+1),new Vector3(0,0,-1));
      expect(ray.intersectObject(model.scene,true),`gate passage at ${x}/${y}`).toHaveLength(0);
    }
  }
  if(row.name==='player-animated') {
    expect(doc.skins[0].joints).toHaveLength(24);
    expect(model.animations.map(a=>a.name).sort()).toEqual(['idle','run','walk','wave']);
    const hips=model.scene.getObjectByName('Hips');expect(hips).toBeDefined();
    for(const clip of model.animations) {
      expect(clip.duration).toBeGreaterThan(.1);const mixer=new AnimationMixer(model.scene);mixer.clipAction(clip).play();
      const horizontal=[];
      for(let i=0;i<=24;i++) {
        mixer.setTime(clip.duration*i/24);model.scene.updateMatrixWorld(true);
        const p=hips.getWorldPosition(new Vector3());horizontal.push(p);
        model.scene.traverse(o=>{expect(o.matrixWorld.elements.every(Number.isFinite)).toBe(true);});
      }
      expect(Math.max(...horizontal.map(p=>p.x))-Math.min(...horizontal.map(p=>p.x))).toBeLessThan(.005);
      expect(Math.max(...horizontal.map(p=>p.z))-Math.min(...horizontal.map(p=>p.z))).toBeLessThan(.005);
      mixer.stopAllAction();mixer.uncacheRoot(model.scene);
    }
  }
  if(row.name==='mok') {
    const view=doc.bufferViews[doc.images[0].bufferView],data=bin.subarray(view.byteOffset,view.byteOffset+view.byteLength);
    expect(data.subarray(0,12).toString('hex')).toBe('ab4b5458203230bb0d0a1a0a');expect(data.readUInt32LE(20)).toBeLessThanOrEqual(512);expect(data.readUInt32LE(24)).toBeLessThanOrEqual(512);
  }
});
it.each(pack.libraries)('$name has five placeable parts sharing one mergeable atlas',async row=>{
 const bytes=readFileSync(new URL(row.path,platform));expect(hash(bytes)).toBe(row.sha256);expect(bytes.length).toBeLessThan(row.maxKiB*1024);
 const asset=inspect(bytes);expect(asset.doc.images).toHaveLength(1);expect(asset.doc.materials).toHaveLength(1);
 expect(textureSize(asset)).toEqual([1024,1024]);
 expect(row.triangles).toBeLessThanOrEqual(row.maxTriangles);
 const model=await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(geometryOnly(asset),'');model.scene.updateMatrixWorld(true);
 const geometries=[];
 for(const name of row.parts) {
  const part=model.scene.getObjectByName(name);expect(part,name).toBeDefined();let meshes=0;
  part.traverse(o=>{if(o.isMesh){meshes++;geometries.push(o.geometry.clone().applyMatrix4(o.matrixWorld));}});expect(meshes).toBe(1);
 }
 const merged=mergeGeometries(geometries);expect(merged).not.toBeNull();expect(merged.groups).toHaveLength(0);
 expect(merged.index.count/3).toBe(row.triangles);merged.dispose();geometries.forEach(g=>g.dispose());
});
it.each(pack.libraries)('$name plus train and animated player fits transfer and conservative texture storage',library=>{
 const rows=[library,...['engine','cart','player-animated'].map(name=>pack.assets.find(row=>row.name===name))];
 const transfer=rows.reduce((sum,row)=>sum+row.bytes,0);
 const rgba=rows.reduce((sum,row)=>{const [w,h]=textureSize(inspect(readFileSync(new URL(row.path,platform))));return sum+w*h*4*4/3;},0);
 expect(transfer+800*1024).toBeLessThan(3.5*1024*1024);expect(rgba).toBeLessThan(24*1024*1024);
});
it('includes Mok in the complete login transfer budget without changing the approved source pins',()=>{
 const folder=new URL('apps/web/src/features/auth/journey/assets/runtime/',platform);
 const manifest=JSON.parse(readFileSync(new URL('manifest.json',folder),'utf8'));
 const bytes=manifest.assets.reduce((sum,row)=>sum+readFileSync(new URL(row.file,folder)).length,0);
 expect(bytes+pack.assets.find(row=>row.name==='mok').bytes+527333+57529+800*1024).toBeLessThan(3.5*1024*1024);
});
