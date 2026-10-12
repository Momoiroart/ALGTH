import {readFileSync} from 'node:fs';
import {expect,it} from 'vitest';
import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js';
import {beaconArrivalCamera} from './beaconCamera';

it.each([[390,778],[360,734],[600,900]])('keeps the actual Beacon landmark clear of portrait controls at %i x %i',async(width,height)=>{
 const b=readFileSync(new URL('./assets/island-world-r12/beacon.glb',import.meta.url));
 const {scene}=await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),'');
 const camera=new THREE.PerspectiveCamera(48,width/height,.1,240),frame=beaconArrivalCamera(new THREE.Vector3());
 camera.position.copy(frame.position);camera.lookAt(frame.target);camera.setViewOffset(width,height,0,height*.18,width,height);camera.updateMatrixWorld(true);scene.updateMatrixWorld(true);
 const point=new THREE.Vector3();let top=Infinity,bottom=-Infinity;
 scene.traverse(n=>{if(n instanceof THREE.Mesh){const p=n.geometry.attributes.position!;for(let i=0;i<p.count;i++){
  point.fromBufferAttribute(p,i).applyMatrix4(n.matrixWorld);
  if(point.y<.3)continue;
  point.project(camera);const y=(1-point.y)*height/2;top=Math.min(top,y);bottom=Math.max(bottom,y);
 }}});
 expect(top).toBeGreaterThan(112);expect(bottom).toBeLessThan(height*.50);
 scene.traverse(n=>{if(n instanceof THREE.Mesh){n.geometry.dispose();for(const m of Array.isArray(n.material)?n.material:[n.material])m.dispose();}});
});
