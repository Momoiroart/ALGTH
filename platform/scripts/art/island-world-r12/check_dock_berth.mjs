import {readFileSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import * as T from '../../../apps/web/node_modules/three/build/three.module.js';
import {GLTFLoader} from '../../../apps/web/node_modules/three/examples/jsm/loaders/GLTFLoader.js';
import {MeshoptDecoder} from '../../../apps/web/node_modules/three/examples/jsm/libs/meshopt_decoder.module.js';
const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);

function buf(p){const b=readFileSync(new URL(p,import.meta.url));return b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength)}
const ground=(await loader.parseAsync(buf('../../../art/island-world-r12/dock-packed.glb'),'')).scene;ground.updateMatrixWorld(true);
const b=readFileSync(new URL('../../../apps/web/src/features/auth/journey/assets/runtime/boat.glb',import.meta.url));const n=b.readUInt32LE(12);const d=JSON.parse(b.subarray(20,20+n));delete d.images;delete d.textures;delete d.samplers;d.materials=[];for(const m of d.meshes)for(const p of m.primitives)delete p.material;d.extensionsRequired=d.extensionsRequired?.filter(x=>x!=='EXT_texture_webp');const j=Buffer.from(JSON.stringify(d)),pad=Math.ceil(j.length/4)*4,bin=b.subarray(28+n);const out=Buffer.alloc(28+pad+bin.length,32);out.write('glTF');out.writeUInt32LE(2,4);out.writeUInt32LE(out.length,8);out.writeUInt32LE(pad,12);out.write('JSON',16);j.copy(out,20);out.writeUInt32LE(bin.length,20+pad);out.write('BIN\0',24+pad);bin.copy(out,28+pad);
const boat=(await loader.parseAsync(out.buffer.slice(out.byteOffset,out.byteOffset+out.byteLength),'')).scene;const group=new T.Group();group.position.set(3.7,.05,1.1);group.rotation.y=-.4;boat.scale.setScalar(.8);group.add(boat);group.updateMatrixWorld(true);const ray=new T.Raycaster(),v=new T.Vector3();let total=0,bad=[];
for(const bob of [-.045,-.0225,0,.0225,.045]) {
 group.position.y=.05+bob;group.rotation.z=bob*.2;group.updateMatrixWorld(true);
 boat.traverse(o=>{if(!o.isMesh)return;const p=o.geometry.attributes.position;
  for(let i=0;i<p.count;i++){
   v.fromBufferAttribute(p,i).applyMatrix4(o.matrixWorld);if(v.y>.30)continue;total++;
   ray.set(new T.Vector3(v.x,4,v.z),new T.Vector3(0,-1,0));const hit=ray.intersectObject(ground,true)[0];
   if(hit&&hit.point.y>=v.y-.01)bad.push({bob,point:v.toArray(),surface:hit.point.y});
  }
 });
}
const report={dockSha256:createHash('sha256').update(readFileSync(new URL('../../../art/island-world-r12/dock-packed.glb',import.meta.url))).digest('hex'),boatSha256:createHash('sha256').update(b).digest('hex'),samples:total,obstructed:bad.length,bobRange:[-.045,.045],rollRange:[-.009,.009],pose:{position:[3.7,.05,1.1],scale:.8,yaw:-.4},limits:'Actual packed low-hull vertex samples at five idle-bob/roll poses, not a continuous mesh collision solver or browser visual proof.'};
if(bad.length)throw Error(JSON.stringify({report,examples:bad.slice(0,3)}));
writeFileSync(new URL('../../../art/island-world-r12/dock-berth-check.json',import.meta.url),JSON.stringify(report,null,2)+'\n');console.log(report);
