import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { Vector3 } from '../../../apps/web/node_modules/three/build/three.module.js';
import { GLTFLoader } from '../../../apps/web/node_modules/three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from '../../../apps/web/node_modules/three/examples/jsm/libs/meshopt_decoder.module.js';

it('reuses the lesson sprout vertices and authored colours in a garden-only small payload', async () => {
 const load=async relative=>{const b=readFileSync(new URL(relative,import.meta.url));return new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),'');};
 const lesson=await load('../../../courses/posn/src/components/scenes/garden-assets/activity-r12.glb');
 const login=await load('../../../apps/web/src/features/auth/journey/assets/island-world-r12/sprout.glb');
 const points=root=>{root.updateMatrixWorld(true);const result=[];root.traverse(o=>{if(o.isMesh){const p=o.geometry.attributes.position;for(let i=0;i<p.count;i++)result.push(new Vector3().fromBufferAttribute(p,i).applyMatrix4(o.matrixWorld));}});return result;};
 const original=points(lesson.scene.getObjectByName('activity-sprout')),derived=points(login.scene);
 expect(derived.length).toBe(original.length);
 for(const point of derived)expect(Math.min(...original.map(p=>p.distanceTo(point)))).toBeLessThan(.000001);
 let triangles=0;login.scene.traverse(o=>{if(o.isMesh){triangles+=o.geometry.index.count/3;expect(o.geometry.attributes.color).toBeDefined();expect(o.material.vertexColors).toBe(true);}});
 expect(triangles).toBe(164);
 expect(readFileSync(new URL('../../../apps/web/src/features/auth/journey/assets/island-world-r12/sprout.glb',import.meta.url)).length).toBeLessThan(4096);
});
