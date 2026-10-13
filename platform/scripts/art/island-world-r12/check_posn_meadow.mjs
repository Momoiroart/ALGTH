// Actual packed lesson scenery/prop contract; no backend or renderer side effects.
import {readFileSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import * as T from '../../../apps/web/node_modules/three/build/three.module.js';
import {GLTFLoader} from '../../../apps/web/node_modules/three/examples/jsm/loaders/GLTFLoader.js';
import {MeshoptDecoder} from '../../../apps/web/node_modules/three/examples/jsm/libs/meshopt_decoder.module.js';
const folder=new URL('../../../art/island-world-r12/',import.meta.url),b=readFileSync(new URL('posn-meadow-packed.glb',folder));
const doc=JSON.parse(b.subarray(20,20+b.readUInt32LE(12)));if(doc.images?.length)throw Error('Unexpected texture memory');
const loader=new GLTFLoader();loader.setMeshoptDecoder(MeshoptDecoder);
const g=await loader.parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),'');g.scene.updateMatrixWorld(true);
const env=g.scene.getObjectByName('meadow-environment'),ground=g.scene.getObjectByName('meadow-ground'),tag=g.scene.getObjectByName('meadow-message-tag');
if(!env||!ground||!tag||!env.matrix.equals(new T.Matrix4())||!tag.matrix.equals(new T.Matrix4()))throw Error('Missing identity environment/tag roots');
const cost=root=>{let n=0,d=0;root.traverse(o=>{if(o.isMesh){n+=(o.geometry.index?.count??o.geometry.attributes.position.count)/3;d++;}});return{triangles:n,draws:d}};
const e=cost(env),t=cost(tag),bounds=new T.Box3().setFromObject(ground),tb=new T.Box3().setFromObject(tag);
if(bounds.min.x> -9||bounds.max.x<9||bounds.min.z> -8||bounds.max.z<6)throw Error('Land footprint too small');
if(t.draws!==1||t.triangles>200||tb.min.x<-.155||tb.max.x>.155||tb.min.y<-.115||tb.max.y>.205||tb.min.z<-.032||tb.max.z>.032)throw Error('Tag bounds/draw contract');
let samples=0,error=0;const ray=new T.Raycaster();
for(let x=-4;x<=4;x+=.5)for(let z=-2.4;z<=.81;z+=.4){ray.set(new T.Vector3(x,5,z),new T.Vector3(0,-1,0));const h=ray.intersectObject(env,true)[0];if(!h||Math.abs(h.point.y)>.015)throw Error(`Activity clearance ${x},${z}: ${h?.point.y}`);samples++;error=Math.max(error,Math.abs(h.point.y));}
if(e.triangles+27916+t.triangles+3000>60000)throw Error('Lesson Low budget exceeded');
const m={sha256:createHash('sha256').update(b).digest('hex'),bytes:b.length,environment:e,tag:t,textureCount:0,lessonLowWithFourSlimesAnd3000Fx:e.triangles+27916+t.triangles+3000,groundBounds:{min:bounds.min.toArray(),max:bounds.max.toArray()},tagBounds:{min:tb.min.toArray(),max:tb.max.toArray()},clearanceSamples:samples,maxSurfaceError:error,limits:'Separate lesson layout, unchanged Wun/slime coordinates; independent nonsemantic message tag. Offline geometry proof only.'};
writeFileSync(new URL('posn-meadow-manifest.json',folder),JSON.stringify(m,null,2)+'\n');console.log(m);
