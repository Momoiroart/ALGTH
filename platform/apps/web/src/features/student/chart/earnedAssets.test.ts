import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { expect, it } from 'vitest';
import { bindEarnedCompanion } from './companion3d';
const root = new URL('../../auth/journey/assets/', import.meta.url);
function asset(file: string) {
  const bytes = readFileSync(new URL(file + '.glb', root)), length = bytes.readUInt32LE(12);
  const doc = JSON.parse(bytes.subarray(20,20+length).toString());
  const primitives = doc.nodes.flatMap((node: {mesh?:number}) => node.mesh === undefined ? [] : doc.meshes[node.mesh].primitives);
  return { doc, bin: bytes.subarray(28+length), triangles: primitives.reduce((n:number,p:{indices:number})=>n+doc.accessors[p.indices].count/3,0), calls: primitives.length };
}
async function geometry(file: string) {
  const {doc,bin}=asset(file); delete doc.images;delete doc.textures;delete doc.samplers;doc.materials=[];
  for(const mesh of doc.meshes)for(const p of mesh.primitives)delete p.material;
  doc.extensionsRequired=doc.extensionsRequired?.filter((name:string)=>name!=='EXT_texture_webp'&&name!=='KHR_texture_basisu');
  const json=Buffer.from(JSON.stringify(doc)),n=Math.ceil(json.length/4)*4,bytes=Buffer.alloc(28+n+bin.length,32);
  bytes.write('glTF');bytes.writeUInt32LE(2,4);bytes.writeUInt32LE(bytes.length,8);bytes.writeUInt32LE(n,12);bytes.write('JSON',16);json.copy(bytes,20);
  bytes.writeUInt32LE(bin.length,20+n);bytes.write('BIN\0',24+n);bin.copy(bytes,28+n);
  await MeshoptDecoder.ready;
  return new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.length),'');
}
it.each(['wun','tumtum','tao','mok'] as const)('%s authored delivery passes the actual runtime bind and animated finite-geometry contract',async friend=>{
  const base=await geometry(`characters-r2/${friend}`), earned=await geometry(`earned-r12/${friend}`);
  const detach=bindEarnedCompanion(base.scene,earned.scene,friend);
  if(friend==='mok') { const reaction=base.scene.getObjectByName('MokReaction');expect(reaction).toBeDefined();reaction!.attach(earned.scene); }
  else base.scene.attach(earned.scene);
  const mixer=new THREE.AnimationMixer(base.scene);
  for(const clip of base.animations) {
    mixer.stopAllAction();mixer.clipAction(clip).play();
    for(const time of [0,clip.duration/2,clip.duration]) {
      mixer.setTime(time);base.scene.updateMatrixWorld(true);
      earned.scene.traverse(node=>{const mesh=node as THREE.Mesh;if(!mesh.isMesh)return;
        for(let i=0;i<mesh.geometry.attributes.position!.count;i++)expect(mesh.getVertexPosition(i,new THREE.Vector3()).applyMatrix4(mesh.matrixWorld).toArray().every(Number.isFinite)).toBe(true);
      });
    }
  }
  mixer.stopAllAction();detach();earned.scene.removeFromParent();
});
it('keeps delivered earned geometry inside existing scene caps without accessory outlines',()=>{
  const sum=(files:string[])=>files.map(asset).reduce((a,b)=>({triangles:a.triangles+b.triangles,calls:a.calls+b.calls}),{triangles:0,calls:0});
  const friends=['wun','tumtum','mok','tao'];
  const overview=sum(['island-world-r12/meadow','island-world-r12/garden','island-world-r12/train','runtime/boat',...friends.map(n=>`characters-r2/${n}`),...friends.map(n=>`earned-r12/${n}`)]);
  // Existing chart scene contract reserves 1000 triangles for route/marker/stage details.
  expect(overview.triangles+1000).toBeLessThan(120000);expect(overview.calls+16).toBeLessThan(90);
  for(const friend of ['wun','tumtum','tao']) {
    const island=friend==='wun'?'meadow':friend==='tumtum'?'garden':'train';
    const dock=sum(['island-world-r12/dock',`island-world-r12/${island}`,'runtime/boat',`characters-r2/${friend}`,`earned-r12/${friend}`]);
    expect(dock.triangles+2).toBeLessThan(60000);expect(dock.calls+1).toBeLessThan(60);
    // Medium adds base outline + character/accessory shadow pass; accessory has no outline.
    expect(dock.triangles+2+2*asset(`characters-r2/${friend}`).triangles+asset(`earned-r12/${friend}`).triangles).toBeLessThan(120000);
  }
});
