// CPU validation of candidate clips; this is not the Relief visual gate.
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {AnimationMixer,LoopOnce,Box3,Vector3} from '../../../apps/web/node_modules/three/build/three.module.js';
import {GLTFLoader} from '../../../apps/web/node_modules/three/examples/jsm/loaders/GLTFLoader.js';
import {MeshoptDecoder} from '../../../apps/web/node_modules/three/examples/jsm/libs/meshopt_decoder.module.js';
const [file,...names]=process.argv.slice(2), b=readFileSync(file), n=b.readUInt32LE(12);
const doc=JSON.parse(b.toString('utf8',20,20+n)),bin=b.subarray(28+n);
delete doc.images;delete doc.textures;delete doc.samplers;doc.materials=[];
for(const mesh of doc.meshes)for(const p of mesh.primitives)delete p.material;
doc.extensionsRequired=(doc.extensionsRequired??[]).filter(e=>!['KHR_texture_basisu','EXT_texture_webp'].includes(e));
const raw=Buffer.from(JSON.stringify(doc)),json=Buffer.alloc(Math.ceil(raw.length/4)*4,32);raw.copy(json);
const out=Buffer.alloc(28+json.length+bin.length);out.write('glTF');out.writeUInt32LE(2,4);out.writeUInt32LE(out.length,8);out.writeUInt32LE(json.length,12);out.write('JSON',16);json.copy(out,20);out.writeUInt32LE(bin.length,20+json.length);out.write('BIN\0',24+json.length);bin.copy(out,28+json.length);
await MeshoptDecoder.ready;
const gltf=await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(out.buffer.slice(out.byteOffset,out.byteOffset+out.length),'');
const mixer=new AnimationMixer(gltf.scene);
function vertices(){
 gltf.scene.updateMatrixWorld(true);const result=[];
 gltf.scene.traverse(o=>{if(o.isMesh){o.skeleton?.update();for(let i=0;i<o.geometry.attributes.position.count;i++){const v=o.getVertexPosition(i,new Vector3()).applyMatrix4(o.matrixWorld);assert(v.toArray().every(Number.isFinite));result.push(v);}}});
 return result;
}
const assetBytes=readFileSync(process.argv[3]);const asset=await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(assetBytes.buffer.slice(assetBytes.byteOffset,assetBytes.byteOffset+assetBytes.length),'');
const root=gltf.scene.getObjectByName('MokReaction');assert(root);gltf.scene.updateMatrixWorld(true);asset.scene.updateMatrixWorld(true);const rest=asset.scene.matrixWorld.clone();root.attach(asset.scene);gltf.scene.updateMatrixWorld(true);assert(rest.elements.every((v,i)=>Math.abs(v-asset.scene.matrixWorld.elements[i])<1e-6));let samples=0;
for(const clip of gltf.animations){mixer.stopAllAction();mixer.clipAction(clip).reset().play();for(const f of [0,.25,.5,.75,.999]){mixer.setTime(clip.duration*f);gltf.scene.updateMatrixWorld(true);asset.scene.traverse(o=>{if(o.isMesh)for(let i=0;i<o.geometry.attributes.position.count;i++){const v=o.getVertexPosition(i,new Vector3()).applyMatrix4(o.matrixWorld);assert(v.toArray().every(Number.isFinite));assert(v.length()<5);}});samples++;}}
console.log(JSON.stringify({samples,root:root.name,worldRestPreserved:true,finite:true}));
