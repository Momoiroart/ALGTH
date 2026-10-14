// Transfer existing authored locomotion only when the two skeletal bind poses match.
// Usage: node share-locomotion.mjs revised-explorer.glb original-luau.glb output.glb
import { readFileSync, writeFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import { MeshoptDecoder } from '../../../apps/web/node_modules/three/examples/jsm/libs/meshopt_decoder.module.js';
import { GLTFLoader } from '../../../apps/web/node_modules/three/examples/jsm/loaders/GLTFLoader.js';
import { AnimationMixer } from '../../../apps/web/node_modules/three/build/three.module.js';
await MeshoptDecoder.ready;
const read = p => { const b=readFileSync(p), n=b.readUInt32LE(12); return { d:JSON.parse(b.subarray(20,20+n)), b:b.subarray(28+n) }; };
const target=read(process.argv[2]), original=read(process.argv[3]), source=read(process.argv[5]??process.argv[3]);
// Optional compact donor contains only walk/run, so unrelated original clips are not copied.
// Verify that packing it did not alter the authored local joint motion.
async function skeleton(asset){
 const d=structuredClone(asset.d);for(const k of ['meshes','materials','images','textures','samplers','skins'])delete d[k];
 for(const node of d.nodes){delete node.mesh;delete node.skin;}
 d.extensionsRequired=(d.extensionsRequired??[]).filter(e=>!['KHR_texture_basisu','EXT_texture_webp'].includes(e));
 const raw=Buffer.from(JSON.stringify(d)),json=Buffer.alloc(Math.ceil(raw.length/4)*4,32);json.set(raw);
 const b=Buffer.alloc(28+json.length+asset.b.length);b.write('glTF');b.writeUInt32LE(2,4);b.writeUInt32LE(b.length,8);b.writeUInt32LE(json.length,12);b.write('JSON',16);json.copy(b,20);b.writeUInt32LE(asset.b.length,20+json.length);b.write('BIN\0',24+json.length);asset.b.copy(b,28+json.length);
 return new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(b.buffer,'');
}
let maximumPositionError=0,maximumRotationError=0;
if(process.argv[5]){
 const [a,b]=await Promise.all([skeleton(original),skeleton(source)]), ma=new AnimationMixer(a.scene),mb=new AnimationMixer(b.scene);
 for(const name of ['walk','run']){
  const ca=a.animations.find(c=>c.name===name),cb=b.animations.find(c=>c.name===name);assert.ok(ca&&cb);assert.ok(Math.abs(ca.duration-cb.duration)<.001);
  ma.clipAction(ca).play();mb.clipAction(cb).play();
  for(let i=0;i<31;i++){
   ma.setTime(ca.duration*i/31);mb.setTime(ca.duration*i/31);
   for(const index of original.d.skins[0].joints){const joint=original.d.nodes[index].name,na=a.scene.getObjectByName(joint),nb=b.scene.getObjectByName(joint);assert.ok(na&&nb);
    maximumPositionError=Math.max(maximumPositionError,na.position.distanceTo(nb.position));maximumRotationError=Math.max(maximumRotationError,na.quaternion.clone().normalize().angleTo(nb.quaternion.clone().normalize()));
   }
  }
  ma.stopAllAction();mb.stopAllAction();
 }
 assert.ok(maximumPositionError<.001,`Locomotion position drift ${maximumPositionError}`);assert.ok(maximumRotationError<.003,`Locomotion rotation drift ${maximumRotationError}`);
 ma.uncacheRoot(a.scene);mb.uncacheRoot(b.scene);
}
const names=d=>new Map(d.nodes.map((n,i)=>[n.name,i]).filter(([n])=>n));
const to=names(target.d);
const values=(n,key)=>n[key]??({translation:[0,0,0],rotation:[0,0,0,1],scale:[1,1,1]})[key];
const joints=original.d.skins[0].joints;
for(const index of joints) {
  const a=original.d.nodes[index], b=target.d.nodes[to.get(a.name)];
  assert.ok(b,`Missing joint ${a.name}`);
  for(const key of ['translation','rotation','scale']) assert.ok(values(a,key).every((x,i)=>Math.abs(x-values(b,key)[i])<1e-5),`Bind transform mismatch ${a.name}/${key}`);
  assert.deepEqual((a.children??[]).map(i=>original.d.nodes[i].name).sort(),(b.children??[]).map(i=>target.d.nodes[i].name).sort(),`Hierarchy mismatch ${a.name}`);
}
assert.deepEqual(original.d.skins[0].joints.map(i=>original.d.nodes[i].name), target.d.skins[0].joints.map(i=>target.d.nodes[i].name));
const decodeView=(index,asset=source)=>{
  const v=asset.d.bufferViews[index], ext=v.extensions?.EXT_meshopt_compression;
  if(!ext) return asset.b.subarray(v.byteOffset??0,(v.byteOffset??0)+v.byteLength);
  const bytes=new Uint8Array(ext.count*ext.byteStride);
  MeshoptDecoder.decodeGltfBuffer(bytes,ext.count,ext.byteStride,asset.b.subarray(ext.byteOffset,ext.byteOffset+ext.byteLength),ext.mode,ext.filter);
  return Buffer.from(bytes);
};
const bindMatrices=asset=>{const a=asset.d.accessors[asset.d.skins[0].inverseBindMatrices];assert.equal(a.componentType,5126);assert.equal(a.type,'MAT4');const v=decodeView(a.bufferView,asset),stride=asset.d.bufferViews[a.bufferView].byteStride??64;return Array.from({length:a.count*16},(_,i)=>v.readFloatLE((a.byteOffset??0)+Math.floor(i/16)*stride+(i%16)*4));};
const sourceBind=bindMatrices(original), targetBind=bindMatrices(target);assert.ok(sourceBind.every((n,i)=>Math.abs(n-targetBind[i])<1e-5),'Inverse bind matrices differ');
const chunks=[target.b], copiedViews=new Map(), copiedAccessors=new Map();
let offset=target.b.length;
const fallbackBuffer=target.d.buffers.length;
target.d.buffers.push({byteLength:source.d.buffers[1].byteLength,extensions:{EXT_meshopt_compression:{fallback:true}}});
const copyAccessor=index=>{
  if(copiedAccessors.has(index))return copiedAccessors.get(index);
  const a=structuredClone(source.d.accessors[index]);
  assert.equal(a.sparse,undefined,'Sparse animation accessor is not supported');
  if(!copiedViews.has(a.bufferView)){
    const v=structuredClone(source.d.bufferViews[a.bufferView]), ext=v.extensions?.EXT_meshopt_compression;
    const bytes=ext ? source.b.subarray(ext.byteOffset,ext.byteOffset+ext.byteLength) : decodeView(a.bufferView);
    const padding=Buffer.alloc(Math.ceil(bytes.length/4)*4);padding.set(bytes);
    if(ext){v.buffer=fallbackBuffer;ext.buffer=0;ext.byteOffset=offset;}
    else {v.buffer=0;v.byteOffset=offset;v.byteLength=bytes.length;}
    copiedViews.set(a.bufferView,target.d.bufferViews.length);target.d.bufferViews.push(v);
    chunks.push(padding);offset+=padding.length;
  }
  a.bufferView=copiedViews.get(a.bufferView);
  const result=target.d.accessors.length;target.d.accessors.push(a);copiedAccessors.set(index,result);return result;
};
for(const name of ['walk','run']){
  assert.ok(!target.d.animations.some(a=>a.name===name),`Refusing to overwrite ${name}`);
  const clip=structuredClone(source.d.animations.find(a=>a.name===name));assert.ok(clip,`Missing ${name}`);
  for(const sampler of clip.samplers){sampler.input=copyAccessor(sampler.input);sampler.output=copyAccessor(sampler.output);}
  for(const channel of clip.channels){const name=source.d.nodes[channel.target.node].name;assert.ok(to.has(name));channel.target.node=to.get(name);}
  target.d.animations.push(clip);
}
target.d.buffers[0].byteLength=offset;
const raw=Buffer.from(JSON.stringify(target.d)),json=Buffer.alloc(Math.ceil(raw.length/4)*4,32);json.set(raw);
const out=Buffer.alloc(28+json.length+offset);out.write('glTF');out.writeUInt32LE(2,4);out.writeUInt32LE(out.length,8);out.writeUInt32LE(json.length,12);out.write('JSON',16);json.copy(out,20);out.writeUInt32LE(offset,20+json.length);out.write('BIN\0',24+json.length);Buffer.concat(chunks).copy(out,28+json.length);
writeFileSync(process.argv[4],out);
console.log(JSON.stringify({bytes:out.length,clips:target.d.animations.map(a=>a.name),sourceJointCount:joints.length,maximumPositionError,maximumRotationError,preservedBinaryPrefix:out.subarray(28+json.length,28+json.length+target.b.length).equals(target.b)}));
