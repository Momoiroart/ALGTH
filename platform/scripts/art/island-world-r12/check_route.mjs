// Exact packed topology, identity, residency and route-camera proof. No runtime mutations.
import {readFileSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import * as T from '../../../apps/web/node_modules/three/build/three.module.js';
import {GLTFLoader} from '../../../apps/web/node_modules/three/examples/jsm/loaders/GLTFLoader.js';
import {MeshoptDecoder} from '../../../apps/web/node_modules/three/examples/jsm/libs/meshopt_decoder.module.js';
const folder=new URL('../../../art/island-world-r12/',import.meta.url),b=readFileSync(new URL('route-packed.glb',folder));
const doc=JSON.parse(b.subarray(20,20+b.readUInt32LE(12)));if(doc.images?.length||doc.animations?.length||b.length>50*1024)throw Error('Route payload');
const loader=new GLTFLoader();loader.setMeshoptDecoder(MeshoptDecoder);
const g=await loader.parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),'');g.scene.updateMatrixWorld(true);
const meshes=[];g.scene.traverse(o=>{if(o.isMesh)meshes.push(o)});if(meshes.length!==2)throw Error('Two route meshes required');
const part=name=>{const o=meshes.find(o=>o.name===name);if(!o||!o.matrixWorld.equals(new T.Matrix4())||o.children.length)throw Error(`Identity named mesh ${name}`);return o};
const coast=part('route-coast'),buoy=part('route-buoy');
const inspect=o=>{const p=o.geometry.attributes.position,idx=o.geometry.index;const keys=Array.from({length:p.count},(_,i)=>[p.getX(i),p.getY(i),p.getZ(i)].map(v=>v.toFixed(5)).join(','));const edges=new Map(),adj=new Map();for(let i=0;i<(idx?.count??p.count);i+=3){const ids=[0,1,2].map(k=>keys[idx?idx.getX(i+k):i+k]);for(let k=0;k<3;k++){const a=ids[k],c=ids[(k+1)%3];if(a===c)throw Error('Degenerate route triangle');const e=[a,c].sort().join('|');edges.set(e,(edges.get(e)??0)+1);if(!adj.has(a))adj.set(a,new Set());adj.get(a).add(c);if(!adj.has(c))adj.set(c,new Set());adj.get(c).add(a)}}if([...edges.values()].some(n=>n!==2))throw Error(`Nonclosed ${o.name}`);let components=0;const visited=new Set();for(const key of adj.keys())if(!visited.has(key)){components++;const todo=[key];while(todo.length){const item=todo.pop();if(visited.has(item))continue;visited.add(item);todo.push(...adj.get(item))}}return{triangles:(idx?.count??p.count)/3,components}};
const c=inspect(coast),u=inspect(buoy),box=new T.Box3().setFromObject(buoy);
if(c.triangles>540||c.components!==10||u.triangles>22||u.components!==1||box.min.y<-.001||box.max.y>.801||box.min.x<-.181||box.max.x>.181||box.min.z<-.181||box.max.z>.181)throw Error('Route geometry contract');
for(let i=0,p=coast.geometry.attributes.position;i<p.count;i++)if(Math.abs(p.getX(i))<20)throw Error('Coast enters foreground band');
const routeTriangles=3238+c.triangles+32*u.triangles;if(routeTriangles>4500)throw Error('Route reserve');
const m={sha256:createHash('sha256').update(b).digest('hex'),bytes:b.length,coast:c,buoy:u,draws:2,textureCount:0,routeTrianglesWith32Buoys:routeTriangles,buoyBounds:{min:box.min.toArray(),max:box.max.toArray()},limits:'Closed original native coast/marker proof. Runtime foreground projection, lifecycle and actual browser screenshots remain separate.'};writeFileSync(new URL('route-manifest.json',folder),JSON.stringify(m,null,2)+'\n');
const path=new T.CatmullRomCurve3([[0,0,8],[0,0,-8],[-6,0,-25],[5,0,-43],[0,0,-61],[0,0,-81],[-5,0,-103],[4,0,-123],[0,0,-143]].map(p=>new T.Vector3(...p)),false,'catmullrom',.5);
const stops=[.07,.23,.44,.69,.82,.97],views=[];
for(const [i,p] of stops.entries()){const island=path.getPoint(p).add(new T.Vector3(i%2?7.5:-7.5,0,-1)),target=island.clone().add(new T.Vector3(i===3?-.45:i===2?-.7:i===1?-.8:0,1.35,i===3?2.7:i===2?1.7:1.2));views.push({name:`stop-${i}`,eye:target.clone().add(new T.Vector3(4.5,1.8,7.5)).toArray(),target:target.toArray(),width:640,height:360,shift:0});if(i===1||i===4)views.push({name:`phone-stop-${i}`,eye:target.clone().add(new T.Vector3(3.2,.8,10.5)).toArray(),target:target.toArray(),width:390,height:640,shift:-.18})}
for(const [name,p] of [['travel-forward',.34],['travel-reverse',.76]]){const point=path.getPoint(p),ahead=path.getPoint(Math.min(1,p+.015)),direction=ahead.clone().sub(point).normalize();if(name.endsWith('reverse'))direction.negate();const eye=point.clone().addScaledVector(direction,-6.5);eye.y=2;const target=point.clone().addScaledVector(direction,5);target.y=1.1;views.push({name,eye:eye.toArray(),target:target.toArray(),width:640,height:360,shift:0})}
writeFileSync(new URL('route-camera-contract.json',folder),JSON.stringify({fov:48,views,limits:'Only native distant geometry; foreground actors/islands and runtime fog are not simulated.'},null,2)+'\n');console.log(m);
