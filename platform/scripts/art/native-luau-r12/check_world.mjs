import {readFileSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import * as T from '../../../apps/web/node_modules/three/build/three.module.js';
import {GLTFLoader} from '../../../apps/web/node_modules/three/examples/jsm/loaders/GLTFLoader.js';
import {MeshoptDecoder} from '../../../apps/web/node_modules/three/examples/jsm/libs/meshopt_decoder.module.js';
const folder=new URL('../../../art/native-luau-r12/',import.meta.url),bytes=readFileSync(new URL('luau-packed.glb',folder));
const doc=JSON.parse(bytes.subarray(20,20+bytes.readUInt32LE(12)));
const {scene}=await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength),'');
scene.updateMatrixWorld(true);let triangles=0,draws=0;
scene.traverse(o=>{if(o.isMesh){draws++;triangles+=(o.geometry.index?.count??o.geometry.attributes.position.count)/3;}});
if(bytes.length>200*1024||triangles>25000||draws>12||doc.images?.length)throw Error('Luau art budget exceeded');
for(const name of ['LeftIsland','RightIsland','Bridge','Platform','Platform2','Gate','Garden','Pond','Lookout'])if(!scene.getObjectByName(name))throw Error('Missing '+name);
const ray=new T.Raycaster(),down=new T.Vector3(0,-1,0);let samples=0,maxHeight=0;
// Decorative geometry may not obstruct an existing valid walking position.
const land=['LeftIsland','RightIsland','Garden','Pond','Lookout'].map(n=>scene.getObjectByName(n));
for(let x=-11.8;x<=11.81;x+=.2)for(let z=-10;z<=3.01;z+=.2){
 const island=(Math.abs(x+9)<=2.8||Math.abs(x-9)<=2.8)&&Math.abs(z)<=3;
 const garden=Math.abs(x)<=4&&z>=-10&&z<=-6;
 const approach=Math.abs(x)<=1.1&&z>=-6&&z<=-1.66;
 if(!island&&!garden&&!approach)continue;
 ray.set(new T.Vector3(x,10,z),down);const hit=ray.intersectObjects(land,true)[0];
 if(!hit||hit.point.y>.245||hit.point.y<.10)throw Error(`Walk floor ${x},${z}: ${hit?.point.y}`);
 maxHeight=Math.max(maxHeight,hit.point.y);samples++;
}
const bridge=scene.getObjectByName('Bridge');
bridge.traverse(o=>{if(o.isMesh){let p=o;while(p&&p.name!=='Platform'&&p.name!=='Platform2')p=p.parent;if(!p)throw Error('Uncontrolled bridge');}});
const result={bytes:bytes.length,sha256:createHash('sha256').update(bytes).digest('hex'),triangles,draws,textureCount:doc.images?.length??0,walkSamples:samples,maxHeight,limits:'Geometry proof only; camera and animated hardhat checked separately. Existing gate and visibility-dependent lesson physics unchanged.'};
writeFileSync(new URL('luau-manifest.json',folder),JSON.stringify(result,null,2)+'\n');console.log(result);
