import {readFileSync} from 'node:fs';
import {describe,it,expect} from 'vitest';
import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js';
import {createWorldEnvironment,worldPartMaterials,bindWorldHardHat,adoptWorldHardHat} from './worldEnvironment';

async function asset(name:string){
  const b=readFileSync(new URL(`./assets/${name}`,import.meta.url));
  return (await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),'')).scene;
}
describe('delivered native Luau assets',()=>{
  it('adopts the real hierarchy and hides every bridge surface without changing land',async()=>{
    const root=await asset('world-r12.glb'),env=createWorldEnvironment(root);
    const land=root.getObjectByName('LeftIsland')!;
    const before=worldPartMaterials(land).map(m=>m.opacity);
    env.update({Platform:{Color:'#ff0000',Transparency:1,CanCollide:false},Platform2:{Color:'#00ff00',Transparency:1,CanCollide:false},Gate:{Color:'#0000ff',Transparency:0,CanCollide:true}});
    for(const id of ['Platform','Platform2'] as const)expect(worldPartMaterials(env.parts[id]).every(m=>m.opacity===0)).toBe(true);
    expect(worldPartMaterials(land).map(m=>m.opacity)).toEqual(before);
    expect(root.getObjectByName('Garden')!.visible).toBe(false);env.setUpgrades(['garden']);
    expect(root.getObjectByName('Garden')!.visible).toBe(true);expect(root.getObjectByName('Pond')!.visible).toBe(false);
    env.setUpgrades([]);expect(root.getObjectByName('Garden')!.visible).toBe(false);env.dispose();
  });
  it('adopts the actual open hat and follows bone turns without a world-position snap',async()=>{
    const root=await asset('hardhat-r12.glb'),parent=new THREE.Group(),head=new THREE.Bone(),hat=new THREE.Group();head.name='Head';
    parent.add(head,hat);head.position.set(0,1.7,0);hat.position.set(0,2.92,0);parent.updateMatrixWorld(true);
    const adopted=adoptWorldHardHat(root,hat),before=hat.getWorldPosition(new THREE.Vector3());
    expect(bindWorldHardHat(parent,hat)).toBe(true);expect(hat.getWorldPosition(new THREE.Vector3()).distanceTo(before)).toBeLessThan(1e-8);
    const local=hat.position.clone();head.rotation.y=1;head.rotation.x=.2;parent.updateMatrixWorld(true);
    expect(hat.position.equals(local)).toBe(true);expect(hat.parent).toBe(head);adopted.dispose();
  });
});
