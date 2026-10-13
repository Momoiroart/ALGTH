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
for(const name of names){
 const clip=gltf.animations.find(c=>c.name===name);assert(clip,`Missing ${name}`);assert(clip.duration<=.901,`Long ${name}`);
 mixer.stopAllAction();const a=mixer.clipAction(clip).reset().setLoop(LoopOnce,1);a.clampWhenFinished=true;a.play();mixer.update(0);
 const start=vertices();let movement=0;
 for(let i=1;i<=12;i++){mixer.update(clip.duration/12);const pose=vertices();pose.forEach((v,k)=>movement=Math.max(movement,v.distanceTo(start[k])));const size=new Box3().setFromPoints(pose).getSize(new Vector3());assert(size.length()<6,`${name} exploded`);}
 const end=vertices();assert(movement>.001,`${name} has no visible displacement`);assert(Math.max(...end.map((v,i)=>v.distanceTo(start[i])))<.003,`${name} does not settle`);
 console.log(JSON.stringify({name,duration:clip.duration,movement,settled:true}));
}
