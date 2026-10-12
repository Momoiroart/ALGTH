// Actual packed Fog cove contact/clearance check; no browser/backend.
import {readFileSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import * as THREE from '../../../apps/web/node_modules/three/build/three.module.js';
import {GLTFLoader} from '../../../apps/web/node_modules/three/examples/jsm/loaders/GLTFLoader.js';
import {MeshoptDecoder} from '../../../apps/web/node_modules/three/examples/jsm/libs/meshopt_decoder.module.js';
const folder=new URL('../../../art/island-world-r12/',import.meta.url);
const bytes=readFileSync(new URL('fog-packed.glb',folder));
const doc=JSON.parse(bytes.subarray(20,20+bytes.readUInt32LE(12)));
if(bytes.length>110*1024)throw Error('Fog cove transfer exceeded');
if(doc.images?.length||doc.textures?.length)throw Error('Fog cove must add zero texture memory');
const loader=new GLTFLoader();loader.setMeshoptDecoder(MeshoptDecoder);
const gltf=await loader.parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength),'');
gltf.scene.updateMatrixWorld(true);
const root=gltf.scene.getObjectByName('fog-environment'),ground=gltf.scene.getObjectByName('fog-ground');
if(!root||!ground||!root.matrix.equals(new THREE.Matrix4()))throw Error('Missing identity environment/ground contract');
let triangles=0,draws=0;root.traverse(o=>{if(o.isMesh){draws++;triangles+=(o.geometry.index?.count??o.geometry.attributes.position.count)/3;if(!o.geometry.attributes.color)throw Error('Missing authored color');}});
if(triangles>18000||triangles+23232>60000||draws>3)throw Error('Fog Low budget exceeded');
const ray=new THREE.Raycaster(),up=new THREE.Vector3(0,-1,0);
// A reversed cutter previously left grass over the water. Test exposed water
// between stepping stones, not just actor clearance above the island.
for(const [x,z] of [[.5,1.1],[.6,.05],[-.7,2.2]]){
  ray.set(new THREE.Vector3(x,5,z),up);
  const hit=ray.intersectObject(root,true)[0];
  if(!hit||Math.abs(hit.point.y-.195)>.006)throw Error(`Stream covered at ${x},${z}: ${hit?.point.y}`);
}
let samples=0,maxDecorationHeight=0;
const points=[];
// Actual occupied foot discs, including idle-bob landing clearance, rather than
// empty corners of a rectangle extending beyond the deliberately curved shore.
for(const [cx,cz,r] of [[0,1.2,.65]]){
 points.push([cx,cz]);
 for(let i=0;i<48;i++)points.push([cx+r*Math.cos(i*Math.PI/24),cz+r*Math.sin(i*Math.PI/24)]);
}
for(const [x,z] of points){
  ray.set(new THREE.Vector3(x,5,z),up);
  const hit=ray.intersectObject(root,true)[0];
  if(!hit)throw Error(`Missing clear field ${x},${z}`);
  if(hit.point.y>.56||hit.point.y<.17)throw Error(`Hover clearance obstructed ${x},${z}: ${hit.point.y}`);
  samples++;maxDecorationHeight=Math.max(maxDecorationHeight,hit.point.y);
}
const b=new THREE.Box3().setFromObject(ground);
const manifest={sha256:createHash('sha256').update(bytes).digest('hex'),bytes:bytes.length,triangles,draws,
 textureCount:0,lowGuestWithMokAndRoute:triangles+23232,
 groundBounds:{min:b.min.toArray(),max:b.max.toArray()},clearanceSamples:samples,maxDecorationHeight,
 guestContact:'Mok(0,.75,1.2) with idleY.66...84, height1.75; radius.65 clear below floating body, stones <=.56',
 limits:'Packed geometry/contact candidate only. Actual camera/pose/browser review required. No actors or answers baked in.'};
writeFileSync(new URL('fog-manifest.json',folder),JSON.stringify(manifest,null,2)+'\n');console.log(JSON.stringify(manifest,null,2));
