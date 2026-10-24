// Actual packed guest Meadow contact/clearance check; no browser/backend.
import {readFileSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import * as THREE from '../../../apps/web/node_modules/three/build/three.module.js';
import {GLTFLoader} from '../../../apps/web/node_modules/three/examples/jsm/loaders/GLTFLoader.js';
import {MeshoptDecoder} from '../../../apps/web/node_modules/three/examples/jsm/libs/meshopt_decoder.module.js';
const folder=new URL('../../../art/island-world-r12/',import.meta.url);
const bytes=readFileSync(new URL('meadow-packed.glb',folder));
const doc=JSON.parse(bytes.subarray(20,20+bytes.readUInt32LE(12)));
if(doc.images?.length||doc.textures?.length)throw Error('Meadow must add zero texture memory');
const loader=new GLTFLoader();loader.setMeshoptDecoder(MeshoptDecoder);
const gltf=await loader.parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength),'');
gltf.scene.updateMatrixWorld(true);
const root=gltf.scene.getObjectByName('meadow-environment'),ground=gltf.scene.getObjectByName('meadow-ground');
if(!root||!ground||!root.matrix.equals(new THREE.Matrix4()))throw Error('Missing identity environment/ground contract');
let triangles=0,draws=0;root.traverse(o=>{if(o.isMesh){draws++;triangles+=(o.geometry.index?.count??o.geometry.attributes.position.count)/3;if(!o.geometry.attributes.color)throw Error('Missing authored color');}});
if(triangles>20000||triangles+38666>60000)throw Error('Guest Low budget exceeded');
const ray=new THREE.Raycaster(),up=new THREE.Vector3(0,-1,0);
let samples=0,error=0;
const points=[];
// Actual occupied foot discs, including idle-bob landing clearance, rather than
// empty corners of a rectangle extending beyond the deliberately curved shore.
for(const [cx,cz,r] of [[-.8,1.2,.65],[-2,1.9,.3],[-.35,2.7,.3],[1.25,1.85,.3]]){
  points.push([cx,cz]);
  for(let i=0;i<24;i++)points.push([cx+r*Math.cos(i*Math.PI/12),cz+r*Math.sin(i*Math.PI/12)]);
}
for(let xi=0;xi<=8;xi++)for(let zi=0;zi<=8;zi++)points.push([-1+xi*2.4/8,-.4+zi*2.4/8]);
for(const [x,z] of points){
  ray.set(new THREE.Vector3(x,5,z),up);
  const hit=ray.intersectObject(root,true)[0];
  if(!hit)throw Error(`Missing clear field ${x},${z}`);
  const delta=Math.abs(hit.point.y-.27);if(delta>.015)throw Error(`Action clearance obstructed ${x},${z}: ${hit.point.y}`);
  samples++;error=Math.max(error,delta);
}
const b=new THREE.Box3().setFromObject(ground);
const manifest={sha256:createHash('sha256').update(bytes).digest('hex'),bytes:bytes.length,triangles,draws,
 textureCount:0,lowGuestIncludingRouteReserve:triangles+38666,
 groundBounds:{min:b.min.toArray(),max:b.max.toArray()},clearanceSamples:samples,maxGroundError:error,
 guestContact:'Wun(-.8,.27,1.2), young(-2,.27,1.9),(-.35,.27,2.7),(1.25,.27,1.85)',
 limits:'Packed geometry/contact candidate only. Actual camera/pose/browser review required. No actors or answers baked in.'};
writeFileSync(new URL('meadow-manifest.json',folder),JSON.stringify(manifest,null,2)+'\n');console.log(JSON.stringify(manifest,null,2));
