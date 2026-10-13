// CPU geometry/contact proof for the exact packed material derivative.
import {readFileSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import * as THREE from '../../../apps/web/node_modules/three/build/three.module.js';
import {GLTFLoader} from '../../../apps/web/node_modules/three/examples/jsm/loaders/GLTFLoader.js';
import {MeshoptDecoder} from '../../../apps/web/node_modules/three/examples/jsm/libs/meshopt_decoder.module.js';
globalThis.ProgressEvent ??= class ProgressEvent { constructor(type, fields){this.type=type;Object.assign(this,fields);} };
const folder=new URL('../../../art/island-materials-r15/',import.meta.url),runtime=new URL('../../../apps/web/src/features/auth/journey/assets/island-world-r12/',import.meta.url);
const result={};
for(const name of ['meadow','garden','train']){
 const bytes=readFileSync(new URL(`${name}-packed.glb`,folder)),old=readFileSync(new URL(`${name}.glb`,runtime));
 const jsonLength=bytes.readUInt32LE(12),doc=JSON.parse(bytes.subarray(20,20+jsonLength));
 const original=JSON.parse(old.subarray(20,20+old.readUInt32LE(12)));
 for(const mat of doc.materials)if(!mat.pbrMetallicRoughness?.metallicRoughnessTexture)throw Error(`${name} missing surface response`);
 const textureCount=doc.textures.length;
 // Geometry-only loading does not decode pixels; image/material metadata checked separately.
 doc.materials=doc.materials.map(()=>({}));delete doc.images;delete doc.textures;delete doc.samplers;
 doc.buffers[0].uri=`data:application/octet-stream;base64,${bytes.subarray(28+jsonLength).toString('base64')}`;
 const loader=new GLTFLoader();loader.setMeshoptDecoder(MeshoptDecoder);
 const gltf=await loader.parseAsync(JSON.stringify(doc),'');gltf.scene.updateMatrixWorld(true);
 let triangles=0,draws=0;gltf.scene.traverse(o=>{if(o.isMesh){draws++;triangles+=(o.geometry.index?.count??o.geometry.attributes.position.count)/3;}});
 const expected={meadow:20163,garden:26908,train:6458}[name];if(triangles!==expected)throw Error(`${name} geometry count changed`);
 if(name==='meadow'&&triangles+38666>60000||name==='train'&&triangles+53519>60000)throw Error('Low geometry exceeded');
 const pts=[];
 for(const [x,z,r,n] of name==='meadow'?[[-.8,1.2,.65,24],[-2,1.9,.3,24],[-.35,2.7,.3,24],[1.25,1.85,.3,24]]:name==='train'?[[-.45,2.7,.6,48]]:[]){pts.push([x,z]);for(let i=0;i<n;i++)pts.push([x+r*Math.cos(i*2*Math.PI/n),z+r*Math.sin(i*2*Math.PI/n)]);}
 if(name==='meadow')for(let x=0;x<=8;x++)for(let z=0;z<=8;z++)pts.push([-1+x*2.4/8,-.4+z*2.4/8]);
 const ray=new THREE.Raycaster();let maxError=0;
 for(const [x,z] of pts){ray.set(new THREE.Vector3(x,5,z),new THREE.Vector3(0,-1,0));const hit=ray.intersectObject(gltf.scene,true)[0];if(!hit||Math.abs(hit.point.y-.27)>.015)throw Error(`${name} contact ${x},${z}`);maxError=Math.max(maxError,Math.abs(hit.point.y-.27));}
 result[name]={baselineRevision:'f41489ce',beforeBytes:{meadow:98976,garden:354632,train:71208}[name],bytes:bytes.length,triangles,draws,textureCount,previousTextureCount:{meadow:0,garden:1,train:0}[name],addedAtlas:{width:24,height:4,rgbaMipBytesConservative:512},lowFullSceneTriangles:name==='meadow'?triangles+38666:name==='train'?triangles+53519:null,contactSamples:pts.length,maxError,sha256:createHash('sha256').update(bytes).digest('hex'),sourceSha256:createHash('sha256').update(readFileSync(new URL(`${name}-${name==='garden'?'materials':'detailed'}.blend`,folder))).digest('hex')};
}
writeFileSync(new URL('verification.json',folder),JSON.stringify(result,null,2)+'\n');console.log(JSON.stringify(result,null,2));
