import {readFileSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import * as T from '../../../apps/web/node_modules/three/build/three.module.js';
import {GLTFLoader} from '../../../apps/web/node_modules/three/examples/jsm/loaders/GLTFLoader.js';
import {MeshoptDecoder} from '../../../apps/web/node_modules/three/examples/jsm/libs/meshopt_decoder.module.js';
const folder=new URL('../../../art/native-companion-r12/wun/',import.meta.url);
const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
function clay(b){const n=b.readUInt32LE(12),d=JSON.parse(b.subarray(20,20+n));delete d.images;delete d.textures;delete d.samplers;d.materials=[];for(const m of d.meshes)for(const p of m.primitives)delete p.material;d.extensionsRequired=d.extensionsRequired?.filter(x=>x!=='EXT_texture_webp');const j=Buffer.from(JSON.stringify(d)),pad=Math.ceil(j.length/4)*4,bin=b.subarray(28+n),out=Buffer.alloc(28+pad+bin.length,32);out.write('glTF');out.writeUInt32LE(2,4);out.writeUInt32LE(out.length,8);out.writeUInt32LE(pad,12);out.write('JSON',16);j.copy(out,20);out.writeUInt32LE(bin.length,20+pad);out.write('BIN\0',24+pad);bin.copy(out,28+pad);return out.buffer;}
const baseBytes=readFileSync(new URL('../../../apps/web/src/features/auth/journey/assets/characters-r2/wun.glb',import.meta.url));
const detailBytes=readFileSync(new URL('wun-packed.glb',folder));
const base=await loader.parseAsync(clay(baseBytes),'');
const detail=await loader.parseAsync(detailBytes.buffer.slice(detailBytes.byteOffset,detailBytes.byteOffset+detailBytes.byteLength),'');
const json=JSON.parse(detailBytes.subarray(20,20+detailBytes.readUInt32LE(12)));
assert(detailBytes.length<=18432);assert(!json.images?.length);assert(!json.animations?.length);
const meshes=[];detail.scene.traverse(o=>{if(o.isMesh)meshes.push(o)});
assert(meshes.length<=2);assert(meshes.every(o=>o.isSkinnedMesh));
const triangles=meshes.reduce((n,o)=>n+(o.geometry.index?.count??o.geometry.attributes.position.count)/3,0);assert(triangles<=1400);
base.scene.updateMatrixWorld(true);detail.scene.updateMatrixWorld(true);
const baseMeshes=[];base.scene.traverse(o=>{if(o.isSkinnedMesh)baseMeshes.push(o)});
const original=baseMeshes[0];
for(const m of meshes)for(let i=0;i<m.skeleton.bones.length;i++){
 const b=m.skeleton.bones[i],index=original.skeleton.bones.findIndex(o=>o.name===b.name);assert(index>=0);
 assert(m.matrixWorld.elements.every((v,k)=>Math.abs(v-original.matrixWorld.elements[k])<1e-4),'Different mesh bind space');
 assert(m.bindMatrix.elements.every((v,k)=>Math.abs(v-original.bindMatrix.elements[k])<1e-4),'Different bind matrix');
 assert(m.skeleton.boneInverses[i].elements.every((v,k)=>Math.abs(v-original.skeleton.boneInverses[index].elements[k])<1e-4),'Different inverse bind');
 assert(b.matrixWorld.elements.every((v,k)=>Math.abs(v-original.skeleton.bones[index].matrixWorld.elements[k])<1e-4),'Different rest joint');
 const decode=new T.Matrix4().multiplyMatrices(b.matrixWorld,m.skeleton.boneInverses[i]);
 assert(decode.elements.every((v,k)=>Math.abs(v-m.matrixWorld.elements[k])<1e-4),'Invalid accessory inverse bind/decode space');
}
for(const mesh of meshes){
  const bones=mesh.skeleton.bones.map(b=>{const target=base.scene.getObjectByName(b.name);assert(target?.isBone,`Missing ${b.name}`);return target});
  const bind=mesh.bindMatrix.clone();base.scene.attach(mesh);mesh.bind(new T.Skeleton(bones,mesh.skeleton.boneInverses.map(i=>i.clone())),bind);
}
const mixer=new T.AnimationMixer(base.scene),poses=[];
let closestEye=Infinity;
function surfaces(object){const result=[];const eyes=['left-eye','right-eye'].map(n=>base.scene.getObjectByName(n).getWorldPosition(new T.Vector3()));object.traverse(o=>{if(!o.isMesh)return;const vertices=[],p=o.geometry.attributes.position,v=new T.Vector3();for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i);if(o.isSkinnedMesh)o.applyBoneTransform(i,v);v.applyMatrix4(o.matrixWorld);assert(v.toArray().every(Number.isFinite));if(meshes.includes(o))for(const eye of eyes)closestEye=Math.min(closestEye,v.distanceTo(eye));vertices.push(v.toArray());}result.push({name:o.name,vertices,indices:Array.from(o.geometry.index?.array??Array.from({length:p.count},(_,i)=>i))});});return result;}
for(const name of ['idle','count','hop','wave','focus','fits','look','celebrate']){
  mixer.stopAllAction();const clip=base.animations.find(c=>c.name===name);assert(clip);mixer.clipAction(clip).reset().play();
  for(const fraction of [0,.25,.5,.75,.999]){mixer.setTime(clip.duration*fraction);base.scene.updateMatrixWorld(true);poses.push({name:`${name}-${fraction}`,surfaces:surfaces(base.scene)});}
}
for(const name of ['count','hop','wave','focus','fits','look','celebrate']){
  mixer.stopAllAction();const a=mixer.clipAction(base.animations.find(c=>c.name==='idle')).reset().play(),b=mixer.clipAction(base.animations.find(c=>c.name===name)).reset().play();
  for(const weight of [.25,.5,.75]){a.setEffectiveWeight(1-weight);b.setEffectiveWeight(weight);mixer.update(.1);base.scene.updateMatrixWorld(true);poses.push({name:`idle-${name}-blend-${weight}`,surfaces:surfaces(base.scene)});}
}
writeFileSync(new URL('poses.json',folder),JSON.stringify(poses));
assert(closestEye>.11,'Accessory touches eye clearance sphere');
writeFileSync(new URL('wun-manifest.json',folder),JSON.stringify({bytes:detailBytes.length,triangles,draws:meshes.length,textures:0,sha256:createHash('sha256').update(detailBytes).digest('hex'),baseSha256:createHash('sha256').update(baseBytes).digest('hex'),socketNames:['body','basket','sprout'],binding:'SkinnedMesh remap by original bone names, retain original accessory inverse bind matrices',poseSamples:poses.length,limitations:'Sampled packed animation geometry; visual/contact inspection pending. No original model, animation, texture or progression changes.'},null,2)+'\n');
console.log({triangles,bytes:detailBytes.length,poses:poses.length});
