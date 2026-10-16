// Inspect the actual packed station and unchanged gameplay contacts; no backend.
import {readFileSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import * as T from '../../../apps/web/node_modules/three/build/three.module.js';
import {GLTFLoader} from '../../../apps/web/node_modules/three/examples/jsm/loaders/GLTFLoader.js';
import {MeshoptDecoder} from '../../../apps/web/node_modules/three/examples/jsm/libs/meshopt_decoder.module.js';
const folder=new URL('../../../art/island-world-r12/',import.meta.url),b=readFileSync(new URL('posn-train-packed.glb',folder));
const doc=JSON.parse(b.subarray(20,20+b.readUInt32LE(12)));if(doc.images?.length)throw Error('Unexpected texture allocation');
const loader=new GLTFLoader();loader.setMeshoptDecoder(MeshoptDecoder);
const g=await loader.parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),'');g.scene.updateMatrixWorld(true);
const required=name=>{const nodes=[];g.scene.traverse(o=>{if(o.name===name)nodes.push(o)});if(nodes.length!==1)throw Error(`Unique ${name}`);return nodes[0]};
const env=required('train-environment'),ground=required('train-ground'),detector=required('train-detector'),cargo=required('train-cargo'),lamp=required('train-detector-lamp');
for(const root of [env,cargo,lamp])if(!root.matrix.equals(new T.Matrix4()))throw Error(`Root transform ${root.name}`);
const cost=root=>{let n=0,d=0;root.traverse(o=>{if(o.isMesh){n+=(o.geometry.index?.count??o.geometry.attributes.position.count)/3;d++;}});return{triangles:n,draws:d}};
const e=cost(env),c=cost(cargo),l=cost(lamp),bounds=new T.Box3().setFromObject(ground),frame=new T.Box3().setFromObject(detector),centre=frame.getCenter(new T.Vector3());
if(bounds.min.x> -10.97||bounds.max.x<16.97||bounds.min.z> -8.97||bounds.max.z<4.97||Math.abs(bounds.max.y)>.03)throw Error('Ground footprint');
if(Math.abs(centre.x)>.03||Math.abs(centre.z+.62)>.03||Math.abs(frame.max.x-frame.min.x-2.1)>.03||Math.abs(frame.min.y)>.03||frame.max.y<1)throw Error('Detector frame placement');
for(const [root,target] of [[cargo,[.36,.26,.30]],[lamp,[.26,.26,.26]]]){const box=new T.Box3().setFromObject(root),size=box.getSize(new T.Vector3());if(box.getCenter(new T.Vector3()).length()>.02||size.toArray().some((v,i)=>Math.abs(v-target[i])>.03)||cost(root).draws!==1||cost(root).triangles>150)throw Error(`Template ${root.name}: ${JSON.stringify({size:size.toArray(),center:box.getCenter(new T.Vector3()).toArray(),cost:cost(root)})}`)}
let cargoMesh;cargo.traverse(o=>{if(o.isMesh)cargoMesh=o});if(!cargoMesh.geometry.attributes.uv)throw Error('Cargo UV missing');
let samples=0;const ray=new T.Raycaster();
for(let x=1.15;x<=2.051;x+=.15)for(let z=-1.4;z<=-.499;z+=.15){ray.set(new T.Vector3(x,5,z),new T.Vector3(0,-1,0));const h=ray.intersectObject(env,true)[0];if(!h||h.point.y>.08||h.point.y<-.03)throw Error(`Tao standing clearance ${x},${z}:${h?.point.y}`);samples++}
if(e.triangles>14000||e.triangles+44095+4*c.triangles+l.triangles+1000>60000)throw Error('Four-car Low budget');
const m={sha256:createHash('sha256').update(b).digest('hex'),bytes:b.length,environment:e,cargo:c,lamp:l,textureCount:0,lessonLowWithFourCarsAnd1000Fx:e.triangles+44095+4*c.triangles+l.triangles+1000,groundBounds:{min:bounds.min.toArray(),max:bounds.max.toArray()},detectorBounds:{min:frame.min.toArray(),max:frame.max.toArray()},taoContactSamples:samples,limits:'Authored station, unchanged car/detector/Tao anchors. Actual packed offline proof; browser composition and behavior pending.'};
writeFileSync(new URL('posn-train-manifest.json',folder),JSON.stringify(m,null,2)+'\n');console.log(m);

